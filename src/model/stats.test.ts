import { describe, expect, it } from "vitest"
import type { SeedItem } from "./schema"
import {
	countable,
	countItems,
	groupKey,
	perCategory,
	perGroup,
	type Records,
	recentFinds,
	shown,
} from "./stats"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
function item(id: string, category: string, retired?: boolean): SeedItem {
	return { id, category, group: "g", name: id, status: "confirmed", sources: [src], retired }
}
const items = [
	item("wildlife/a", "wildlife"),
	item("wildlife/b", "wildlife"),
	item("wildlife/old", "wildlife", true),
	item("vehicles/c", "vehicles"),
]
const records: Records = {
	"wildlife/a": {
		item_id: "wildlife/a",
		done: true,
		updated_at: "2026-09-10T00:00:00.000Z",
		origin: "manual",
	},
	"wildlife/old": {
		item_id: "wildlife/old",
		done: true,
		updated_at: "2026-09-11T00:00:00.000Z",
		origin: "manual",
	},
	"vehicles/c": {
		item_id: "vehicles/c",
		done: false,
		updated_at: "2026-09-12T00:00:00.000Z",
		origin: "manual",
	},
	"gone/x": {
		item_id: "gone/x",
		done: true,
		updated_at: "2026-09-13T00:00:00.000Z",
		origin: "manual",
	},
}

describe("counts", () => {
	it("ignores retired items and records without a seed item", () => {
		expect(countItems(items, records)).toEqual({ done: 1, total: 3 })
		expect(countItems(items, records)).toEqual({ done: 1, total: 3 })
	})
	it("counts per category in seed order", () => {
		expect(perCategory(items, records)).toEqual([
			{ category: "wildlife", done: 1, total: 2 },
			{ category: "vehicles", done: 0, total: 1 },
		])
	})
	it("keeps a category whose items never count, at 0 of 0", () => {
		const bonus = { ...items[0], id: "places/bonus", category: "places", uncounted: true as const }
		expect(perCategory([...items, bonus], records)).toEqual([
			{ category: "wildlife", done: 1, total: 2 },
			{ category: "vehicles", done: 0, total: 1 },
			{ category: "places", done: 0, total: 0 },
		])
	})
})

describe("recentFinds", () => {
	it("lists done, countable items newest first, capped", () => {
		const more: Records = {
			...records,
			"wildlife/b": {
				item_id: "wildlife/b",
				done: true,
				updated_at: "2026-09-14T00:00:00.000Z",
				origin: "manual",
			},
		}
		expect(recentFinds(items, more).map((f) => f.item.id)).toEqual(["wildlife/b", "wildlife/a"])
		expect(recentFinds(items, more, 1).map((f) => f.item.id)).toEqual(["wildlife/b"])
	})

	it("lists a find the list shows even when it never counts toward a total", () => {
		const bonus = { ...items[0], id: "wildlife/bonus", uncounted: true as const }
		const found: Records = {
			"wildlife/bonus": {
				item_id: "wildlife/bonus",
				done: true,
				updated_at: "2026-09-15T00:00:00.000Z",
				origin: "manual",
			},
		}
		expect(recentFinds([bonus], found).map((f) => f.item.id)).toEqual(["wildlife/bonus"])
	})
})

describe("perGroup (tracker refresh spec §4.3)", () => {
	it("counts each group inside its own category and leaves retired items out", () => {
		// The same group id in two categories: group ids repeat across categories in the seed.
		const grouped = items.map((i) => ({ ...i, group: "birds" }))
		expect(perGroup(grouped, records)).toEqual({
			"wildlife/birds": { done: 1, total: 2 },
			"vehicles/birds": { done: 0, total: 1 },
		})
	})

	it("keys groups the way the list reads them", () => {
		expect(groupKey("wildlife", "birds")).toBe("wildlife/birds")
	})
})

describe("countable and shown", () => {
	it("countable leaves out retired and uncounted items, shown keeps the uncounted ones", () => {
		const base = {
			category: "animals",
			group: "birds",
			status: "confirmed" as const,
			sources: [src],
		}
		const list = [
			{ ...base, id: "animals/a", name: "A" },
			{ ...base, id: "animals/b", name: "B", retired: true },
			{ ...base, id: "animals/c", name: "C", uncounted: true as const },
		]
		expect(countable(list).map((i) => i.id)).toEqual(["animals/a"])
		expect(shown(list).map((i) => i.id)).toEqual(["animals/a", "animals/c"])
		expect(countItems(list, {})).toEqual({ done: 0, total: 1 })
	})
})
