// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"
import type { SeedItem } from "../model/schema"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { Tracker } from "./Tracker"

beforeEach(resetBrowser)

const ready = (locale: "en" | "nb" = "en") => renderReady(<Tracker locale={locale} />)

describe("Profile button while loading (final review E2)", () => {
	it("paints no name-less trigger before the profile is known", async () => {
		render(<Tracker locale="en" />)
		expect(screen.queryByRole("button", { name: /^Profile:/ })).toBeNull()
		expect(document.querySelector(".avatar")).toBeNull()
		expect(await screen.findByRole("button", { name: "Profile: Player 1" })).toBeInTheDocument()
	})
})

describe("Tracker list", () => {
	it("renders one card per item, with a book link and a flag instead of source links", async () => {
		await ready()
		expect(screen.getByRole("heading", { name: "Animals", level: 2 })).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: /reptiles/i, level: 3 })).toBeInTheDocument()
		expect(screen.getByText("Expected, as in GTA V")).toBeInTheDocument()
		expect(document.querySelectorAll("li.item")).toHaveLength(3)
		expect(screen.queryByRole("link", { name: "Site" })).toBeNull()

		const book = screen.getByRole("link", { name: "In the Dex: Pelican" })
		expect(book).toHaveAttribute("href", "/en/dex/animals/#wildlife/pelican")
		expect(book).not.toHaveAttribute("aria-label")
		expect(book.querySelector(".tip")).toHaveAttribute("aria-hidden", "true")
		expect(book.querySelector(".tip")).toHaveTextContent("In the Dex")

		const flag = screen.getByRole("link", {
			name: "Report a problem with Pelican on GitHub (opens in a new tab)",
		})
		expect(flag).toHaveAttribute("target", "_blank")
		expect(flag).toHaveAttribute("rel", "noopener noreferrer")
		expect(new URL(flag.getAttribute("href") ?? "").searchParams.get("item")).toBe(
			"wildlife/pelican"
		)
		expect(flag.querySelector(".tip")).toHaveTextContent("Report")
		expect(screen.getAllByRole("link", { name: /^Report a problem with/ })).toHaveLength(3)
	})

	it("toggles an item from its label, and a flag tap doesn't toggle it", async () => {
		await ready()
		fireEvent.click(screen.getByText("Pelican", { selector: "label" }))
		// The tick goes through IndexedDB before the controlled checkbox re-renders.
		await waitFor(() => expect(screen.getByRole("checkbox", { name: "Pelican" })).toBeChecked())

		const flag = screen.getByRole("link", { name: /^Report a problem with Bike/ })
		fireEvent.click(flag)
		expect(screen.getByRole("checkbox", { name: "Bike" })).not.toBeChecked()
	})

	it("ticking announces the category count in the live region", async () => {
		await ready()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Animals: 1 of 2"))
		expect(screen.getByRole("checkbox", { name: "American alligator" })).toBeChecked()
	})
})

describe("Category toggles", () => {
	it("start on All, mirror to ?show=, and All clears", async () => {
		await ready()
		const all = screen.getByRole("button", { name: /^All,/ })
		const vehicles = screen.getByRole("button", { name: /^Vehicles,/ })
		expect(all).toHaveAttribute("aria-pressed", "true")
		fireEvent.click(vehicles)
		expect(vehicles).toHaveAttribute("aria-pressed", "true")
		expect(all).toHaveAttribute("aria-pressed", "false")
		expect(window.location.search).toBe("?show=vehicles")
		expect(screen.queryByRole("heading", { name: "Animals", level: 2 })).not.toBeInTheDocument()
		fireEvent.click(all)
		expect(all).toHaveAttribute("aria-pressed", "true")
		expect(window.location.search).toBe("")
	})

	it("ends the tile row with the last category, with no Sources tile", async () => {
		await ready()
		const nav = screen.getByRole("navigation", { name: "Categories" })
		expect(nav.querySelector("a")).toBeNull()
		const items = [...nav.querySelectorAll("li")]
		expect(items[items.length - 1].firstElementChild).toHaveAttribute("aria-pressed")
	})

	it("reads a deep link and drops unknown ids", async () => {
		window.history.replaceState(null, "", "/en/tracker/?show=animals,evil")
		await ready()
		expect(screen.getByRole("button", { name: /^Animals,/ })).toHaveAttribute(
			"aria-pressed",
			"true"
		)
		expect(screen.getByRole("button", { name: /^All,/ })).toHaveAttribute("aria-pressed", "false")
		expect(window.location.search).toBe("?show=animals")
	})

	it("keeps the whole category in a tile's count with Hide found on", async () => {
		await ready()
		fireEvent.click(screen.getByRole("button", { name: "Hide found" }))
		fireEvent.click(screen.getByRole("checkbox", { name: "Bike" }))
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Vehicles, 1 of 1" })).toBeInTheDocument()
		)
		expect(screen.getByRole("button", { name: "All, 1 of 3" })).toBeInTheDocument()
	})

	it("has no Rumours link now that News is a tab", async () => {
		await ready()
		expect(screen.queryByRole("link", { name: "Rumours" })).toBeNull()
	})
})

