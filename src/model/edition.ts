// The edition seam (edition spec §5). Pure and Zod-free: the tracker model applies it once to the
// items and group headers for the active profile, and every reader after it stays as it is.
import type { SeedGroup } from "./seedBuild"
import type { TrackItem } from "./trackItems"

/** What a profile owns. A profile without one has not chosen yet. */
export type Edition = "standard" | "ultimate"

/** The dialog's order. */
export const EDITIONS: readonly Edition[] = ["standard", "ultimate"]

/** What the seam reads and rewrites of a group header. */
export type EditionGroup = Pick<SeedGroup, "category" | "id" | "total" | "sets">

/** A stored value this build understands. Anything else reads as "not chosen yet". */
export function isEdition(value: unknown): value is Edition {
	return value === "standard" || value === "ultimate"
}

/** Live Ultimate items per group key and per set key. */
function ultimateCounts(items: readonly TrackItem[]): Map<string, number> {
	const counts = new Map<string, number>()
	const add = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1)
	for (const item of items) {
		if (item.edition !== "ultimate" || item.retired) continue
		add(`${item.category}/${item.group}`)
		if (item.set !== undefined) add(`${item.category}/${item.group}/${item.set}`)
	}
	return counts
}

/**
 * The items and group headers a profile sees. No choice: both as built, Ultimate items shown and
 * uncounted. Standard: every edition item removed, seed totals. Ultimate: Ultimate items counted,
 * and each group and set total raised by its live Ultimate items. The seed's totals are the
 * Standard counts (spec §3), so a total the seed lacks stays unset.
 */
export function forEdition<T extends TrackItem, G extends EditionGroup>(
	items: T[],
	groups: G[],
	edition: Edition | undefined
): { items: T[]; groups: G[] } {
	if (edition === undefined) return { items, groups }
	if (edition === "standard") return { items: items.filter((item) => !item.edition), groups }
	const extra = ultimateCounts(items)
	return {
		items: items.map((item) => {
			if (item.edition !== "ultimate" || !item.uncounted) return item
			// Safe: the build keeps edition items out of counts: false groups (spec §8), so this
			// uncounted came from the edition alone.
			const { uncounted: _uncounted, ...counted } = item
			return counted as T
		}),
		groups: groups.map((group) => {
			const key = `${group.category}/${group.id}`
			const added = extra.get(key) ?? 0
			if (added === 0) return group
			return {
				...group,
				...(group.total !== undefined ? { total: group.total + added } : {}),
				sets: group.sets.map((set) => {
					const more = extra.get(`${key}/${set.id}`) ?? 0
					return set.total !== undefined && more > 0 ? { ...set, total: set.total + more } : set
				}),
			}
		}),
	}
}

/** The item a `#item-<id>` link names when this profile's edition hides it: a live Ultimate item
 *  on a Standard profile. Undefined otherwise (spec §6). */
export function hiddenByEdition(
	items: readonly TrackItem[],
	id: string,
	edition: Edition | undefined
): TrackItem | undefined {
	if (edition !== "standard") return undefined
	const item = items.find((i) => i.id === id)
	return item && !item.retired && item.edition ? item : undefined
}
