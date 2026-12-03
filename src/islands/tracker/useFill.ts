import { useCallback, useEffect, useState } from "react"
import { flushSync } from "react-dom"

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
 * is true once every shown card is rendered and the list has settled. From then on the limit is
 * Infinity for good: a filter removed later brings cards back in the middle of the list, and a
 * cut there would unmount cards the reader has already seen.
 */
export function useFill(
	total: number,
	settled: boolean
): { limit: number; full: boolean; all: () => void } {
	const [limit, setLimit] = useState(FILL_FIRST)
	// For a jump the reader asked for: every card renders before it returns, so the target is in.
	const all = useCallback(() => flushSync(() => setLimit(Number.POSITIVE_INFINITY)), [])
	const done = limit >= total
	// Runs again after each slice (a new limit), so the next slice is scheduled once this one is in.
	// biome-ignore lint/correctness/useExhaustiveDependencies: `limit` is the trigger for the next slice
	useEffect(() => {
		if (!done) return whenIdle(() => setLimit((n) => n + FILL_STEP))
		if (settled) setLimit(Number.POSITIVE_INFINITY)
	}, [limit, done, settled])
	return { limit, full: done && settled, all }
}
