// Its own module, so the hub's before view can import it without the tracker model (split.test.ts).
import type { Count } from "./stats"

/**
 * Whole percent found, rounded down, so no bar or number reads 100 before the last find (199 of
 * 200 is 99). Multiplied before dividing: (29 / 100) * 100 is 28.999… in floating point and would
 * floor to 28. Every progress bar and percentage reads this, so one count never shows two values.
 */
export function percentFound(count: Count): number {
	return count.total === 0 ? 0 : Math.floor((count.done * 100) / count.total)
}

/**
 * The width a progress bar fills: percentFound, but at least 1 once anything is found, so a first
 * find in a category of more than 100 items still shows. Numbers keep reading percentFound.
 */
export function barPercent(count: Count): number {
	return count.done > 0 ? Math.max(1, percentFound(count)) : 0
}
