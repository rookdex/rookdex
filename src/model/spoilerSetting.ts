// The stored spoiler setting: its types, the fail-closed default and the two parsers. A leaf with no
// runtime imports, so islands/seenFlag can use it without pulling in stats (integrations/chunk-groups.mjs).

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
