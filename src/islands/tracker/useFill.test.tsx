// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { scrollNear, stubIntersection, watchedMargins } from "../../test/intersection"
import { FILL_AHEAD, FILL_FIRST, FILL_STEP, useFill } from "./useFill"

beforeEach(() => {
	stubIntersection()
})

afterEach(() => {
	vi.unstubAllGlobals()
	vi.useRealTimers()
})

/** The hook with its sentinel in place, as the tracker renders it after the last card. */
function fill(total: number, view = "all") {
	const hook = renderHook(({ total, view }) => useFill(total, view), {
		initialProps: { total, view },
	})
	act(() => hook.result.current.sentinel(document.createElement("div")))
	return hook
}

describe("useFill", () => {
	it("renders the first screen, then one step each time the end of the list comes within reach", () => {
		const { result } = fill(FILL_FIRST + FILL_STEP + 5)
		expect(result.current.limit).toBe(FILL_FIRST)
		expect(watchedMargins()).toEqual([FILL_AHEAD])
		scrollNear()
		expect(result.current.limit).toBe(FILL_FIRST + FILL_STEP)
		scrollNear()
		expect(result.current.limit).toBe(FILL_FIRST + 2 * FILL_STEP)
		// Every card is in: nothing is watched any more.
		expect(watchedMargins()).toEqual([])
	})

	it("never renders more on its own while the reader stays at the top", () => {
		vi.useFakeTimers()
		const { result } = fill(FILL_FIRST * 10)
		act(() => vi.runAllTimers())
		expect(result.current.limit).toBe(FILL_FIRST)
	})

	it("watches nothing when the list fits the first screen", () => {
		const { result } = fill(3)
		expect(result.current.limit).toBe(FILL_FIRST)
		expect(watchedMargins()).toEqual([])
	})

	// A tile tap on a list scrolled far would otherwise render a thousand cards in one task.
	it("starts again at the first screen when the view changes", () => {
		const { result, rerender } = fill(FILL_FIRST * 10)
		scrollNear()
		scrollNear()
		expect(result.current.limit).toBe(FILL_FIRST + 2 * FILL_STEP)
		rerender({ total: FILL_FIRST * 10, view: "vehicles" })
		expect(result.current.limit).toBe(FILL_FIRST)
		// New cards from a chunk that lands are the same view: the limit stays.
		scrollNear()
		rerender({ total: FILL_FIRST * 12, view: "vehicles" })
		expect(result.current.limit).toBe(FILL_FIRST + FILL_STEP)
	})

	it("renders through to a card deep in the list when asked, and never less", () => {
		const { result } = fill(FILL_FIRST * 10)
		act(() => result.current.reach(300))
		expect(result.current.limit).toBe(300)
		act(() => result.current.reach(10))
		expect(result.current.limit).toBe(300)
		scrollNear()
		expect(result.current.limit).toBe(300 + FILL_STEP)
	})

	it("renders every card in a browser without IntersectionObserver", () => {
		vi.stubGlobal("IntersectionObserver", undefined)
		const { result } = renderHook(() => useFill(FILL_FIRST * 10, "all"))
		expect(result.current.limit).toBe(Number.POSITIVE_INFINITY)
	})

	it("stops watching when it unmounts", () => {
		const { unmount } = fill(FILL_FIRST * 3)
		expect(watchedMargins()).toHaveLength(1)
		unmount()
		expect(watchedMargins()).toEqual([])
	})
})
