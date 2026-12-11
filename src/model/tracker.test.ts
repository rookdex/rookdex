import { IDBFactory, IDBObjectStore } from "fake-indexeddb"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ChunkOutcome } from "./chunks"
import { findsByDay, nextGroups } from "./dashboard"
import { MAX_IMPORT_BYTES } from "./limits"
import { createProfile, setProfileEdition } from "./profiles"
import { listRecords } from "./progress"
import { openingView } from "./savedView"
import type { Profile, SeedItem } from "./schema"
import { memorySpoilers, type SpoilerSetting, type SpoilerStore } from "./spoilers"
import { countItems, perCategory, shown } from "./stats"
import { openStore, type Store, type StoreName } from "./store"
import {
	chipGroups,
	chipSets,
	createTracker,
	groupParam,
	listChunks,
	namesSeveral,
	parseGroups,
	parseSets,
	parseShow,
	setParam,
	showParam,
	type Tracker,
	type TrackerDeps,
	tapKey,
	tapSpoken,
	viewParams,
} from "./tracker"
import { buildExport } from "./transfer"

describe("onTick (backup reminder)", () => {
	it("moves +1 or -1 only when an item's done state changes", async () => {
		const onTick = vi.fn()
		const { tracker } = make({ onTick })
		await tracker.init()
		await tracker.tick("wildlife/a")
		await tracker.tick("wildlife/a")
		await tracker.untick("wildlife/a")
		await tracker.untick("wildlife/b")
		await tracker.tick("wildlife/b")
		// The untick passes when the tick it undoes was made, for the reminder's backup check.
		expect(onTick.mock.calls).toEqual([
			[1, undefined],
			[-1, now().toISOString()],
			[1, undefined],
		])
	})

	it("counts a tick that saved while the player switched profile", async () => {
		const onTick = vi.fn()
		const factory = new IDBFactory()
		let gate: Promise<void> | undefined
		const { tracker } = make({
			onTick,
			now: clock(),
			// Holds progress writes until the test opens the gate, so the switch lands first.
			openStore: async () => {
				const store = await openStore(factory)
				return {
					...store,
					transaction: async (names, mode, fn) => {
						if (gate && names.includes("progress") && mode === "readwrite") await gate
						return store.transaction(names, mode, fn)
					},
				}
			},
		})
		await tracker.init()
		const player1 = tracker.getState().profileId
		await tracker.createProfile("Dad")
		let open = () => {}
		gate = new Promise((resolve) => {
			open = resolve
		})
		const pending = tracker.tick("wildlife/a")
		await tracker.switchProfile(player1)
		open()
		await pending
		expect(onTick.mock.calls).toEqual([[1, undefined]])
		expect(tracker.getState().records["wildlife/a"]).toBeUndefined()
	})
})

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
function item(id: string, category: string): SeedItem {
	return { id, category, group: "g", name: id, status: "confirmed", sources: [src] }
}
const items = [
	item("wildlife/a", "wildlife"),
	item("wildlife/b", "wildlife"),
	item("vehicles/c", "vehicles"),
]
const now = () => new Date("2026-09-16T10:00:00.000Z")

let counter = 0
function make(overrides: Partial<TrackerDeps> = {}) {
	const factory = new IDBFactory()
	const deps: TrackerDeps = {
		openStore: () => openStore(factory),
		items,
		defaultProfileName: "Player 1",
		now,
		newId: () => `id-${++counter}`,
		...overrides,
	}
	return { tracker: createTracker(deps), factory }
}

/** An in-memory stand-in for the localStorage wrapper. */
function memory(initial: string | null = null) {
	const box = { value: initial }
	const store = {
		read: () => box.value,
		write: vi.fn((id: string) => {
			box.value = id
		}),
	}
	return { box, store }
}
/** One database for two trackers, as two page loads would share it. */
function shared() {
	const factory = new IDBFactory()
	return () => openStore(factory)
}
/** A clock that moves a second per call, so profiles sort by creation and not by id. */
function clock() {
	let second = 0
	return () => new Date(Date.UTC(2026, 8, 16, 10, 0, second++))
}

describe("init", () => {
	it("creates the default profile and becomes ready", async () => {
		const { tracker } = make()
		const listener = vi.fn()
		tracker.subscribe(listener)
		expect(tracker.getState().status).toBe("loading")
		await tracker.init()
		const state = tracker.getState()
		expect(state.status).toBe("ready")
		expect(state.profiles.map((p) => p.name)).toEqual(["Player 1"])
		expect(state.profileId).toBe(state.profiles[0].id)
		expect(listener).toHaveBeenCalled()
	})
	it("runs once even when called twice", async () => {
		const { tracker } = make()
		await Promise.all([tracker.init(), tracker.init()])
		expect(tracker.getState().profiles).toHaveLength(1)
	})
	it("reports a storage error when the database cannot open", async () => {
		const { tracker } = make({ openStore: () => Promise.reject(new Error("blocked")) })
		await tracker.init()
		expect(tracker.getState().status).toBe("error")
	})
	it("filters the initial selection to known categories", () => {
		const { tracker } = make({ selected: ["wildlife", "weapons"] })
		expect(tracker.getState().selected).toEqual(["wildlife"])
	})
})

describe("tick and untick", () => {
	it("stores the record and announces the category count", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.tick("wildlife/a")
		let state = tracker.getState()
		expect(state.records["wildlife/a"]).toMatchObject({
			done: true,
			updated_at: now().toISOString(),
		})
		expect(state.announcement).toEqual({ category: "wildlife", done: 1, total: 2 })
		await tracker.untick("wildlife/a")
		state = tracker.getState()
		expect(state.records["wildlife/a"].done).toBe(false)
		expect(state.announcement).toEqual({ category: "wildlife", done: 0, total: 2 })
	})
	it("files a slow tick under the profile that was current when it was called", async () => {
		const factory = new IDBFactory()
		const slow = async (): Promise<Store> => {
			const db = await openStore(factory)
			return {
				...db,
				transaction: async (names, mode, fn) => {
					if (mode === "readwrite" && names[0] === "progress") {
						await new Promise((r) => setTimeout(r, 20))
					}
					return db.transaction(names, mode, fn)
				},
			}
		}
		const { tracker } = make({ openStore: slow })
		await tracker.init()
		const first = tracker.getState().profileId
		await tracker.createProfile("Dad")
		await tracker.switchProfile(first)
		const pending = tracker.tick("wildlife/a")
		const dad = tracker.getState().profiles.find((p) => p.name === "Dad")
		if (!dad) throw new Error("no Dad")
		await tracker.switchProfile(dad.id)
		await pending
		expect(tracker.getState().records["wildlife/a"]).toBeUndefined()
		expect(await listRecords(await openStore(factory), first)).toHaveLength(1)
	})
})

describe("categories", () => {
	it("selectCategories drops unknown ids", async () => {
		const { tracker } = make()
		tracker.selectCategories(["vehicles", "nope"])
		expect(tracker.getState().selected).toEqual(["vehicles"])
	})
	it("parseShow keeps known ids in known order; showParam serializes or drops", () => {
		expect(parseShow("?show=vehicles,animals,evil", ["animals", "vehicles"])).toEqual([
			"animals",
			"vehicles",
		])
		expect(parseShow("", ["animals"])).toEqual([])
		expect(showParam(["animals", "vehicles"])).toBe("animals,vehicles")
		expect(showParam([])).toBeNull()
	})

	it("parseShow reads the old wildlife and collectibles ids as the new ones", () => {
		expect(
			parseShow("?show=wildlife,collectibles", ["vehicles", "animals", "collections"])
		).toEqual(["animals", "collections"])
	})

	it("parseShow opens Activities too for collectibles, where its races and jumps went", () => {
		expect(
			parseShow("?show=collectibles", ["vehicles", "animals", "collections", "activities"])
		).toEqual(["collections", "activities"])
	})

	it("parseGroups drops an old group key, so the view falls back to the whole category", () => {
		const src = {
			url: "https://www.rockstargames.com/VI",
			title: "Site",
			tier: "official" as const,
		}
		const base = { category: "animals", status: "confirmed" as const, sources: [src] }
		const items = [
			{ ...base, id: "wildlife/cougar", group: "mammals", name: "Cougar" },
			{ ...base, id: "wildlife/pelican", group: "birds", name: "Pelican" },
		]
		// A group key is `${category}/${group}` (groupKey in stats.ts), so an old link says wildlife/birds.
		const search = "?show=wildlife&group=wildlife/birds"
		const selected = parseShow(search, ["vehicles", "animals"])
		expect(selected).toEqual(["animals"])
		const chips = chipGroups(items, selected)
		expect(parseGroups(search, chips)).toEqual([])
		expect(parseGroups("?show=animals&group=animals/birds", chips)).toEqual(["animals/birds"])
	})
})

