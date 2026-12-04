// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { SeedItem } from "../model/schema"
import { scrollNear, stubIntersection } from "../test/intersection"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { TRACKER_VIEW_KEY, writeTrackerView } from "./seenFlag"
import { Tracker } from "./Tracker"
import { FILL_FIRST } from "./tracker/useFill"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const car = (id: string, group: string, set: string): SeedItem => ({
	id: `vehicles/${id}`,
	category: "vehicles",
	group,
	name: id[0].toUpperCase() + id.slice(1),
	status: "confirmed",
	sources: [src],
	set,
})
// Vehicles has Cars and Service, each with two sets.
const items = [
	car("comet", "cars", "coupes"),
	car("dominator", "cars", "muscle-cars"),
	car("ambulance", "service", "emergency"),
	car("taxi", "service", "transport"),
]
const meta = {
	"vehicles/cars": { sets: [{ id: "coupes" }, { id: "muscle-cars" }] },
	"vehicles/service": { sets: [{ id: "emergency" }, { id: "transport" }] },
}

const ready = () => renderReady(<Tracker locale="en" />, "Comet")
const press = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }))
const type = (value: string) =>
	fireEvent.change(screen.getByRole("searchbox"), { target: { value } })
const fold = (group: string) =>
	(document.getElementById(`group-vehicles/${group}`)?.closest("details") ??
		null) as HTMLDetailsElement | null
const set = (key: string) => document.getElementById(`set-vehicles/${key}`) as HTMLDetailsElement
/** Closes a fold as a click on its summary does: the open attribute, then the toggle event. */
const close = (details: HTMLDetailsElement) => {
	details.open = false
	fireEvent(details, new Event("toggle"))
}
const boxes = (details: HTMLDetailsElement | null) =>
	details?.querySelectorAll(".item-check").length

describe("Folding a group (tracker refresh spec §4.3)", () => {
	beforeEach(() => {
		resetBrowser()
		installSeed(items, meta)
	})

	it("opens every group by default and closes one on its own toggle, its cards gone", async () => {
		await ready()
		expect(fold("cars")?.open).toBe(true)
		expect(fold("service")?.open).toBe(true)
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(boxes(fold("cars"))).toBe(0))
		expect(fold("cars")?.open).toBe(false)
		// The heading, the count and the bar stay in the closed summary.
		expect(screen.getByRole("heading", { level: 3, name: "Cars" })).toBeTruthy()
		expect(fold("cars")?.querySelector("summary .group-count")?.textContent).toBe("0 of 2")
		expect(boxes(fold("service"))).toBe(2)
	})

	it("keeps a group closed through a tick, and a new search opens it again", async () => {
		await ready()
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(fold("cars")?.open).toBe(false))
		fireEvent.click(document.getElementById("item-vehicles/taxi") as HTMLInputElement)
		await waitFor(() =>
			expect(fold("service")?.querySelector(".group-count")?.textContent).toBe("1 of 2")
		)
		expect(fold("cars")?.open).toBe(false)
		type("comet")
		await waitFor(() => expect(fold("cars")?.open).toBe(true))
		expect(document.getElementById("item-vehicles/comet")).not.toBeNull()
	})

	it("opens a closed group when its group chip is pressed", async () => {
		await ready()
		press(/^Vehicles,/)
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(fold("cars")?.open).toBe(false))
		press(/^Cars,/)
		await waitFor(() => expect(fold("cars")?.open).toBe(true))
		expect(boxes(fold("cars"))).toBe(2)
	})

	it("opens a closed group and its closed set when a type chip is pressed", async () => {
		await ready()
		press(/^Vehicles,/)
		press(/^Cars,/)
		close(set("cars/coupes"))
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(fold("cars")?.open).toBe(false))
		press(/^Coupes,/)
		await waitFor(() => expect(fold("cars")?.open).toBe(true))
		expect(set("cars/coupes").open).toBe(true)
		expect(document.getElementById("item-vehicles/comet")).not.toBeNull()
	})

	it("keeps a closed group closed when another chip is pressed or unpressed", async () => {
		await ready()
		press(/^Vehicles,/)
		press(/^Select several/)
		press(/^Cars,/)
		press(/^Service,/)
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(fold("cars")?.open).toBe(false))
		press(/^Service,/)
		await waitFor(() =>
			expect(screen.getByRole("button", { name: /^Service,/ })).toHaveAttribute(
				"aria-pressed",
				"false"
			)
		)
		expect(fold("cars")?.open).toBe(false)
		press(/^Service,/)
		await waitFor(() => expect(fold("service")).not.toBeNull())
		expect(fold("cars")?.open).toBe(false)
	})

	it("draws the type row apart from the group row, in its own class", async () => {
		await ready()
		press(/^Vehicles,/)
		press(/^Cars,/)
		const groups = screen.getByRole("group", { name: "Groups: Vehicles" })
		const types = screen.getByRole("group", { name: "Types: Cars" })
		expect(groups.className).toBe("group-chips")
		expect(types.className).toBe("type-chips")
		expect(types.parentElement?.className).toBe("type-rows")
		// The pressed type keeps its name and pressed state for screen readers.
		press(/^Coupes,/)
		expect(screen.getByRole("button", { name: /^Coupes,/ })).toHaveAttribute("aria-pressed", "true")
	})
})

