// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import type { SeedItem } from "../model/schema"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { HIDE_FOUND_KEY, writeFlag, writeTrackerView } from "./seenFlag"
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
const car = (id: string, group: string, set: string): SeedItem => ({
	id: `vehicles/${id}`,
	category: "vehicles",
	group,
	name: id[0].toUpperCase() + id.slice(1),
	status: "confirmed",
	sources: [src],
	set,
})
// Collections has one group with two sets and a loose card; Vehicles has Cars and Service.
const items = [
	card(1, "flamingos"),
	card(2, "gators"),
	card(3),
	car("comet", "cars", "coupes"),
	car("dominator", "cars", "muscle-cars"),
	car("ambulance", "service", "emergency"),
	car("taxi", "service", "transport"),
]
const meta = {
	"collections/collectible-cards": { sets: [{ id: "flamingos" }, { id: "gators" }] },
	"vehicles/cars": { sets: [{ id: "coupes" }, { id: "muscle-cars" }] },
	"vehicles/service": { sets: [{ id: "emergency" }, { id: "transport" }] },
}

beforeEach(() => {
	resetBrowser()
	installSeed(items, meta)
})

const ready = () => renderReady(<Tracker locale="en" />, "Card 1")
const button = (name: RegExp | string) => screen.getByRole("button", { name })
const press = (name: RegExp | string) => fireEvent.click(button(name))
const names = () => screen.queryAllByRole("checkbox").map((box) => box.getAttribute("id"))
const param = (name: string) => new URLSearchParams(window.location.search).get(name)
const status = () => screen.getByRole("status")
const type = (value: string) =>
	fireEvent.change(screen.getByRole("searchbox"), { target: { value } })

describe("Tap rules (filters spec §2)", () => {
	it("a tile tap shows only that category and says so; a tap on it goes back to All", async () => {
		await ready()
		press(/^Collections,/)
		const vehicles = button(/^Vehicles,/)
		vehicles.focus()
		press(/^Vehicles,/)
		expect(button(/^Collections,/)).toHaveAttribute("aria-pressed", "false")
		expect(param("show")).toBe("vehicles")
		expect(status()).toHaveTextContent("Showing Vehicles")
		press(/^Vehicles,/)
		expect(button(/^All,/)).toHaveAttribute("aria-pressed", "true")
		expect(status()).toHaveTextContent("Showing All")
		// The tile never unmounts, so focus stays where the tap was.
		expect(document.activeElement).toBe(vehicles)
	})

	it("Select several toggles, speaks its state and keeps the view when turned off", async () => {
		await ready()
		press("Select several")
		expect(status()).toHaveTextContent("Select several on")
		press(/^Collections,/)
		press(/^Vehicles,/)
		expect(param("show")).toBe("collections,vehicles")
		press("Select several")
		expect(status()).toHaveTextContent("Select several off")
		expect(param("show")).toBe("collections,vehicles")
		expect(button("Select several")).toHaveAttribute("aria-pressed", "false")
	})

	it("opens a link that names two categories in Select several", async () => {
		window.history.replaceState(null, "", "/en/tracker/?show=collections,vehicles")
		await ready()
		expect(button("Select several")).toHaveAttribute("aria-pressed", "true")
	})

	it("keeps Select several in the saved view", async () => {
		writeTrackerView({ params: "show=vehicles", query: "", scroll: 0, several: true })
		// The saved view shows Vehicles only, so wait for a car, not Card 1.
		await renderReady(<Tracker locale="en" />, "Comet")
		expect(button("Select several")).toHaveAttribute("aria-pressed", "true")
	})

	it("saves Select several and a pressed type, and brings both back on a bare URL", async () => {
		const first = await ready()
		press("Select several")
		press(/^Vehicles,/)
		press(/^Cars,/)
		press(/^Coupes,/)
		window.dispatchEvent(new Event("pagehide"))
		expect(JSON.parse(sessionStorage.getItem("rookdex.tracker-view") ?? "null")).toEqual({
			params: "show=vehicles&group=vehicles%2Fcars&set=vehicles%2Fcars%2Fcoupes",
			query: "",
			scroll: 0,
			several: true,
			cards: 1,
		})
		first.unmount()
		window.history.replaceState(null, "", "/en/tracker/")
		await renderReady(<Tracker locale="en" />, "Comet")
		expect(button("Select several")).toHaveAttribute("aria-pressed", "true")
		expect(param("set")).toBe("vehicles/cars/coupes")
		expect(names()).toEqual(["item-vehicles/comet"])
	})
})