describe("remembered view", () => {
	const bare = { search: "", hash: "" }

	it("viewParams holds the pressed tiles and chips, or nothing when both are empty", () => {
		expect(viewParams(["animals", "vehicles"], ["animals/birds"])).toBe(
			"show=animals%2Cvehicles&group=animals%2Fbirds"
		)
		expect(viewParams(["animals"], [])).toBe("show=animals")
		expect(viewParams([], [])).toBeNull()
	})

	it("the saved filters parse back to the same tiles and chips", () => {
		const params = viewParams(["animals"], ["animals/birds"]) ?? ""
		const { search } = openingView(bare, { params, query: "", scroll: 0, several: false })
		expect(parseShow(search, ["animals", "vehicles"])).toEqual(["animals"])
		expect(parseGroups(search, new Map([["animals", ["birds", "reptiles"]]]))).toEqual([
			"animals/birds",
		])
	})
})

describe("profiles", () => {
	it("create switches to the new profile; blank names are an error", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.createProfile("   ")
		expect(tracker.getState().error).toBe("name")
		await tracker.createProfile("Dad")
		const state = tracker.getState()
		expect(state.error).toBeUndefined()
		expect(state.profiles.find((p) => p.id === state.profileId)?.name).toBe("Dad")
		expect(state.records).toEqual({})
	})
	it("ignores a second create while the first is still writing", async () => {
		const { tracker } = make()
		await tracker.init()
		await Promise.all([tracker.createProfile("Dad"), tracker.createProfile("Dad")])
		expect(tracker.getState().profiles.filter((p) => p.name === "Dad")).toHaveLength(1)
	})
	it("rename updates the list", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.renameProfile(tracker.getState().profileId, "Malin")
		expect(tracker.getState().profiles[0].name).toBe("Malin")
	})
	it("deleting the current profile falls back to another, or to a fresh default", async () => {
		const { tracker } = make()
		await tracker.init()
		const first = tracker.getState().profileId
		await tracker.createProfile("Dad")
		await tracker.deleteProfile(tracker.getState().profileId)
		expect(tracker.getState().profileId).toBe(first)
		await tracker.deleteProfile(first)
		const state = tracker.getState()
		expect(state.profileId).not.toBe(first)
		expect(state.profiles.filter((p) => !p.deleted_at).map((p) => p.name)).toEqual(["Player 1"])
		expect(state.profiles.filter((p) => p.deleted_at)).toHaveLength(2)
	})
	it("restore brings a deleted profile back", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.createProfile("Dad")
		const dad = tracker.getState().profileId
		await tracker.deleteProfile(dad)
		await tracker.restoreProfile(dad)
		expect(tracker.getState().profiles.find((p) => p.id === dad)?.deleted_at).toBeUndefined()
	})
})