describe("Tracker accessibility", () => {
	it("has no axe violations", async () => {
		const { container } = await ready()
		expect(await axe(container)).toHaveNoViolations()
	})
})

describe("Arriving from the Sources page (feedback spec §4)", () => {
	const scroll = vi.fn()
	beforeEach(() => {
		scroll.mockClear()
		Element.prototype.scrollIntoView = scroll
	})

	it("waits for the store, then focuses the checkbox once, even with a slash in the id", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-wildlife/pelican")
		render(<Tracker locale="en" />)
		const box = await screen.findByRole("checkbox", { name: "Pelican" })
		await waitFor(() => expect(document.activeElement).toBe(box))
		expect(box).toBeEnabled()
		expect(scroll).toHaveBeenCalledOnce()
		expect(scroll).toHaveBeenCalledWith({ block: "center" })
	})

	it("asks for a visible focus ring, because a focus right after load is not keyboard focus", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-wildlife/pelican")
		const focus = vi.spyOn(HTMLElement.prototype, "focus")
		try {
			render(<Tracker locale="en" />)
			const box = await screen.findByRole("checkbox", { name: "Pelican" })
			await waitFor(() => expect(document.activeElement).toBe(box))
			const call = focus.mock.contexts.indexOf(box)
			expect(call).toBeGreaterThanOrEqual(0)
			expect(focus.mock.calls[call][0]).toEqual({ preventScroll: true, focusVisible: true })
		} finally {
			focus.mockRestore()
		}
	})

	it("marks the card you land on, and unmarks it when the checkbox loses focus", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-wildlife/pelican")
		render(<Tracker locale="en" />)
		const box = await screen.findByRole("checkbox", { name: "Pelican" })
		await waitFor(() => expect(document.activeElement).toBe(box))
		const card = box.closest(".item")
		expect(card).toHaveAttribute("data-arrived")
		expect(document.querySelectorAll("[data-arrived]")).toHaveLength(1)
		box.blur()
		expect(card).not.toHaveAttribute("data-arrived")
	})

	it("marks no card when the hash names nothing", async () => {
		window.history.replaceState(null, "", "/en/tracker/#nothing")
		await ready()
		expect(document.querySelector("[data-arrived]")).toBeNull()
	})

	it.each(["#item-wildlife/dodo", "#item-%", "#nothing"])(
		"does nothing for %j and the tracker stays mounted",
		async (hash) => {
			window.history.replaceState(null, "", `/en/tracker/${hash}`)
			await ready()
			expect(document.activeElement).toBe(document.body)
			expect(scroll).not.toHaveBeenCalled()
			expect(screen.getByRole("checkbox", { name: "Pelican" })).toBeInTheDocument()
		}
	)
})

describe("Overall heading (dashboard spec §4, refresh spec §5.2)", () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	it("is plain text before launch", async () => {
		// Only Date is faked: fake-indexeddb and Testing Library keep their real timers.
		vi.useFakeTimers({ toFake: ["Date"] })
		vi.setSystemTime(new Date("2026-11-18T12:00:00Z"))
		await renderReady(<Tracker locale="en" />)
		expect(screen.queryByRole("link", { name: "Overall" })).toBeNull()
	})

	it("links to the hub from launch on", async () => {
		vi.useFakeTimers({ toFake: ["Date"] })
		vi.setSystemTime(new Date("2026-11-19T00:00:00+01:00"))
		await renderReady(<Tracker locale="en" />)
		expect(screen.getByRole("link", { name: "Overall" })).toHaveAttribute("href", "/en/")
	})
})

