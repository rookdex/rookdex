// Tracker search (tracker search spec §3.1). Pure: no React, no DOM. The functions take plain
// text fields, so a later site-wide search can reuse normalize and matches.
import { normalize } from "./normalize"
import { setKey } from "./sets"
import { groupKey, type Records } from "./stats"
import type { TrackItem } from "./trackItems"

export { normalize }

/** Group id, or item id, to search words in both languages (searchTerms.ts). */
export type SearchTerms = Readonly<Record<string, readonly string[]>>

/** The text a query searches for one item: its name, its aliases, its group's words (a
 *  "category/group" entry before a bare group id, for group ids two categories share), its set's
 *  words ("set:<id>"), its vehicle type's words ("type:<id>", a Standout's from its base) and its
 *  own words. One list for the tracker and the Dex, so both answer a query the same way. */
export function searchFields(
	item: TrackItem,
	terms: SearchTerms,
	itemTerms: SearchTerms
): string[] {
	return [
		item.name,
		...(item.aliases ?? []),
		...(terms[`${item.category}/${item.group}`] ?? terms[item.group] ?? []),
		...(item.set === undefined ? [] : (terms[`set:${item.set}`] ?? [])),
		...(item.type === undefined ? [] : (terms[`type:${item.type}`] ?? [])),
		...(itemTerms[item.id] ?? []),
		// One word for every marked item, so "ultimate" lists them (edition spec §7).
		...(item.edition === "ultimate" ? ["ultimate"] : []),
	]
}

// Each item's search text, normalized once and kept while the item object lives. Keyed by the terms
// too, since tests and the Dex may pass their own. Items never change in place: the tracker swaps in
// new objects when card text or an edition lands, and their text is worked out again then.
const texts = new WeakMap<SearchTerms, WeakMap<SearchTerms, WeakMap<TrackItem, string>>>()

/** What searchFields gives, as one normalized string, worked out once per item. One string is
 *  enough: a query word holds no space after normalize, so it cannot match across two fields. So
 *  each keystroke normalizes only the query, never every item's fields again. */
export function searchText(item: TrackItem, terms: SearchTerms, itemTerms: SearchTerms): string {
	let byItemTerms = texts.get(terms)
	if (!byItemTerms) {
		byItemTerms = new WeakMap()
		texts.set(terms, byItemTerms)
	}
	let byItem = byItemTerms.get(itemTerms)
	if (!byItem) {
		byItem = new WeakMap()
		byItemTerms.set(itemTerms, byItem)
	}
	let text = byItem.get(item)
	if (text === undefined) {
		text = normalize(searchFields(item, terms, itemTerms).join(" "))
		byItem.set(item, text)
	}
	return text
}

/** A list (group) with hidden spoiler matches: counted, never listed (spoiler switch spec §5). */
export interface SpoilerMatch {
	/** `groupKey(category, group)` */
	key: string
	category: string
	group: string
	/** The matching hidden ids, in seed order. */
	ids: string[]
}

export interface SearchInput {
	items: TrackItem[]
	/** Category tile ids; empty means All. */
	selected: string[]
	/** Pressed group chips as `groupKey`s. A category with none pressed shows every group. */
	groups: string[]
	/** Pressed type chips as `setKey`s. A group with none pressed shows every item. */
	sets?: readonly string[]
	query: string
	/** The snapshot of found ids; empty while Hide found is off. */
	hidden: ReadonlySet<string>
	terms: SearchTerms
	/** Words true of one item only, keyed by item id (ITEM_TERMS). */
	itemTerms: SearchTerms
	/** When given, only these categories count as inside the filters: the ones whose text has
	 *  loaded and so are on screen. `elsewhere` ignores it. */
	revealed?: ReadonlySet<string>
	/** Ids a search Show revealed, while the query stands. */
	opened?: ReadonlySet<string>
}

export interface SearchView {
	/** Inside the pressed tiles and chips, matching, not hidden, in seed order. */
	visible: TrackItem[]
	/** Matching and not hidden outside the filters; 0 with no query or with All. */
	elsewhere: number
	/** Matching and hidden inside the filters. */
	hiddenCount: number
	/** Hidden spoiler matches per list. With no query, only those inside the filters. */
	spoilers: SpoilerMatch[]
}

export type EmptyState = "none" | "elsewhere" | "all-found" | "spoilers" | "no-match"

/** How long typing must pause before its result is announced (tracker search spec §5). Shared by
 *  the tracker and the Dex search, so it lives here and not in a React module. */
