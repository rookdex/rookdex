// Its own module, so the hub's before view can import it without the tracker model (split.test.ts).
import type { Count } from "./stats"

/**
 * Whole percent found, rounded down, so no bar or number reads 100 before the last find (199 of
 * 200 is 99). Multiplied before dividing: (29 / 100) * 100 is 28.999… in floating point and would
 * floor to 28. Every number reads this, and every bar reads it through barWidth.
 */
export function percentFound(count: Count): number {
	return count.total === 0 ? 0 : Math.floor((count.done * 100) / count.total)
}

/**
 * The CSS width a progress bar fills: percentFound, but once anything is found at least 1 % and
 * at least 2px, so a first find shows even on a 64px set bar, where 1 % is under a pixel. So 1 of
 * 150 draws a sliver while the number beside it still reads 0 %.
 */
export function barWidth(count: Count): string {
	return count.done > 0 ? `max(2px, ${Math.max(1, percentFound(count))}%)` : "0%"
}
