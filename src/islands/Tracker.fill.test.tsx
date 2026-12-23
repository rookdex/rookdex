// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { SeedItem } from "../model/schema"
import { scrollNear, stubIntersection } from "../test/intersection"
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
const ids = () => [...document.querySelectorAll(".item-check")].map((box) => box.id)
const status = () => screen.getByRole("status")
const type = (value: string) =>
	fireEvent.change(screen.getByRole("searchbox"), { target: { value } })
const press = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }))
const savedView = () => JSON.parse(sessionStorage.getItem(TRACKER_VIEW_KEY) ?? "null")

beforeEach(() => {
	resetBrowser()
	installSeed(items)
	stubIntersection()
	Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
	cleanup()
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe("Rendering the list as the reader scrolls (tracker scale)", () => {
	it("renders the first screen, and one more step each time the end comes within reach", async () => {
		await renderReady(<Tracker locale="en" />, "Card 001")
		expect(boxes()).toBe(FILL_FIRST)
		// Nothing more renders while the reader stays at the top.
		await new Promise((resolve) => setTimeout(resolve, 50))
		expect(boxes()).toBe(FILL_FIRST)
		scrollNear()
		expect(boxes()).toBe(FILL_FIRST + FILL_STEP)
		scrollNear()
		expect(boxes()).toBe(COUNT)
		// In seed order: each step appends, it never reorders.
		expect(ids()).toEqual(items.map((item) => `item-${item.id}`))
		// The element the observer watches goes once every card is in.
		expect(document.querySelector(".fill-more")).toBeNull()
	})

	it("counts every item, rendered or not", async () => {
		await renderReady(<Tracker locale="en" />, "Card 001")
		expect(screen.getByText(`0 of ${COUNT}`, { selector: ".group-count" })).toBeTruthy()
		fireEvent.click(screen.getByRole("checkbox", { name: "Card 001" }))
		await waitFor(() =>
			expect(screen.getByText(`1 of ${COUNT}`, { selector: ".group-count" })).toBeTruthy()
		)
		expect(boxes()).toBe(FILL_FIRST)
	})

	it("searches every item, so a card past the first screen is found and the count is spoken from the data", async () => {
		await renderReady(<Tracker locale="en" />, "Card 001")
		type("Card 120")
		expect(ids()).toEqual([`item-${last.id}`])
		type("Card")
		await waitFor(() => expect(status()).toHaveTextContent(`${COUNT} results`))
		expect(boxes()).toBe(FILL_FIRST)
	})

	// A tile tap on a list scrolled far would otherwise render every card of the new view at once.
	it("starts a new view at the first screen", async () => {
		await renderReady(<Tracker locale="en" />, "Card 001")
		scrollNear()
		expect(boxes()).toBe(FILL_FIRST + FILL_STEP)
		type("Card")
		expect(boxes()).toBe(FILL_FIRST)
		type("")
		expect(boxes()).toBe(FILL_FIRST)
	})

	it("renders through to a #item- card past the first screen, and focuses it", async () => {
		window.history.replaceState(null, "", `/en/tracker/#item-${last.id}`)
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(document.activeElement?.id).toBe(`item-${last.id}`))
		expect(boxes()).toBe(COUNT)
	})

	it("renders no further than the #item- card it arrives at", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-collections/card-060")
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(document.activeElement?.id).toBe("item-collections/card-060"))
		expect(boxes()).toBe(60)
	})

	it("focuses a card in the first screen on arrival without rendering more", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-collections/card-010")
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(document.activeElement?.id).toBe("item-collections/card-010"))
		expect(boxes()).toBe(FILL_FIRST)
	})

	it("saves the cards on the page with the view", async () => {
		await renderReady(<Tracker locale="en" />, "Card 001")
		scrollNear()
		window.dispatchEvent(new Event("pagehide"))
		expect(savedView()).toMatchObject({ scroll: 0, cards: FILL_FIRST + FILL_STEP })
	})

	it("renders the cards a saved view had before it scrolls back", async () => {
		sessionStorage.setItem(
			TRACKER_VIEW_KEY,
			JSON.stringify({ params: "", query: "", scroll: 900, cards: FILL_FIRST + FILL_STEP })
		)
		let cardsAtScroll = -1
		vi.spyOn(window, "scrollTo").mockImplementation(() => {
			cardsAtScroll = boxes()
		})
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(cardsAtScroll).toBe(FILL_FIRST + FILL_STEP))
		expect(window.scrollTo).toHaveBeenCalledWith({ top: 900, behavior: "instant" })
	})

	it("renders every card for a saved scroll from a view saved without a card count", async () => {
		sessionStorage.setItem(TRACKER_VIEW_KEY, JSON.stringify({ params: "", query: "", scroll: 900 }))
		let cardsAtScroll = -1
		vi.spyOn(window, "scrollTo").mockImplementation(() => {
			cardsAtScroll = boxes()
		})
		await renderReady(<Tracker locale="en" />, "Card 001")
		await waitFor(() => expect(cardsAtScroll).toBe(COUNT))
	})

	it("renders through to the card for a Last found jump past the cards on the page", async () => {
		const first = await renderReady(<Tracker locale="en" />, "Card 001")
		scrollNear()
		scrollNear()
		const box = document.getElementById(`item-${last.id}`) as HTMLInputElement
		fireEvent.click(box)
		await waitFor(() => expect(box).toBeChecked())
		first.unmount()
		await renderReady(<Tracker locale="en" />, "Card 001")
		expect(boxes()).toBe(FILL_FIRST)
		const jump = await screen.findByRole("button", { name: /^Last found Card 120/ })
		fireEvent.click(jump)
		expect(boxes()).toBe(COUNT)
		expect(document.activeElement?.id).toBe(`item-${last.id}`)
	})
})

