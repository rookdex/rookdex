// Spec §6: ticks on removed (retired) items are kept, and Settings says so. Pure; type-only
// imports, so the Settings script ships no Zod.
import type { ProgressRecord, SeedItem } from "./schema"

export interface RemovedItem {
	id: string
	name: string
}

/** The seed's retired items, as id and name, in seed order. The page ships them as a data block. */
export function retiredItems(items: SeedItem[]): RemovedItem[] {
	return items.filter((item) => item.retired).map(({ id, name }) => ({ id, name }))
}

/** Reads the data block back. Throws on text that is not a list; drops malformed entries. */
export function parseRetired(text: string): RemovedItem[] {
	const value: unknown = JSON.parse(text)
	if (!Array.isArray(value)) throw new Error("Retired items are not a list")
	return value.filter(
		(entry): entry is RemovedItem =>
			typeof entry?.id === "string" && typeof entry?.name === "string"
	)
}

/** Retired items this profile ticked, in seed order. */
export function removedTicks(records: ProgressRecord[], retired: RemovedItem[]): RemovedItem[] {
	const ticked = new Set(records.filter((r) => r.done).map((r) => r.item_id))
	return retired.filter((item) => ticked.has(item.id))
}
