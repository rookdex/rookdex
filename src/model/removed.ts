// Spec §6: ticks on removed (retired) items are kept, and Settings says so. Pure; type-only
// imports, so the Settings script ships no Zod.
import type { ProgressRecord, SeedItem } from "./schema"

/** Hex characters of a retired spoiler item's key: 64 bits of SHA-256 (spoiler switch spec §3, A19). */
export const RETIRED_HASH_HEX = 16
const RETIRED_HASH = new RegExp(`^[0-9a-f]{${RETIRED_HASH_HEX}}$`)

/** A retired item as Settings lists it. A spoiler item ships as a hash of its id, never its id or
 *  name, since an id can name the item (spoiler switch spec §3). */
export type RemovedItem = { id: string; name: string } | { hash: string; spoiler: true }

/** The seed's retired items, in seed order. The page ships them as a data block. `hashId` is
 *  `retiredKey` from seedDelivery.ts, passed in so this file never imports Node code. */
export function retiredItems(items: SeedItem[], hashId: (id: string) => string): RemovedItem[] {
	return items
		.filter((item) => item.retired)
		.map(
			(item): RemovedItem =>
				item.spoiler === "story"
					? { hash: hashId(item.id), spoiler: true }
					: { id: item.id, name: item.name }
		)
}

/** Reads the data block back. Throws on text that is not a list; drops malformed entries,
 *  including a spoiler entry that carries an id instead of a hash. */
export function parseRetired(text: string): RemovedItem[] {
	const value: unknown = JSON.parse(text)
	if (!Array.isArray(value)) throw new Error("Retired items are not a list")
	return value.filter(
		(entry): entry is RemovedItem =>
			(typeof entry?.id === "string" && typeof entry?.name === "string") ||
			(entry?.spoiler === true && typeof entry?.hash === "string" && RETIRED_HASH.test(entry.hash))
	)
}

/** Retired items this profile ticked, in seed order. A hashed entry matches by `keys`, the
 *  `webRetiredKey` of each done record's id. */
export function removedTicks(
	records: ProgressRecord[],
	retired: RemovedItem[],
	keys: ReadonlySet<string> = new Set()
): RemovedItem[] {
	const ticked = new Set(records.filter((r) => r.done).map((r) => r.item_id))
	return retired.filter((item) => ("id" in item ? ticked.has(item.id) : keys.has(item.hash)))
}

/** The browser's copy of `retiredKey` in seedDelivery.ts: same text, same digest, same length. */
export async function webRetiredKey(id: string): Promise<string> {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id))
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
		.join("")
		.slice(0, RETIRED_HASH_HEX)
}
