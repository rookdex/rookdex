import { useCallback, useEffect, useState } from "react"

/** Cards in the first render: more than the widest, tallest screen shows at once. */
export const FILL_FIRST = 48
/** Cards per later slice: small enough that one slice stays under a 50 ms task on a slow phone. */
export const FILL_STEP = 48

/** Runs `work` when the browser is idle, or on the next turn where it has no idle callback (Safari). */
function whenIdle(work: () => void): () => void {
	if (typeof requestIdleCallback === "function") {
		// The timeout keeps the fill going on a page that is never idle for long.
		const id = requestIdleCallback(work, { timeout: 200 })
		return () => cancelIdleCallback(id)
	}
	const id = setTimeout(work, 0)
	return () => clearTimeout(id)
}

/**
 * How many cards the list renders. Rendering every card in one go was one long task that kept a
 * phone from answering taps, so the first screen renders at once and the rest follow in slices
 * while the browser is idle. Every card is in the DOM about a second after load, so the browser's
 * find, screen readers and every jump still reach all of them.
 *
 * `total` is the cards the list shows now; `settled` is true once no chunk is on its way. `full`
 * is true once every shown card is rendered and the list has settled. The limit only grows, one
 * slice at a time, so a search typed during the fill and cleared again goes on in slices rather
 * than rendering the rest in one task. `all` renders every card in the next render, for a spot
 * deep in the list: a saved scroll, a #item- hash, or a jump the reader asked for (wrapped in
 * flushSync there, so the card is in when it returns).
 */
export function useFill(
	total: number,
	settled: boolean
): { limit: number; full: boolean; all: () => void } {
	const [limit, setLimit] = useState(FILL_FIRST)
	const all = useCallback(() => setLimit(Number.POSITIVE_INFINITY), [])
	const done = limit >= total
	// Runs again after each slice (a new limit), so the next slice is scheduled once this one is in.
	// biome-ignore lint/correctness/useExhaustiveDependencies: `limit` is the trigger for the next slice
	useEffect(() => {
		if (!done) return whenIdle(() => setLimit((n) => n + FILL_STEP))
	}, [limit, done])
	return { limit, full: done && settled, all }
}
