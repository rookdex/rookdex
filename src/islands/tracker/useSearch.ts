import { useMemo, useState } from "react"
import { foundIds, type SearchView, searchView } from "../../model/search"
import { ITEM_TERMS, SEARCH_TERMS } from "../../model/searchTerms"
import type { TrackerState } from "../../model/tracker"
import type { TrackItem } from "../../model/trackItems"
import { clearFlag, HIDE_FOUND_KEY, readFlag, writeFlag } from "../seenFlag"

export type SearchSource = Pick<
	TrackerState,
	"status" | "profileId" | "items" | "records" | "selected" | "groups" | "sets" | "revealed"
> & {
	/** The ids a search Show revealed, with the query it was made under (spoiler switch spec §5). */
	opened?: { query: string; ids: ReadonlySet<string> }
}

export interface SearchChange {
	query?: string
	selected?: string[]
	groups?: string[]
	sets?: string[]
	hideFound?: boolean
	/** The categories on screen for this change; the current ones when left out. */
	revealed?: string[]
	/** The items for this change, read from the model after it; the rendered ones when left out. A
	 *  chunk that has landed reaches the render a task later, so a handler that reads `revealed`
	 *  from the model reads the items there too, and the two always agree. */
	items?: TrackItem[]
}

export interface Search {
	query: string
	hideFound: boolean
	view: SearchView
	setQuery(query: string): void
	clearQuery(): void
	toggleHideFound(): void
	/** A new snapshot with nothing else changed: an import was confirmed into this profile. */
	resnapshot(): void
	/** The view `change` would give, with the snapshot that change takes. Changes nothing. */
	viewFor(change: SearchChange): SearchView
}

const NONE: ReadonlySet<string> = new Set()

/**
 * View state for tracker search (tracker search spec §3.4). The query starts as `initialQuery`, the
 * one the tracker saved for the session (spec §8); the hook itself stores nothing. Hide found
 * hides what was found at the last snapshot, so an item ticked now stays where the finger is.
 * `arrival` is the seed id a Dex or Sources back link points at (`#item-<id>`): the first snapshot spares
 * it so the arrival effect can focus it.
 */
export function useSearch(source: SearchSource, arrival?: string, initialQuery = ""): Search {
	const [query, setQuery] = useState(initialQuery)
	const [hideFound, setHideFound] = useState(() => readFlag(HIDE_FOUND_KEY))
	const [imports, setImports] = useState(0)
	const ready = source.status === "ready"

	function snapshot(on: boolean, spare?: string): ReadonlySet<string> {
		if (!on || !ready) return NONE
		const ids = foundIds(source.records)
		if (spare) ids.delete(spare)
		return ids
	}

	// Every snapshot trigger is in this key and the records are not, so a tick alone keeps the
	// snapshot it had. The first one waits for ready: ticks load after mount.
	const key = JSON.stringify([
		ready,
		source.profileId,
		source.selected,
		source.groups,
		source.sets,
		query,
		hideFound,
		imports,
	])
	const [snap, setSnap] = useState(() => ({ key, ready, hidden: snapshot(hideFound, arrival) }))
	let hidden = snap.hidden
	if (snap.key !== key) {
		// The item a Dex or Sources back link points at survives the snapshot taken as the tracker becomes
		// ready, so the arrival can focus it. Any later change hides it as usual.
		hidden = snapshot(hideFound, snap.ready ? undefined : arrival)
		// Set while rendering, React's pattern for state that follows props: no effect, so no frame
		// ever shows the old snapshot with the new query.
		setSnap({ key, ready, hidden })
	}

	function viewOf(
		items: TrackItem[],
		selected: string[],
		groups: string[],
		sets: string[],
		q: string,
		hide: ReadonlySet<string>,
		revealed?: ReadonlySet<string>,
		opened?: ReadonlySet<string>
	): SearchView {
		return searchView({
			items,
			selected,
			groups,
			sets,
			query: q,
			hidden: hide,
			terms: SEARCH_TERMS,
			itemTerms: ITEM_TERMS,
			revealed,
			opened,
		})
	}

	// Only the categories whose text has loaded are on screen, so only they count.
	// A Show lasts only while the query it was made under stands.
	const openedFor = (q: string) => (source.opened?.query === q ? source.opened.ids : NONE)
	const shown = useMemo(() => new Set(source.revealed), [source.revealed])
	// Worked out again only when one of its inputs changes, not on every render of the tracker: a
	// scroll step or a spoken line leaves the view as it was.
	const view = useMemo(
		() =>
			searchView({
				items: source.items,
				selected: source.selected,
				groups: source.groups,
				sets: source.sets,
				query,
				hidden,
				terms: SEARCH_TERMS,
				itemTerms: ITEM_TERMS,
				revealed: shown,
				opened: source.opened?.query === query ? source.opened.ids : NONE,
			}),
		[source.items, source.selected, source.groups, source.sets, query, hidden, shown, source.opened]
	)
	return {
		query,
		hideFound,
		view,
		setQuery,
		clearQuery: () => setQuery(""),
		toggleHideFound() {
			const next = !hideFound
			setHideFound(next)
			if (next) writeFlag(HIDE_FOUND_KEY)
			else clearFlag(HIDE_FOUND_KEY)
		},
		resnapshot: () => setImports((n) => n + 1),
		viewFor: (change) =>
			viewOf(
				change.items ?? source.items,
				change.selected ?? source.selected,
				change.groups ?? source.groups,
				change.sets ?? source.sets,
				change.query ?? query,
				snapshot(change.hideFound ?? hideFound),
				change.revealed ? new Set(change.revealed) : shown,
				openedFor(change.query ?? query)
			),
	}
}
