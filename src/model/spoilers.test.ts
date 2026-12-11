import { describe, expect, it } from "vitest"
import { categoryRows, findsByDay, foundToday } from "./dashboard"
import { forEdition } from "./edition"
import {
	forSpoilers,
	HIDE_ALL,
	hiddenBySpoilers,
	knownSetting,
	listed,
	memorySpoilers,
	parseLists,
	parseMode,
	sameSetting,
	spoilerLists,
} from "./spoilers"
import { countItems, perCategory, perGroup, type Records, recentFinds, shown } from "./stats"
import type { TrackItem } from "./trackItems"

const contact = (n: number, extra: Partial<TrackItem> = {}): TrackItem => ({
	id: `contacts/story-contact-${n}`,
	category: "contacts",
	group: "contacts",
	name: `Contact ${n}`,
	status: "confirmed",
	...extra,
})
const items: TrackItem[] = [
	contact(0),
	contact(1, { spoiler: "story" }),
	contact(2, { spoiler: "story" }),
	{
		id: "story/story-beat-1",
		category: "story",
		group: "chapter-1",
		name: "Beat",
		status: "confirmed",
		spoiler: "story",
	},
	contact(9, { spoiler: "story", retired: true }),
]
const hiddenIds = (list: TrackItem[]) => list.filter((i) => i.spoilerHidden).map((i) => i.id)
const records: Records = {
	"contacts/story-contact-1": {
		item_id: "contacts/story-contact-1",
		done: true,
		updated_at: "2026-12-11T10:00:00.000Z",
		origin: "manual",
	},
}

describe("forSpoilers (spoiler switch spec §4)", () => {
	it("marks every spoiler item while the switch is on", () => {
		expect(hiddenIds(forSpoilers(items, "hide", new Set()))).toEqual([
			"contacts/story-contact-1",
			"contacts/story-contact-2",
			"story/story-beat-1",
			"contacts/story-contact-9",
		])
	})
	it("marks nothing and returns the same array with the switch off", () => {
		expect(forSpoilers(items, "show", new Set())).toBe(items)
	})
	it("leaves an opened list unmarked and hides the rest", () => {
		expect(hiddenIds(forSpoilers(items, "hide", new Set(["contacts/contacts"])))).toEqual([
			"story/story-beat-1",
		])
	})
	it("returns the same array when nothing is a spoiler", () => {
		const plain = [contact(0), contact(5)]
		expect(forSpoilers(plain, "hide", new Set())).toBe(plain)
	})
	it("runs after forEdition, so Standard never sees an Ultimate spoiler item", () => {
		const withUltimate = [
			...items,
			contact(7, { spoiler: "story", edition: "ultimate", uncounted: true }),
		]
		const standard = forEdition(withUltimate, [], "standard").items
		expect(
			forSpoilers(standard, "hide", new Set()).some((i) => i.id === "contacts/story-contact-7")
		).toBe(false)
		const ultimate = forEdition(withUltimate, [], "ultimate").items
		expect(hiddenIds(forSpoilers(ultimate, "hide", new Set()))).toContain(
			"contacts/story-contact-7"
		)
		const unchosen = forEdition(withUltimate, [], undefined).items
		expect(hiddenIds(forSpoilers(unchosen, "hide", new Set()))).toContain(
			"contacts/story-contact-7"
		)
	})
})

describe("counts keep hidden items (spoiler switch spec §4)", () => {
	const off = forSpoilers(items, "show", new Set())
	const on = forSpoilers(items, "hide", new Set())
	const today = "2026-12-11"
	it("gives every count reader the same numbers with the switch on and off", () => {
		expect(perCategory(shown(on), records)).toEqual(perCategory(shown(off), records))
		expect(countItems(on, records)).toEqual(countItems(off, records))
		expect(perGroup(on, records)).toEqual(perGroup(off, records))
		expect(categoryRows(on, records)).toEqual(categoryRows(off, records))
		expect(foundToday(on, records, new Date("2026-12-11T12:00:00.000Z"))).toBe(
			foundToday(off, records, new Date("2026-12-11T12:00:00.000Z"))
		)
		expect(findsByDay(on, records, today, 7)).toEqual(findsByDay(off, records, today, 7))
	})
	it("keeps a hidden find in recentFinds, marked", () => {
		const [find] = recentFinds(on, records)
		expect(find?.item.id).toBe("contacts/story-contact-1")
		expect(find?.item.spoilerHidden).toBe(true)
	})
	it("counts a tick on a hidden item", () => {
		expect(countItems(on, records).done).toBe(1)
	})
})