describe("Group and type chips with the list rendered as the reader scrolls", () => {
	// 120 birds in two types, then five reptiles: under All, the reptiles and the second type sit
	// past the first screen.
	const bird = (n: number): SeedItem => ({
		id: `wildlife/bird-${String(n).padStart(3, "0")}`,
		category: "animals",
		group: "birds",
		name: `Bird ${String(n).padStart(3, "0")}`,
		status: "confirmed",
		set: n <= 100 ? "gulls" : "owls",
		sources: [src],
	})
	const reptile = (n: number): SeedItem => ({
		id: `wildlife/reptile-${n}`,
		category: "animals",
		group: "reptiles-amphibians",
		name: `Reptile ${n}`,
		status: "confirmed",
		sources: [src],
	})
	const animals = [
		...Array.from({ length: 120 }, (_, n) => bird(n + 1)),
		...Array.from({ length: 5 }, (_, n) => reptile(n + 1)),
	]

	beforeEach(() => {
		installSeed(animals, { "animals/birds": { sets: [{ id: "gulls" }, { id: "owls" }] } })
	})

	it("shows a group past the first screen when its chip is pressed, and starts the next at the first screen", async () => {
		await renderReady(<Tracker locale="en" />, "Bird 001")
		expect(boxes()).toBe(FILL_FIRST)
		press(/^Animals,/)
		press(/^Reptiles & Amphibians,/)
		expect(ids()).toEqual(animals.slice(120).map((item) => `item-${item.id}`))
		press(/^Birds,/)
		expect(boxes()).toBe(FILL_FIRST)
		scrollNear()
		expect(boxes()).toBe(FILL_FIRST + FILL_STEP)
	})

	it("shows a type past the first screen when its chip is pressed", async () => {
		await renderReady(<Tracker locale="en" />, "Bird 001")
		press(/^Animals,/)
		press(/^Birds,/)
		press(/^owls,/)
		expect(ids()).toEqual(animals.slice(100, 120).map((item) => `item-${item.id}`))
	})
})