describe("Section and group counts (tracker refresh spec §4.3)", () => {
	const catCount = (id: string) =>
		document.querySelector(`[aria-labelledby="cat-${id}"] .cat-head .cat-count`)
	const groupCount = (id: string) =>
		document.getElementById(`group-${id}`)?.parentElement?.querySelector(".group-count")

	it("puts each count beside its heading, not inside it", async () => {
		await ready()
		expect(screen.getByRole("heading", { name: "Animals", level: 2 })).toBeInTheDocument()
		expect(screen.getByRole("heading", { name: "Birds", level: 3 })).toBeInTheDocument()
		expect(catCount("animals")).toHaveTextContent("0 of 2")
		expect(groupCount("animals/birds")).toHaveTextContent("0 of 1")
		expect(document.querySelector(".cat-rule")).toHaveAttribute("aria-hidden", "true")
	})

	it("counts the whole category and group while a search narrows the list", async () => {
		await ready()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "peli" } })
		expect(screen.queryByRole("checkbox", { name: "American alligator" })).toBeNull()
		expect(catCount("animals")).toHaveTextContent("0 of 2")
		fireEvent.click(screen.getByRole("checkbox", { name: "Pelican" }))
		await waitFor(() => expect(catCount("animals")).toHaveTextContent("1 of 2"))
		expect(groupCount("animals/birds")).toHaveTextContent("1 of 1")
	})
})

describe("Item card (tracker refresh spec §5.1)", () => {
	const card = (name: string) =>
		screen.getByRole("checkbox", { name }).closest("li.item") as HTMLElement

	it("leads with the category icon, then the name and one meta line", async () => {
		await ready()
		const pelican = card("Pelican")
		expect(pelican.querySelector(".item-tile")).toHaveAttribute("aria-hidden", "true")
		expect(pelican.querySelector(".item-tile svg")).not.toBeNull()
		expect(pelican.querySelector(".item-meta")).toHaveTextContent("Expected, as in GTA V · Birds")
		expect(pelican.querySelector('.item-dot[data-status="expected"]')).not.toBeNull()
	})

	it("runs Tab as checkbox, book, flag when the text fits, with the book and flag in the footer", async () => {
		await ready()
		const gator = card("American alligator")
		expect([...gator.querySelectorAll("input, a, button")].map((e) => e.tagName)).toEqual([
			"INPUT",
			"A",
			"A",
		])
		expect(gator.querySelector(".item-foot .item-book")).not.toBeNull()
	})

	it("keeps the whole description in the DOM", async () => {
		await ready()
		expect(card("American alligator").querySelector(".item-desc")).toHaveTextContent(
			"Everglades native."
		)
	})

	it("marks a found card", async () => {
		await ready()
		expect(card("Pelican")).not.toHaveClass("found")
		fireEvent.click(screen.getByText("Pelican", { selector: "label" }))
		await waitFor(() => expect(card("Pelican")).toHaveClass("found"))
	})

	describe("full text panel", () => {
		const chevron = (name: string) =>
			within(card(name)).getByRole("button", { name: `Full text: ${name}` })

		/** jsdom lays nothing out, so this makes every description report more text than it shows. */
		const cutDescriptions = () =>
			Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
				configurable: true,
				get(this: HTMLElement) {
					return this.classList.contains("item-desc") ? 60 : 0
				},
			})

		afterEach(() => {
			// Drops the stub, so jsdom's own scrollHeight on Element shows through again.
			Reflect.deleteProperty(HTMLElement.prototype, "scrollHeight")
		})

		it("gives a cut-off card a chevron that opens its full text over the card", async () => {
			cutDescriptions()
			await ready()
			const gator = card("American alligator")
			const panel = gator.querySelector(".item-panel") as HTMLElement
			expect(chevron("American alligator")).toHaveAttribute("popovertarget", panel.id)
			expect(chevron("American alligator").closest(".item-foot")).not.toBeNull()
			expect(panel).toHaveAttribute("popover", "auto")
			// A click on its text focuses the panel, so focus never seems to leave it.
			expect(panel).toHaveAttribute("tabindex", "-1")
			expect(panel).toHaveTextContent("American alligator")
			expect(panel.querySelector(".item-panel-desc")).toHaveTextContent("Everglades native.")
			const close = panel.querySelector("button") as HTMLElement
			expect(close).toHaveAttribute("popovertarget", panel.id)
			expect(close).toHaveAttribute("popovertargetaction", "hide")
			expect(close).toHaveTextContent("Close full text: American alligator")
		})

		it("marks only the precedent game title English in an expected card's tier on nb", async () => {
			await ready("nb")
			const tier = card("Pelican").querySelector(".item-tier")
			expect(tier).toHaveTextContent("Forventet, som i GTA V")
			const marked = tier?.querySelectorAll("[lang]")
			expect(marked).toHaveLength(1)
			expect(marked?.[0].getAttribute("lang")).toBe("en")
			expect(marked?.[0].textContent).toBe("GTA V")
		})

		it("says plain Expected, as the Dex does, for an expected item with no precedent", async () => {
			resetBrowser()
			const heron: SeedItem = {
				id: "wildlife/heron",
				category: "animals",
				group: "birds",
				name: "Heron",
				status: "expected",
				sources: [{ url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" }],
			}
			installSeed([heron])
			await renderReady(<Tracker locale="nb" />, "Heron")
			const tier = card("Heron").querySelector(".item-tier")
			expect(tier?.textContent).toBe("Forventet")
			expect(tier?.querySelector("[lang]")).toBeNull()
		})

		it("marks only the name English in the chevron and close labels on nb", async () => {
			cutDescriptions()
			await ready("nb")
			const gator = card("American alligator")
			const labels = [...gator.querySelectorAll("button .visually-hidden")]
			expect(labels.map((label) => label.textContent)).toEqual([
				"Hele teksten: American alligator",
				"Lukk hele teksten: American alligator",
			])
			for (const label of labels) {
				const marked = label.querySelectorAll("[lang]")
				expect(marked).toHaveLength(1)
				expect(marked[0].getAttribute("lang")).toBe("en")
				expect(marked[0].textContent).toBe("American alligator")
			}
		})

		it("runs Tab as checkbox, chevron, book, flag, then the panel's close", async () => {
			cutDescriptions()
			await ready()
			const gator = card("American alligator")
			expect([...gator.querySelectorAll("input, a, button")].map((e) => e.tagName)).toEqual([
				"INPUT",
				"BUTTON",
				"A",
				"A",
				"BUTTON",
			])
		})

		it("opens from the chevron without marking the card found", async () => {
			cutDescriptions()
			await ready()
			fireEvent.click(chevron("American alligator"))
			expect(screen.getByRole("checkbox", { name: "American alligator" })).not.toBeChecked()
			expect(card("American alligator")).not.toHaveClass("found")
		})

		it("gives a card with no description no chevron", async () => {
			cutDescriptions()
			await ready()
			expect(within(card("Pelican")).queryByRole("button")).toBeNull()
			expect(card("Pelican").querySelector(".item-panel")).toBeNull()
		})

		it("gives a description that already fits no chevron", async () => {
			await ready()
			expect(within(card("American alligator")).queryByRole("button")).toBeNull()
			expect(card("American alligator").querySelector(".item-panel")).toBeNull()
		})
	})
})

