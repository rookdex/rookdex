// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { FILL_FIRST, FILL_STEP, useFill } from "./useFill"

beforeEach(() => {
	vi.useFakeTimers()
})

afterEach(() => {
	vi.useRealTimers()
})

/** Runs one scheduled slice and the render it causes. */
const nextSlice = () => act(() => vi.advanceTimersToNextTimer())

describe("useFill", () => {
	it("renders the first screen at once, then one slice per idle turn until every card is in", () => {
		const total = FILL_FIRST + FILL_STEP + 5
		const { result } = renderHook(() => useFill(total, true))
		expect(result.current).toMatchObject({ limit: FILL_FIRST, full: false })
		nextSlice()
		expect(result.current).toMatchObject({ limit: FILL_FIRST + FILL_STEP, full: false })
		nextSlice()
		expect(result.current.full).toBe(true)
		expect(result.current.limit).toBeGreaterThanOrEqual(total)
	})

	it("is full at once when the list fits the first screen", () => {
		const { result } = renderHook(() => useFill(3, true))
		expect(result.current.full).toBe(true)
	})

	it("is not full while a chunk is still on its way, even when every card so far is in", () => {
		const { result } = renderHook(() => useFill(3, false))
		expect(result.current.full).toBe(false)
	})

	// A search typed during the fill and cleared again must not render the rest in one long task.
	it("goes on in slices when the list narrows and widens again", () => {
		const { result, rerender } = renderHook(({ total }) => useFill(total, true), {
			initialProps: { total: FILL_FIRST * 10 },
		})
		rerender({ total: 3 })
		expect(result.current).toMatchObject({ limit: FILL_FIRST, full: true })
		rerender({ total: FILL_FIRST * 10 })
		expect(result.current).toMatchObject({ limit: FILL_FIRST, full: false })
		nextSlice()
		expect(result.current.limit).toBe(FILL_FIRST + FILL_STEP)
	})

	it("renders every card at once when asked to", () => {
		const { result } = renderHook(() => useFill(FILL_FIRST * 10, true))
		act(() => result.current.all())
		expect(result.current).toMatchObject({ limit: Number.POSITIVE_INFINITY, full: true })
		expect(vi.getTimerCount()).toBe(0)
	})

	it("keeps filling as later chunks add cards before the list has settled", () => {
		const { result, rerender } = renderHook(({ total, settled }) => useFill(total, settled), {
			initialProps: { total: 3, settled: false },
		})
		act(() => vi.runAllTimers())
		expect(result.current.limit).toBe(FILL_FIRST)
		rerender({ total: FILL_FIRST + 1, settled: true })
		expect(result.current).toMatchObject({ limit: FILL_FIRST, full: false })
		nextSlice()
		expect(result.current.full).toBe(true)
	})

	it("stops scheduling when it unmounts", () => {
		const { unmount } = renderHook(() => useFill(FILL_FIRST * 3, true))
		unmount()
		expect(vi.getTimerCount()).toBe(0)
	})
})