describe("listed (spoiler switch spec §4)", () => {
	it("drops retired and hidden items, keeps opened ones", () => {
		const opened = forSpoilers(items, "hide", new Set(["contacts/contacts"]))
		expect(listed(opened).map((i) => i.id)).toEqual([
			"contacts/story-contact-0",
			"contacts/story-contact-1",
			"contacts/story-contact-2",
		])
	})
})

describe("hiddenBySpoilers (spoiler switch spec §5)", () => {
	it("names a live spoiler item whose list is closed while the switch is on", () => {
		expect(hiddenBySpoilers(items, "contacts/story-contact-1", HIDE_ALL)?.id).toBe(
			"contacts/story-contact-1"
		)
	})
	it("is undefined with the switch off, for an opened list, a plain item, a retired one or an unknown id", () => {
		expect(
			hiddenBySpoilers(items, "contacts/story-contact-1", { mode: "show", lists: [] })
		).toBeUndefined()
		expect(
			hiddenBySpoilers(items, "contacts/story-contact-1", {
				mode: "hide",
				lists: ["contacts/contacts"],
			})
		).toBeUndefined()
		expect(hiddenBySpoilers(items, "contacts/story-contact-0", HIDE_ALL)).toBeUndefined()
		expect(hiddenBySpoilers(items, "contacts/story-contact-9", HIDE_ALL)).toBeUndefined()
		expect(hiddenBySpoilers(items, "nope/x", HIDE_ALL)).toBeUndefined()
	})
})

describe("the stored setting (spoiler switch spec §2)", () => {
	it("reads show only from the exact value", () => {
		expect(parseMode("show")).toBe("show")
		for (const value of [null, "", "hide", "SHOW", "1", "true"])
			expect(parseMode(value)).toBe("hide")
	})
	it("reads opened lists from a JSON array of group keys and drops the rest", () => {
		expect(parseLists('["contacts/contacts","story/chapter-1","contacts/contacts"]')).toEqual([
			"contacts/contacts",
			"story/chapter-1",
		])
		expect(parseLists(null)).toEqual([])
		expect(parseLists("not json")).toEqual([])
		expect(parseLists('{"a":1}')).toEqual([])
		expect(parseLists('[1,null,"Contacts/X","contacts","a/b/c","\\"]","contacts/ok"]')).toEqual([
			"contacts/ok",
		])
	})
	it("keeps only the lists that hold a spoiler item", () => {
		const known = spoilerLists(items)
		expect([...known]).toEqual(["contacts/contacts", "story/chapter-1"])
		expect(
			knownSetting({ mode: "hide", lists: ["contacts/contacts", "vehicles/cars"] }, known)
		).toEqual({
			mode: "hide",
			lists: ["contacts/contacts"],
		})
	})
	it("compares two settings by value", () => {
		expect(sameSetting({ mode: "hide", lists: ["a/b"] }, { mode: "hide", lists: ["a/b"] })).toBe(
			true
		)
		expect(sameSetting({ mode: "hide", lists: [] }, { mode: "show", lists: [] })).toBe(false)
		expect(sameSetting({ mode: "hide", lists: ["a/b"] }, { mode: "hide", lists: [] })).toBe(false)
	})
	it("keeps a memory store's opened lists between reads", () => {
		const store = memorySpoilers()
		expect(store.read()).toEqual(HIDE_ALL)
		expect(store.open(["contacts/contacts"])).toBe(true)
		expect(store.read().lists).toEqual(["contacts/contacts"])
	})
})
