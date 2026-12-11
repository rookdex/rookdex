import { describe, expect, it } from "vitest"
import { translator } from "../i18n"
import { dexCategory, dexCopy, dexIndex, dexKeys, dexSearchRows } from "./dex"
import { itemType } from "./itemType"
import type { SeedItem } from "./schema"
import { matches } from "./search"
import { categoryIds, groupItems, seedItems } from "./seed"
import type { SeedGroup } from "./seedBuild"

const live = seedItems.filter((item) => !item.retired)

function item(
	name: string,
	group: string,
	status: "confirmed" | "expected" = "confirmed",
	extra: Partial<SeedItem> = {}
): SeedItem {
	return {
		id: `animals/${name}`,
		category: "animals",
		group,
		name,
		status,
		...(status === "expected" ? { precedent: "GTA V" } : {}),
		sources: [{ url: "https://www.rockstargames.com/VI", title: "Trailer 1", tier: "official" }],
		...extra,
	}
}

// In seed order (categories.json, then group order, then name), as seedBuild hands it over.
const fixture = [
	item("crane", "birds"),
	item("ibis", "birds", "expected"),
	item("gator", "reptiles-amphibians"),
	item("crab", "aquatic", "confirmed", { id: "places/crab", category: "places" }),
]
// Out of name order in both groups and items on purpose: the Dex keeps the order it is given,
// because seedBuild sorts once (seedBuild.test.ts covers the sorting).
const unsorted = [
	item("gator", "reptiles-amphibians"),
	item("ibis", "birds", "expected"),
	item("crane", "birds"),
	item("crab", "aquatic", "confirmed", { id: "places/crab", category: "places" }),
]

describe("dexCategory (category pages spec §4)", () => {
	it("counts one category's items and its Ultimate Edition items", () => {
		const dex = dexCategory(fixture, "animals")
		expect(dex).toMatchObject({ id: "animals", total: 3, ultimate: 0 })
		const marked: SeedItem[] = [
			item("heron", "birds", "confirmed", { edition: "ultimate", uncounted: true }),
			...fixture,
		]
		expect(dexCategory(marked, "animals")).toMatchObject({ total: 4, ultimate: 1 })
	})

	it("keeps seed order for groups and items", () => {
		const dex = dexCategory(unsorted, "animals")
		expect(dex.groups.map((g) => [g.id, g.items.map((i) => i.name)])).toEqual([
			["reptiles-amphibians", ["gator"]],
			["birds", ["ibis", "crane"]],
		])
	})

	it.each(categoryIds(live))("matches groupItems for the live %s", (category) => {
		const expected = [...groupItems(live.filter((i) => i.category === category))].map(
			([id, items]) => ({ id, items })
		)
		expect(dexCategory(live, category).groups.map(({ id, items }) => ({ id, items }))).toEqual(
			expected
		)
	})

	it("throws on a retired item, naming it", () => {
		const items = [...fixture, item("dodo", "birds", "confirmed", { retired: true })]
		expect(() => dexCategory(items, "animals")).toThrow("animals/dodo")
	})

	it("throws on a category with no items", () => {
		expect(() => dexCategory(fixture, "boats")).toThrow('"boats"')
	})
})

describe("dexIndex (category pages spec §4)", () => {
	it("has one entry per live category in categoryIds order, covering every item", () => {
		const index = dexIndex(live)
		expect(index.map((c) => c.id)).toEqual(categoryIds(live))
		expect(index.reduce((sum, c) => sum + c.total, 0)).toBe(live.length)
		for (const c of index) expect(c.ultimate).toBeLessThanOrEqual(c.total)
	})

	it("throws on a retired item", () => {
		expect(() => dexIndex([item("dodo", "birds", "confirmed", { retired: true })])).toThrow()
	})
})

describe("dexKeys (category pages spec §8)", () => {
	it("names the title, lede and description keys a category needs", () => {
		expect(dexKeys("animals")).toEqual([
			"seo.titles.dex.animals",
			"dex.lede.animals.one",
			"dex.lede.animals.other",
			"dex.description.animals.one",
			"dex.description.animals.other",
		])
	})
})