describe("export and import", () => {
	function fileOf(json: string, size = json.length) {
		return { size, text: () => Promise.resolve(json) }
	}
	it("exports the current profile", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.tick("wildlife/a")
		const result = await tracker.exportProfile()
		expect(result?.filename).toBe("rookdex-player-1-2026-09-16.json")
		expect(JSON.parse(result?.json ?? "")).toMatchObject({ version: 1, profile_name: "Player 1" })
		expect(result?.complete).toBe(true)
	})
	it("exports what the store holds, ticks from another tab included", async () => {
		const open = shared()
		const { store } = memory()
		const { tracker } = make({ openStore: open, activeProfile: store })
		await tracker.init()
		const other = make({ openStore: open, activeProfile: store }).tracker
		await other.init()
		await other.tick("wildlife/b")
		expect(tracker.getState().records["wildlife/b"]).toBeUndefined()
		const file = JSON.parse((await tracker.exportProfile())?.json ?? "")
		expect(file.records.map((r: { item_id: string }) => r.item_id)).toEqual(["wildlife/b"])
	})
	it("still saves the records on screen after another tab deleted the database", async () => {
		const factory = new IDBFactory()
		const { tracker } = make({ openStore: () => openStore(factory) })
		await tracker.init()
		await tracker.tick("wildlife/a")
		await new Promise((resolve) => {
			factory.deleteDatabase("rookdex").onsuccess = resolve
		})
		expect(tracker.getState().error).toBe("closed")
		const result = await tracker.exportProfile()
		expect(
			JSON.parse(result?.json ?? "").records.map((r: { item_id: string }) => r.item_id)
		).toEqual(["wildlife/a"])
		expect(result?.complete).toBe(false)
	})
	it("counts the done items changed after a time, on every profile, for the reminder", async () => {
		const { tracker } = make({ now: clock() })
		expect(await tracker.countDoneSince(null)).toBeUndefined()
		await tracker.init()
		await tracker.tick("wildlife/a")
		const first = tracker.getState().records["wildlife/a"].updated_at
		await tracker.tick("wildlife/b")
		await tracker.untick("wildlife/b")
		await tracker.createProfile("Dad")
		await tracker.tick("vehicles/c")
		expect(await tracker.countDoneSince(null)).toBe(2)
		// Changed after, not at: the first tick is the start, so only Dad's counts.
		expect(await tracker.countDoneSince(first)).toBe(1)
	})
	it("is not complete while another active profile is left out of the file", async () => {
		const { tracker } = make({ now: clock() })
		await tracker.init()
		await tracker.createProfile("Dad")
		expect((await tracker.exportProfile())?.complete).toBe(false)
	})
	it("is not complete once the profile has an edition, which a version 1 file drops", async () => {
		const { tracker } = make({ now: clock() })
		await tracker.init()
		await tracker.setEdition("ultimate")
		expect((await tracker.exportProfile())?.complete).toBe(false)
	})
	it("rejects oversized and invalid files in words the view can map", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.readImport(fileOf("{}", MAX_IMPORT_BYTES + 1))
		expect(tracker.getState().error).toBe("too-large")
		await tracker.readImport(fileOf("{oops"))
		expect(tracker.getState().error).toBe("not-json")
		await tracker.readImport(fileOf(JSON.stringify({ version: 1 })))
		expect(tracker.getState().error).toBe("not-export")
		await tracker.readImport(fileOf(JSON.stringify({ version: 4 })))
		expect(tracker.getState().error).toBe("newer-version")
		expect(tracker.getState().pendingImport).toBeUndefined()
	})
	it("refuses an oversized file before the import code loads (Task 6b)", async () => {
		const transfer = vi.fn(() => import("./transfer"))
		const { tracker } = make({ transfer })
		await tracker.init()
		await tracker.readImport(fileOf("{}", MAX_IMPORT_BYTES + 1))
		expect(tracker.getState().error).toBe("too-large")
		expect(transfer).not.toHaveBeenCalled()
	})
	it("asks for a reload when the import code is gone after an update (pre-flight I10)", async () => {
		const { tracker } = make({
			transfer: () => Promise.reject(new TypeError("Failed to fetch dynamically imported module")),
		})
		await tracker.init()
		await tracker.readImport(fileOf("{}"))
		expect(tracker.getState().error).toBe("stale")
		tracker.clearError()
		expect(await tracker.exportAll()).toBeUndefined()
		expect(tracker.getState().error).toBe("stale")
	})
	it("says how many records came in and where", async () => {
		const { tracker } = make()
		await tracker.init()
		const { file } = buildExport(
			{ id: "x", name: "Dad", created_at: now().toISOString() },
			[{ item_id: "wildlife/b", done: true, updated_at: now().toISOString(), origin: "manual" }],
			now()
		)
		await tracker.readImport(fileOf(JSON.stringify(file)))
		expect(await tracker.confirmImport("current")).toEqual([
			{ profileId: tracker.getState().profileId, name: "Player 1", count: 1, created: false },
		])
		await tracker.readImport(fileOf(JSON.stringify(file)))
		const [created] = (await tracker.confirmImport("new")) ?? []
		expect(created).toMatchObject({ name: "Dad", count: 1, created: true })
	})
	it("restores every profile in a backup and shows the current one's new records", async () => {
		const { tracker } = make()
		await tracker.init()
		const record = (item_id: string) => ({
			item_id,
			done: true,
			updated_at: now().toISOString(),
			origin: "manual" as const,
		})
		// Written by hand so one test still restores a version 2 file through confirmImport.
		const file = {
			version: 2,
			exported_at: now().toISOString(),
			profiles: [
				{ name: "Player 1", records: [record("wildlife/a")] },
				{ name: "Dad", records: [record("wildlife/b"), record("vehicles/c")] },
			],
		}
		await tracker.readImport(fileOf(JSON.stringify(file)))
		expect(tracker.getState().pendingImport?.version).toBe(2)
		const results = await tracker.confirmImport("all")
		expect(results?.map((r) => [r.name, r.count, r.created])).toEqual([
			["Player 1", 1, false],
			["Dad", 2, true],
		])
		const state = tracker.getState()
		expect(state.pendingImport).toBeUndefined()
		expect(state.profiles.map((p) => p.name).sort()).toEqual(["Dad", "Player 1"])
		expect(state.records["wildlife/a"]?.done).toBe(true)
	})
	it("exports every profile as one backup", async () => {
		const { tracker } = make()
		await tracker.init()
		await tracker.tick("wildlife/a")
		await tracker.createProfile("Dad")
		const result = await tracker.exportAll()
		expect(result?.filename).toBe("rookdex-backup-2026-09-16.json")
		const file = JSON.parse(result?.json ?? "")
		expect(file.version).toBe(3)
		expect(file.profiles.map((p: { name: string }) => p.name)).toEqual(["Player 1", "Dad"])
		expect(file.profiles[0].records).toHaveLength(1)
	})
	it("stages a valid file, then imports into the current profile", async () => {
		const { tracker } = make()
		await tracker.init()
		const profile = { id: "x", name: "Dad", created_at: now().toISOString() }
		const { file } = buildExport(
			profile,
			[{ item_id: "wildlife/b", done: true, updated_at: now().toISOString(), origin: "manual" }],
			now()
		)
		await tracker.readImport(fileOf(JSON.stringify(file)))
		expect(tracker.getState().pendingImport).toMatchObject({ version: 1, profile_name: "Dad" })
		await tracker.confirmImport("current")
		const state = tracker.getState()
		expect(state.pendingImport).toBeUndefined()
		expect(state.records["wildlife/b"].done).toBe(true)
	})
	it("can create a profile named from the file instead", async () => {
		const { tracker } = make()
		await tracker.init()
		const profile = { id: "x", name: "Dad", created_at: now().toISOString() }
		const { file } = buildExport(profile, [], now())
		await tracker.readImport(fileOf(JSON.stringify(file)))
		await tracker.confirmImport("new")
		const state = tracker.getState()
		expect(state.profiles.find((p) => p.id === state.profileId)?.name).toBe("Dad")
	})
	it("cancel clears the staged file", async () => {
		const { tracker } = make()
		await tracker.init()
		const { file } = buildExport(
			{ id: "x", name: "Dad", created_at: now().toISOString() },
			[],
			now()
		)
		await tracker.readImport(fileOf(JSON.stringify(file)))
		tracker.cancelImport()
		expect(tracker.getState().pendingImport).toBeUndefined()
	})
})

describe("persist hint", () => {
	it("is not requested by init alone, only by the player's first write", async () => {
		const persist = vi.fn(() => Promise.resolve(true))
		const { tracker } = make({ persist })
		await tracker.init()
		expect(persist).not.toHaveBeenCalled()
		await tracker.tick("wildlife/a")
		await tracker.tick("wildlife/b")
		expect(persist).toHaveBeenCalledTimes(1)
	})
	it("shows once when persistence is refused and the app is not installed", async () => {
		const { tracker } = make({ persist: () => Promise.resolve(false) })
		await tracker.init()
		await tracker.tick("wildlife/a")
		await vi.waitFor(() => expect(tracker.getState().persistHint).toBe(true))
		tracker.dismissPersistHint()
		expect(tracker.getState().persistHint).toBe(false)
	})
	it("stays hidden when installed, already seen, or granted, while persistence is still requested", async () => {
		for (const overrides of [
			{ persist: vi.fn(() => Promise.resolve(false)), installed: true },
			{ persist: vi.fn(() => Promise.resolve(false)), hintSeen: true },
			{ persist: vi.fn(() => Promise.resolve(true)) },
		]) {
			const { tracker } = make(overrides)
			await tracker.init()
			await tracker.tick("wildlife/a")
			// Let the persist() promise settle before reading the hint.
			await Promise.resolve()
			await Promise.resolve()
			expect(overrides.persist).toHaveBeenCalledTimes(1)
			expect(tracker.getState().persistHint).toBe(false)
		}
	})
})

describe("closed (spec §7.2)", () => {
	it("moves to closed when another tab deletes the database, and stops writing", async () => {
		const { tracker, factory } = make()
		await tracker.init()
		await new Promise((resolve) => {
			factory.deleteDatabase("rookdex").onsuccess = resolve
		})
		expect(tracker.getState().error).toBe("closed")
		await tracker.tick("wildlife/a")
		expect(tracker.getState().error).toBe("closed")
		expect(tracker.getState().records["wildlife/a"]).toBeUndefined()
	})
})

