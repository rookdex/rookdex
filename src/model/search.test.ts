import { describe, expect, it } from "vitest"
import type { SeedItem } from "./schema"
import {
	emptyState,
	foundIds,
	matches,
	matchesNormalized,
	normalize,
	searchFields,
	searchView,
} from "./search"
import { ITEM_TERMS, SEARCH_TERMS } from "./searchTerms"
import type { Records } from "./stats"
import type { TrackItem } from "./trackItems"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }

function item(id: string, group: string, name: string, extra: Partial<SeedItem> = {}): SeedItem {
	return {
		id,
		category: id.split("/")[0],
		group,
		name,
		status: "confirmed",
		sources: [src],
		...extra,
	}
}

const items: SeedItem[] = [
	item("vehicles/albany-primo", "cars", "Albany Primo"),
	item("vehicles/ubermacht-sentinel", "cars", "Übermacht Sentinel"),
	item("vehicles/speedophile", "boats", "Speedophile Seashark"),
	item("vehicles/old-bravado", "cars", "Old Bravado", { retired: true }),
	item("wildlife/pelican", "birds", "Pelican"),
	item("wildlife/alligator", "reptiles", "American alligator"),
]

const terms = {
	cars: ["car", "cars", "bil", "biler"],
	boats: ["boat", "boats", "båt", "båter"],
	birds: ["bird", "birds", "animal", "fugl", "fugler", "dyr"],
	reptiles: ["reptile", "reptiles", "animal", "krypdyr", "dyr"],
}

const none: ReadonlySet<string> = new Set()
const ids = (list: { id: string }[]) => list.map((i) => i.id)
const view = (patch: Partial<Parameters<typeof searchView>[0]>) =>
	searchView({
		items,
		selected: [],
		groups: [],
		query: "",
		hidden: none,
		terms,
		itemTerms: {},
		...patch,
	})

describe("normalize (spec §3.1)", () => {
	it("folds accents and case, keeps ø and æ as letters", () => {
		expect(normalize("Übermacht")).toBe("ubermacht")
		expect(normalize("Båter")).toBe("bater")
		expect(normalize("Øyer")).toBe("øyer")
		expect(normalize("Nyttekjøretøy")).toBe("nyttekjøretøy")
		expect(normalize("Ærfugl")).toBe("ærfugl")
	})

	it("trims and collapses runs of whitespace", () => {
		expect(normalize("  albany \t  primo  ")).toBe("albany primo")
	})

	it("folds characters typed as an apostrophe to the straight one the seed uses", () => {
		expect(normalize("Morgan’s")).toBe("morgan's")
		expect(normalize("‘70")).toBe("'70")
		expect(matches("pay ‘n’ spray", ["Pay 'n' Spray"])).toBe(true)
		expect(normalize("Morgan´s")).toBe("morgan's")
		expect(normalize("Morgan`s")).toBe("morgan's")
		expect(normalize("Morganʼs")).toBe("morgan's")
	})
})

describe("matches (spec §3.1)", () => {
	it("needs every word in some field", () => {
		expect(matches("albany primo", ["Albany Primo"])).toBe(true)
		expect(matches("primo albany", ["Albany Primo"])).toBe(true)
		expect(matches("albany sentinel", ["Albany Primo"])).toBe(false)
		expect(matches("primo car", ["Albany Primo", "car"])).toBe(true)
	})

	it("matches parts of words, accent- and case-insensitively", () => {
		expect(matches("uber", ["Übermacht Sentinel"])).toBe(true)
		expect(matches("BÅT", ["boats", "båter"])).toBe(true)
		expect(matches("bat", ["båter"])).toBe(true)
	})

	it("treats regex characters as plain text", () => {
		expect(matches("(", ["Albany Primo"])).toBe(false)
		expect(matches("*", ["Albany Primo"])).toBe(false)
		expect(matches(".*", ["Albany Primo"])).toBe(false)
		expect(matches("(2)", ["Pegasi (2)"])).toBe(true)
	})

	it("lets an empty or space-only query match everything", () => {
		expect(matches("", ["Albany Primo"])).toBe(true)
		expect(matches("   ", ["Albany Primo"])).toBe(true)
	})
})

