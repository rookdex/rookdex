import { afterEach, describe, expect, it, vi } from "vitest"
import {
	ACTIVE_PROFILE_KEY,
	activeProfileStorage,
	BACKUP_KEY,
	BACKUP_REMINDER_TICKS,
	backupDue,
	backupStart,
	clearFlag,
	countBackupTick,
	HIDE_FOUND_KEY,
	openSpoilerLists,
	readBackupLog,
	readFlag,
	readSpoilerSetting,
	recordBackup,
	SPOILER_LISTS_KEY,
	SPOILERS_KEY,
	setBackupTicks,
	snoozeBackupReminder,
	spoilerStorage,
	writeFlag,
	writeSpoilerMode,
} from "./seenFlag"

afterEach(() => {
	vi.unstubAllGlobals()
})

function memoryStorage() {
	const map = new Map<string, string>()
	vi.stubGlobal("localStorage", {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => map.set(key, value),
		removeItem: (key: string) => map.delete(key),
	})
	return map
}

describe("spoiler setting (spoiler switch spec §2)", () => {
	it("names the two keys", () => {
		expect(SPOILERS_KEY).toBe("rookdex.spoilers")
		expect(SPOILER_LISTS_KEY).toBe("rookdex.spoiler-lists")
	})
	it("hides with nothing stored, an unknown value or broken lists", () => {
		const map = memoryStorage()
		expect(readSpoilerSetting()).toEqual({ mode: "hide", lists: [] })
		map.set(SPOILERS_KEY, "yes")
		map.set(SPOILER_LISTS_KEY, "{")
		expect(readSpoilerSetting()).toEqual({ mode: "hide", lists: [] })
	})
	it("reads show and the opened lists", () => {
		const map = memoryStorage()
		map.set(SPOILERS_KEY, "show")
		map.set(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		expect(readSpoilerSetting()).toEqual({ mode: "show", lists: ["contacts/contacts"] })
	})
	it("keeps a list another tab opened when this one opens another", () => {
		const map = memoryStorage()
		map.set(SPOILER_LISTS_KEY, '["story/chapter-1"]')
		expect(openSpoilerLists(["contacts/contacts"])).toEqual({
			lists: ["story/chapter-1", "contacts/contacts"],
			saved: true,
		})
		expect(JSON.parse(map.get(SPOILER_LISTS_KEY) ?? "")).toEqual([
			"story/chapter-1",
			"contacts/contacts",
		])
	})
	it("clears the opened lists when the switch turns on", () => {
		const map = memoryStorage()
		map.set(SPOILERS_KEY, "show")
		map.set(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		expect(writeSpoilerMode("hide")).toBe(true)
		expect(map.has(SPOILERS_KEY)).toBe(false)
		expect(map.has(SPOILER_LISTS_KEY)).toBe(false)
		expect(writeSpoilerMode("show")).toBe(true)
		expect(map.get(SPOILERS_KEY)).toBe("show")
	})
	it("never throws when storage is blocked, and says the write failed", () => {
		const blocked = () => {
			throw new Error("SecurityError")
		}
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked })
		expect(readSpoilerSetting()).toEqual({ mode: "hide", lists: [] })
		expect(openSpoilerLists(["contacts/contacts"])).toEqual({
			lists: ["contacts/contacts"],
			saved: false,
		})
		expect(writeSpoilerMode("show")).toBe(false)
		expect(writeSpoilerMode("hide")).toBe(false)
		expect(spoilerStorage.open(["contacts/contacts"])).toBe(false)
	})
})

