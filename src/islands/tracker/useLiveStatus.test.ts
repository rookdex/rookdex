// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { createElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SETTLE_MS, SPEECH_MS_PER_CHAR, useLiveStatus } from "./useLiveStatus"

function Parts({ text, name }: { text: string; name: string }) {
	return `${text} ${name}`
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe("useLiveStatus (tracker search spec §5)", () => {
	it("writes a typing result once typing has settled for 500 ms", () => {
		const { result } = renderHook(() => useLiveStatus())
		expect(SETTLE_MS).toBe(500)
		act(() => result.current.sayLater("3 results"))
		act(() => vi.advanceTimersByTime(499))
		expect(result.current.message).toBe("")
		act(() => vi.advanceTimersByTime(1))
		expect(result.current.message).toBe("3 results")
	})

	it("restarts the wait on every keystroke and keeps the last result", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayLater("12 results"))
		act(() => vi.advanceTimersByTime(300))
		act(() => result.current.sayLater("1 result"))
		act(() => vi.advanceTimersByTime(300))
		expect(result.current.message).toBe("")
		act(() => vi.advanceTimersByTime(200))
		expect(result.current.message).toBe("1 result")
	})

	it("lets a tick cancel a pending result", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayLater("1 result"))
		act(() => result.current.say("Wildlife: 1 of 2"))
		act(() => vi.advanceTimersByTime(1000))
		expect(result.current.message).toBe("Wildlife: 1 of 2")
	})

	it("drops a pending result on cancel", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayLater("1 result"))
		act(() => result.current.cancel())
		act(() => vi.advanceTimersByTime(1000))
		expect(result.current.message).toBe("")
	})

	it("gives every write a new key, so the region's content is new nodes each time", () => {
		const { result } = renderHook(() => useLiveStatus())
		const first = result.current.key
		act(() => result.current.say("Showing items for the Standard Edition"))
		const second = result.current.key
		expect(second).not.toBe(first)
		act(() => result.current.sayLater("1 result"))
		expect(result.current.key).toBe(second)
		act(() => vi.advanceTimersByTime(SETTLE_MS))
		expect(result.current.key).not.toBe(second)
		const third = result.current.key
		act(() => result.current.cancel())
		expect(result.current.key).toBe(third)
	})

	it("writes a queued text once the last line has had time to be spoken", () => {
		const { result } = renderHook(() => useLiveStatus())
		expect(SPEECH_MS_PER_CHAR).toBe(70)
		act(() => result.current.say("Animals: 1 of 2"))
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => vi.advanceTimersByTime(300))
		act(() => result.current.say("Animals: 2 of 2"))
		// 15 characters at 70 ms each.
		act(() => vi.advanceTimersByTime(1049))
		expect(result.current.message).toBe("Animals: 2 of 2")
		act(() => vi.advanceTimersByTime(1))
		expect(result.current.message).toBe("hint")
	})

	it("waits at least 500 ms after a short line", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.say("Hi"))
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => vi.advanceTimersByTime(499))
		expect(result.current.message).toBe("Hi")
		act(() => vi.advanceTimersByTime(1))
		expect(result.current.message).toBe("hint")
	})

	it("keeps a queued text waiting while busy() says so", () => {
		let busy = true
		const { result } = renderHook(() => useLiveStatus(() => busy))
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => vi.advanceTimersByTime(2000))
		expect(result.current.message).toBe("")
		busy = false
		act(() => vi.advanceTimersByTime(500))
		expect(result.current.message).toBe("hint")
	})

	it("lets a queued text wait for a pending result and for every hold", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayWhenQuiet("hint"))
		const releaseA = result.current.hold()
		const releaseB = result.current.hold()
		act(() => result.current.sayLater("1 result"))
		act(() => vi.advanceTimersByTime(500))
		expect(result.current.message).toBe("1 result")
		act(() => vi.advanceTimersByTime(1000))
		expect(result.current.message).toBe("1 result")
		act(() => releaseA())
		act(() => releaseA())
		act(() => vi.advanceTimersByTime(1000))
		expect(result.current.message).toBe("1 result")
		act(() => releaseB())
		// "1 result" is 8 characters at 70 ms each.
		act(() => vi.advanceTimersByTime(559))
		expect(result.current.message).toBe("1 result")
		act(() => vi.advanceTimersByTime(1))
		expect(result.current.message).toBe("hint")
	})

	it("still writes a queued text when the pending result it waited on is canceled", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayLater("1 result"))
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => result.current.cancel())
		act(() => vi.advanceTimersByTime(500))
		expect(result.current.message).toBe("hint")
	})

	it("withdraws a queued text before it is written", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => result.current.withdraw("hint"))
		act(() => vi.advanceTimersByTime(1000))
		expect(result.current.message).toBe("")
	})

	it("withdraws a written text and keeps a pending result", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => vi.advanceTimersByTime(500))
		expect(result.current.message).toBe("hint")
		act(() => result.current.sayLater("1 result"))
		act(() => result.current.withdraw("hint"))
		expect(result.current.message).toBe("")
		act(() => vi.advanceTimersByTime(500))
		expect(result.current.message).toBe("1 result")
	})

	it("leaves another line alone on withdraw", () => {
		const { result } = renderHook(() => useLiveStatus())
		act(() => result.current.say("Animals: 1 of 2"))
		act(() => result.current.withdraw("hint"))
		expect(result.current.message).toBe("Animals: 1 of 2")
	})

	it("times the wait after a message built from parts by the strings it holds", () => {
		const { result } = renderHook(() => useLiveStatus())
		// 10 + 10 characters of props at 70 ms each.
		act(() => result.current.say(createElement(Parts, { text: "0123456789", name: "abcdefghij" })))
		act(() => result.current.sayWhenQuiet("hint"))
		act(() => vi.advanceTimersByTime(1399))
		expect(result.current.message).not.toBe("hint")
		act(() => vi.advanceTimersByTime(1))
		expect(result.current.message).toBe("hint")
	})

	it("leaves no timer behind after unmount", () => {
		const { result, unmount } = renderHook(() => useLiveStatus())
		act(() => result.current.sayLater("1 result"))
		expect(vi.getTimerCount()).toBe(1)
		unmount()
		expect(vi.getTimerCount()).toBe(0)
	})

	it("starts no timer when a hold is released after unmount", () => {
		const { result, unmount } = renderHook(() => useLiveStatus())
		act(() => result.current.sayWhenQuiet("hint"))
		const release = result.current.hold()
		unmount()
		release()
		expect(vi.getTimerCount()).toBe(0)
	})
})