describe("active profile (dashboard spec §5)", () => {
	it("reopens the remembered profile", async () => {
		const open = shared()
		const { box, store } = memory()
		const first = make({ openStore: open, activeProfile: store, now: clock() }).tracker
		await first.init()
		await first.createProfile("Dad")
		const dad = first.getState().profileId
		expect(box.value).toBe(dad)

		const second = make({ openStore: open, activeProfile: store, now: clock() }).tracker
		await second.init()
		expect(second.getState().profileId).toBe(dad)
	})

	it("falls back to the first active profile when the saved id is unknown, and rewrites it", async () => {
		const { box, store } = memory("gone")
		const { tracker } = make({ activeProfile: store })
		await tracker.init()
		const first = tracker.getState().profiles[0].id
		expect(tracker.getState().profileId).toBe(first)
		expect(box.value).toBe(first)
	})

	it("falls back when the saved profile was deleted, and writes the delete fallback", async () => {
		const open = shared()
		const { box, store } = memory()
		const first = make({ openStore: open, activeProfile: store, now: clock() }).tracker
		await first.init()
		const player1 = first.getState().profileId
		await first.createProfile("Dad")
		const dad = first.getState().profileId
		await first.deleteProfile(dad)
		expect(box.value).toBe(player1)

		box.value = dad // as if another tab had saved Dad before the delete
		const second = make({ openStore: open, activeProfile: store, now: clock() }).tracker
		await second.init()
		expect(second.getState().profileId).toBe(player1)
		expect(box.value).toBe(player1)
	})

	describe("refresh (Back restores a page from the bfcache)", () => {
		it("picks up ticks another page saved", async () => {
			const open = shared()
			const { store } = memory()
			const hub = make({ openStore: open, activeProfile: store }).tracker
			await hub.init()
			const page = make({ openStore: open, activeProfile: store }).tracker
			await page.init()
			await page.tick("wildlife/a")
			expect(hub.getState().records["wildlife/a"]).toBeUndefined()

			await hub.refresh()
			expect(hub.getState().records["wildlife/a"]?.done).toBe(true)
		})

		it("follows a profile switch made on another page", async () => {
			const open = shared()
			const { store } = memory()
			const hub = make({ openStore: open, activeProfile: store, now: clock() }).tracker
			await hub.init()
			const page = make({ openStore: open, activeProfile: store, now: clock() }).tracker
			await page.init()
			await page.createProfile("Dad")

			await hub.refresh()
			expect(hub.getState().profileId).toBe(page.getState().profileId)
			expect(hub.getState().profiles.map((p) => p.name)).toEqual(["Player 1", "Dad"])
		})

		it("does nothing before init", async () => {
			const { tracker } = make()
			await tracker.refresh()
			expect(tracker.getState().status).toBe("loading")
		})

		it("keeps the shown profile on a return to the tab, and follows on a bfcache restore", async () => {
			const open = shared()
			const { store } = memory()
			const page = make({ openStore: open, activeProfile: store, now: clock() }).tracker
			await page.init()
			const player1 = page.getState().profileId
			const other = make({ openStore: open, activeProfile: store, now: clock() }).tracker
			await other.init()
			await other.createProfile("Dad")

			await page.refresh({ follow: false })
			expect(page.getState().profileId).toBe(player1)
			expect(page.getState().profiles.map((p) => p.name)).toEqual(["Player 1", "Dad"])
			expect(store.read()).toBe(other.getState().profileId)

			// Both events on one restore, in either order: the follow wins.
			await Promise.all([page.refresh(), page.refresh({ follow: false })])
			expect(page.getState().profileId).toBe(other.getState().profileId)
		})

		it("drops a refresh whose reads were overtaken by a tick", async () => {
			const open = shared()
			const { store } = memory()
			const page = make({ openStore: open, activeProfile: store }).tracker
			await page.init()
			const refreshed = page.refresh()
			await page.tick("wildlife/a")
			await refreshed
			expect(page.getState().records["wildlife/a"]?.done).toBe(true)
		})

		it("leaves the state alone when nothing changed", async () => {
			const { tracker } = make()
			await tracker.init()
			await tracker.tick("wildlife/a")
			const before = tracker.getState()
			const listener = vi.fn()
			tracker.subscribe(listener)
			await tracker.refresh()
			expect(listener).not.toHaveBeenCalled()
			expect(tracker.getState()).toBe(before)
		})
	})

	it("is written on switch and on import into a new profile", async () => {
		const { box, store } = memory()
		const { tracker } = make({ activeProfile: store, now: clock() })
		await tracker.init()
		const player1 = tracker.getState().profileId
		await tracker.createProfile("Dad")
		await tracker.switchProfile(player1)
		expect(box.value).toBe(player1)

		const { file } = buildExport(
			{ id: "x", name: "Imported", created_at: "2026-09-16T10:00:00.000Z" },
			[],
			now()
		)
		const json = JSON.stringify(file)
		await tracker.readImport({ size: json.length, text: async () => json })
		await tracker.confirmImport("new")
		const imported = tracker.getState().profiles.find((p) => p.name === "Imported")
		expect(tracker.getState().profileId).toBe(imported?.id)
		expect(box.value).toBe(imported?.id)
	})

	it("opens the first profile, as before, when storage reads nothing and writes nowhere", async () => {
		const open = shared()
		const blocked = { read: () => null, write: () => {} }
		const first = make({ openStore: open, activeProfile: blocked, now: clock() }).tracker
		await first.init()
		const player1 = first.getState().profileId
		await first.createProfile("Dad")

		const second = make({ openStore: open, activeProfile: blocked, now: clock() }).tracker
		await second.init()
		expect(second.getState().profileId).toBe(player1)
	})
})

describe("group chips (tracker refresh spec §14.1)", () => {
	const grouped: SeedItem[] = [
		// In seed order: seedBuild sorts groups and names once, and the chips keep that order.
		{ ...item("animals/b", "animals"), group: "birds" },
		{ ...item("animals/a", "animals"), group: "reptiles" },
		{ ...item("animals/r", "animals"), group: "mammals", retired: true },
		{ ...item("vehicles/d", "vehicles"), group: "boats" },
		{ ...item("vehicles/c", "vehicles"), group: "cars" },
		{ ...item("misc/e", "misc"), group: "only" },
	]

	it("offers chips per pressed category in list order, never for one group or a retired one", () => {
		expect([...chipGroups(grouped, [])]).toEqual([])
		// Pressed out of order on purpose: the chips follow the list, not the press order.
		expect([...chipGroups(grouped, ["misc", "vehicles", "animals"])]).toEqual([
			["animals", ["birds", "reptiles"]],
			["vehicles", ["boats", "cars"]],
		])
	})

	it("parseGroups keeps offered keys in list order; groupParam serializes or drops", () => {
		const chips = chipGroups(grouped, ["animals"])
		// vehicles is not pressed, mammals has only a retired item, evil is not a key at all.
		expect(
			parseGroups("?group=animals/reptiles,animals/birds,vehicles/cars,animals/mammals,evil", chips)
		).toEqual(["animals/birds", "animals/reptiles"])
		expect(parseGroups("", chips)).toEqual([])
		expect(groupParam(["animals/birds", "animals/reptiles"])).toBe("animals/birds,animals/reptiles")
		expect(groupParam([])).toBeNull()
	})

	it("round-trips through URLSearchParams, which percent-encodes the slash and comma", () => {
		const chips = chipGroups(grouped, ["animals", "vehicles"])
		const keys = ["animals/birds", "vehicles/cars"]
		const params = new URLSearchParams()
		params.set("group", groupParam(keys) ?? "")
		expect(parseGroups(`?${params.toString()}`, chips)).toEqual(keys)
	})

	it("toggleGroup presses and unpresses a chip and ignores keys no chip offers", () => {
		const { tracker } = make({ items: grouped, selected: ["animals"], several: true })
		tracker.toggleGroup("animals/reptiles")
		tracker.toggleGroup("animals/birds")
		expect(tracker.getState().groups).toEqual(["animals/birds", "animals/reptiles"])
		tracker.toggleGroup("animals/birds")
		expect(tracker.getState().groups).toEqual(["animals/reptiles"])
		const before = tracker.getState()
		for (const key of ["vehicles/cars", "misc/only", "animals/mammals", "nope"]) {
			tracker.toggleGroup(key)
		}
		expect(tracker.getState()).toBe(before)
	})

	it("drops a category's chips when it is unpressed, so pressing it again starts with none", () => {
		const { tracker } = make({
			items: grouped,
			selected: ["animals", "vehicles"],
			several: true,
		})
		tracker.toggleGroup("animals/birds")
		tracker.toggleGroup("vehicles/cars")
		tracker.selectCategories(["vehicles"])
		expect(tracker.getState().groups).toEqual(["vehicles/cars"])
		tracker.selectCategories(["animals", "vehicles"])
		expect(tracker.getState().groups).toEqual(["vehicles/cars"])
		tracker.selectCategories([])
		expect(tracker.getState().groups).toEqual([])
	})

	it("starts from the groups it is given, keeping only the ones a chip offers", () => {
		const { tracker } = make({
			items: grouped,
			selected: ["animals"],
			groups: ["vehicles/cars", "animals/birds"],
		})
		expect(tracker.getState().groups).toEqual(["animals/birds"])
	})

	it("keeps the chips across a profile switch", async () => {
		const { tracker } = make({ items: grouped, selected: ["animals"] })
		await tracker.init()
		tracker.toggleGroup("animals/birds")
		await tracker.createProfile("Dad")
		expect(tracker.getState().groups).toEqual(["animals/birds"])
	})
})

