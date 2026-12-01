// Its own module, so the tracker card can word an item's status without model/dex, which loads
// the whole seed.
import type { Translate } from "../i18n"
import type { SeedItem } from "./schema"

/** The word beside an item's status dot. The word carries the status, so color is never the
 *  only signal. An expected item always has a precedent in the shipped seed (tierErrors); the
 *  plain fallback keeps the line from ending in "as in ". `slot` stands in for the precedent, so
 *  a caller can put the game title back with its own lang (Named). */
export function dexStatus(
	t: Translate,
	item: Pick<SeedItem, "status" | "precedent">,
	slot?: string
): string {
	if (item.status === "confirmed") return t("tracker.confirmed")
	return item.precedent
		? t("tracker.expectedFrom", { precedent: slot ?? item.precedent })
		: t("dex.expected")
}
