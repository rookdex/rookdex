// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SeedItem } from "../model/schema"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { Tracker } from "./Tracker"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const card = (n: number, set?: string): SeedItem => ({
	id: `collections/card-${n}`,
	category: "collections",
	group: "collectible-cards",
	name: `Card ${n}`,
	status: "confirmed",
	sources: [src],
	...(set ? { set } : {}),
})
const items = [card(1, "flamingos"), card(2, "flamingos"), card(3, "gators"), card(4)]
const meta = {
	"collections/collectible-cards": {
		sets: [{ id: "flamingos", total: 24 }, { id: "gators" }],
		total: 480,
	},
}

beforeEach(() => {
	resetBrowser()
	installSeed(items, meta)
})

const set = (id: string) =>
	document.getElementById(`set-collections/collectible-cards/${id}`) as HTMLDetailsElement | null
const type = (value: string) =>
	fireEvent.change(screen.getByRole("searchbox"), { target: { value } })
const tick = async (id: string) => {
	const box = document.getElementById(`item-collections/${id}`) as HTMLInputElement
	fireEvent.click(box)
	await waitFor(() => expect(box).toBeChecked())
}

describe("Sets in the tracker (spec §3)", () => {
	it("folds each set in a details, open by default, after the loose items", async () => {
		await renderReady(<Tracker locale="en" />, "Card 1")
		const flamingos = set("flamingos")
		expect(flamingos?.tagName).toBe("DETAILS")
		expect(flamingos?.open).toBe(true)
		const summary = flamingos?.querySelector("summary") as HTMLElement
		expect(within(summary).getByRole("heading", { level: 4 }).textContent).toBe("flamingos")
		expect(summary.querySelector(":scope > h4")).not.toBeNull()
		expect(summary.querySelector(".set-count")?.textContent).toBe("0 of 2")
		expect(summary.querySelector(".set-bar")?.getAttribute("aria-hidden")).toBe("true")
		const order = [...document.querySelectorAll(".item-check")].map((box) => box.id)
		expect(order).toEqual([
			"item-collections/card-4",
			"item-collections/card-1",
			"item-collections/card-2",
			"item-collections/card-3",
		])
	})

	it("says how many are listed when a set or group is short", async () => {
		await renderReady(<Tracker locale="en" />, "Card 1")
		const note = set("flamingos")?.querySelector(".item-listed")
		expect(note?.textContent).toBe("Listed 2 of 24")
		// The note is the first line of the set body, outside the summary's name.
		expect(note?.closest("summary")).toBeNull()
		expect(set("flamingos")?.children[1]).toBe(note)
		expect(set("gators")?.querySelector(".item-listed")).toBeNull()
		const group = document.getElementById("group-collections/collectible-cards")?.closest("section")
		expect(group?.querySelector(":scope > .group-head .item-listed")?.textContent).toBe(
			"Listed 4 of 480"
		)
	})

	it("counts ticks in the set's summary and fills its bar", async () => {
		await renderReady(<Tracker locale="en" />, "Card 1")
		await tick("card-1")
		const flamingos = set("flamingos") as HTMLDetailsElement
		await waitFor(() => expect(flamingos.querySelector(".set-count")?.textContent).toBe("1 of 2"))
		expect((flamingos.querySelector(".set-fill") as HTMLElement).style.inlineSize).toBe(
			"max(2px, 50%)"
		)
	})

	it("counts a set's ticks and keeps the listed note when every listed item is ticked", async () => {
		// There is no completion marker: the count and bar carry it. Gators lists 1 of 1 with no game total.
		await renderReady(<Tracker locale="en" />, "Card 1")
		const gators = set("gators") as HTMLDetailsElement
		expect(gators.querySelector(".set-count")?.textContent).toBe("0 of 1")
		await tick("card-3")
		await waitFor(() => expect(gators.querySelector(".set-count")?.textContent).toBe("1 of 1"))
		expect((gators.querySelector(".set-fill") as HTMLElement).style.inlineSize).toBe(
			"max(2px, 100%)"
		)
		// Flamingos is short (2 of 24 listed): ticking both listed items fills the listed count
		// but the set still says it is short, so it is not complete.
		await tick("card-1")
		await tick("card-2")
		const flamingos = set("flamingos") as HTMLDetailsElement
		await waitFor(() => expect(flamingos.querySelector(".set-count")?.textContent).toBe("2 of 2"))
		expect(flamingos.querySelector(".item-listed")?.textContent).toBe("Listed 2 of 24")
	})

	it("floors the bar like the stats rail, so it is never full before every item is", async () => {
		resetBrowser()
		installSeed([card(1, "trio"), card(2, "trio"), card(3, "trio")])
		await renderReady(<Tracker locale="en" />, "Card 1")
		await tick("card-1")
		await tick("card-2")
		const trio = set("trio") as HTMLDetailsElement
		await waitFor(() => expect(trio.querySelector(".set-count")?.textContent).toBe("2 of 3"))
		expect((trio.querySelector(".set-fill") as HTMLElement).style.inlineSize).toBe("max(2px, 66%)")
	})

	it("leaves out the count and bar of a set with only uncounted items (editions)", async () => {
		resetBrowser()
		installSeed([
			{ ...card(1, "bonus"), uncounted: true },
			{ ...card(2, "bonus"), uncounted: true },
		])
		await renderReady(<Tracker locale="en" />, "Card 1")
		const bonus = set("bonus") as HTMLDetailsElement
		expect(bonus.querySelectorAll(".item-check")).toHaveLength(2)
		expect(bonus.querySelector(".set-count")).toBeNull()
		expect(bonus.querySelector(".set-bar")).toBeNull()
	})

	it("shows only the sets with a match while searching, and opens a set the reader closed", async () => {
		await renderReady(<Tracker locale="en" />, "Card 1")
		const flamingos = set("flamingos") as HTMLDetailsElement
		flamingos.open = false
		fireEvent(flamingos, new Event("toggle"))
		await waitFor(() => expect(set("flamingos")?.open).toBe(false))
		type("card 2")
		await waitFor(() => expect(set("flamingos")?.open).toBe(true))
		expect(set("gators")).toBeNull()
	})

	it("keeps a set closed when the list re-renders (the closed state survives a tick)", async () => {
		await renderReady(<Tracker locale="en" />, "Card 1")
		const gators = set("gators") as HTMLDetailsElement
		gators.open = false
		fireEvent(gators, new Event("toggle"))
		await waitFor(() => expect(set("gators")?.open).toBe(false))
		await tick("card-4")
		await waitFor(() => expect(document.querySelector(".group-count")?.textContent).toBe("1 of 4"))
		expect(set("gators")?.open).toBe(false)
	})
})

