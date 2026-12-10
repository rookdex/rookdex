// Computed, never stored. Retired items and records without a seed item are never counted.
import type { ProgressRecord } from "./schema"
import { categoryIds, type TrackItem } from "./trackItems"

export type Records = Record<string, ProgressRecord>

export interface Count {
	done: number
	total: number
}
export interface CategoryCount extends Count {
	category: string
}
export interface RecentFind {
	item: TrackItem
	updated_at: string
}

/** What the list shows: everything but retired items. Chips and tiles read it, so a
 *  `counts: false` group still gets its chip and its category still gets a tile. */
export function shown(items: TrackItem[]): TrackItem[] {
	return items.filter((item) => !item.retired)
}

/** What counts toward a total: not retired, not in a `counts: false` group, and not an edition
 *  item unless the profile owns that edition (edition spec §5). */
export function countable(items: TrackItem[]): TrackItem[] {
	return items.filter(isCountable)
}

function isCountable(item: TrackItem): boolean {
	return !item.retired && !item.uncounted
}

export function countItems(items: TrackItem[], records: Records): Count {
	const live = countable(items)
	const done = live.filter((item) => records[item.id]?.done).length
	return { done, total: live.length }
}

/** One pass over the items, not one per category: the tracker works this out on every load. */
export function perCategory(items: TrackItem[], records: Records): CategoryCount[] {
	const counts = tally(items, records, (item) => item.category)
	return categoryIds(items).map((category) => ({
		category,
		...(counts[category] ?? { done: 0, total: 0 }),
	}))
}

/** The key `perGroup` and the list share. Group ids repeat across categories, so both are in it. */
export function groupKey(category: string, group: string): string {
	return `${category}/${group}`
}

/** Counts every countable item under `keyOf(item)`; an undefined key skips the item. Always
 *  over every countable item, never a filtered view. */
export function tally(
	items: TrackItem[],
	records: Records,
	keyOf: (item: TrackItem) => string | undefined
): Record<string, Count> {
	const counts: Record<string, Count> = {}
	for (const item of items) {
		if (!isCountable(item)) continue
		const key = keyOf(item)
		if (key === undefined) continue
		const count = counts[key] ?? { done: 0, total: 0 }
		count.total += 1
		if (records[item.id]?.done) count.done += 1
		counts[key] = count
	}
	return counts
}

/** Per group, keyed by `groupKey`. */
export function perGroup(items: TrackItem[], records: Records): Record<string, Count> {
	return tally(items, records, (item) => groupKey(item.category, item.group))
}

/** Finds are activity, not totals: every shown item counts, uncounted ones too. */
export function recentFinds(items: TrackItem[], records: Records, limit = 5): RecentFind[] {
	return shown(items)
		.flatMap((item) => {
			const record = records[item.id]
			return record?.done ? [{ item, updated_at: record.updated_at }] : []
		})
		.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
		.slice(0, limit)
}
