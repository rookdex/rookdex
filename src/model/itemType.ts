// Its own module, so the tracker card can word an item's type without model/dex, which loads the
// whole seed.
import { hasKey, seedLabel, type Translate } from "../i18n"
import type { TrackItem } from "./trackItems"

/** The type on an item's card, the first part of "Coupe · Cars": its set in the singular. A set
 *  named with a generic plural ("Coupes") has a `setOne.<id>` key; a set with a proper name
 *  ("Ultra-Luxe", "Kelly County") reads as its own label. Undefined for an item outside any set,
 *  so its card shows the group alone. The Dex card and the tracker card both read it. */
export function itemType(t: Translate, item: Pick<TrackItem, "set">): string | undefined {
	if (item.set === undefined) return undefined
	const one = `setOne.${item.set}`
	return hasKey(one) ? t(one) : seedLabel(t, "set", item.set)
}
