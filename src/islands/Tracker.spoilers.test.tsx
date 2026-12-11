// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import type { ReactElement } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { setDone } from "../model/progress"
import type { SeedItem } from "../model/schema"
import { openStore } from "../model/store"
import { stubIntersection } from "../test/intersection"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { HIDE_FOUND_KEY, SPOILER_LISTS_KEY } from "./seenFlag"
import { Tracker } from "./Tracker"
import { FILL_FIRST } from "./tracker/useFill"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const contact = (n: number, name: string, extra: Partial<SeedItem> = {}): SeedItem => ({
	id: `contacts/story-contact-${n}`,
	category: "contacts",
	group: "contacts",
	name,
	status: "confirmed",
	sources: [src],
	...extra,
})
const spoilerItems: SeedItem[] = [
	contact(0, "Known"),
	contact(1, "Secret one", { spoiler: "story" }),
	contact(2, "Secret two", { spoiler: "story" }),
	{
		id: "story/story-beat-1",
		category: "story",
		group: "chapter-1",
		name: "Secret beat",
		status: "confirmed",
		sources: [src],
		spoiler: "story",
	},
	{
		id: "vehicles/alpha",
		category: "vehicles",
		group: "cars",
		name: "Alpha",
		status: "confirmed",
		sources: [src],
	},
]
const status = () => screen.getByRole("status")
const ready = () => renderReady(<Tracker locale="en" />, "Alpha")
const search = () => screen.getByRole("searchbox")
const type = (value: string) => fireEvent.change(search(), { target: { value } })

/** Puts the default profile in the store before the island opens it, with this edition. */
async function seedProfile(edition?: "standard" | "ultimate") {
	const db = await openStore(indexedDB)
	await db.put("profiles", {
		id: "p1",
		name: "Player 1",
		created_at: "2026-09-01T00:00:00.000Z",
		...(edition ? { edition } : {}),
	})
	db.close()
}

/** A done record for profile p1, written before the island opens the store. */
async function markDone(id: string) {
	const db = await openStore(indexedDB)
	await setDone(db, "p1", id, true, new Date("2026-12-01T12:00:00.000Z"))
	db.close()
}

/** Renders and waits for the store, for a view with no card to wait for. */
async function renderSettled(ui: ReactElement) {
	const view = render(ui)
	await waitFor(() =>
		expect(view.container.querySelector(".tracker")).toHaveAttribute("aria-busy", "false")
	)
	return view
}

beforeEach(() => {
	resetBrowser()
	installSeed(spoilerItems)
	Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
	cleanup()
	window.history.replaceState(null, "", "/")
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe("hidden lists (spoiler switch spec §5)", () => {
	it("ends each list with a more-hidden line and names no hidden item", async () => {
		await ready()
		expect(await screen.findByText("2 more hidden as spoilers")).toBeTruthy()
		expect(screen.getByText("1 more hidden as a spoiler")).toBeTruthy()
		expect(document.body.textContent).not.toMatch(/Secret/)
		expect(document.getElementById("group-story/chapter-1")).not.toBeNull()
		expect(screen.queryByText("Nothing here yet.")).toBeNull()
	})

	it("names a Show with its category when two categories share a group name", async () => {
		installSeed([
			...spoilerItems,
			{ ...contact(5, "Secret five", { spoiler: "story" }), category: "story", group: "contacts" },
		])
		await ready()
		expect(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" })).toBeTruthy()
		expect(screen.getByRole("button", { name: "Show 1 hidden in story · Contacts" })).toBeTruthy()
	})

	it("a category whose items are all hidden renders its header and lines", async () => {
		window.history.replaceState(null, "", "/en/tracker/?show=story")
		await renderSettled(<Tracker locale="en" />)
		expect(await screen.findByText("1 more hidden as a spoiler")).toBeTruthy()
		expect(screen.queryByText("Nothing here yet.")).toBeNull()
	})

	it("Show opens the list, focuses its first item, announces and saves", async () => {
		await ready()
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-1"))
		expect(screen.getByLabelText("Secret two")).toBeTruthy()
		expect(screen.queryByText("2 more hidden as spoilers")).toBeNull()
		expect(screen.getByText("1 more hidden as a spoiler")).toBeTruthy()
		await waitFor(() => expect(status().textContent).toBe("2 items shown"))
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBe('["contacts/contacts"]')
	})

	it("still reveals and says why when storage refuses the write", async () => {
		await ready()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("QuotaExceededError")
		})
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(screen.getByLabelText("Secret one")).toBeTruthy()
		await waitFor(() =>
			expect(status().textContent).toBe(
				"2 items shown Couldn't save. Your browser blocks storage, so spoilers stay hidden on the next page."
			)
		)
	})

	it("says why in Norwegian when storage refuses the write", async () => {
		await renderReady(<Tracker locale="nb" />, "Alpha")
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("QuotaExceededError")
		})
		fireEvent.click(await screen.findByRole("button", { name: "Vis 2 skjulte i Kontakter" }))
		await waitFor(() =>
			expect(status().textContent).toBe(
				"2 ting vises Kunne ikke lagre. Nettleseren blokkerer lagring, så spoilere er skjult igjen på neste side."
			)
		)
	})

	it("gives every Show button its own name", async () => {
		await ready()
		const names = (await screen.findAllByRole("button", { name: /^Show / })).map(
			(b) => b.getAttribute("aria-label") ?? b.textContent
		)
		expect(names.length).toBe(2)
		expect(new Set(names).size).toBe(names.length)
	})

	it("masks a hidden find in Last found and the rail", async () => {
		await seedProfile()
		await markDone("contacts/story-contact-1")
		await ready()
		expect(document.querySelector(".last-found-name")?.textContent).toBe("A hidden item")
		expect(document.querySelector(".last-found-name")?.hasAttribute("lang")).toBe(false)
		expect(document.querySelector(".find-name")?.textContent).toBe("A hidden item")
		expect(document.body.textContent).not.toMatch(/Secret one/)
	})

	it("keeps the line on screen with Hide found on and every listed card found", async () => {
		await seedProfile()
		await markDone("contacts/story-contact-0")
		await markDone("vehicles/alpha")
		localStorage.setItem(HIDE_FOUND_KEY, "1")
		window.history.replaceState(null, "", "/en/tracker/?show=contacts")
		await renderSettled(<Tracker locale="en" />)
		expect(await screen.findByText("2 more hidden as spoilers")).toBeTruthy()
		expect(screen.getByRole("button", { name: "Show 2 hidden in Contacts" })).toBeTruthy()
		expect(screen.queryByText(/Everything that matches is found/)).toBeNull()
		expect(screen.queryByText("Nothing here yet.")).toBeNull()
	})

	it("focuses Hide found when every revealed item is found and hidden", async () => {
		await seedProfile()
		for (const n of [0, 1, 2]) await markDone(`contacts/story-contact-${n}`)
		localStorage.setItem(HIDE_FOUND_KEY, "1")
		await ready()
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Hide found/ }))
		await waitFor(() =>
			expect(status().textContent).toBe(
				"Everything that matches is found. Turn off Hide found to see it."
			)
		)
		expect(status().textContent).not.toMatch(/items shown/)
	})
})