export const SETTLE_MS = 500

function words(query: string): string[] {
	const text = normalize(query)
	return text === "" ? [] : text.split(" ")
}

// includes(), never a RegExp built from the query, so "(" or "*" is plain text.
function hasAllNormalized(queryWords: string[], normalized: string[]): boolean {
	return queryWords.every((word) => normalized.some((field) => field.includes(word)))
}

function hasAll(queryWords: string[], fields: string[]): boolean {
	return hasAllNormalized(queryWords, fields.map(normalize))
}

/** Every word of the query appears in at least one field. An empty query matches everything. */
export function matches(query: string, fields: string[]): boolean {
	return hasAll(words(query), fields)
}

/** As `matches`, for fields that are already normalized, such as the Dex rows' search text, which
 *  the server normalizes once. Skips normalizing every field on every keystroke. */
export function matchesNormalized(query: string, fields: string[]): boolean {
	return hasAllNormalized(words(query), fields)
}

export function foundIds(records: Records): Set<string> {
	return new Set(
		Object.values(records)
			.filter((record) => record.done)
			.map((record) => record.item_id)
	)
}

export function searchView({
	items,
	selected,
	groups,
	sets = [],
	query,
	hidden,
	terms,
	itemTerms,
	revealed,
	opened,
}: SearchInput): SearchView {
	const queryWords = words(query)
	const all = selected.length === 0
	const pressed = new Set(groups)
	// The categories a chip narrows: there, only the pressed groups are inside (spec §14.1). Each
	// pass over every item runs only when a chip is pressed: the list works this out on every load.
	const narrowed = new Set(
		pressed.size === 0
			? []
			: items
					.filter((item) => pressed.has(groupKey(item.category, item.group)))
					.map((item) => item.category)
	)
	const pressedSets = new Set(sets)
	const typeOf = (item: TrackItem) =>
		item.set === undefined ? undefined : setKey(item.category, item.group, item.set)
	// The groups a type chip narrows: there, only items in a pressed type are inside (filters spec §4).
	const typed = new Set(
		pressedSets.size === 0
			? []
			: items.flatMap((item) => {
					const key = typeOf(item)
					return key !== undefined && pressedSets.has(key)
						? [groupKey(item.category, item.group)]
						: []
				})
	)
	const isInside = (item: TrackItem) => {
		if (!selected.includes(item.category)) return false
		const key = groupKey(item.category, item.group)
		if (narrowed.has(item.category) && !pressed.has(key)) return false
		if (!typed.has(key)) return true
		const typeKey = typeOf(item)
		return typeKey !== undefined && pressedSets.has(typeKey)
	}
	const visible: TrackItem[] = []
	let elsewhere = 0
	let hiddenCount = 0
	const spoilers = new Map<string, SpoilerMatch>()
	for (const item of items) {
		// The list never shows a retired item, so no count may include one.
		if (item.retired) continue
		if (
			queryWords.length > 0 &&
			!hasAllNormalized(queryWords, [searchText(item, terms, itemTerms)])
		)
			continue
		// A category under All is never narrowed by chips.
		const inside = all || isInside(item)
		if (item.spoilerHidden && !opened?.has(item.id)) {
			// Counted per list and never named; never in `elsewhere` either (spoiler switch spec §5).
			if (inside && revealed && !revealed.has(item.category)) continue
			if (!inside && queryWords.length === 0) continue
			const key = groupKey(item.category, item.group)
			const match = spoilers.get(key) ?? {
				key,
				category: item.category,
				group: item.group,
				ids: [],
			}
			match.ids.push(item.id)
			spoilers.set(key, match)
			continue
		}
		if (!inside) {
			if (queryWords.length > 0 && !hidden.has(item.id)) elsewhere++
		} else if (revealed && !revealed.has(item.category)) continue
		else if (hidden.has(item.id)) hiddenCount++
		else visible.push(item)
	}
	return { visible, elsewhere, hiddenCount, spoilers: [...spoilers.values()] }
}

/** The message that replaces the list (spec §4), or "none" when the list renders. */
export function emptyState(view: SearchView, query: string): EmptyState {
	if (view.visible.length > 0) return "none"
	if (view.elsewhere > 0) return "elsewhere"
	if (view.hiddenCount > 0) return "all-found"
	if (normalize(query) === "") return "none"
	// Only hidden items match: the search lines say how many, never which (spoiler switch spec §5).
	return view.spoilers.length > 0 ? "spoilers" : "no-match"
}
