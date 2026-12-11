// The keys Rookdex keeps in localStorage. Here, not in the islands, so the Settings page's
// delete script can name them without pulling React into its bundle.
import { parseSavedView, type SavedView } from "../model/savedView"
import {
	parseLists,
	parseMode,
	type SpoilerMode,
	type SpoilerSetting,
	type SpoilerStore,
} from "../model/spoilerSetting"
import type { ActiveProfileStore } from "../model/tracker"

export const INSTALL_SEEN_KEY = "rookdex.install-prompt-seen"
export const HINT_SEEN_KEY = "rookdex.persist-hint-seen"
/** "Hide found" on the tracker (tracker search spec §3.3). "1" while on, absent while off. */
export const HIDE_FOUND_KEY = "rookdex.hide-found"
/** The profile the hub and the tracker open (dashboard spec §5). Holds a random id, nothing else. */
export const ACTIVE_PROFILE_KEY = "rookdex.active-profile"
/**
 * The tracker's pressed tiles and chips, search text and scroll position (a `SavedView`), in
 * sessionStorage rather than localStorage: they last while the app is open, so leaving for the Dex
 * and coming back keeps them, and a fresh launch opens on All with an empty search.
 */
export const TRACKER_VIEW_KEY = "rookdex.tracker-view"

/** One-shot "already shown" flags in localStorage, tolerant of private mode and blocked storage. */
export function readFlag(key: string): boolean {
	try {
		return localStorage.getItem(key) === "1"
	} catch {
		return false
	}
}

export function writeFlag(key: string): void {
	try {
		localStorage.setItem(key, "1")
	} catch {
		// Blocked storage: the prompt or hint simply shows again next visit.
	}
}

export function clearFlag(key: string): void {
	try {
		localStorage.removeItem(key)
	} catch {
		// Blocked storage holds no flag to clear.
	}
}

/** The remembered profile id. Never throws: blocked storage reads as null and writes nowhere. */
export const activeProfileStorage: ActiveProfileStore = {
	read() {
		try {
			return localStorage.getItem(ACTIVE_PROFILE_KEY)
		} catch {
			return null
		}
	},
	write(id) {
		try {
			localStorage.setItem(ACTIVE_PROFILE_KEY, id)
		} catch {
			// Blocked storage: the first active profile opens next time, as before.
		}
	},
}

/** The saved tracker view, or null. Blocked storage reads as null, so the tracker opens on All. */
export function readTrackerView(): SavedView | null {
	try {
		return parseSavedView(sessionStorage.getItem(TRACKER_VIEW_KEY))
	} catch {
		return null
	}
}

/** Saves the tracker view; null forgets it. Blocked storage saves nothing, as before. */
export function writeTrackerView(view: SavedView | null): void {
	try {
		if (view) sessionStorage.setItem(TRACKER_VIEW_KEY, JSON.stringify(view))
		else sessionStorage.removeItem(TRACKER_VIEW_KEY)
	} catch {
		// Blocked storage: the tracker opens on All next time.
	}
}

/** When the last export or backup ran, and how many ticks were saved since. Nothing else. */
export const BACKUP_KEY = "rookdex.backup"

/**
 * The backup reminder shows after this many new ticks. 25 is roughly one evening's finds on
 * launch night: enough that losing them would hurt, few enough to still remember. A lower number
 * would nag through every session; the list has about 200 items.
 */
export const BACKUP_REMINDER_TICKS = 25

export interface BackupLog {
	/** ISO time of the last successful export or backup, or null when there has been none. */
	at: string | null
	ticks: number
	/** ISO time Not now last started the count again, when later than `at`. Absent otherwise. */
	since?: string
}

/** Never throws. Blocked storage and garbage read as no backup and no ticks. */
export function readBackupLog(): BackupLog {
	let raw: string | null
	try {
		raw = localStorage.getItem(BACKUP_KEY)
	} catch {
		raw = null
	}
	let data: unknown
	try {
		data = JSON.parse(raw ?? "{}")
	} catch {
		data = {}
	}
	const { at, ticks, since } = (typeof data === "object" && data !== null ? data : {}) as Record<
		string,
		unknown
	>
	const time = (value: unknown) =>
		typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null
	const log: BackupLog = {
		at: time(at),
		ticks: Number.isInteger(ticks) && (ticks as number) >= 0 ? (ticks as number) : 0,
	}
	const started = time(since)
	if (started) log.since = started
	return log
}

function writeBackupLog(log: BackupLog): void {
	try {
		localStorage.setItem(BACKUP_KEY, JSON.stringify(log))
	} catch {
		// Blocked storage: no date to show and no reminder, which is the safe side.
	}
}

/** When the count last started again: Not now, else the last backup, else never (null). */
export function backupStart(log: BackupLog): string | null {
	return log.since ?? log.at
}

/**
 * The count is the number of done items changed after backupStart: the ticks no backup holds.
 * This keeps it up to date between recounts. +1 when an item became done. -1 when it stopped
 * being done, but only when its tick (`tickedAt`) came after the start: unticking an item the
 * last backup holds, or one counted before Not now, must not cancel a new tick. Never below 0.
 */