describe("Jumping into a closed group", () => {
	beforeEach(() => {
		resetBrowser()
		installSeed(items, meta)
		Element.prototype.scrollIntoView = vi.fn()
		window.history.replaceState(null, "", "/en/tracker/")
	})

	it("opens the closed group for a Last found jump and focuses the checkbox", async () => {
		await ready()
		fireEvent.click(document.getElementById("item-vehicles/dominator") as HTMLInputElement)
		const jump = await screen.findByRole("button", { name: /^Last found Dominator/ })
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(boxes(fold("cars"))).toBe(0))
		fireEvent.click(jump)
		expect(fold("cars")?.open).toBe(true)
		expect(document.activeElement?.id).toBe("item-vehicles/dominator")
	})
})

describe("A closed group and the scroll fill (tracker scale)", () => {
	// More cars than the first screen, then one service car after them.
	const many = Array.from({ length: FILL_FIRST + 10 }, (_, n) =>
		car(`car-${String(n).padStart(3, "0")}`, "cars", "coupes")
	)
	const fleet = [...many, car("taxi", "service", "transport")]

	beforeEach(() => {
		resetBrowser()
		installSeed(fleet, meta)
		stubIntersection()
		Element.prototype.scrollIntoView = vi.fn()
	})

	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
		vi.restoreAllMocks()
	})

	it("spends none of the limit on a closed group, so the next group renders at once", async () => {
		await renderReady(<Tracker locale="en" />, "Car-000")
		expect(document.getElementById("item-vehicles/taxi")).toBeNull()
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(document.getElementById("item-vehicles/taxi")).not.toBeNull())
		// Every open card is on the page, so nothing waits for a scroll.
		expect(document.querySelector(".fill-more")).toBeNull()
	})

	it("saves the folds with the view, and the cards on the page with them closed", async () => {
		await renderReady(<Tracker locale="en" />, "Car-000")
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(document.getElementById("item-vehicles/taxi")).not.toBeNull())
		window.dispatchEvent(new Event("pagehide"))
		const saved = JSON.parse(sessionStorage.getItem(TRACKER_VIEW_KEY) ?? "null")
		expect(saved).toMatchObject({ cards: 1, closed: ["vehicles/cars"] })
	})

	it("comes back with the saved folds, so the saved spot is the same list", async () => {
		writeTrackerView({
			params: "",
			query: "",
			scroll: 0,
			several: false,
			cards: 1,
			closed: ["vehicles/cars"],
		})
		await renderReady(<Tracker locale="en" />, "Taxi")
		expect(fold("cars")?.open).toBe(false)
		expect(boxes(fold("cars"))).toBe(0)
		expect(document.getElementById("item-vehicles/taxi")).not.toBeNull()
	})

	it("renders the cards of a reopened group as the reader scrolls, as before", async () => {
		await renderReady(<Tracker locale="en" />, "Car-000")
		close(fold("cars") as HTMLDetailsElement)
		await waitFor(() => expect(boxes(fold("cars"))).toBe(0))
		const cars = fold("cars") as HTMLDetailsElement
		cars.open = true
		fireEvent(cars, new Event("toggle"))
		await waitFor(() => expect(boxes(fold("cars"))).toBe(FILL_FIRST))
		expect(document.getElementById("item-vehicles/taxi")).toBeNull()
		scrollNear()
		await waitFor(() => expect(document.getElementById("item-vehicles/taxi")).not.toBeNull())
	})
})