describe("foundIds", () => {
	it("lists the done ids only", () => {
		const records = {
			"wildlife/pelican": { item_id: "wildlife/pelican", done: true },
			"vehicles/albany-primo": { item_id: "vehicles/albany-primo", done: false },
		} as unknown as Records
		expect([...foundIds(records)]).toEqual(["wildlife/pelican"])
	})
})

describe("searchView (spec §3.1)", () => {
	it("is today's tile view with no query", () => {
		expect(ids(view({}).visible)).toEqual([
			"vehicles/albany-primo",
			"vehicles/ubermacht-sentinel",
			"vehicles/speedophile",
			"wildlife/pelican",
			"wildlife/alligator",
		])
		expect(ids(view({ selected: ["wildlife"] }).visible)).toEqual([
			"wildlife/pelican",
			"wildlife/alligator",
		])
	})

	it("matches names and group terms, with the same set for car and bil", () => {
		expect(ids(view({ query: "car" }).visible)).toEqual(ids(view({ query: "bil" }).visible))
		expect(ids(view({ query: "bil" }).visible)).toEqual([
			"vehicles/albany-primo",
			"vehicles/ubermacht-sentinel",
		])
		expect(ids(view({ query: "dyr" }).visible)).toEqual(["wildlife/pelican", "wildlife/alligator"])
		expect(ids(view({ query: "seashark" }).visible)).toEqual(["vehicles/speedophile"])
	})

	it("runs inside the tiles and counts the matches elsewhere", () => {
		const v = view({ selected: ["wildlife"], query: "car" })
		expect(v.visible).toEqual([])
		expect(v.elsewhere).toBe(2)
	})

	it("counts nothing elsewhere with no query or with All", () => {
		expect(view({ selected: ["wildlife"] }).elsewhere).toBe(0)
		expect(view({ query: "car" }).elsewhere).toBe(0)
	})

	it("counts only the revealed categories as inside, and leaves elsewhere alone", () => {
		const revealed = new Set(["vehicles"])
		const v = view({ query: "animal", revealed })
		expect(ids(v.visible).every((id) => id.startsWith("vehicles/"))).toBe(true)
		expect(v.visible.length).toBeLessThan(view({ query: "animal" }).visible.length)
		const hidden = new Set(["wildlife/pelican", "vehicles/albany-primo"])
		expect(view({ query: "animal", hidden, revealed: new Set() }).hiddenCount).toBe(0)
		expect(view({ selected: ["wildlife"], query: "car", revealed }).elsewhere).toBe(2)
	})

	it("hides the snapshot and counts it inside the tiles only", () => {
		const hidden = new Set(["wildlife/pelican", "vehicles/albany-primo"])
		const v = view({ selected: ["wildlife"], query: "animal", hidden })
		expect(ids(v.visible)).toEqual(["wildlife/alligator"])
		expect(v.hiddenCount).toBe(1)
		// A hidden match outside the tiles is not "elsewhere": Clear filters would not show it.
		expect(view({ selected: ["wildlife"], query: "primo", hidden }).elsewhere).toBe(0)
	})

	it("shows an item found after the snapshot", () => {
		const hidden = new Set(["wildlife/pelican"])
		// The alligator was ticked after the snapshot: it is not in `hidden`, so it stays.
		expect(ids(view({ selected: ["wildlife"], hidden }).visible)).toEqual(["wildlife/alligator"])
	})

	it("never counts a retired item", () => {
		const v = view({ selected: ["wildlife"], query: "bravado" })
		expect(v.elsewhere).toBe(0)
		expect(view({ query: "bravado" }).visible).toEqual([])
		const hidden = new Set(["vehicles/old-bravado"])
		expect(view({ query: "bravado", hidden }).hiddenCount).toBe(0)
	})
})

