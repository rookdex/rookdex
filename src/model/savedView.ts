// The tracker view saved for the session. No imports, so the Settings page's delete script can
// name it through seenFlag without pulling the seed or React into its bundle.

/** The tracker search field's limit, and the cap on a saved query. */
export const MAX_QUERY = 100
/** The cap on saved folds: more than every group and set in the seed. */
export const MAX_FOLDS = 500
/** A `groupKey` or a `setKey`: two or three slugs joined by slashes. */
const FOLD_KEY = /^[a-z0-9-]+\/[a-z0-9-]+(\/[a-z0-9-]+)?$/

/**
 * What the tracker saves for the session (sessionStorage), so leaving for the Dex and coming back
 * keeps it: the pressed tiles, chips and types as `viewParams`, the search text, the scroll
 * position, the cards on the page, Select several and the groups and sets the reader closed.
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
	/** The closed groups and sets (`useFolds`), so the saved scroll spot and card count hold. Absent
	 *  in a view saved before groups folded, and when nothing is closed. */
	closed?: string[]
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
	const { params, query, scroll, several, cards, closed } = value as Record<string, unknown>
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
	if (Array.isArray(closed)) {
		const keys = closed
			.filter((key): key is string => typeof key === "string" && FOLD_KEY.test(key))
			.slice(0, MAX_FOLDS)
		if (keys.length > 0) view.closed = keys
	}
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
	/** The groups and sets to open closed, as saved. */
	closed: string[]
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
	const fresh = {
		search: location.search,
		query: "",
		scroll: null,
		several: false,
		cards: null,
		closed: [],
	}
	if (location.hash !== "" || !saved) return fresh
	const url = new URLSearchParams(location.search)
	const named = ["show", "group", "set"]
	const keep = {
		query: saved.query,
		scroll: saved.scroll,
		several: saved.several,
		cards: saved.cards ?? null,
		closed: saved.closed ?? [],
	}
	if (!named.some((name) => url.has(name))) return { search: saved.params, ...keep }
	const kept = new URLSearchParams(saved.params)
	const same = named.every((name) => url.get(name) === kept.get(name))
	return same ? { search: location.search, ...keep } : fresh
}