it("chipGroups gives a counts: false group its chip, and the group adds 0 to the total", () => {
	const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
	const base = { category: "animals", status: "confirmed" as const, sources: [src] }
	const items = [
		{ ...base, id: "animals/a", group: "birds", name: "A" },
		{ ...base, id: "animals/b", group: "mammals", name: "B", uncounted: true as const },
	]
	expect(chipGroups(items, ["animals"]).get("animals")).toEqual(["birds", "mammals"])
	expect(countItems(items, {}).total).toBe(1)
})

describe("edition seam (edition spec §5)", () => {
	const base = { category: "vehicles", status: "confirmed" as const, sources: [src] }
	const editionItems: SeedItem[] = [
		{ ...base, id: "vehicles/alpha", group: "cars", name: "Alpha" },
		{ ...base, id: "vehicles/beta", group: "cars", name: "Beta" },
		{
			...base,
			id: "vehicles/bonus",
			group: "extras",
			name: "Bonus",
			edition: "ultimate",
			uncounted: true,
		},
	]
	const seedGroups = [
		{ category: "vehicles", id: "cars", total: 5, sets: [] },
		{ category: "vehicles", id: "extras", total: 2, sets: [] },
	]
	const ids = () => getIds(tracker().getState().items)
	let current: ReturnType<typeof make> | undefined
	const tracker = () => {
		if (!current) throw new Error("no tracker")
		return current.tracker
	}
	const getIds = (list: { id: string }[]) => list.map((i) => i.id)
	const start = async (overrides: Partial<TrackerDeps> = {}) => {
		current = make({ items: editionItems, seedGroups, ...overrides })
		await current.tracker.init()
		return current.tracker
	}

	afterEach(() => {
		vi.restoreAllMocks()
		current = undefined
	})

	it("shows every item, Ultimate ones uncounted, while the profile has not chosen", async () => {
		const t = await start()
		expect(t.getState().edition).toBeUndefined()
		expect(ids()).toEqual(["vehicles/alpha", "vehicles/beta", "vehicles/bonus"])
		expect(countItems(t.getState().items, {}).total).toBe(2)
		expect(t.getState().seedGroups).toEqual(seedGroups)
	})

	it("Standard hides Ultimate items and saves the choice on the profile", async () => {
		const t = await start()
		await t.setEdition("standard")
		expect(ids()).toEqual(["vehicles/alpha", "vehicles/beta"])
		const profile = t.getState().profiles.find((p) => p.id === t.getState().profileId)
		expect(profile?.edition).toBe("standard")
		const reopened = await openStore(current?.factory as IDBFactory)
		expect((await reopened.getAll<{ edition?: string }>("profiles"))[0].edition).toBe("standard")
	})

	it("Ultimate counts Ultimate items and raises their group's total", async () => {
		const t = await start()
		await t.setEdition("ultimate")
		expect(countItems(t.getState().items, {}).total).toBe(3)
		expect(t.getState().seedGroups.find((g) => g.id === "extras")?.total).toBe(3)
		expect(t.getState().seedGroups.find((g) => g.id === "cars")?.total).toBe(5)
	})

	it("keeps a tick through Standard and back", async () => {
		const t = await start()
		await t.setEdition("ultimate")
		await t.tick("vehicles/bonus")
		await t.setEdition("standard")
		expect(t.getState().records["vehicles/bonus"]?.done).toBe(true)
		await t.setEdition("ultimate")
		expect(countItems(t.getState().items, t.getState().records).done).toBe(1)
	})

	it("Standard keeps Ultimate items out of What's next and finds by day (spec §11)", async () => {
		const t = await start()
		const next = () =>
			nextGroups(t.getState().items, t.getState().records, 5).flatMap((g) =>
				g.items.map((i) => i.id)
			)
		await t.setEdition("ultimate")
		expect(next()).toContain("vehicles/bonus")
		await t.setEdition("standard")
		expect(next()).not.toContain("vehicles/bonus")
		await t.setEdition("ultimate")
		await t.tick("vehicles/bonus")
		await t.setEdition("standard")
		const { items, records } = t.getState()
		const today = "2026-09-16" // now() in this file
		expect(findsByDay(items, records, today, 1)).toEqual([{ day: today, count: 0 }])
	})

	it("announces a tick over the items after the seam", async () => {
		const t = await start()
		await t.setEdition("ultimate")
		await t.tick("vehicles/alpha")
		expect(t.getState().announcement).toEqual({ category: "vehicles", done: 1, total: 3 })
		await t.setEdition("standard")
		await t.tick("vehicles/beta")
		expect(t.getState().announcement).toEqual({ category: "vehicles", done: 2, total: 2 })
	})

	it("boots a Standard profile without a pressed chip whose group is gone", async () => {
		const factory = new IDBFactory()
		const db = await openStore(factory)
		const profile = await createProfile(db, "Player 1", now(), () => "standard-player")
		await setProfileEdition(db, profile.id, "standard")
		db.close()
		const t = await start({
			openStore: () => openStore(factory),
			selected: ["vehicles"],
			groups: ["vehicles/extras"],
		})
		expect(t.getState().edition).toBe("standard")
		expect(t.getState().groups).toEqual([])
	})

	it("Standard drops a pressed chip whose group is gone", async () => {
		const t = await start({ selected: ["vehicles"], groups: ["vehicles/extras"] })
		expect(t.getState().groups).toEqual(["vehicles/extras"])
		await t.setEdition("standard")
		expect(t.getState().groups).toEqual([])
		expect(chipGroups(t.getState().items, ["vehicles"]).get("vehicles")).toBeUndefined()
	})

	it("a failed write keeps the edition as it was and reports storage", async () => {
		const t = await start()
		vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
			throw new DOMException("blocked", "UnknownError")
		})
		await t.setEdition("standard")
		expect(t.getState().error).toBe("storage")
		expect(t.getState().edition).toBeUndefined()
		expect(ids()).toContain("vehicles/bonus")
	})

	it("switching profiles applies the new profile's edition", async () => {
		const t = await start()
		await t.setEdition("standard")
		const first = t.getState().profileId
		await t.createProfile("Ultimate player")
		await t.setEdition("ultimate")
		expect(ids()).toContain("vehicles/bonus")
		expect(t.getState().seedGroups.find((g) => g.id === "extras")?.total).toBe(3)
		await t.switchProfile(first)
		expect(t.getState().edition).toBe("standard")
		expect(ids()).not.toContain("vehicles/bonus")
		expect(t.getState().seedGroups.find((g) => g.id === "extras")?.total).toBe(2)
		expect(chipGroups(t.getState().items, ["vehicles"]).get("vehicles") ?? []).not.toContain(
			"extras"
		)
	})

	it("a chunk that lands later keeps Ultimate items hidden for Standard", async () => {
		let land: (value: { ok: true; text: Record<string, { description: string }> }) => void =
			() => {}
		const loadChunk = vi.fn(
			() =>
				new Promise<{ ok: true; text: Record<string, { description: string }> }>((r) => (land = r))
		)
		const t = await start({ loadChunk })
		await t.setEdition("standard")
		land({
			ok: true,
			text: {
				"vehicles/bonus": { description: "Bonus text." },
				"vehicles/alpha": { description: "Alpha text." },
			},
		})
		await vi.waitFor(() => expect(t.getState().chunks.vehicles).toBe("ready"))
		expect(ids()).toEqual(["vehicles/alpha", "vehicles/beta"])
		expect(t.getState().items[0].description).toBe("Alpha text.")
		await t.setEdition("ultimate")
		expect(t.getState().items.find((i) => i.id === "vehicles/bonus")?.description).toBe(
			"Bonus text."
		)
	})

	it("refresh picks up an edition set in another tab", async () => {
		const t = await start()
		const other = await openStore(current?.factory as IDBFactory)
		await setProfileEdition(other, t.getState().profileId, "standard")
		await t.refresh()
		expect(t.getState().edition).toBe("standard")
		expect(ids()).not.toContain("vehicles/bonus")
	})

	it("a restored backup applies the file's edition to the shown profile", async () => {
		const t = await start()
		const name = t.getState().profiles[0].name
		const file = JSON.stringify({
			version: 3,
			exported_at: now().toISOString(),
			profiles: [{ name, edition: "standard", records: [] }],
		})
		await t.readImport({ size: file.length, text: async () => file })
		await t.confirmImport("all")
		expect(t.getState().edition).toBe("standard")
		expect(ids()).not.toContain("vehicles/bonus")
	})

	it("an edition this build does not know acts as no choice (A4)", async () => {
		const t = await start()
		await t.setEdition("standard")
		const other = await openStore(current?.factory as IDBFactory)
		const [stored] = await other.getAll<Profile>("profiles")
		await other.put("profiles", { ...stored, edition: "deluxe" })
		await t.refresh()
		expect(t.getState().edition).toBeUndefined()
		expect(ids()).toEqual(["vehicles/alpha", "vehicles/beta", "vehicles/bonus"])
		expect(countItems(t.getState().items, {}).total).toBe(2)
	})

	it("shows no card until the store is ready, so Standard never flashes Ultimate cards (A5)", async () => {
		const factory = new IDBFactory()
		const db = await openStore(factory)
		const profile = await createProfile(db, "Player 1", now(), () => "standard-player")
		await setProfileEdition(db, profile.id, "standard")
		db.close()
		let open: () => void = () => {}
		const gate = new Promise<void>((resolve) => {
			open = resolve
		})
		const loadChunk = vi.fn(async () => ({ ok: true as const, text: {} }))
		current = make({
			items: editionItems,
			seedGroups,
			loadChunk,
			openStore: async () => {
				await gate
				return openStore(factory)
			},
		})
		const booting = current.tracker.init()
		await vi.waitFor(() => expect(tracker().getState().chunks.vehicles).toBe("ready"))
		expect(tracker().getState().status).toBe("loading")
		expect(tracker().getState().revealed).toEqual([])
		// The landed chunk is held back, so the list keeps its reserve and is not settled: no
		// empty state ("No match") can show or be spoken before the store is ready.
		expect(listChunks(tracker().getState())).toMatchObject({ settled: false, reserve: true })
		open()
		await booting
		expect(tracker().getState().revealed).toEqual(["vehicles"])
		expect(listChunks(tracker().getState())).toMatchObject({ settled: true, reserve: false })
		expect(ids()).toEqual(["vehicles/alpha", "vehicles/beta"])
	})

	it("a chunk that lands while a profile is read keeps its text", async () => {
		// The records read of a profile switch is held, then released together with the chunk, which
		// lands `delay` microtasks later. From there on everything runs in microtasks, so for every
		// offset up to 12 the chunk lands at a fixed point, one of them between the profile read
		// and the state it sets.
		for (let delay = 0; delay <= 12; delay++) {
			let land = () => {}
			const loadChunk = vi.fn(
				() =>
					new Promise<ChunkOutcome>((resolve) => {
						land = () =>
							resolve({ ok: true, text: { "vehicles/alpha": { description: "Alpha text." } } })
					})
			)
			let gate: Promise<void> | undefined
			let held = false
			const factory = new IDBFactory()
			current = make({
				items: editionItems,
				seedGroups,
				loadChunk,
				openStore: async () => {
					const db = await openStore(factory)
					const getAll = (async (name: StoreName, index?: string, query?: IDBValidKey) => {
						const rows = await db.getAll(name, index, query)
						if (gate && name === "progress") {
							held = true
							await gate
						}
						return rows
					}) as Store["getAll"]
					return { ...db, getAll }
				},
			})
			const t = current.tracker
			await t.init()
			let open = () => {}
			gate = new Promise<void>((resolve) => {
				open = resolve
			})
			const creating = t.createProfile("Dad")
			await vi.waitFor(() => expect(held).toBe(true))
			// The profiles read beside it lands too, so only microtasks are left.
			await new Promise((resolve) => setTimeout(resolve, 20))
			open()
			void (async () => {
				for (let i = 0; i < delay; i++) await Promise.resolve()
				land()
			})()
			await creating
			await vi.waitFor(() => expect(t.getState().chunks.vehicles).toBe("ready"))
			expect(t.getState().items[0].description, `delay ${delay}`).toBe("Alpha text.")
		}
	})
})

