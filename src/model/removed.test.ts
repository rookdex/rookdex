import { describe, expect, it } from "vitest"
import { parseRetired, removedTicks, retiredItems } from "./removed"
import type { SeedItem } from "./schema"

const rec = (item_id: string, done = true) => ({
	item_id,
	done,
	updated_at: "2026-11-30T08:00:00.000Z",
	origin: "manual" as const,
})
const retired = [
	{ id: "vehicles/rideout-customs", name: "Rideout Customs" },
	{ id: "places/ptt-raid", name: "PTT raid" },
]

describe("removedTicks (spec §6)", () => {
	it("lists retired items the profile ticked, in seed order", () => {
		expect(
			removedTicks([rec("places/ptt-raid"), rec("vehicles/rideout-customs")], retired)
		).toEqual(retired)
	})

	it("skips unticked records and live items", () => {
		expect(removedTicks([rec("places/ptt-raid", false), rec("vehicles/bike")], retired)).toEqual([])
	})
})

describe("retiredItems (spec §6)", () => {
	const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
	const item = (over: Partial<SeedItem> & Pick<SeedItem, "id" | "name">): SeedItem => ({
		category: "vehicles",
		group: "bikes",
		status: "confirmed",
		sources: [src],
		...over,
	})

	it("keeps only the retired items, as id and name, in seed order", () => {
		const items = [
			item({ id: "vehicles/bike", name: "Bike" }),
			item({ id: "vehicles/rideout-customs", name: "Rideout Customs", retired: true }),
			item({ id: "vehicles/car", name: "Car", description: "Four wheels." }),
		]
		expect(retiredItems(items)).toEqual([
			{ id: "vehicles/rideout-customs", name: "Rideout Customs" },
		])
	})

	it("is empty when nothing is retired", () => {
		expect(retiredItems([item({ id: "vehicles/bike", name: "Bike" })])).toEqual([])
	})
})

describe("parseRetired", () => {
	it("reads the page's data block", () => {
		expect(parseRetired(JSON.stringify(retired))).toEqual(retired)
	})

	it.each([
		["{", "broken JSON"],
		['{"id":"a"}', "not a list"],
		["null", "null"],
	])("throws on %s (%s), so the caller leaves the row hidden", (text) => {
		expect(() => parseRetired(text)).toThrow()
	})

	it("drops entries without a text id and name", () => {
		expect(
			parseRetired(JSON.stringify([{ id: "a" }, retired[0], { id: 1, name: "B" }, null]))
		).toEqual([retired[0]])
	})
})
