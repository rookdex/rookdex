// The Hide spoilers seam (spoiler switch spec §4). Pure, Zod-free and seed-free, so islands and the
// Dex page module can import it (src/test/island-imports.test.ts). The setting lives in localStorage
// (src/islands/seenFlag.ts); this file only reads values handed to it.
import { groupKey, shown } from "./stats"
import type { TrackItem } from "./trackItems"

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

export const HIDE_ALL: SpoilerSetting = Object.freeze({ mode: "hide", lists: [] }) as SpoilerSetting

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

export function isSpoiler(item: Pick<TrackItem, "spoiler">): boolean {
	return item.spoiler === "story"
}

/** The lists Show can open: every group that holds a live spoiler item. */
export function spoilerLists(items: readonly TrackItem[]): Set<string> {
	const keys = new Set<string>()
	for (const item of items)
		if (!item.retired && isSpoiler(item)) keys.add(groupKey(item.category, item.group))
	return keys
}

/** Drops opened lists this build does not know (spec §2: unknown keys are dropped on read). */
export function knownSetting(setting: SpoilerSetting, known: ReadonlySet<string>): SpoilerSetting {
	return { mode: setting.mode, lists: setting.lists.filter((key) => known.has(key)) }
}

export function sameSetting(a: SpoilerSetting, b: SpoilerSetting): boolean {
	return (
		a.mode === b.mode &&
		a.lists.length === b.lists.length &&
		a.lists.every((key) => b.lists.includes(key))
	)
}

/**
 * Marks `spoilerHidden` on every spoiler item whose list is not open, while the switch is on. Items
 * stay in the array, so every count still reads them (spec §4). Returns the same array when it marks
 * nothing, so memos keyed on it hold.
 */
export function forSpoilers<T extends TrackItem>(
	items: T[],
	mode: SpoilerMode,
	open: ReadonlySet<string>
): T[] {
	if (mode === "show") return items
	let marked = false
	const out = items.map((item) => {
		if (!isSpoiler(item) || open.has(groupKey(item.category, item.group))) return item
		marked = true
		return { ...item, spoilerHidden: true as const }
	})
	return marked ? out : items
}

/** What a list shows: `shown()` minus hidden spoiler items. Counts never go through this. */
export function listed(items: TrackItem[]): TrackItem[] {
	return shown(items).filter((item) => !item.spoilerHidden)
}

/** The live spoiler item `id` names while its list is hidden, for the hash-link line (spec §5). */
export function hiddenBySpoilers(
	items: readonly TrackItem[],
	id: string,
	setting: SpoilerSetting
): TrackItem | undefined {
	if (setting.mode === "show") return undefined
	const item = items.find((candidate) => candidate.id === id)
	if (!item || item.retired || !isSpoiler(item)) return undefined
	return setting.lists.includes(groupKey(item.category, item.group)) ? undefined : item
}

/** A store that keeps opened lists in memory: the tracker's default and the tests'. */
export function memorySpoilers(initial: SpoilerSetting = HIDE_ALL): SpoilerStore {
	let setting = { mode: initial.mode, lists: [...initial.lists] }
	return {
		read: () => ({ mode: setting.mode, lists: [...setting.lists] }),
		open(keys) {
			setting = { mode: setting.mode, lists: [...new Set([...setting.lists, ...keys])] }
			return true
		},
	}
}
