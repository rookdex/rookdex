import { describe, expect, it } from "vitest"
import { listedNote, perSet, setKey, setSections } from "./sets"
import type { Records } from "./stats"
import type { TrackItem } from "./trackItems"

const item = (id: string, set?: string, extra: Partial<TrackItem> = {}): TrackItem => ({
	id: `collections/${id}`,
	category: "collections",
	group: "collectible-cards",
	name: id,
	status: "confirmed",
	...(set ? { set } : {}),
	...extra,
})
const done = (...ids: string[]): Records =>
	Object.fromEntries(
		ids.map((id) => [
			`collections/${id}`,
			{
				item_id: `collections/${id}`,
				done: true,
				updated_at: "2026-11-30T08:00:00.000Z",
				origin: "manual" as const,
			},
		])
	)

describe("setSections (spec §3)", () => {
	const sets = [{ id: "flamingos", total: 3 }, { id: "gators" }]

	it("puts items outside a set first, then each set in header order, keeping item order", () => {
		const items = [
			item("g1", "gators"),
			item("loose"),
			item("f1", "flamingos"),
			item("f2", "flamingos"),
		]
		expect(setSections(items, sets).map((s) => [s.set?.id, s.items.map((i) => i.name)])).toEqual([
			[undefined, ["loose"]],
			["flamingos", ["f1", "f2"]],
			["gators", ["g1"]],
		])
	})

	it("leaves out a set with no item in the list, so a search hides it", () => {
		expect(setSections([item("f1", "flamingos")], sets).map((s) => s.set?.id)).toEqual([
			"flamingos",
		])
	})

	it("gives one loose section for a group without sets", () => {
		expect(setSections([item("a"), item("b")], [])).toEqual([{ items: [item("a"), item("b")] }])
	})
})

describe("perSet", () => {
	it("counts countable items per set, never retired or uncounted ones", () => {
		const items = [
			item("f1", "flamingos"),
			item("f2", "flamingos"),
			item("f3", "flamingos", { retired: true }),
			item("f4", "flamingos", { uncounted: true }),
			item("loose"),
		]
		expect(perSet(items, done("f1", "f3"))).toEqual({
			[setKey("collections", "collectible-cards", "flamingos")]: { done: 1, total: 2 },
		})
	})
})

describe("listedNote (spec §3)", () => {
	it("is null without a game total or when every item is listed", () => {
		expect(listedNote(5)).toBeNull()
		expect(listedNote(24, 24)).toBeNull()
	})

	it("is null when nothing countable is listed, so uncounted cards never read as 0 listed", () => {
		expect(listedNote(0, 3)).toBeNull()
	})

	it("names listed and total when the list is short", () => {
		expect(listedNote(86, 157)).toEqual({ listed: 86, total: 157 })
	})
})