export function countBackupTick(delta: 1 | -1, tickedAt?: string): void {
	const log = readBackupLog()
	const start = backupStart(log)
	if (delta < 0 && start && tickedAt && Date.parse(tickedAt) <= Date.parse(start)) return
	writeBackupLog({ ...log, ticks: Math.max(0, log.ticks + delta) })
}

/**
 * Sets the count to a recount from the store, the number countBackupTick keeps up to date. The
 * recount also sees what ticks cannot: an import adds records no backup holds, and a purge or a
 * cleared database takes some away. Returns the log.
 */
export function setBackupTicks(held: number): BackupLog {
	const log = { ...readBackupLog(), ticks: Math.max(0, held) }
	writeBackupLog(log)
	return log
}

/** A saved file that holds every active profile: stamps the date and starts the tick count again. */
export function recordBackup(now: Date): void {
	writeBackupLog({ at: now.toISOString(), ticks: 0 })
}

/** "Not now" on the reminder: it comes back after another BACKUP_REMINDER_TICKS ticks. */
export function snoozeBackupReminder(now = new Date()): void {
	writeBackupLog({ ...readBackupLog(), ticks: 0, since: now.toISOString() })
}

export function backupDue(log: BackupLog): boolean {
	return log.ticks >= BACKUP_REMINDER_TICKS
}

/** The before-launch list's ticks (desktop dashboard spec §5). Up to five fixed ids, nothing else. */
export const CHECKLIST_KEY = "rookdex.prelaunch-checklist"
export const CHECKLIST_IDS = ["edition", "preload", "space", "first-hour", "install"] as const
export type ChecklistId = (typeof CHECKLIST_IDS)[number]

/** The stored ids in list order, or null when storage is blocked. Garbage reads as empty. */
export function readChecklist(): ChecklistId[] | null {
	let raw: string | null
	try {
		raw = localStorage.getItem(CHECKLIST_KEY)
	} catch {
		return null
	}
	try {
		const parsed: unknown = JSON.parse(raw ?? "[]")
		if (!Array.isArray(parsed)) return []
		return CHECKLIST_IDS.filter((id) => parsed.includes(id))
	} catch {
		return []
	}
}

/**
 * Ticks or unticks one id. Reads storage again first, so a tick made in another open tab is kept.
 * Blocked storage falls back to `current`, so ticks last until the page closes, and `saved` comes
 * back false so the island can say so. Never throws.
 */
export function writeChecklistItem(
	id: ChecklistId,
	ticked: boolean,
	current: ChecklistId[]
): { list: ChecklistId[]; saved: boolean } {
	const base = readChecklist() ?? current
	const list = CHECKLIST_IDS.filter((known) => (known === id ? ticked : base.includes(known)))
	try {
		localStorage.setItem(CHECKLIST_KEY, JSON.stringify(list))
		return { list, saved: true }
	} catch {
		return { list, saved: false }
	}
}

/** Spoiler switch spec §2: "show" while Hide spoilers is off; absent or anything else hides. */
export const SPOILERS_KEY = "rookdex.spoilers"
/** The lists the player opened while Hide spoilers is on: a JSON array of `groupKey`s. */
export const SPOILER_LISTS_KEY = "rookdex.spoiler-lists"

/** Never throws. A blocked mode read hides everything; broken lists open nothing. */
export function readSpoilerSetting(): SpoilerSetting {
	let mode: SpoilerMode
	try {
		mode = parseMode(localStorage.getItem(SPOILERS_KEY))
	} catch {
		return { mode: "hide", lists: [] }
	}
	let lists: string[] = []
	try {
		lists = parseLists(localStorage.getItem(SPOILER_LISTS_KEY))
	} catch {
		// Blocked between the two reads: no list opens.
	}
	return { mode, lists }
}

/** Reads storage again before writing, as writeChecklistItem does, so a list another tab opened stays. */
export function openSpoilerLists(keys: readonly string[]): { lists: string[]; saved: boolean } {
	const lists = [...new Set([...readSpoilerSetting().lists, ...keys])]
	try {
		localStorage.setItem(SPOILER_LISTS_KEY, JSON.stringify(lists))
		return { lists, saved: true }
	} catch {
		return { lists, saved: false }
	}
}

/** Hide removes both keys, so every opened list hides again (spec §2). False when storage refused. */
export function writeSpoilerMode(mode: SpoilerMode): boolean {
	try {
		if (mode === "show") localStorage.setItem(SPOILERS_KEY, "show")
		else {
			localStorage.removeItem(SPOILERS_KEY)
			localStorage.removeItem(SPOILER_LISTS_KEY)
		}
		return true
	} catch {
		return false
	}
}

export const spoilerStorage: SpoilerStore = {
	read: readSpoilerSetting,
	open: (keys) => openSpoilerLists(keys).saved,
}