describe("spoiler seam (spoiler switch spec §4)", () => {
	const base = { status: "confirmed" as const, sources: [src] }
	const spoilerItems: SeedItem[] = [
		{
			...base,
			id: "contacts/story-contact-0",
			category: "contacts",
			group: "contacts",
			name: "Known",
		},
		{
			...base,
			id: "contacts/story-contact-1",
			category: "contacts",
			group: "contacts",
			name: "Secret one",
			spoiler: "story",
		},
		{
			...base,
			id: "contacts/story-contact-2",
			category: "contacts",
			group: "contacts",
			name: "Secret two",
			spoiler: "story",
		},
		{
			...base,
			id: "story/story-beat-1",
			category: "story",
			group: "chapter-1",
			name: "Beat",
			spoiler: "story",
		},
		{
			...base,
			id: "story/story-beat-2",
			category: "story",
			group: "chapter-2",
			name: "Beat two",
			spoiler: "story",
		},
		{ ...base, id: "vehicles/alpha", category: "vehicles", group: "cars", name: "Alpha" },
	]
	const story = ["story/story-beat-1", "story/story-beat-2"]
	const hidden = (t: Tracker) =>
		t
			.getState()
			.items.filter((i) => i.spoilerHidden)
			.map((i) => i.id)
	const start = async (
		store: SpoilerStore = memorySpoilers(),
		overrides: Partial<TrackerDeps> = {}
	) => {
		const { tracker } = make({ items: spoilerItems, spoilers: store, ...overrides })
		await tracker.init()
		return tracker
	}

	it("hides every spoiler item at boot and keeps the counts", async () => {
		const t = await start()
		expect(hidden(t)).toEqual(["contacts/story-contact-1", "contacts/story-contact-2", ...story])
		expect(countItems(t.getState().items, {}).total).toBe(6)
		expect(perCategory(shown(t.getState().items), {}).map((c) => c.total)).toEqual([3, 2, 1])
	})

	it("marks spoiler items in the very first state, before boot", () => {
		const { tracker } = make({ items: spoilerItems, spoilers: memorySpoilers() })
		expect(
			tracker
				.getState()
				.items.filter((i) => i.spoilerHidden)
				.map((i) => i.id)
		).toEqual(["contacts/story-contact-1", "contacts/story-contact-2", ...story])
	})

	it("hides nothing when the stored setting is show", async () => {
		const t = await start(memorySpoilers({ mode: "show", lists: [] }))
		expect(hidden(t)).toEqual([])
	})

	it("Show opens one list, saves it and leaves the others hidden", async () => {
		const store = memorySpoilers()
		const open = vi.spyOn(store, "open")
		const t = await start(store)
		expect(t.showSpoilers(["contacts/contacts"])).toEqual({ saved: true })
		expect(open).toHaveBeenCalledWith(["contacts/contacts"])
		expect(hidden(t)).toEqual(story)
		expect(t.getState().spoilers).toEqual({ mode: "hide", lists: ["contacts/contacts"] })
	})

	it("drops an unknown list on read and on Show", async () => {
		const store = memorySpoilers({ mode: "hide", lists: ["vehicles/cars", "contacts/contacts"] })
		const open = vi.spyOn(store, "open")
		const t = await start(store)
		expect(t.getState().spoilers.lists).toEqual(["contacts/contacts"])
		t.showSpoilers(["nope/nothing"])
		expect(open).toHaveBeenCalledWith([])
	})

	it("still reveals for this page when the write fails", async () => {
		const store: SpoilerStore = { read: () => ({ mode: "hide", lists: [] }), open: () => false }
		const t = await start(store)
		expect(t.showSpoilers(["contacts/contacts"])).toEqual({ saved: false })
		expect(hidden(t)).toEqual(story)
	})

	it("an unsaved Show survives a refresh (A5)", async () => {
		const store: SpoilerStore = { read: () => ({ mode: "hide", lists: [] }), open: () => false }
		const t = await start(store)
		t.showSpoilers(["contacts/contacts"])
		await t.refresh()
		expect(hidden(t)).toEqual(story)
		expect(t.getState().spoilers.lists).toEqual(["contacts/contacts"])
	})

	it("refresh picks up a switch flipped in another tab", async () => {
		let setting: SpoilerSetting = { mode: "hide", lists: [] }
		const t = await start({ read: () => setting, open: () => true })
		setting = { mode: "show", lists: [] }
		await t.refresh()
		expect(hidden(t)).toEqual([])
		setting = { mode: "hide", lists: [] }
		await t.refresh()
		expect(hidden(t)).toHaveLength(4)
	})

	it("a pressed chip survives when its group's items all hide", async () => {
		// Story has two groups, so chipGroups gives it a chip row.
		let setting: SpoilerSetting = { mode: "show", lists: [] }
		const t = await start(
			{ read: () => setting, open: () => true },
			{ selected: ["story"], groups: ["story/chapter-1"] }
		)
		expect(t.getState().groups).toEqual(["story/chapter-1"])
		setting = { mode: "hide", lists: [] }
		await t.refresh()
		expect(hidden(t)).toEqual(expect.arrayContaining(story))
		expect(t.getState().groups).toEqual(["story/chapter-1"])
	})

	it("a Standard profile never sees an Ultimate spoiler item, hidden or not", async () => {
		const ultimate: SeedItem = {
			...base,
			id: "contacts/story-contact-7",
			category: "contacts",
			group: "contacts",
			name: "Ultimate secret",
			spoiler: "story",
			edition: "ultimate",
			uncounted: true,
		}
		const t = await start(memorySpoilers(), { items: [...spoilerItems, ultimate] })
		await t.setEdition("standard")
		expect(t.getState().items.some((i) => i.id === ultimate.id)).toBe(false)
		t.showSpoilers(["contacts/contacts"])
		expect(t.getState().items.some((i) => i.id === ultimate.id)).toBe(false)
	})
})

