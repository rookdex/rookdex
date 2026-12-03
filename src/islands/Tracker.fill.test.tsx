// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { SeedItem } from "../model/schema"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { TRACKER_VIEW_KEY } from "./seenFlag"
import { Tracker } from "./Tracker"
import { FILL_FIRST, FILL_STEP } from "./tracker/useFill"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const COUNT = FILL_FIRST * 2 + 24
// Zero-padded, so seed order (by name) is number order.
const card = (n: number): SeedItem => ({
	id: `collections/card-${String(n).padStart(3, "0")}`,
	category: "collections",
	group: "collectible-cards",
	name: `Card ${String(n).padStart(3, "0")}`,
	status: "confirmed",
	sources: [src],
})
const items = Array.from({ length: COUNT }, (_, n) => card(n + 1))
const last = items[COUNT - 1] as SeedItem
const boxes = () => document.querySelectorAll(".item-check").length

beforeEach(() => {
	resetBrowser()
	installSeed(items)
	Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
	// Unmount first: its cleanup cancels a held idle callback through the stubbed global.
	cleanup()
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

/**
 * jsdom has no idle callback, so the fill falls back to a timer and ends before a test can look.
 * This holds the idle callbacks in a queue the test runs by hand, one slice per run.
 */
function holdIdle() {
	const idle = new Map<number, IdleRequestCallback>()
	let next = 0
	vi.stubGlobal("requestIdleCallback", (work: IdleRequestCallback) => {
		idle.set(++next, work)
		return next
	})
	vi.stubGlobal("cancelIdleCallback", (id: number) => idle.delete(id))
	return () =>
		act(() => {
			const due = [...idle.values()]
			idle.clear()
			for (const work of due) work({ didTimeout: false, timeRemaining: () => 50 })
		})
}

describe("Filling the list in slices (tracker speed)", () => {
	it("renders the first screen of cards first, then one slice per idle callback", async () => {
		const runIdle = holdIdle()
		await renderReady(<Tracker locale="en" />, "Card 001")
		expect(boxes()).toBe(FILL_FIRST)
		runIdle()
		expect(boxes()).toBe(FILL_FIRST + FILL_STEP)
		runIdle()
		expect(boxes()).toBe(COUNT)
		// In seed order: the slices append, they never reorder.
		const ids = [...document.querySelectorAll(".item-check")].map((box) => box.id)
		expect(ids).toEqual(items.map((item) => `item-${item.id}`))
		expect(screen.getByText(`0 of ${COUNT}`, { selector: ".group-count" })).toBeTruthy()
	})

	// Waiting for the slices would leave the page at the top, and a tap meanwhile drops the arrival.
	it("renders every card at once for a #item- hash past the first slice, and focuses it", async () => {
		holdIdle()
		window.history.replaceState(null, "", `/en/tracker/#item-${last.id}`)
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(document.activeElement?.id).toBe(`item-${last.id}`))
		expect(boxes()).toBe(COUNT)
	})

	it("focuses a card in the first slice on arrival without waiting for the rest", async () => {
		holdIdle()
		window.history.replaceState(null, "", "/en/tracker/#item-collections/card-010")
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(document.activeElement?.id).toBe("item-collections/card-010"))
		expect(boxes()).toBe(FILL_FIRST)
	})

	it("renders every card at once for a saved scroll position, then restores it", async () => {
		holdIdle()
		sessionStorage.setItem(TRACKER_VIEW_KEY, JSON.stringify({ params: "", query: "", scroll: 900 }))
		let cardsAtScroll = -1
		vi.spyOn(window, "scrollTo").mockImplementation(() => {
			cardsAtScroll = boxes()
		})
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(cardsAtScroll).toBe(COUNT))
	})

	it("renders every card for a Last found jump to a card not yet in", async () => {
		const first = await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(boxes()).toBe(COUNT))
		const box = document.getElementById(`item-${last.id}`) as HTMLInputElement
		fireEvent.click(box)
		await waitFor(() => expect(box).toBeChecked())
		first.unmount()
		holdIdle()
		await renderReady(<Tracker locale="en" />, "Card 001")
		expect(boxes()).toBe(FILL_FIRST)
		const jump = await screen.findByRole("button", { name: /^Last found Card 120/ })
		fireEvent.click(jump)
		expect(boxes()).toBe(COUNT)
		expect(document.activeElement?.id).toBe(`item-${last.id}`)
	})

	it("keeps every card in place when a search is cleared after the fill", async () => {
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(boxes()).toBe(COUNT))
		const search = screen.getByRole("searchbox")
		fireEvent.change(search, { target: { value: "Card 007" } })
		await waitFor(() => expect(boxes()).toBe(1))
		fireEvent.change(search, { target: { value: "" } })
		await waitFor(() => expect(boxes()).toBe(COUNT))
	})
})