describe("dexCopy (category pages spec §8)", () => {
	const en = translator("en")
	const nb = translator("nb")

	it("builds the title, lede and description for a category", () => {
		const copy = dexCopy(en, dexCategory(fixture, "animals"))
		expect(copy.title).toBe("GTA 6 animals: every species in the Dex · Rookdex")
		expect(copy.lede).toBe("3 animals.")
		expect(copy.description).toMatch(/^All 3 GTA 6 animals in the Dex, from hunting/)
	})

	it("picks the singular", () => {
		const one = dexCategory([item("crane", "birds")], "animals")
		expect(dexCopy(en, one).lede).toBe("1 animal.")
		expect(dexCopy(nb, one).lede).toBe("1 dyr.")
	})

	it("adds the Ultimate sentence only when the category has Ultimate items", () => {
		const ultimate = (i: SeedItem): SeedItem => ({ ...i, edition: "ultimate", uncounted: true })
		const one = dexCategory([ultimate(fixture[0]), ...fixture.slice(1)], "animals")
		expect(dexCopy(en, one).lede).toBe("3 animals. 1 of them needs the Ultimate Edition.")
		expect(dexCopy(nb, one).lede).toBe("3 dyr. 1 av dem krever Ultimate Edition.")
		const two = dexCategory([ultimate(fixture[0]), ultimate(fixture[1]), fixture[2]], "animals")
		expect(dexCopy(en, two).lede).toBe("3 animals. 2 of them need the Ultimate Edition.")
	})

	it("throws on a category without copy, naming the key", () => {
		const bogus = { ...dexCategory(fixture, "animals"), id: "bogus" }
		expect(() => dexCopy(en, bogus)).toThrow('"seo.titles.dex.bogus"')
	})
})

describe("itemType", () => {
	const en = translator("en").t
	const nb = translator("nb").t

	it("names a set with a generic plural in the singular", () => {
		expect(itemType(en, { set: "coupes" })).toBe("Coupe")
		expect(itemType(nb, { set: "coupes" })).toBe("Kupé")
	})

	it("uses a set with a proper name as it is", () => {
		expect(itemType(en, { set: "ultra-luxe" })).toBe("Ultra-Luxe")
	})

	it("is undefined for an item outside any set", () => {
		expect(itemType(en, item("crane", "birds"))).toBeUndefined()
	})
})