// Cars lists its items out of set order on purpose (as Guns does in the seed): rows follow the
// headers. Vans has only a retired item. Collections has one group, so it never gets group chips.
const typedItem = (id: string, group: string, set?: string): SeedItem => ({
	...item(`vehicles/${id}`, "vehicles"),
	group,
	...(set ? { set } : {}),
})
const typed: SeedItem[] = [
	typedItem("comet", "cars", "coupes"),
	typedItem("dominator", "cars", "muscle"),
	typedItem("zion", "cars", "coupes"),
	{ ...typedItem("old", "cars", "vans"), retired: true },
	typedItem("ambulance", "service", "emergency"),
	typedItem("taxi", "service", "transport"),
	typedItem("hauler", "trucks", "rigs"),
	typedItem("faggio", "bikes"),
	{ ...item("collections/a", "collections"), group: "cards", set: "flamingos" },
	{ ...item("collections/b", "collections"), group: "cards", set: "gators" },
	{ ...item("collections/c", "collections"), group: "cards" },
]
const headers = [
	{ category: "vehicles", id: "cars", sets: [{ id: "muscle" }, { id: "coupes" }, { id: "vans" }] },
	{ category: "vehicles", id: "service", sets: [{ id: "emergency" }, { id: "transport" }] },
	{ category: "vehicles", id: "trucks", sets: [{ id: "rigs" }] },
	{ category: "vehicles", id: "bikes", sets: [] },
	{ category: "collections", id: "cards", sets: [{ id: "flamingos" }, { id: "gators" }] },
]

describe("type chips (filters spec §3, §4)", () => {
	const rowsOf = (selected: string[], groups: string[]) =>
		[...chipSets(typed, headers, selected, groups)].map(([key, row]) => [key, row.sets])

	it("offers a row under each pressed group with two sets or more, in the headers' set order", () => {
		expect(rowsOf([], [])).toEqual([])
		// No group pressed in a category with group chips: no row.
		expect(rowsOf(["vehicles"], [])).toEqual([])
		// Retired Vans drops out; Trucks has one set, so one chip would filter nothing.
		expect(rowsOf(["vehicles"], ["vehicles/cars", "vehicles/service", "vehicles/trucks"])).toEqual([
			["vehicles/cars", ["muscle", "coupes"]],
			["vehicles/service", ["emergency", "transport"]],
		])
	})

	it("offers a lone group's row as soon as its category is pressed", () => {
		expect(rowsOf(["collections"], [])).toEqual([["collections/cards", ["flamingos", "gators"]]])
	})

	it("ignores a pressed group whose category is not pressed", () => {
		expect(rowsOf(["collections"], ["vehicles/cars"])).toEqual([
			["collections/cards", ["flamingos", "gators"]],
		])
	})

	it("parseSets keeps offered keys in list order and drops the rest", () => {
		const rows = chipSets(typed, headers, ["vehicles"], ["vehicles/cars", "vehicles/service"])
		expect(
			parseSets(
				"?set=vehicles/service/transport,vehicles/cars/coupes,vehicles/cars/vans,vehicles/bikes/x,evil",
				rows
			)
		).toEqual(["vehicles/cars/coupes", "vehicles/service/transport"])
		expect(parseSets("", rows)).toEqual([])
		expect(setParam(["vehicles/cars/coupes"])).toBe("vehicles/cars/coupes")
		expect(setParam([])).toBeNull()
	})

	it("drops a type whose group the link does not press (Review Focus 2)", () => {
		const search = "?show=vehicles&set=vehicles/cars/coupes"
		const selected = parseShow(search, ["vehicles", "collections"])
		const groups = parseGroups(search, chipGroups(typed, selected))
		expect(parseSets(search, chipSets(typed, headers, selected, groups))).toEqual([])
	})

	it("round-trips show, group and set through viewParams in any param order", () => {
		const search = "?set=vehicles/cars/coupes&group=vehicles/cars,vehicles/service&show=vehicles"
		const selected = parseShow(search, ["vehicles", "collections"])
		const groups = parseGroups(search, chipGroups(typed, selected))
		const sets = parseSets(search, chipSets(typed, headers, selected, groups))
		expect([selected, groups, sets]).toEqual([
			["vehicles"],
			["vehicles/cars", "vehicles/service"],
			["vehicles/cars/coupes"],
		])
		const again = `?${viewParams(selected, groups, sets)}`
		expect(parseSets(again, chipSets(typed, headers, selected, groups))).toEqual(sets)
		expect(viewParams([], [], [])).toBeNull()
	})
})

