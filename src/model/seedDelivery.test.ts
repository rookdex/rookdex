import { describe, expect, it } from "vitest"
import { validInput } from "../test/seed-fixture"
import type { SeedItem } from "./schema"
import { seedGroups, seedItems } from "./seed"
import { buildSeed, type SeedGroup } from "./seedBuild"
import { seedChunks, seedIndex, seedIndexFile } from "./seedDelivered"
import { buildChunks, buildIndex, chunkHash } from "./seedDelivery"
import { countable } from "./stats"
import { indexItems } from "./trackItems"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const item = (over: Partial<SeedItem> & Pick<SeedItem, "id" | "category" | "group">): SeedItem => ({
	name: over.id,
	status: "confirmed",
	sources: [src],
	...over,
})

const items: SeedItem[] = [
	item({
		id: "vehicles/bike",
		category: "vehicles",
		group: "bikes",
		name: "Bike",
		description: "Two wheels.",
	}),
	item({
		id: "vehicles/old",
		category: "vehicles",
		group: "bikes",
		name: "Old",
		retired: true,
		description: "Gone.",
	}),
	item({
		id: "wildlife/pelican",
		category: "animals",
		group: "birds",
		name: "Pelican",
		status: "expected",
		precedent: "GTA V",
		aliases: ["Brown pelican"],
	}),
	item({
		id: "wildlife/gull",
		category: "animals",
		group: "birds",
		name: "Gull",
		uncounted: true,
		set: "coast",
	}),
]
const groups: SeedGroup[] = [
	{ category: "vehicles", id: "bikes", order: 1, sets: [], counts: true },
	{
		category: "animals",
		id: "birds",
		order: 1,
		total: 40,
		sets: [{ id: "coast", total: 5 }],
		counts: true,
	},
]
const categories = [{ id: "vehicles" }, { id: "weapons" }, { id: "animals" }]

describe("buildChunks", () => {
	it("writes one chunk per category with the card text of its shown items only", () => {
		const chunks = buildChunks(items)
		expect(chunks.map((c) => c.category)).toEqual(["vehicles", "animals"])
		expect(JSON.parse(chunks[0].body)).toEqual({
			category: "vehicles",
			text: { "vehicles/bike": { description: "Two wheels." } },
		})
		expect(JSON.parse(chunks[1].body)).toEqual({
			category: "animals",
			text: { "wildlife/pelican": { precedent: "GTA V" } },
		})
	})

	it("names each chunk by a hash of its exact bytes", () => {
		const [vehicles] = buildChunks(items)
		expect(vehicles.file).toBe(`vehicles.${chunkHash(vehicles.body)}`)
		expect(vehicles.url).toBe(`/data/${vehicles.file}.json`)
		expect(vehicles.url).toMatch(/^\/data\/[a-z0-9-]+\.[0-9a-f]{10}\.json$/)
	})

	it("keeps the URL when the text is unchanged and changes it when one character changes", () => {
		const again = buildChunks(items.map((i) => ({ ...i })))
		expect(again[0].url).toBe(buildChunks(items)[0].url)
		const edited = items.map((i) =>
			i.id === "vehicles/bike" ? { ...i, description: "Two wheels!" } : i
		)
		expect(buildChunks(edited)[0].url).not.toBe(buildChunks(items)[0].url)
		expect(buildChunks(edited)[1].url).toBe(buildChunks(items)[1].url)
	})
})

describe("buildIndex edition (edition spec §5)", () => {
	it("carries an item's edition into the index, beside uncounted", () => {
		const built = buildSeed(validInput())
		const index = buildIndex(built, buildChunks(built.items))
		const heron = index.groups.flatMap((g) => g.items).find((item) => item.id === "animals/heron")
		expect(heron).toMatchObject({ edition: "ultimate", uncounted: true })
	})
})

describe("buildIndex story spoilers (spoiler switch spec §3)", () => {
	it("carries a story spoiler into the index", () => {
		const input = validInput()
		const { aliases: _a, ...pelicanItem } = input.groups["animals/birds.json"].items[0]
		input.groups["story/chapters.json"] = {
			group: "chapters",
			order: 1,
			sort: "file",
			items: [{ ...pelicanItem, id: "story/story-contact-1", name: "Contact Lucia" }],
		}
		input.shipped += "story/story-contact-1\n"
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		const index = buildIndex(built, buildChunks(built.items))
		const group = index.groups.find((g) => g.category === "story")
		expect(group?.spoiler).toBe("story")
		expect(group?.items[0]).toMatchObject({ id: "story/story-contact-1", spoiler: "story" })
		expect(index.categories.find((c) => c.id === "story")?.spoiler).toBe("story")
	})
})