describe("aliases (#149)", () => {
	it("matches an alias, which is never shown", () => {
		const renamed = item("vehicles/pegassi-zorrusso", "cars", "Granforma Zorrusso", {
			aliases: ["Pegassi Zorrusso"],
		})
		const result = view({ items: [renamed], query: "pegassi" })
		expect(result.visible.map((i) => i.name)).toEqual(["Granforma Zorrusso"])
	})
})

describe("merged group words (category model spec §2)", () => {
	const seeded = (id: string, group: string, name: string, set?: string) => ({
		id,
		category: id.split("/")[0],
		group,
		...(set === undefined ? {} : { set }),
		name,
		status: "confirmed" as const,
		sources: [src],
	})
	const police = seeded("vehicles/brute-police-riot", "service", "Brute Police Riot", "emergency")
	const tug = seeded("vehicles/airtug", "service", "Airtug")
	const mule = seeded("vehicles/maibatsu-mule", "service", "Maibatsu Mule", "trucks")
	const parts = seeded("collectibles/spaceship-parts", "exploration", "Spaceship Parts")

	it("finds every service item by the merged group's own name", () => {
		for (const query of ["service", "tjenestekjøretøy"]) {
			const result = view({ items: [police, tug, mule], query, terms: SEARCH_TERMS })
			expect(result.visible.map((i) => i.id).sort(), query).toEqual(
				[police, tug, mule].map((i) => i.id).sort()
			)
		}
	})

	it("finds a police car by its name, not every service item by an old group word", () => {
		const result = view({ items: [police, tug, mule], query: "police", terms: SEARCH_TERMS })
		expect(result.visible.map((i) => i.id)).toEqual([police.id])
	})

	it("finds each vehicle by its class or its own type words, in both languages", () => {
		const bus = seeded("vehicles/dashound", "service", "Whiffler Dashound", "transport")
		const van = seeded("vehicles/declasse-burrito", "cars", "'98 Declasse Burrito", "vans")
		const shop = seeded("places/coastal-auto-care", "mod-shops", "Coastal Auto Care")
		const cases: Record<string, SeedItem[]> = {
			politi: [police],
			utrykning: [police],
			emergency: [police],
			verksted: [shop],
			"mod shop": [shop],
			lastebil: [mule],
			truck: [mule],
			buss: [bus],
			varebil: [van],
			van: [van],
			transportkjøretøy: [bus],
		}
		for (const [query, expected] of Object.entries(cases)) {
			const result = view({
				items: [police, mule, bus, van, shop],
				query,
				terms: SEARCH_TERMS,
				itemTerms: ITEM_TERMS,
			})
			expect(ids(result.visible), query).toEqual(ids(expected))
		}
	})

	it("finds nothing by item words when none are given", () => {
		expect(view({ items: [police], query: "politi", terms: SEARCH_TERMS }).visible).toEqual([])
	})

	it("never answers a vehicle search with exploration items", () => {
		for (const query of ["vehicle", "vehicles", "kjøretøy"]) {
			const result = view({ items: [parts], query, terms: SEARCH_TERMS })
			expect(result.visible, query).toEqual([])
		}
	})

	it("never answers the Norwegian word for car with races", () => {
		const sea = seeded("activities/sea-races", "racing", "Sea Races")
		expect(view({ items: [sea], query: "bil", terms: SEARCH_TERMS }).visible).toEqual([])
	})
})