describe("dexSearchRows (Dex search spec §5.1)", () => {
	const { t } = translator("nb")
	const urlFor = (category: string) => `/nb/dex/${category}/`

	it("has one row per live item, in the order the Dex pages list them", () => {
		const rows = dexSearchRows(t, urlFor, live)
		const order = dexIndex(live).flatMap((c) => c.groups.flatMap((g) => g.items.map((i) => i.id)))
		expect(rows.map((row) => row.id)).toEqual(order)
		expect(rows).toHaveLength(live.length)
	})

	it("gives a spoiler item its list and group label, a plain item neither (spoiler switch spec §5)", () => {
		const secret = item("lamar", "contacts", "confirmed", {
			id: "contacts/lamar",
			category: "contacts",
			spoiler: "story",
		})
		const [plain] = dexSearchRows(translator("en").t, urlFor, fixture)
		const [row] = dexSearchRows(translator("en").t, urlFor, [secret])
		expect(row.list).toBe("contacts/contacts")
		expect(row.listLabel).toBe("Contacts")
		expect("list" in plain).toBe(false)
		expect("listLabel" in plain).toBe(false)
	})

	it("keeps seed order", () => {
		const rows = dexSearchRows(t, urlFor, unsorted)
		expect(rows.map((row) => row.name)).toEqual(["gator", "ibis", "crane", "crab"])
	})

	it("links each row to its card on the category page", () => {
		const [crane] = dexSearchRows(t, urlFor, fixture)
		expect(crane.href).toBe("/nb/dex/animals/#animals/crane")
	})

	it("names the category and group in the page language", () => {
		const [crane, , gator] = dexSearchRows(t, urlFor, fixture)
		expect(crane.place).toBe("Dyr · Fugler")
		expect(gator.place).toBe("Dyr · Krypdyr og amfibier")
		expect(dexSearchRows(translator("en").t, urlFor, fixture)[0].place).toBe("Animals · Birds")
	})

	it("names a one-group category once when its group shares its name", () => {
		const binoculars = item("binoculars", "equipment", "confirmed", {
			id: "equipment/binoculars",
			category: "equipment",
		})
		expect(dexSearchRows(t, urlFor, [binoculars])[0].place).toBe("Utstyr")
	})

	it("searches the name and every group term, normalized like the query", () => {
		const [crane] = dexSearchRows(t, urlFor, fixture)
		expect(crane.search).toBe(crane.search.toLowerCase())
		for (const word of ["crane", "bird", "fugler", "dyr"])
			expect(matches(word, [crane.search])).toBe(true)
		expect(matches("reptile", [crane.search])).toBe(false)
	})

	it("puts the ultimate word in the search text of a marked item only", () => {
		const [crane, ibis] = dexSearchRows(t, urlFor, [
			{ ...fixture[0], edition: "ultimate", uncounted: true },
			fixture[1],
		])
		expect(crane.search).toContain("ultimate")
		expect(ibis.search).not.toContain("ultimate")
	})

	it("puts aliases in the search text", () => {
		const [crane] = dexSearchRows(t, urlFor, [{ ...fixture[0], aliases: ["Pegassi Zorrusso"] }])
		expect(crane.search).toContain("pegassi zorrusso")
		expect(crane.name).toBe(fixture[0].name)
	})

	it("finds boats with the Norwegian word", () => {
		// "båt" normalizes to "bat", so substring matching also finds "Maibatsu" cars, as the
		// tracker does. What matters is that no boat is missed.
		const boats = dexSearchRows(t, urlFor, live).filter((row) => row.place.endsWith("Båter"))
		expect(boats.length).toBeGreaterThan(0)
		expect(boats.every((row) => matches("båt", [row.search]))).toBe(true)
	})

	it("finds police vehicles and Pay 'n' Sprays each by their own Norwegian word", () => {
		const rows = dexSearchRows(t, urlFor, live)
		const find = (query: string) =>
			rows.filter((row) => matches(query, [row.search])).map((row) => row.id)
		const sprays = live.filter((i) => i.group === "pay-n-sprays").map((i) => i.id)
		expect(sprays).toHaveLength(19)
		expect(find("politi")).toContain("vehicles/brute-police-riot")
		expect(find("politi").filter((id) => sprays.includes(id))).toEqual([])
		expect(find("lakkering")).toEqual(expect.arrayContaining(sprays))
	})

	it("throws on a retired item", () => {
		const retired = item("dodo", "birds", "confirmed", { retired: true })
		expect(() => dexSearchRows(t, urlFor, [retired])).toThrow(/retired/)
	})
})

describe("dexCategory sections (spec §3)", () => {
	const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
	const card = (n: number, extra: Partial<SeedItem> = {}): SeedItem => ({
		id: `collections/card-${n}`,
		category: "collections",
		group: "collectible-cards",
		name: `Card ${n}`,
		status: "confirmed",
		sources: [src],
		...extra,
	})
	const groups: SeedGroup[] = [
		{
			category: "collections",
			id: "collectible-cards",
			order: 1,
			total: 480,
			counts: true,
			sets: [{ id: "flamingos", total: 24 }],
		},
	]

	it("splits each group into sets and carries the group's game total", () => {
		const dex = dexCategory([card(1, { set: "flamingos" }), card(2)], "collections", groups)
		expect(dex.groups[0].total).toBe(480)
		expect(dex.groups[0].sections.map((s) => [s.set?.id, s.items.length])).toEqual([
			[undefined, 1],
			["flamingos", 1],
		])
	})

	it("counts only countable items in the Listed note, in the group and in each set", () => {
		const dex = dexCategory(
			[
				card(1, { set: "flamingos" }),
				card(2, { set: "flamingos", uncounted: true }),
				card(3, { uncounted: true }),
			],
			"collections",
			groups
		)
		const group = dex.groups[0]
		expect(group.items).toHaveLength(3)
		expect(group.note).toEqual({ listed: 1, total: 480 })
		expect(group.sections.map((s) => [s.set?.id, s.items.length, s.note])).toEqual([
			[undefined, 1, null],
			["flamingos", 2, { listed: 1, total: 24 }],
		])
	})
})