describe("Last found row (tracker refresh spec §5.3)", () => {
	const row = () => document.querySelector(".last-found")
	const jump = () => screen.queryByRole("button", { name: /^Last found/ })
	const tickPelican = async () => {
		fireEvent.click(screen.getByRole("checkbox", { name: "Pelican" }))
		await screen.findByRole("button", { name: /^Last found Pelican/ })
	}

	beforeEach(() => {
		Element.prototype.scrollIntoView = vi.fn()
	})

	it("is absent with no finds", async () => {
		await ready()
		expect(row()).toBeNull()
	})

	it("moves focus to the card's checkbox and marks the card", async () => {
		await ready()
		await tickPelican()
		fireEvent.click(jump() as HTMLElement)
		const box = screen.getByRole("checkbox", { name: "Pelican" })
		expect(box).toHaveFocus()
		expect(box.closest(".item")).toHaveAttribute("data-arrived")
		expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
			block: "start",
			behavior: "instant",
		})
		expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts[0]).toBe(box.closest(".item"))
	})

	it("is plain text when a search hides the card", async () => {
		await ready()
		await tickPelican()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bike" } })
		expect(jump()).toBeNull()
		expect(row()?.tagName).toBe("P")
		expect(row()).toHaveTextContent("Pelican")
	})

	it("is plain text when a category filter hides the card", async () => {
		await ready()
		await tickPelican()
		fireEvent.click(screen.getByRole("button", { name: /^Vehicles,/ }))
		expect(jump()).toBeNull()
		expect(row()?.tagName).toBe("P")
	})

	it("is plain text when Hide found hides the card", async () => {
		await ready()
		await tickPelican()
		fireEvent.click(screen.getByRole("button", { name: "Hide found" }))
		expect(jump()).toBeNull()
		expect(row()?.tagName).toBe("P")
	})
})
