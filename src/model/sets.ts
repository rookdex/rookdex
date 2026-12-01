// Sets inside a group (spec §3). Pure and Zod-free: the tracker island imports it.
import { type Count, countable, type Records } from "./stats"
import type { TrackItem } from "./trackItems"

export interface SetMeta {
	id: string
	/** The game's count for the set. Absent while unsettled. */
	total?: number
}

export interface SetSection<T> {
	/** Undefined for the run of items outside any set. */
	set?: SetMeta
	items: T[]
}

/** Items outside a set first, then each set in header order. A set with no item in `items` is
 *  left out, so a filtered list (search, hide found) hides it instead of showing it empty. */
export function setSections<T extends { set?: string }>(
	items: readonly T[],
	sets: readonly SetMeta[]
): SetSection<T>[] {
	const loose = items.filter((item) => item.set === undefined)
	const sections: SetSection<T>[] = loose.length > 0 ? [{ items: loose }] : []
	for (const set of sets) {
		const own = items.filter((item) => item.set === set.id)
		if (own.length > 0) sections.push({ set, items: own })
	}
	return sections
}

/** Set ids repeat across groups, so the key holds all three. Also the set's DOM id after "set-". */
export function setKey(category: string, group: string, set: string): string {
	return `${category}/${group}/${set}`
}

/** Per set, keyed by `setKey`, over every countable item (never a filtered view). */
export function perSet(items: TrackItem[], records: Records): Record<string, Count> {
	const counts: Record<string, Count> = {}
	for (const item of countable(items)) {
		if (item.set === undefined) continue
		const key = setKey(item.category, item.group, item.set)
		const count = counts[key] ?? { done: 0, total: 0 }
		count.total += 1
		if (records[item.id]?.done) count.done += 1
		counts[key] = count
	}
	return counts
}

/** A type alias, not an interface: an interface has no implicit index signature, so it is not
 *  assignable to the i18n `Vars` type (`t("tracker.listed", note)`). */
export type Listed = { listed: number; total: number }

/** "Listed 86 of 157" when fewer items are listed than the game counts; null otherwise. Callers
 *  pass the countable count (stats.ts `countable`), never `items.length`. Null at 0 too: a set or
 *  group of uncounted items (editions) shows cards, and "Listed 0 of 3" above them would be wrong. */
export function listedNote(listed: number, total?: number): Listed | null {
	return total !== undefined && listed > 0 && listed < total ? { listed, total } : null
}