describe("Opening a closed set for a jump (spec §3)", () => {
	beforeEach(() => {
		Element.prototype.scrollIntoView = vi.fn()
		window.history.replaceState(null, "", "/en/tracker/")
	})

	it("opens a closed set for a Last found jump, focuses the checkbox and keeps the set open", async () => {
		await renderReady(<Tracker locale="en" />, "Card 1")
		fireEvent.click(document.getElementById("item-collections/card-3") as HTMLInputElement)
		const jump = await screen.findByRole("button", { name: /^Last found Card 3/ })
		const gators = set("gators") as HTMLDetailsElement
		gators.open = false
		fireEvent(gators, new Event("toggle"))
		await waitFor(() => expect(set("gators")?.open).toBe(false))
		fireEvent.click(jump)
		expect(set("gators")?.open).toBe(true)
		expect(document.activeElement?.id).toBe("item-collections/card-3")
		// Fired by hand so the test does not depend on when jsdom queues its own toggle event.
		fireEvent(gators, new Event("toggle"))
		await tick("card-4")
		await waitFor(() => expect(document.querySelector(".group-count")?.textContent).toBe("2 of 4"))
		expect(set("gators")?.open).toBe(true)
	})

	it("marks seed text as English on nb and links the book to the Dex card", async () => {
		await renderReady(<Tracker locale="nb" />, "Card 1")
		const box = document.getElementById("item-collections/card-1") as HTMLInputElement
		const row = box.closest("li") as HTMLElement
		expect(row.querySelector("label")?.getAttribute("lang")).toBe("en")
		const book = row.querySelector("a.item-book")
		expect(book?.getAttribute("href")).toBe("/nb/dex/collections/#collections/card-1")
		expect(book?.querySelector(".visually-hidden [lang='en']")?.textContent).toBe("Card 1")
		const report = row.querySelector("a[target='_blank'] .visually-hidden")
		expect(report?.textContent).toBe("Meld fra om feil i Card 1 på GitHub (åpnes i ny fane)")
		expect(report?.querySelector("[lang='en']")?.textContent).toBe("Card 1")
		await tick("card-1")
		await waitFor(() =>
			expect(document.querySelector(".last-found-name")?.getAttribute("lang")).toBe("en")
		)
		expect(document.querySelector(".find-name")?.getAttribute("lang")).toBe("en")
	})

	// A pin, not a red test: sets start open, so this passes before the change. It holds that
	// the arrival still focuses a checkbox inside a set.
	it("keeps focusing an item inside a set on arrival from a #item- hash", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-collections/card-1")
		await renderReady(<Tracker locale="en" />, "Card 1")
		await waitFor(() => expect(document.activeElement?.id).toBe("item-collections/card-1"))
		expect(set("flamingos")?.open).toBe(true)
	})
})
