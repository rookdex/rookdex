// The tracker view saved for the session. No imports, so the Settings page's delete script can
// name it through seenFlag without pulling the seed or React into its bundle.

/** The tracker search field's limit, and the cap on a saved query. */
export const MAX_QUERY = 100

/**
 * What the tracker saves for the session (sessionStorage), so leaving for the Dex and coming back
 * keeps it: the pressed tiles, chips and types as `viewParams`, the search text, the scroll
 * position, the cards on the page and Select several.
 */
export interface SavedView {
	params: string
	query: string
	scroll: number
	/** Select several (filters spec §2). A view saved before it existed reads as off. */
	several: boolean
	/** How many cards the list had rendered (`useFill`), so the page can render them again before it
	 *  scrolls back. Absent in a view saved before the list rendered on scroll. */
	cards?: number
}

/** The saved view, or null when it is missing or malformed. The query is capped like the field. */
export function parseSavedView(raw: string | null): SavedView | null {
	if (raw === null) return null
	let value: unknown
	try {
		value = JSON.parse(raw)
	} catch {
		return null
	}
	if (typeof value !== "object" || value === null) return null
	const { params, query, scroll, several, cards } = value as Record<string, unknown>
	if (typeof params !== "string" || typeof query !== "string") return null
	if (typeof scroll !== "number" || !Number.isFinite(scroll)) return null
	const view: SavedView = {
		params,
		query: query.slice(0, MAX_QUERY),
		scroll: Math.max(0, Math.round(scroll)),
		several: several === true,
	}
	if (typeof cards === "number" && Number.isFinite(cards))
		view.cards = Math.max(0, Math.round(cards))
	return view
}

export interface OpeningView {
	/** The search the tiles and chips are parsed from. */
	search: string
	query: string
	/** Where to scroll once the list is ready, or null to leave the page where it is. */
	scroll: number | null
	/** Select several as saved. The tracker also turns it on for a view that `namesSeveral`. */
	several: boolean
	/** The cards to render before scrolling back, or null when the view was saved without a count. */
	cards: number | null
}

/**
 * What the tracker opens with. A bare tracker URL (the nav tab) gets the whole saved view. A URL
 * naming the same tiles, chips and types as the saved view (a reload, or Back) keeps the saved
 * search and scroll too. A link that names other tiles, chips or types, or an item hash from a
 * Sources back link, starts fresh. Whatever comes back still goes through parseShow, parseGroups
 * and parseSets, so the saved params are never echoed raw.
 */
export function openingView(
	location: { search: string; hash: string },
	saved: SavedView | null
): OpeningView {
	const fresh = { search: location.search, query: "", scroll: null, several: false, cards: null }
	if (location.hash !== "" || !saved) return fresh
	const url = new URLSearchParams(location.search)
	const named = ["show", "group", "set"]
	const keep = {
		query: saved.query,
		scroll: saved.scroll,
		several: saved.several,
		cards: saved.cards ?? null,
	}
	if (!named.some((name) => url.has(name))) return { search: saved.params, ...keep }
	const kept = new URLSearchParams(saved.params)
	const same = named.every((name) => url.get(name) === kept.get(name))
	return same ? { search: location.search, ...keep } : fresh
}