describe("a link to a hidden item (spoiler switch spec §5)", () => {
	it("says why without the name, and Show focuses the item", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-2")
		await ready()
		const line = await waitFor(() => {
			const found = document.querySelector(".spoiler-hidden")
			expect(found).toBeTruthy()
			return found as HTMLElement
		})
		expect(line.textContent).not.toMatch(/Secret/)
		await waitFor(() => expect(status().textContent).toBe("This item is hidden as a spoiler."))
		fireEvent.click(within(line).getByRole("button", { name: "Show the linked item" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-2"))
		expect(document.querySelector(".spoiler-hidden")).toBeNull()
		await waitFor(() => expect(status().textContent).toBe("2 items shown"))
	})

	it("points the link Show at the results area, which exists", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-2")
		await ready()
		const line = await waitFor(() => {
			const found = document.querySelector(".spoiler-hidden")
			expect(found).toBeTruthy()
			return found as HTMLElement
		})
		const target = within(line).getByRole("button").getAttribute("aria-controls") ?? ""
		expect(document.getElementById(target)).toBeTruthy()
	})

	it("focuses an item in a closed group", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-2")
		await ready()
		const summary = document
			.getElementById("group-contacts/contacts")
			?.closest("summary") as HTMLElement
		fireEvent.click(summary)
		await waitFor(() => expect(summary.closest("details")?.open).toBe(false))
		fireEvent.click(await screen.findByRole("button", { name: "Show the linked item" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-2"))
	})

	it("wins over the edition line, then hands focus to it", async () => {
		installSeed([
			...spoilerItems,
			contact(7, "Ultimate secret", { spoiler: "story", edition: "ultimate", uncounted: true }),
		])
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-7")
		await seedProfile("standard")
		await ready()
		await waitFor(() => expect(document.querySelector(".spoiler-hidden")).toBeTruthy())
		expect(document.querySelector(".edition-hidden")).toBeNull()
		await waitFor(() => expect(status().textContent).toBe("This item is hidden as a spoiler."))
		expect(status().textContent).not.toMatch(/Ultimate secret/)
		fireEvent.click(screen.getByRole("button", { name: "Show the linked item" }))
		const edition = await waitFor(() => {
			const found = document.querySelector(".edition-hidden button")
			expect(found).toBeTruthy()
			return found
		})
		expect(document.activeElement).toBe(edition)
		await waitFor(() => expect(status().textContent).toMatch(/^Ultimate secret needs the/))
	})

	it("renders through to a linked item past the cards on the page", async () => {
		stubIntersection()
		const many = Array.from({ length: FILL_FIRST * 2 }, (_, n) =>
			contact(100 + n, `Contact ${String(n).padStart(3, "0")}`)
		)
		installSeed([...many, contact(999, "Zebra secret", { spoiler: "story" })])
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-999")
		await renderReady(<Tracker locale="en" />, "Contact 000")
		expect(document.querySelectorAll(".item-check").length).toBe(FILL_FIRST)
		fireEvent.click(await screen.findByRole("button", { name: "Show the linked item" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-999"))
	})
})

describe("search and hidden items (spoiler switch spec §5)", () => {
	it("says how many match per list and never lists them", async () => {
		await ready()
		type("secret")
		expect(await screen.findByText("2 matches hidden in Contacts")).toBeTruthy()
		expect(screen.getByText("1 match hidden in chapter-1")).toBeTruthy()
		expect(screen.queryByLabelText("Secret one")).toBeNull()
		expect(screen.queryByText(/No match for/)).toBeNull()
		expect(document.body.textContent).not.toMatch(/Secret/)
		fireEvent.keyDown(search(), { key: "Enter" })
		await waitFor(() =>
			expect(status().textContent).toBe("No results you can see. 3 are hidden as spoilers.")
		)
	})

	it("adds the hidden matches to the spoken results", async () => {
		installSeed([
			...spoilerItems,
			{
				id: "vehicles/secret-garden",
				category: "vehicles",
				group: "cars",
				name: "Secret garden",
				status: "confirmed",
				sources: [src],
			},
		])
		await ready()
		type("secret")
		fireEvent.keyDown(search(), { key: "Enter" })
		await waitFor(() =>
			expect(status().textContent).toBe("1 result. 3 more are hidden as spoilers.")
		)
	})

	it("points each Show at the results area, which exists", async () => {
		await ready()
		type("secret")
		const button = await screen.findByRole("button", { name: "Show 2 hidden in Contacts" })
		const target = button.getAttribute("aria-controls") ?? ""
		expect(target).not.toBe("")
		expect(document.getElementById(target)).toBeTruthy()
	})

	it("adds the hidden matches to the outside-your-filters result", async () => {
		installSeed([
			...spoilerItems,
			{
				id: "contacts/secret-garden",
				category: "contacts",
				group: "contacts",
				name: "Secret garden",
				status: "confirmed",
				sources: [src],
			},
		])
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles")
		await ready()
		type("secret")
		fireEvent.keyDown(search(), { key: "Enter" })
		await waitFor(() =>
			expect(status().textContent).toBe(
				"No results inside your filters. 1 outside them. 3 more are hidden as spoilers."
			)
		)
	})

	it("Show reveals only the matched items, writes nothing, and leaves the other list hidden", async () => {
		await ready()
		type("secret")
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-1"))
		expect(screen.getByText("1 match hidden in chapter-1")).toBeTruthy()
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBeNull()
		await waitFor(() => expect(status().textContent).toBe("2 items shown"))
	})

	it("hides the revealed items in the same render as a new query", async () => {
		await ready()
		type("secret")
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(screen.getByLabelText("Secret one")).toBeTruthy()
		type("secret o")
		expect(screen.queryByLabelText("Secret one")).toBeNull()
		type("secret")
		expect(screen.queryByLabelText("Secret one")).toBeNull()
	})

	it("clearing the query hides search-revealed items again and keeps their ticks", async () => {
		await ready()
		type("secret")
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		fireEvent.click(screen.getByLabelText("Secret one"))
		await waitFor(() =>
			expect((screen.getByLabelText("Secret one") as HTMLInputElement).checked).toBe(true)
		)
		type("")
		await waitFor(() => expect(screen.queryByLabelText("Secret one")).toBeNull())
		expect(screen.getByText("2 more hidden as spoilers")).toBeTruthy()
		expect(
			document.querySelector('[aria-labelledby="cat-contacts"] .cat-count')?.textContent
		).toMatch(/^1 of 3/)
	})

	it("focuses Hide found and says all found when the revealed matches are found and hidden", async () => {
		await seedProfile()
		for (const n of [1, 2]) await markDone(`contacts/story-contact-${n}`)
		localStorage.setItem(HIDE_FOUND_KEY, "1")
		await ready()
		type("secret")
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Hide found/ }))
		await waitFor(() =>
			expect(status().textContent).toBe(
				"Everything that matches is found. Turn off Hide found to see it."
			)
		)
	})

	it("adds the hidden spoiler count to the all-found line when other matches stay hidden", async () => {
		installSeed([
			contact(0, "Known"),
			contact(1, "Secret one"),
			contact(2, "Secret two", { spoiler: "story" }),
			spoilerItems[4],
		])
		await seedProfile()
		await markDone("contacts/story-contact-1")
		localStorage.setItem(HIDE_FOUND_KEY, "1")
		await ready()
		type("secret")
		await waitFor(() =>
			expect(status().textContent).toBe(
				"Everything that matches is found. Turn off Hide found to see it. 1 more is hidden as a spoiler."
			)
		)
	})

	it("joins matches outside the filters to the elsewhere line and focuses Clear filters", async () => {
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles")
		await ready()
		type("secret")
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(screen.getByText(/^2 more outside your filters/)).toBeTruthy()
		expect(document.activeElement).toBe(screen.getByRole("button", { name: "Clear filters" }))
		await waitFor(() => expect(status().textContent).toBe("2 items shown"))
	})
})
