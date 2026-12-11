import { describe, expect, it } from "vitest"
import { parseRetired, removedTicks, retiredItems, webRetiredKey } from "./removed"
import type { SeedItem } from "./schema"
import { retiredKey } from "./seedDelivery"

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
		expect(retiredItems(items, retiredKey)).toEqual([
			{ id: "vehicles/rideout-customs", name: "Rideout Customs" },
		])
	})

	it("ships a retired spoiler item as a hash, with neither its id nor its name (spoiler switch spec §3)", () => {
		const out = retiredItems(
			[
				item({ id: "contacts/old", name: "Old", retired: true }),
				item({
					id: "contacts/story-contact-1",
					name: "Cal Hockley",
					retired: true,
					spoiler: "story",
				}),
				item({ id: "contacts/live", name: "Live" }),
			],
			retiredKey
		)
		expect(out).toEqual([
			{ id: "contacts/old", name: "Old" },
			{ hash: retiredKey("contacts/story-contact-1"), spoiler: true },
		])
		const text = JSON.stringify(out[1])
		expect(text).not.toContain("story-contact-1")
		expect(text).not.toContain("Cal Hockley")
		expect(retiredKey("contacts/story-contact-1")).toMatch(/^[0-9a-f]{16}$/)
	})

	it("is empty when nothing is retired", () => {
		expect(retiredItems([item({ id: "vehicles/bike", name: "Bike" })], retiredKey)).toEqual([])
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

describe("retired spoiler entries (spoiler switch spec §3)", () => {
	const hashed = { hash: "0123456789abcdef", spoiler: true as const }

	it("reads a named and a hashed entry back and drops anything else", () => {
		const text = JSON.stringify([
			{ id: "a", name: "A" },
			hashed,
			{ id: "c" },
			{ id: "d", spoiler: true },
			{ hash: "0123456789ABCDEF", spoiler: true },
			{ hash: "0123", spoiler: true },
			{ hash: "0123456789abcdef", spoiler: "yes" },
			"e",
		])
		expect(parseRetired(text)).toEqual([{ id: "a", name: "A" }, hashed])
	})

	it("finds a ticked hashed entry by its key and leaves it out without one", () => {
		const records = [rec("contacts/story-contact-1")]
		const key = retiredKey("contacts/story-contact-1")
		const entry = { hash: key, spoiler: true as const }
		expect(removedTicks(records, [entry], new Set([key]))).toEqual([entry])
		expect(removedTicks(records, [entry])).toEqual([])
		expect(removedTicks(records, [entry], new Set(["0123456789abcdef"]))).toEqual([])
	})

	it.each(["contacts/story-contact-1", "places/kafé"])(
		"hashes %s in the browser as the build does",
		async (id) => {
			expect(await webRetiredKey(id)).toBe(retiredKey(id))
		}
	)
})
