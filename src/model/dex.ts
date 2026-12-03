// Page data for the Dex (category pages spec §4). Pure: it shapes live seed items, so the pages
// and the tests share one source of truth and the tracker's group order.
import {
	hasKey,
	type Key,
	type PluralKey,
	seedLabel,
	type Translate,
	type Translator,
} from "../i18n"
import type { SeedItem } from "./schema"
import { normalize, type SearchTerms, searchFields } from "./search"
import { ITEM_TERMS, SEARCH_TERMS } from "./searchTerms"
import { categoryIds, groupItems, seedGroups } from "./seed"
import type { SeedGroup } from "./seedBuild"
import { type Listed, listedNote, type SetSection, setSections } from "./sets"
import { countable } from "./stats"

/** A set (or the run outside any set) with its "Listed n of m" note. */
export interface DexSection extends SetSection<SeedItem> {
	note: Listed | null
}

export interface DexGroup {
	id: string
	items: SeedItem[]
	/** The game's count for the group, when settled. */
	total?: number
	/** "Listed n of m" over the countable items (spec §8.5); null when it would not show. */
	note: Listed | null
	/** Items outside a set, then each set (spec §3). */
	sections: DexSection[]
}

const listedIn = (items: SeedItem[]): number => countable(items).length

export interface DexCategory {
	id: string
	total: number
	confirmed: number
	expected: number
	groups: DexGroup[]
}

/** Callers filter retired items out, as the Sources page does. Throwing keeps a stale item from
 *  ever reaching a page. */
function assertLive(items: SeedItem[]): void {
	const retired = items.find((item) => item.retired)
	if (retired) throw new Error(`${retired.id} is retired; filter retired items out first`)
}

export function dexCategory(
	items: SeedItem[],
	category: string,
	groups: readonly SeedGroup[] = seedGroups
): DexCategory {
	assertLive(items)
	const own = items.filter((item) => item.category === category)
	if (own.length === 0) throw new Error(`No live items in category "${category}"`)
	const confirmed = own.filter((item) => item.status === "confirmed").length
	return {
		id: category,
		total: own.length,
		confirmed,
		expected: own.length - confirmed,
		groups: [...groupItems(own)].map(([id, list]) => {
			const meta = groups.find((g) => g.category === category && g.id === id)
			return {
				id,
				items: list,
				total: meta?.total,
				note: listedNote(listedIn(list), meta?.total),
				sections: setSections(list, meta?.sets ?? []).map((section) => ({
					...section,
					note: listedNote(listedIn(section.items), section.set?.total),
				})),
			}
		}),
	}
}

export function dexIndex(items: SeedItem[]): DexCategory[] {
	assertLive(items)
	return categoryIds(items).map((category) => dexCategory(items, category))
}

/** One result row on the Dex front page (Dex search spec §4, §5.1). */
export interface DexSearchRow {
	id: string
	name: string
	/** The category page with the item's card as the fragment. */
	href: string
	status: SeedItem["status"]
	/** The short word only: the precedent text is too long for a row and lives on the card. */
	statusWord: string
	/** "<category> · <group>" in the page language. */
	place: string
	/** The name, its aliases, the group's words and its own words, normalized. One string is enough: a
	 *  query word never holds a space after normalize, so it cannot match across two fields. */
	search: string
}

/** The group labels shown beside a category's name. A category with one group named like itself
 *  (Equipment, spec §2: "a tile without tabs has one group named like the category") shows none,
 *  so the name never reads twice. */
export function shownGroups(t: Translate, category: string, groups: readonly string[]): string[] {
	const labels = groups.map((group) => seedLabel(t, "group", group))
	return labels.length === 1 && labels[0] === seedLabel(t, "category", category) ? [] : labels
}

/** Every live item as a search row, category by category and group by group in seed order. A
 *  set's items keep their seed place here; the page lists them after the loose ones. `urlFor`
 *  builds a category page URL, so this module stays free of astro:i18n. */
export function dexSearchRows(
	t: Translate,
	urlFor: (category: string) => string,
	items: SeedItem[],
	terms: SearchTerms = SEARCH_TERMS,
	itemTerms: SearchTerms = ITEM_TERMS
): DexSearchRow[] {
	return dexIndex(items).flatMap((category) =>
		category.groups.flatMap((group) =>
			group.items.map((item) => ({
				id: item.id,
				name: item.name,
				href: `${urlFor(category.id)}#${item.id}`,
				status: item.status,
				statusWord: item.status === "confirmed" ? t("tracker.confirmed") : t("dex.expected"),
				place: [
					seedLabel(t, "category", category.id),
					...shownGroups(t, category.id, [group.id]),
				].join(" · "),
				search: normalize(searchFields(item, terms, itemTerms).join(" ")),
			}))
		)
	)
}

/** The copy keys a category page needs. copy.test.ts checks both bundles hold them for every live
 *  category, so a new seed category fails CI until its copy exists. */
export function dexKeys(category: string): string[] {
	return [
		`seo.titles.dex.${category}`,
		`dex.lede.${category}.one`,
		`dex.lede.${category}.other`,
		`dex.description.${category}.one`,
		`dex.description.${category}.other`,
	]
}

export interface DexCopy {
	title: string
	lede: string
	description: string
}

function key(name: string): Key {
	if (!hasKey(name)) throw new Error(`Missing copy key "${name}"`)
	return name
}

/** A category page's title, lede and meta description. Throws on a missing key, so a seed
 *  category without copy fails the build instead of showing a raw key. */
export function dexCopy({ t, plural }: Translator, category: DexCategory): DexCopy {
	for (const name of dexKeys(category.id)) key(name)
	const counts = { confirmed: category.confirmed, expected: category.expected }
	return {
		title: t(key(`seo.titles.dex.${category.id}`)),
		// dexKeys checked `.one` and `.other` above, which is what makes these plural keys.
		lede: plural(`dex.lede.${category.id}` as PluralKey, category.total, counts),
		description: plural(`dex.description.${category.id}` as PluralKey, category.total),
	}
}