describe("buildIndex vehicle types (category model spec §3)", () => {
	it("carries a resolved type into the index, since tracker search reads only the index", () => {
		const byId = new Map(indexItems(seedIndex).map((item) => [item.id, item]))
		// A Standout's type comes from its base; a Service vehicle names its own. The base id stays
		// out: search needs only the type.
		expect(byId.get("vehicles/principe-burnished-alvino")).toMatchObject({ type: "bike" })
		expect(byId.get("vehicles/maibatsu-tactical-caddy")).toMatchObject({ type: "golf-cart" })
		expect(byId.get("vehicles/hulls-seacab")).toMatchObject({ type: "boat" })
		expect(byId.get("vehicles/principe-burnished-alvino")).not.toHaveProperty("base")
		const typed = seedItems.filter((item) => item.type !== undefined)
		expect(typed.length).toBeGreaterThan(90)
		for (const item of typed) expect(byId.get(item.id)?.type, item.id).toBe(item.type)
	})
})

describe("buildIndex (spec §10 index shape)", () => {
	it("holds categories with their chunk, groups in order and light items without text or sources", () => {
		const chunks = buildChunks(items)
		expect(buildIndex({ categories, groups, items }, chunks)).toEqual({
			categories: [
				{ id: "vehicles", chunk: chunks[0].url },
				{ id: "animals", chunk: chunks[1].url },
			],
			groups: [
				{
					category: "vehicles",
					id: "bikes",
					order: 1,
					sets: [],
					counts: true,
					items: [
						{ id: "vehicles/bike", name: "Bike", status: "confirmed" },
						{ id: "vehicles/old", name: "Old", status: "confirmed", retired: true },
					],
				},
				{
					category: "animals",
					id: "birds",
					order: 1,
					total: 40,
					sets: [{ id: "coast", total: 5 }],
					counts: true,
					items: [
						{
							id: "wildlife/pelican",
							name: "Pelican",
							status: "expected",
							aliases: ["Brown pelican"],
						},
						{
							id: "wildlife/gull",
							name: "Gull",
							status: "confirmed",
							set: "coast",
							uncounted: true,
						},
					],
				},
			],
		})
	})
})

describe("source notes stay off the tracker (item descriptions spec §3)", () => {
	it("leaves sourceNote out of the chunks and the index", () => {
		const noted = [
			item({
				id: "robberies/corner-store",
				category: "robberies",
				group: "convenience-stores",
				name: "Corner Store",
				description: "A corner store by the docks.",
				sourceNote: "Only one guide names this store so far.",
			}),
		]
		const chunks = buildChunks(noted)
		expect(chunks[0].body).toContain("A corner store by the docks.")
		expect(chunks[0].body).not.toContain("sourceNote")
		expect(chunks[0].body).not.toContain("Only one guide")
		const index = buildIndex(
			{
				categories: [{ id: "robberies" }],
				groups: [
					{ category: "robberies", id: "convenience-stores", order: 1, sets: [], counts: true },
				],
				items: noted,
			},
			chunks
		)
		expect(JSON.stringify(index)).not.toContain("Only one guide")
	})
})

describe("the shipped seed's delivery", () => {
	it("lists every item in the index in the seed's display order", () => {
		expect(indexItems(seedIndex).map((i) => i.id)).toEqual(seedItems.map((i) => i.id))
	})

	it("gives every category in the index a chunk that the build writes", () => {
		const urls = new Set(seedChunks.map((c) => c.url))
		for (const category of seedIndex.categories) expect(urls.has(category.chunk)).toBe(true)
	})

	it("never puts sources in the index", () => {
		expect(JSON.stringify(seedIndex)).not.toContain('"sources"')
	})

	it("serves the index as /data/seed-index.<hash>.json, named by a hash of its bytes", () => {
		expect(seedIndexFile.url).toMatch(/^\/data\/seed-index\.[0-9a-f]{10}\.json$/)
		expect(seedIndexFile.file).toBe(`seed-index.${chunkHash(seedIndexFile.body)}`)
		expect(seedIndexFile.url).toBe(`/data/${seedIndexFile.file}.json`)
	})

	it("serves exactly the index in the index file", () => {
		expect(JSON.parse(seedIndexFile.body)).toEqual(seedIndex)
	})

	it("never names a category chunk like the index file", () => {
		for (const chunk of seedChunks) expect(chunk.file.startsWith("seed-index.")).toBe(false)
	})
})