describe("emptyState (spec §4)", () => {
	const empty = { visible: [], elsewhere: 0, hiddenCount: 0, spoilers: [] }
	it("picks the messages in the spec's order", () => {
		expect(emptyState({ ...empty, visible: [items[0]] }, "x")).toBe("none")
		expect(emptyState({ ...empty, elsewhere: 2, hiddenCount: 3 }, "x")).toBe("elsewhere")
		expect(emptyState({ ...empty, hiddenCount: 3 }, "x")).toBe("all-found")
		expect(emptyState({ ...empty, hiddenCount: 3 }, "")).toBe("all-found")
		expect(emptyState(empty, "x")).toBe("no-match")
	})

	it("leaves an empty list with no query to the list's own message", () => {
		expect(emptyState(empty, "  ")).toBe("none")
	})
})

describe("searchView with group chips (tracker refresh spec §14.1)", () => {
	const both = { selected: ["vehicles", "wildlife"], groups: ["vehicles/cars"] }

	it("narrows only the category whose chips are pressed", () => {
		expect(ids(view(both).visible)).toEqual([
			"vehicles/albany-primo",
			"vehicles/ubermacht-sentinel",
			"wildlife/pelican",
			"wildlife/alligator",
		])
	})

	it("counts a match a chip hides as outside the filters", () => {
		const v = view({ ...both, query: "seashark" })
		expect(v.visible).toEqual([])
		expect(v.elsewhere).toBe(1)
	})

	it("counts hidden finds inside the pressed chips only", () => {
		const hidden = new Set(["vehicles/albany-primo", "vehicles/speedophile", "wildlife/pelican"])
		const v = view({ ...both, hidden })
		expect(ids(v.visible)).toEqual(["vehicles/ubermacht-sentinel", "wildlife/alligator"])
		// The Primo and the Pelican are inside; the Seashark sits behind an unpressed chip.
		expect(v.hiddenCount).toBe(2)
	})

	it("never narrows a category under All", () => {
		const v = view({ selected: [], groups: ["vehicles/cars"], query: "seashark" })
		expect(ids(v.visible)).toEqual(["vehicles/speedophile"])
		expect(v.elsewhere).toBe(0)
	})
})

describe("matchesNormalized (Dex search, rows normalized on the server)", () => {
	it("matches like matches() when the fields are already normalized", () => {
		const field = normalize("Declasse Tulip car bil")
		for (const query of ["TULIP", "  bil  tulip ", "båt", "", "zzz"]) {
			expect(matchesNormalized(query, [field])).toBe(matches(query, [field]))
		}
	})

	it("does not normalize the fields again", () => {
		expect(matchesNormalized("tulip", ["TULIP"])).toBe(false)
	})
})

describe("searchFields and editions (edition spec §7)", () => {
	const base = {
		id: "vehicles/cheetah",
		category: "vehicles",
		group: "cars",
		name: "Cheetah",
		status: "confirmed" as const,
	}
	it("adds 'ultimate' for an Ultimate item, and nothing for any other", () => {
		expect(searchFields({ ...base, edition: "ultimate" }, {}, {})).toContain("ultimate")
		expect(searchFields(base, {}, {})).not.toContain("ultimate")
	})
})

describe("type chips narrow the view (filters spec §4)", () => {
	const entry = (id: string, category: string, group: string, set?: string): TrackItem => ({
		id: `${category}/${id}`,
		category,
		group,
		name: id,
		status: "confirmed",
		...(set ? { set } : {}),
	})
	const items = [
		entry("comet", "vehicles", "cars", "coupes"),
		entry("dominator", "vehicles", "cars", "muscle"),
		entry("loose", "vehicles", "cars"),
		entry("taxi", "vehicles", "service", "transport"),
		entry("flamingo", "collections", "cards", "flamingos"),
		entry("gator", "collections", "cards", "gators"),
	]
	const run = (input: Partial<Parameters<typeof searchView>[0]>) =>
		searchView({
			items,
			selected: [],
			groups: [],
			query: "",
			hidden: new Set(),
			terms: {},
			itemTerms: {},
			...input,
		})
	const ids = (view: ReturnType<typeof run>) => view.visible.map((item) => item.name)

	it("keeps only the pressed types in their group; items without a set drop out", () => {
		const view = run({
			selected: ["vehicles"],
			groups: ["vehicles/cars"],
			sets: ["vehicles/cars/coupes"],
		})
		expect(ids(view)).toEqual(["comet"])
	})

	it("leaves a pressed group without a pressed type whole", () => {
		const view = run({
			selected: ["vehicles"],
			groups: ["vehicles/cars", "vehicles/service"],
			sets: ["vehicles/cars/coupes"],
		})
		expect(ids(view)).toEqual(["comet", "taxi"])
	})

	it("narrows a lone group with only its category pressed", () => {
		expect(ids(run({ selected: ["collections"], sets: ["collections/cards/gators"] }))).toEqual([
			"gator",
		])
	})

	it("counts a match a type hides as elsewhere", () => {
		const view = run({
			selected: ["vehicles"],
			groups: ["vehicles/cars"],
			sets: ["vehicles/cars/coupes"],
			query: "dominator",
		})
		expect(view.visible).toEqual([])
		expect(view.elsewhere).toBe(1)
	})
})

