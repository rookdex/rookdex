import { describe, expect, it } from "vitest"
import { type EditionGroup, forEdition, hiddenByEdition, isEdition } from "./edition"
import { listedNote, perSet, setKey } from "./sets"
import { countable } from "./stats"
import type { TrackItem } from "./trackItems"

const item = (n: number, extra: Partial<TrackItem> = {}): TrackItem => ({
	id: `vehicles/car-${n}`,
	category: "vehicles",
	group: "cars",
	name: `Car ${n}`,
	status: "confirmed",
	...extra,
})
const ultimate = (n: number, extra: Partial<TrackItem> = {}) =>
	item(n, { edition: "ultimate", uncounted: true, ...extra })

// 156 Standard items, one retired item, one Ultimate item in the cars group (total 157), one
// Ultimate item in a set, and a counts: false group that must stay as it is.
const standard = Array.from({ length: 156 }, (_, i) => item(i + 1))
const items: TrackItem[] = [
	...standard,
	item(500, { retired: true }),
	ultimate(900),
	ultimate(901, { set: "bonus" }),
	ultimate(902, { retired: true }),
	{ ...item(700), group: "props", uncounted: true },
]
const groups: EditionGroup[] = [
	{
		category: "vehicles",
		id: "cars",
		total: 157,
		sets: [{ id: "bonus", total: 1 }, { id: "plain" }],
	},
	{ category: "vehicles", id: "props", sets: [] },
]

describe("isEdition (edition spec §5, stored values)", () => {
	it("accepts both editions", () => {
		expect(isEdition("standard")).toBe(true)
		expect(isEdition("ultimate")).toBe(true)
	})

	it("rejects an unknown or missing stored value", () => {
		expect(isEdition("deluxe")).toBe(false)
		expect(isEdition("plus")).toBe(false)
		expect(isEdition(undefined)).toBe(false)
	})
})

describe("forEdition (edition spec §5)", () => {
	it("leaves both lists as they are for a profile with no choice", () => {
		const view = forEdition(items, groups, undefined)
		expect(view.items).toBe(items)
		expect(view.groups).toBe(groups)
	})

	it("removes Ultimate items for Standard and keeps the seed totals", () => {
		const view = forEdition(items, groups, "standard")
		expect(view.items.some((i) => i.edition)).toBe(false)
		expect(view.items).toHaveLength(items.length - 3)
		expect(view.groups).toBe(groups)
	})

	it("removes a set made only of Ultimate items for Standard", () => {
		const view = forEdition(items, groups, "standard")
		expect(view.items.some((i) => i.set === "bonus")).toBe(false)
		expect(perSet(view.items, {})[setKey("vehicles", "cars", "bonus")]).toBeUndefined()
	})

	it("counts Ultimate items for Ultimate and raises group and set totals by the live ones", () => {
		const view = forEdition(items, groups, "ultimate")
		const cars = view.items.filter((i) => i.group === "cars")
		expect(view.items.find((i) => i.id === "vehicles/car-900")?.uncounted).toBeUndefined()
		// The retired Ultimate item stays retired and adds nothing to the total.
		expect(view.groups[0].total).toBe(159)
		expect(view.groups[0].sets).toEqual([{ id: "bonus", total: 2 }, { id: "plain" }])
		expect(view.groups[1]).toBe(groups[1])
		// 156 Standard + 2 live Ultimate items are countable.
		expect(countable(cars)).toHaveLength(158)
	})

	it("reads 'Listed 157 of 158' for one Ultimate item over 156 of 157 Standard items (spec §11)", () => {
		const one = [...standard, ultimate(900)]
		const view = forEdition(
			one,
			[{ category: "vehicles", id: "cars", total: 157, sets: [] }],
			"ultimate"
		)
		expect(listedNote(countable(view.items).length, view.groups[0].total)).toEqual({
			listed: 157,
			total: 158,
		})
	})

	it("never touches an uncounted item without an edition (a counts: false group)", () => {
		const view = forEdition(items, groups, "ultimate")
		expect(view.items.find((i) => i.id === "vehicles/car-700")?.uncounted).toBe(true)
	})

	it("leaves a group total unset when the seed has none", () => {
		const seedless: EditionGroup[] = [{ category: "vehicles", id: "cars", sets: [] }]
		const view = forEdition([ultimate(900)], seedless, "ultimate")
		expect(view.groups[0].total).toBeUndefined()
	})
})

describe("hiddenByEdition (edition spec §6)", () => {
	it("names a live Ultimate item for a Standard profile only", () => {
		expect(hiddenByEdition(items, "vehicles/car-900", "standard")?.name).toBe("Car 900")
		expect(hiddenByEdition(items, "vehicles/car-900", undefined)).toBeUndefined()
		expect(hiddenByEdition(items, "vehicles/car-900", "ultimate")).toBeUndefined()
	})

	it("ignores a retired Ultimate item, a Standard item and an unknown id", () => {
		expect(hiddenByEdition(items, "vehicles/car-902", "standard")).toBeUndefined()
		expect(hiddenByEdition(items, "vehicles/car-1", "standard")).toBeUndefined()
		expect(hiddenByEdition(items, "vehicles/nope", "standard")).toBeUndefined()
	})
})