describe("tap rule (filters spec §2)", () => {
	const row = ["a", "b", "c"]

	it("shows only the tapped key, and a tap on the one shown alone goes back a level", () => {
		expect(tapKey([], "b", row, false)).toEqual(["b"])
		expect(tapKey(["b"], "c", row, false)).toEqual(["c"])
		expect(tapKey(["c"], "c", row, false)).toEqual([])
		// Two shown after Select several was turned off: a plain tap shows one of them.
		expect(tapKey(["a", "c"], "a", row, false)).toEqual(["a"])
	})

	it("toggles in Select several and keeps the row's order", () => {
		expect(tapKey(["c"], "a", row, true)).toEqual(["a", "c"])
		expect(tapKey(["a", "c"], "c", row, true)).toEqual(["a"])
	})

	it("leaves keys outside the tapped row alone", () => {
		expect(tapKey(["x/1", "y/1"], "y/2", ["y/1", "y/2"], false)).toEqual(["x/1", "y/2"])
	})

	it("speaks a tap that unpresses another key, All or goes back, never a plain add", () => {
		expect(tapSpoken([], ["vehicles"], "vehicles", true)).toBe(true)
		expect(tapSpoken([], ["v/cars"], "v/cars")).toBe(false)
		expect(tapSpoken(["v/cars"], ["v/service"], "v/service")).toBe(true)
		expect(tapSpoken(["v/cars"], [], "v/cars")).toBe(true)
		expect(tapSpoken(["v/cars"], ["v/cars", "v/service"], "v/service")).toBe(false)
	})

	it("namesSeveral: two tiles, or two chips or types in one row", () => {
		expect(namesSeveral(["vehicles"], [], [])).toBe(false)
		expect(namesSeveral(["vehicles", "weapons"], [], [])).toBe(true)
		expect(namesSeveral(["vehicles"], ["vehicles/cars", "vehicles/service"], [])).toBe(true)
		expect(namesSeveral(["vehicles"], ["vehicles/cars"], ["vehicles/cars/coupes"])).toBe(false)
		expect(
			namesSeveral(
				["vehicles"],
				["vehicles/cars"],
				["vehicles/cars/coupes", "vehicles/cars/muscle"]
			)
		).toBe(true)
		expect(namesSeveral([], ["a/b", "c/d"], ["a/b/x", "c/d/y"])).toBe(false)
	})
})

describe("pick actions (filters spec §2)", () => {
	const start = (overrides: Partial<TrackerDeps> = {}) =>
		make({ items: typed, seedGroups: headers, ...overrides }).tracker
	const view = (t: ReturnType<typeof start>) => {
		const { selected, groups, sets, several } = t.getState()
		return { selected, groups, sets, several }
	}

	it("starts in normal mode unless told otherwise", () => {
		expect(start().getState().several).toBe(false)
		expect(start({ several: true }).getState().several).toBe(true)
	})

	it("a tile tap shows only that category; a tap on the shown one goes back to All", () => {
		const t = start()
		t.pickCategory("vehicles")
		expect(t.getState().selected).toEqual(["vehicles"])
		t.pickCategory("collections")
		expect(t.getState().selected).toEqual(["collections"])
		t.pickCategory("collections")
		expect(t.getState().selected).toEqual([])
		const before = t.getState()
		t.pickCategory("nope")
		expect(t.getState()).toBe(before)
	})

	it("Select several toggles tiles, and turning it off keeps what is shown", () => {
		const t = start({ several: true })
		t.pickCategory("collections")
		t.pickCategory("vehicles")
		expect(t.getState().selected).toEqual(["vehicles", "collections"])
		t.setSeveral(false)
		expect(view(t)).toMatchObject({ selected: ["vehicles", "collections"], several: false })
		t.pickCategory("collections")
		expect(t.getState().selected).toEqual(["collections"])
	})

	it("a group tap shows one group and drops the old group's types", () => {
		const t = start({ selected: ["vehicles"] })
		t.toggleGroup("vehicles/cars")
		t.toggleSet("vehicles/cars/coupes")
		expect(view(t)).toMatchObject({ groups: ["vehicles/cars"], sets: ["vehicles/cars/coupes"] })
		t.toggleGroup("vehicles/service")
		expect(view(t)).toMatchObject({ groups: ["vehicles/service"], sets: [] })
		t.toggleGroup("vehicles/service")
		expect(view(t)).toMatchObject({ groups: [], sets: [] })
	})

	it("a type tap shows one type, and a tap on it goes back to the whole group", () => {
		const t = start({ selected: ["vehicles"], groups: ["vehicles/cars"] })
		t.toggleSet("vehicles/cars/coupes")
		t.toggleSet("vehicles/cars/muscle")
		expect(t.getState().sets).toEqual(["vehicles/cars/muscle"])
		t.toggleSet("vehicles/cars/muscle")
		expect(t.getState().sets).toEqual([])
		const before = t.getState()
		for (const key of ["vehicles/cars/vans", "vehicles/service/taxi", "nope"]) t.toggleSet(key)
		expect(t.getState()).toBe(before)
	})

	it("a lone group's types work with only the category pressed", () => {
		const t = start({ selected: ["collections"] })
		t.toggleSet("collections/cards/gators")
		expect(t.getState().sets).toEqual(["collections/cards/gators"])
	})

	it("in Select several, unpressing a group drops only its own types", () => {
		const t = start({ selected: ["vehicles"], several: true })
		t.toggleGroup("vehicles/cars")
		t.toggleGroup("vehicles/service")
		t.toggleSet("vehicles/service/transport")
		t.toggleSet("vehicles/cars/coupes")
		expect(t.getState().sets).toEqual(["vehicles/cars/coupes", "vehicles/service/transport"])
		t.toggleGroup("vehicles/cars")
		expect(view(t)).toMatchObject({
			groups: ["vehicles/service"],
			sets: ["vehicles/service/transport"],
		})
	})

	it("changing the category clears its groups and types", () => {
		const t = start({ selected: ["vehicles"] })
		t.toggleGroup("vehicles/cars")
		t.toggleSet("vehicles/cars/coupes")
		t.pickCategory("collections")
		expect(view(t)).toMatchObject({ selected: ["collections"], groups: [], sets: [] })
		t.pickCategory("vehicles")
		expect(view(t)).toMatchObject({ groups: [], sets: [] })
	})

	it("a plain chip tap after Select several leaves the other category's chips (Review Focus 4)", () => {
		const t = start({ several: true })
		t.pickCategory("vehicles")
		t.pickCategory("collections")
		t.toggleGroup("vehicles/cars")
		t.toggleSet("collections/cards/gators")
		t.setSeveral(false)
		t.toggleGroup("vehicles/service")
		expect(view(t)).toMatchObject({
			selected: ["vehicles", "collections"],
			groups: ["vehicles/service"],
			sets: ["collections/cards/gators"],
		})
	})

	it("starts from the types it is given, keeping only the ones a row offers", () => {
		const t = start({
			selected: ["vehicles"],
			groups: ["vehicles/cars"],
			sets: ["vehicles/service/transport", "vehicles/cars/coupes"],
		})
		expect(t.getState().sets).toEqual(["vehicles/cars/coupes"])
	})

	it("keeps the types across a profile switch (Review Focus 5)", async () => {
		const t = start({ selected: ["vehicles"], groups: ["vehicles/cars"] })
		await t.init()
		t.toggleSet("vehicles/cars/coupes")
		await t.createProfile("Dad")
		expect(t.getState().sets).toEqual(["vehicles/cars/coupes"])
	})

	it("drops a type whose items the new edition hides", async () => {
		const bonus = { ...typedItem("bonus", "cars", "bonus"), edition: "ultimate" as const }
		const t = start({
			items: [...typed, bonus],
			seedGroups: [
				{ ...headers[0], sets: [...headers[0].sets, { id: "bonus" }] },
				...headers.slice(1),
			],
			selected: ["vehicles"],
			groups: ["vehicles/cars"],
			sets: ["vehicles/cars/bonus"],
		})
		await t.init()
		expect(t.getState().sets).toEqual(["vehicles/cars/bonus"])
		await t.setEdition("standard")
		expect(t.getState().sets).toEqual([])
	})
})
