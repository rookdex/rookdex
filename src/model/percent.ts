// Its own module, so the hub's before view can import it without the tracker model (split.test.ts).
import type { Count } from "./stats"

/**
 * Whole percent found, rounded down, so no bar or number reads 100 before the last find (199 of
 * 200 is 99). Multiplied before dividing: (29 / 100) * 100 is 28.999… in floating point and would
 * floor to 28. Every number reads this, and every bar reads it through barFill.
 */
export function percentFound(count: Count): number {
	return count.total === 0 ? 0 : Math.floor((count.done * 100) / count.total)
}

export interface BarFill {
	width: string
	minWidth?: string
}

/**
 * The style a progress bar's fill takes: percentFound as its width, but once anything is found at
 * least 1 % and at least 2px, so a first find shows even on a 64px set bar, where 1 % is under a
 * pixel. So 1 of 150 draws a sliver while the number beside it still reads 0 %. The width stays a
 * plain percent, so the fill's width transition still animates. The 2px floor never outgrows the
 * bar, so a hub segment under 2px wide does not paint over its neighbor.
 */
export function barFill(count: Count): BarFill {
	if (count.done === 0) return { width: "0%" }
	return { width: `${Math.max(1, percentFound(count))}%`, minWidth: "min(2px, 100%)" }
}