describe("hidden spoiler matches (spoiler switch spec §5)", () => {
	const secret = (id: string, group: string, name: string) =>
		({ ...item(id, group, name), spoiler: "story", spoilerHidden: true }) as unknown as TrackItem
	const list = [
		...(items as unknown as TrackItem[]),
		secret("contacts/story-contact-1", "contacts", "Secret Pelican Friend"),
		secret("contacts/story-contact-2", "contacts", "Secret Boss"),
		secret("story/story-beat-1", "chapter-1", "Secret beat"),
	]
	const run = (input: Partial<Parameters<typeof searchView>[0]>) =>
		searchView({
			items: list,
			selected: [],
			groups: [],
			query: "",
			hidden: new Set(),
			terms,
			itemTerms: {},
			...input,
		})

	it("never lists a hidden item and never counts it elsewhere", () => {
		const view = run({ query: "pelican", selected: ["vehicles"] })
		expect(view.visible).toEqual([])
		expect(view.elsewhere).toBe(1)
		expect(view.spoilers).toEqual([
			{
				key: "contacts/contacts",
				category: "contacts",
				group: "contacts",
				ids: ["contacts/story-contact-1"],
			},
		])
	})

	it("gives the spoilers empty state when hidden items are the only matches", () => {
		const view = run({ query: "boss", selected: ["vehicles"] })
		expect(view.elsewhere).toBe(0)
		expect(view.spoilers[0]?.ids).toEqual(["contacts/story-contact-2"])
		expect(emptyState(view, "boss")).toBe("spoilers")
	})

	it("gives one entry per list, in seed order", () => {
		expect(run({ query: "secret" }).spoilers.map((m) => [m.key, m.ids.length])).toEqual([
			["contacts/contacts", 2],
			["story/chapter-1", 1],
		])
	})

	it("lists opened ids like any other match and leaves the rest counted", () => {
		const view = run({
			query: "secret",
			opened: new Set(["contacts/story-contact-1", "contacts/story-contact-2"]),
		})
		expect(view.visible.map((i) => i.id)).toEqual([
			"contacts/story-contact-1",
			"contacts/story-contact-2",
		])
		expect(view.spoilers.map((m) => m.key)).toEqual(["story/chapter-1"])
	})

	it("with no query, counts hidden items inside the filters only", () => {
		expect(run({ selected: ["story"] }).spoilers.map((m) => m.key)).toEqual(["story/chapter-1"])
		expect(run({}).spoilers.map((m) => m.key)).toEqual(["contacts/contacts", "story/chapter-1"])
	})

	it("skips a category whose text has not landed, as the list does", () => {
		expect(run({ revealed: new Set(["vehicles"]) }).spoilers).toEqual([])
	})

	it("keeps no-match when nothing matches at all", () => {
		const view = run({ query: "zzz" })
		expect(view.spoilers).toEqual([])
		expect(emptyState(view, "zzz")).toBe("no-match")
	})
})
