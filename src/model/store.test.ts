import { IDBFactory } from "fake-indexeddb"
import { describe, expect, it, vi } from "vitest"
import { DB_NAME, DB_VERSION, openExistingStore, openStore, request, type Store } from "./store"

function fresh(): Promise<Store> {
	return openStore(new IDBFactory())
}

describe("openStore", () => {
	it("creates both stores and the profile_id index", async () => {
		const store = await fresh()
		await store.put("profiles", { id: "p1", name: "Malin", created_at: "2026-09-16T10:00:00.000Z" })
		await store.put("progress", { profile_id: "p1", item_id: "wildlife/a", done: true })
		await store.put("progress", { profile_id: "p2", item_id: "wildlife/a", done: false })
		expect(await store.get("profiles", "p1")).toMatchObject({ name: "Malin" })
		expect(await store.get("progress", ["p1", "wildlife/a"])).toMatchObject({ done: true })
		expect(await store.getAll("progress", "profile_id", "p1")).toHaveLength(1)
		expect(await store.getAll("progress")).toHaveLength(2)
		await store.delete("progress", ["p1", "wildlife/a"])
		expect(await store.getAll("progress", "profile_id", "p1")).toHaveLength(0)
	})

	it("fires onFirstWrite once, on the first readwrite transaction after registration", async () => {
		const store = await fresh()
		await store.put("profiles", { id: "p0", name: "Init", created_at: "2026-09-16T10:00:00.000Z" })
		const spy = vi.fn()
		store.onFirstWrite(spy)
		await store.getAll("profiles")
		expect(spy).not.toHaveBeenCalled()
		await store.put("profiles", { id: "p1", name: "A", created_at: "2026-09-16T10:00:00.000Z" })
		await store.put("profiles", { id: "p2", name: "B", created_at: "2026-09-16T10:00:00.000Z" })
		expect(spy).toHaveBeenCalledTimes(1)
	})

	it("closes on onversionchange so a later upgrade in another connection isn't blocked", async () => {
		const factory = new IDBFactory()
		const v1 = await openStore(factory)
		const upgraded = new Promise((resolve) => {
			const open = factory.open(DB_NAME, DB_VERSION + 1)
			open.onupgradeneeded = () => resolve(undefined)
			open.onerror = () => resolve(open.error)
		})
		await expect(upgraded).resolves.toBeUndefined()
		v1.close()
	})

	it("upgrades from the version the device has, keeping its stores and data", async () => {
		const factory = new IDBFactory()
		const v1 = await openStore(factory)
		await v1.put("profiles", { id: "p1", name: "Malin", created_at: "2026-09-16T10:00:00.000Z" })
		v1.close()
		const v2 = await openStore(factory, DB_NAME, DB_VERSION + 1)
		expect(await v2.get("profiles", "p1")).toMatchObject({ name: "Malin" })
		v2.close()
	})

	it("waits out an upgrade another tab blocks, and opens once it lets go", async () => {
		const factory = new IDBFactory()
		;(await openStore(factory)).close()
		// A connection that ignores versionchange, as a frozen tab would.
		const stuck = await new Promise<IDBDatabase>((resolve) => {
			const open = factory.open(DB_NAME, DB_VERSION)
			open.onsuccess = () => resolve(open.result)
		})
		const opening = openStore(factory, DB_NAME, DB_VERSION + 1)
		await new Promise((resolve) => setTimeout(resolve, 20))
		stuck.close()
		const store = await opening
		expect(await store.getAll("progress")).toEqual([])
		store.close()
	})

	it("calls onClosed after another connection deletes the database (spec §7.2)", async () => {
		const factory = new IDBFactory()
		const store = await openStore(factory)
		const onClosed = vi.fn()
		store.onClosed(onClosed)
		await new Promise((resolve) => {
			factory.deleteDatabase(DB_NAME).onsuccess = resolve
		})
		expect(onClosed).toHaveBeenCalledOnce()
	})
})

describe("openExistingStore", () => {
	it("refuses to create the database, and leaves no database behind", async () => {
		const factory = new IDBFactory()
		await expect(openExistingStore(factory)).rejects.toBeDefined()
		expect(await factory.databases()).toEqual([])
	})

	it("opens the database a player already has and reads it", async () => {
		const factory = new IDBFactory()
		const first = await openStore(factory)
		await first.put("profiles", { id: "p1", name: "Malin", created_at: "2026-09-16T10:00:00.000Z" })
		first.close()
		const store = await openExistingStore(factory)
		expect(await store.get("profiles", "p1")).toMatchObject({ name: "Malin" })
		store.close()
		expect(await factory.databases()).toEqual([{ name: DB_NAME, version: DB_VERSION }])
	})

	it("aborts any upgrade, so it never migrates an older database either", async () => {
		const factory = new IDBFactory()
		await new Promise((resolve, reject) => {
			const open = factory.open(DB_NAME, 1)
			open.onupgradeneeded = () => open.result.createObjectStore("profiles", { keyPath: "id" })
			open.onsuccess = () => {
				open.result.close()
				resolve(undefined)
			}
			open.onerror = () => reject(open.error)
		})
		await expect(openExistingStore(factory, DB_NAME, 2)).rejects.toBeDefined()
		expect(await factory.databases()).toEqual([{ name: DB_NAME, version: 1 }])
	})
})

describe("transaction", () => {
	it("returns the callback's value and commits", async () => {
		const store = await fresh()
		const count = await store.transaction(["profiles"], "readwrite", async (tx) => {
			const os = tx.objectStore("profiles")
			await request(os.put({ id: "p1", name: "A", created_at: "2026-09-16T10:00:00.000Z" }))
			return request(os.count())
		})
		expect(count).toBe(1)
	})

	it("rolls back every write when the callback throws", async () => {
		const store = await fresh()
		await store.put("progress", { profile_id: "p1", item_id: "wildlife/a", done: true })
		await expect(
			store.transaction(["progress"], "readwrite", async (tx) => {
				const os = tx.objectStore("progress")
				await request(os.delete(["p1", "wildlife/a"]))
				await request(os.put({ profile_id: "p1", item_id: "wildlife/b", done: true }))
				throw new Error("mid-import failure")
			})
		).rejects.toThrow("mid-import failure")
		const records = await store.getAll<{ item_id: string }>("progress", "profile_id", "p1")
		expect(records.map((r) => r.item_id)).toEqual(["wildlife/a"])
	})
})