describe("backup log (last backup date and ticks since)", () => {
	const at = new Date("2026-11-12T12:20:00.000Z")

	it("starts with no backup and no ticks", () => {
		memoryStorage()
		expect(readBackupLog()).toEqual({ at: null, ticks: 0 })
	})

	it("counts ticks, and a backup stamps the date and starts the count again", () => {
		const map = memoryStorage()
		countBackupTick(1)
		countBackupTick(1)
		expect(readBackupLog()).toEqual({ at: null, ticks: 2 })
		recordBackup(at)
		expect(readBackupLog()).toEqual({ at: at.toISOString(), ticks: 0 })
		expect(JSON.parse(map.get(BACKUP_KEY) ?? "")).toEqual({ at: at.toISOString(), ticks: 0 })
		expect(BACKUP_KEY).toBe("rookdex.backup")
	})

	it("an untick takes one off, never below 0", () => {
		memoryStorage()
		countBackupTick(1)
		countBackupTick(1)
		countBackupTick(-1)
		expect(readBackupLog().ticks).toBe(1)
		countBackupTick(-1)
		countBackupTick(-1)
		expect(readBackupLog().ticks).toBe(0)
	})

	it("an untick of a tick the last backup holds leaves the count alone", () => {
		memoryStorage()
		recordBackup(at)
		countBackupTick(1)
		countBackupTick(-1, "2026-11-10T09:00:00.000Z")
		expect(readBackupLog().ticks).toBe(1)
		countBackupTick(-1, "2026-11-12T13:00:00.000Z")
		expect(readBackupLog().ticks).toBe(0)
	})

	it("an untick of a tick counted before Not now leaves the new count alone", () => {
		memoryStorage()
		recordBackup(at)
		countBackupTick(1)
		snoozeBackupReminder(new Date("2026-11-13T10:00:00.000Z"))
		countBackupTick(1)
		countBackupTick(-1, "2026-11-12T13:00:00.000Z")
		expect(readBackupLog()).toEqual({
			at: at.toISOString(),
			ticks: 1,
			since: "2026-11-13T10:00:00.000Z",
		})
		countBackupTick(-1, "2026-11-13T11:00:00.000Z")
		expect(readBackupLog().ticks).toBe(0)
	})

	it("takes a recount from the store, up or down, and keeps the dates", () => {
		const map = memoryStorage()
		recordBackup(at)
		for (let i = 0; i < 30; i++) countBackupTick(1)
		expect(setBackupTicks(3)).toEqual({ at: at.toISOString(), ticks: 3 })
		expect(JSON.parse(map.get(BACKUP_KEY) ?? "").ticks).toBe(3)
		expect(setBackupTicks(50).ticks).toBe(50)
		expect(setBackupTicks(-1).ticks).toBe(0)
	})

	it("starts counting at Not now, else at the last backup, else never", () => {
		expect(backupStart({ at: null, ticks: 0 })).toBeNull()
		expect(backupStart({ at: at.toISOString(), ticks: 0 })).toBe(at.toISOString())
		expect(backupStart({ at: at.toISOString(), ticks: 0, since: "2026-11-13T10:00:00.000Z" })).toBe(
			"2026-11-13T10:00:00.000Z"
		)
	})

	it("snoozing starts the count again and keeps the date", () => {
		memoryStorage()
		recordBackup(at)
		countBackupTick(1)
		snoozeBackupReminder(new Date("2026-11-13T10:00:00.000Z"))
		expect(readBackupLog()).toEqual({
			at: at.toISOString(),
			ticks: 0,
			since: "2026-11-13T10:00:00.000Z",
		})
	})

	it.each(["not json", "[]", '{"at":5,"ticks":-1}', '{"at":"yesterday","ticks":1.5}'])(
		"reads garbage %s as nothing",
		(raw) => {
			const map = memoryStorage()
			map.set(BACKUP_KEY, raw)
			expect(readBackupLog()).toEqual({ at: null, ticks: 0 })
		}
	)

	it("is due at the reminder threshold, not before", () => {
		expect(backupDue({ at: null, ticks: BACKUP_REMINDER_TICKS - 1 })).toBe(false)
		expect(backupDue({ at: null, ticks: BACKUP_REMINDER_TICKS })).toBe(true)
	})

	it("never throws when storage is blocked", () => {
		vi.stubGlobal("localStorage", {
			getItem: () => {
				throw new Error("blocked")
			},
			setItem: () => {
				throw new Error("blocked")
			},
		})
		expect(readBackupLog()).toEqual({ at: null, ticks: 0 })
		expect(() => countBackupTick(1)).not.toThrow()
		expect(() => setBackupTicks(0)).not.toThrow()
		expect(() => recordBackup(at)).not.toThrow()
		expect(() => snoozeBackupReminder()).not.toThrow()
	})
})

describe("activeProfileStorage (dashboard spec §5)", () => {
	it("reads and writes one key", () => {
		const map = new Map<string, string>()
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => map.get(key) ?? null,
			setItem: (key: string, value: string) => map.set(key, value),
		})
		expect(ACTIVE_PROFILE_KEY).toBe("rookdex.active-profile")
		expect(activeProfileStorage.read()).toBeNull()
		activeProfileStorage.write("p1")
		expect(map.get(ACTIVE_PROFILE_KEY)).toBe("p1")
		expect(activeProfileStorage.read()).toBe("p1")
	})

	it("reads null and writes nothing when storage is blocked", () => {
		const blocked = () => {
			throw new Error("SecurityError")
		}
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked })
		expect(activeProfileStorage.read()).toBeNull()
		expect(() => activeProfileStorage.write("p1")).not.toThrow()
	})
})

describe("Hide found flag (tracker search spec §3.3)", () => {
	it("writes, reads and clears one key", () => {
		const map = new Map<string, string>()
		vi.stubGlobal("localStorage", {
			getItem: (key: string) => map.get(key) ?? null,
			setItem: (key: string, value: string) => map.set(key, value),
			removeItem: (key: string) => map.delete(key),
		})
		expect(HIDE_FOUND_KEY).toBe("rookdex.hide-found")
		expect(readFlag(HIDE_FOUND_KEY)).toBe(false)
		writeFlag(HIDE_FOUND_KEY)
		expect(map.get(HIDE_FOUND_KEY)).toBe("1")
		expect(readFlag(HIDE_FOUND_KEY)).toBe(true)
		clearFlag(HIDE_FOUND_KEY)
		expect(map.has(HIDE_FOUND_KEY)).toBe(false)
	})

	it("never throws when storage is blocked", () => {
		const blocked = () => {
			throw new Error("SecurityError")
		}
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked })
		expect(readFlag(HIDE_FOUND_KEY)).toBe(false)
		expect(() => clearFlag(HIDE_FOUND_KEY)).not.toThrow()
	})
})
