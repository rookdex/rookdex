// The stored spoiler setting: its two localStorage keys, its types, the fail-closed default, the two
// parsers and the storage helpers. A leaf with no runtime imports, in the site chunk group, so the
// Dex pages' script and islands/seenFlag (which re-exports the keys and helpers) share it without
// pulling in stats or the app chunk (integrations/chunk-groups.mjs).

/** `show` means the switch is off. Anything else reads as hide, so a first visit always hides. */
export type SpoilerMode = "hide" | "show"

export interface SpoilerSetting {
	mode: SpoilerMode
	/** Opened lists as `groupKey(category, group)`. Read only while `mode` is hide. */
	lists: string[]
}

/** Where the tracker reads and saves the setting. `open` returns false when the write failed. */
export interface SpoilerStore {
	read(): SpoilerSetting
	open(keys: readonly string[]): boolean
}

export const HIDE_ALL: SpoilerSetting = Object.freeze({
	mode: "hide",
	lists: Object.freeze([] as string[]),
}) as SpoilerSetting

/** A group key: two slugs and one slash. Anything else in the stored list is dropped. */
const LIST_KEY = /^[a-z0-9-]+\/[a-z0-9-]+$/

export function parseMode(value: string | null): SpoilerMode {
	return value === "show" ? "show" : "hide"
}

export function parseLists(text: string | null): string[] {
	if (text === null) return []
	let value: unknown
	try {
		value = JSON.parse(text)
	} catch {
		return []
	}
	if (!Array.isArray(value)) return []
	return [
		...new Set(value.filter((key): key is string => typeof key === "string" && LIST_KEY.test(key))),
	]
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