describe("Ultimate Edition items (edition spec §2)", () => {
	// The rows that passed the two-source test (task 9 report). Paradise Garage failed: Push Square
	// names it only as the Dominator's garage, and neither Rockstar's page nor Red Bull names it. The
	// Vehicles PR re-ran the test on every vehicle: 13 pass, and the four bonus vehicles marked before
	// (Cheetah, Dominator Buggy, Enduro, Kayak) fail it, since no two sources say a Standard copy lacks
	// them. The vehicle copies of the two Ultimate mod shops are retired; Places keeps the marked ones.
	// The Collections PR retired the Find Cars for Wyman umbrella and marks its five cars instead.
	// The crime PR moved the PTT raid from Places to its gang, keeping its id and its mark.
	// Round 5 (10.12.2026) marks the base Dominator Buggy (my call): LeonidaHub and HowToVideoGame say
	// a Standard copy never gets one, and no source names one. Neither host is on the allowlist.
	const marked = [
		"collections/wyman-transgressor-67",
		"collections/wyman-riata-70",
		"collections/wyman-mamba-gt-64",
		"collections/wyman-reynolds-kit-car",
		"collections/wyman-deviant-72",
		"places/ptt-youngins-illegal-goods-store",
		"places/rideout-customs-mod-shop",
		"places/saras-unisex-salon",
		"places/stock-305-clothing-store",
		"places/electric-fang-tattoo-parlor",
		"places/one-eyed-willies-mod-shop",
		"vehicles/schyster-deviant-72",
		"vehicles/sirius-transgressor-67",
		"vehicles/reynolds-kit-car",
		"vehicles/vapid-riata-70",
		"vehicles/vapid-dominator-67-buggy",
		"vehicles/grotti-preziosa-cheetah",
		"vehicles/shitzu-typhoon-squalo",
		"vehicles/maibatsu-tropical-manchez",
		"vehicles/vapid-wymans-67-dominator-buggy",
		"vehicles/sirius-axanthic-transgressor",
		"vehicles/declasse-endurance-mamba-gt",
		"vehicles/reynolds-revival-kit-car",
		"vehicles/vapid-survivor-riata",
		"vehicles/schyster-born-free-deviant",
		"weapons/duval-signature-es9",
		"weapons/caminos-signature-k17",
		"weapons/eris-fresh-dsg",
		"weapons/jack-sheepe-h-l-38",
		"weapons/hawk-little-morgan",
	]

	it("marks exactly the rows that passed the two-source test, and they stay uncounted", () => {
		const ultimate = seedItems.filter((i) => i.edition === "ultimate")
		expect(ultimate.map((i) => i.id).sort()).toEqual([...marked].sort())
		for (const i of ultimate) expect(i.uncounted).toBe(true)
	})

	it("takes 'Ultimate Edition' out of every marked item's description", () => {
		for (const i of seedItems.filter((x) => x.edition))
			expect(i.description ?? "").not.toMatch(/Ultimate Edition/)
	})

	it("drops each category's countable count by exactly its marked items (R2)", () => {
		// The 30 rows in `marked` by category: collections 5, gangs 1, places 5, vehicles 14, weapons 5.
		const drop: Record<string, number> = {
			collections: 5,
			gangs: 1,
			places: 5,
			vehicles: 14,
			weapons: 5,
		}
		const countsFalse = new Set(
			seedGroups.filter((g) => !g.counts).map((g) => `${g.category}/${g.id}`)
		)
		for (const category of new Set(seedItems.map((i) => i.category))) {
			const own = seedItems.filter((i) => i.category === category)
			const inMarked = (i: SeedItem) => marked.includes(i.id)
			// Before marking: every live item that is countable now, plus the marked ones.
			const before = own.filter((i) => !i.retired && (!i.uncounted || inMarked(i))).length
			const after = countable(own).length
			expect(before - after).toBe(drop[category] ?? 0)
			// An item that is uncounted and not marked must sit in a counts:false group.
			for (const i of own.filter((x) => !x.retired && x.uncounted && !inMarked(x)))
				expect(countsFalse.has(`${i.category}/${i.group}`)).toBe(true)
		}
	})
})