describe("Type chips (filters spec §3)", () => {
	it("shows a Types row for a lone group with sets, and a pressed type narrows the list", async () => {
		await ready()
		press(/^Collections,/)
		const row = screen.getByRole("group", { name: /^Types:/ })
		expect(within(row).getAllByRole("button")).toHaveLength(2)
		press(/^gators,/)
		expect(names()).toEqual(["item-collections/card-2"])
		expect(param("set")).toBe("collections/collectible-cards/gators")
		press(/^gators,/)
		expect(names()).toHaveLength(3)
		expect(status()).toHaveTextContent("Showing Collections: Collectible Cards")
	})

	it("changing the category clears its groups and types", async () => {
		await ready()
		press(/^Vehicles,/)
		press(/^Cars,/)
		press(/^Coupes,/)
		press(/^Collections,/)
		press(/^Vehicles,/)
		expect(button(/^Cars,/)).toHaveAttribute("aria-pressed", "false")
		expect(param("group")).toBeNull()
		expect(param("set")).toBeNull()
	})

	it("opens a set the reader closed when its type is pressed", async () => {
		await ready()
		press(/^Collections,/)
		const gators = document.getElementById(
			"set-collections/collectible-cards/gators"
		) as HTMLDetailsElement
		gators.open = false
		fireEvent(gators, new Event("toggle"))
		press(/^gators,/)
		await waitFor(() => expect(gators.open).toBe(true))
	})

	it("keeps the row and focus on the type when a query empties it (R17)", async () => {
		await ready()
		press(/^Collections,/)
		const gators = button(/^gators,/)
		gators.focus()
		press(/^gators,/)
		type("zzz")
		expect(screen.getByRole("group", { name: /^Types:/ })).toBeInTheDocument()
		expect(document.activeElement).toBe(button(/^gators,/))
	})

	it("keeps the row and focus when Hide found empties a type (Review Focus 3)", async () => {
		writeFlag(HIDE_FOUND_KEY)
		await ready()
		fireEvent.click(document.getElementById("item-collections/card-2") as HTMLElement)
		await waitFor(() => expect(document.getElementById("item-collections/card-2")).toBeChecked())
		press(/^Collections,/)
		button(/^gators,/).focus()
		press(/^gators,/)
		expect(names()).toEqual([])
		expect(screen.getByRole("group", { name: /^Types:/ })).toBeInTheDocument()
		expect(document.activeElement).toBe(button(/^gators,/))
	})

	it("Clear filters after a type hid the match clears tiles, chips and types (Review Focus 1)", async () => {
		await ready()
		press(/^Vehicles,/)
		press(/^Cars,/)
		press(/^Coupes,/)
		type("dominator")
		// tracker.search.showAll reads "Clear filters".
		press("Clear filters")
		expect([param("show"), param("group"), param("set")]).toEqual([null, null, null])
		expect(names()).toEqual(["item-vehicles/dominator"])
	})

	it("reads ?set= on load and drops keys no row offers", async () => {
		window.history.replaceState(
			null,
			"",
			"/en/tracker/?show=vehicles&group=vehicles/cars&set=vehicles/cars/coupes,vehicles/service/transport,evil"
		)
		render(<Tracker locale="en" />)
		const box = await screen.findByRole("checkbox", { name: "Comet" })
		await waitFor(() => expect(box).toBeEnabled())
		expect(names()).toEqual(["item-vehicles/comet"])
		expect(param("set")).toBe("vehicles/cars/coupes")
	})
})
