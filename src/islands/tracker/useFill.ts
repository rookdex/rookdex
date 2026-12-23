import { useCallback, useEffect, useState } from "react"

/** Cards in the first render: more than the widest, tallest screen shows at once. */
export const FILL_FIRST = 48
/** Cards added each time the reader nears the end: small enough to stay one short task on a slow phone. */
export const FILL_STEP = 48
/** The next cards render while the end of the list is still a screen below the viewport. */
export const FILL_AHEAD = "0px 0px 100% 0px"

export interface Fill {
	/** How many cards the list renders, in list order. */
	limit: number
	/** For the element after the last card. Once it comes within a screen of the viewport, more render. */
	sentinel: (element: Element | null) => void
	/** Renders at least `count` cards in the next render: a spot deep in the list (a saved scroll,
	 *  a #item- hash, a Last found jump). Wrapped in flushSync where the card must be in at once. */
	reach: (count: number) => void
}

const canObserve = () => typeof IntersectionObserver === "function"

/**
 * How many cards the list renders (tracker scale). Rendering every card on load, even in idle
 * slices, kept a phone busy for seconds once the seed passed 2,000 items, and put the tracker under
 * its Lighthouse floor. Now the first screen renders at once and the rest follow as the reader
 * scrolls toward them: an IntersectionObserver watches an element after the last card, and each
 * time it comes within a screen of the viewport, one more step renders. Nothing here reads the
 * layout; the observer reports after the browser has laid the page out.
 *
 * `total` is the cards the list shows now. `view` names what the list shows (tiles, chips, types,
 * search and Hide found): a new view is a new list, so it starts again at the first screen, and a
 * tile tap never renders a thousand cards because the last view was scrolled far.
 *
 * A browser without IntersectionObserver renders every card, as the tracker did before.
 */
export function useFill(total: number, view: string): Fill {
	const [state, setState] = useState({ view, limit: FILL_FIRST })
	let { limit } = state
	if (state.view !== view) {
		// Set while rendering, React's pattern for state that follows props, so no frame renders the
		// new view with the old limit.
		limit = FILL_FIRST
		setState({ view, limit })
	}
	const [sentinel, setSentinel] = useState<Element | null>(null)
	const more = limit < total
	// Observed afresh after each step (a new limit): an observer reports once on observe(), so a
	// sentinel still within reach after a step reports again and the next step follows.
	useEffect(() => {
		if (!more || !sentinel || !canObserve()) return
		const observer = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return
				observer.disconnect()
				setState((old) => (old.limit === limit ? { ...old, limit: limit + FILL_STEP } : old))
			},
			{ rootMargin: FILL_AHEAD }
		)
		observer.observe(sentinel)
		return () => observer.disconnect()
	}, [more, sentinel, limit])
	const reach = useCallback(
		(count: number) => setState((old) => (count > old.limit ? { ...old, limit: count } : old)),
		[]
	)
	return { limit: canObserve() ? limit : Number.POSITIVE_INFINITY, sentinel: setSentinel, reach }
}
