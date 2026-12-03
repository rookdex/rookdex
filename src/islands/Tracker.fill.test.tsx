// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from "@testing-library/react"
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
	vi.unstubAllGlobals()
})

describe("Filling the list in slices (tracker speed)", () => {
	it("renders the first screen of cards first, then one slice per idle callback", async () => {
		// jsdom has no idle callback; a queue run by hand shows each slice.
		const idle = new Map<number, IdleRequestCallback>()
		let next = 0
		vi.stubGlobal("requestIdleCallback", (work: IdleRequestCallback) => {
			idle.set(++next, work)
			return next
		})
		vi.stubGlobal("cancelIdleCallback", (id: number) => idle.delete(id))
		await renderReady(<Tracker locale="en" />, "Card 001")
		expect(boxes()).toBe(FILL_FIRST)
		const runIdle = () =>
			act(() => {
				const due = [...idle.values()]
				idle.clear()
				for (const work of due) work({ didTimeout: false, timeRemaining: () => 50 })
			})
		runIdle()
		expect(boxes()).toBe(FILL_FIRST + FILL_STEP)
		runIdle()
		expect(boxes()).toBe(COUNT)
		// In seed order: the slices append, they never reorder.
		const ids = [...document.querySelectorAll(".item-check")].map((box) => box.id)
		expect(ids).toEqual(items.map((item) => `item-${item.id}`))
		expect(screen.getByText(`0 of ${COUNT}`, { selector: ".group-count" })).toBeTruthy()
	})

	it("focuses a card past the first slices on arrival from a #item- hash", async () => {
		window.history.replaceState(null, "", `/en/tracker/#item-${last.id}`)
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(document.activeElement?.id).toBe(`item-${last.id}`))
	})

	it("restores the saved scroll position only once every card is in", async () => {
		sessionStorage.setItem(TRACKER_VIEW_KEY, JSON.stringify({ params: "", query: "", scroll: 900 }))
		const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
		let cardsAtScroll = -1
		scrollTo.mockImplementation(() => {
			cardsAtScroll = boxes()
		})
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 900, behavior: "instant" }))
		expect(cardsAtScroll).toBe(COUNT)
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
