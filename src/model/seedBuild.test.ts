import { describe, expect, it } from "vitest"
import { type FixtureInput, game, ign, ignNordic, radar, validInput } from "../test/seed-fixture"
import {
	buildSeed,
	ciGapsErrors,
	ciShippedErrors,
	gapsListErrors,
	parseShipped,
	shippedIdErrors,
	sortKey,
} from "./seedBuild"

function errorsAfter(change: (input: FixtureInput) => void): string {
	const input = validInput()
	change(input)
	return buildSeed(input).errors.join("\n")
}
const cars = (input: FixtureInput) => input.groups["vehicles/cars.json"]
const bikes = (input: FixtureInput) => input.groups["vehicles/bikes.json"]
const birds = (input: FixtureInput) => input.groups["animals/birds.json"]
const pelican = (input: FixtureInput) => birds(input).items[0]
/** A story item with a neutral id, built from the pelican so its sources pass. */
const storyItem = (
	i: FixtureInput,
	id: string,
	name: string,
	extra: Record<string, unknown> = {}
) => {
	const { aliases: _aliases, ...pelicanItem } = pelican(i)
	i.shipped += `${id}
`
	return { ...pelicanItem, id, name, ...extra }
}
const storyFile = (
	i: FixtureInput,
	group: string,
	items: unknown[],
	extra: Record<string, unknown> = {}
) => {
	i.groups[`story/${group}.json`] = { group, order: 1, sort: "file", items, ...extra } as never
}
function addStandout(input: FixtureInput, specs: Record<string, unknown>) {
	input.groups["vehicles/standout.json"] = {
		group: "standout",
		order: 3,
		sort: "name",
		items: [
			{ id: "vehicles/blazing", name: "Blazing", status: "confirmed", sources: [game], specs },
		],
	}
	input.shipped += "vehicles/blazing\n"
}

describe("buildSeed on the valid fixture", () => {
	const result = buildSeed(validInput())

	it("has no errors", () => {
		expect(result.errors).toEqual([])
	})
	it("orders categories by categories.json and skips one with no files", () => {
		expect(result.categories.map((c) => c.id)).toEqual(["vehicles", "animals"])
	})
	it("orders groups by their header and items by the group's sort", () => {
		expect(result.items.map((i) => i.id)).toEqual([
			"vehicles/alpha",
			"vehicles/hoop-9",
			"vehicles/hoop-10",
			"vehicles/zeta",
			"vehicles/second",
			"vehicles/first",
			"animals/heron",
			"animals/pelican",
			"animals/cougar",
		])
	})
	it("fills category and group from the path", () => {
		const cougar = result.items.find((i) => i.id === "animals/cougar")
		expect(cougar).toMatchObject({ category: "animals", group: "mammals" })
	})
	it("gives an item with no sources the header's, tiered", () => {
		const first = result.items.find((i) => i.id === "vehicles/first")
		expect(first?.sources).toEqual([
			{ url: "https://www.rockstargames.com/VI", title: "GTA VI site", tier: "official" },
		])
	})
	it("marks counts: false groups and edition items uncounted", () => {
		const flagged = result.items.filter((i) => i.uncounted).map((i) => i.id)
		expect(flagged).toEqual(["animals/heron", "animals/cougar"])
	})
	it("tiers tip sources and location links", () => {
		const pelican = result.items.find((i) => i.id === "animals/pelican")
		expect(pelican?.tips?.[0].sources[0]).toMatchObject({ tier: "press" })
		expect(pelican?.locations?.[0].link).toMatchObject({ tier: "press" })
	})
	it("returns the group headers in order", () => {
		expect(result.groups.map((g) => `${g.category}/${g.id}`)).toEqual([
			"vehicles/cars",
			"vehicles/bikes",
			"animals/birds",
			"animals/mammals",
		])
		expect(result.groups[0]).toMatchObject({
			total: 3,
			counts: true,
			sets: [{ id: "coupes", total: 2 }],
		})
		expect(result.groups[3]).toMatchObject({ counts: false })
	})
})

describe("buildSeed rejects", () => {
	it.each([
		[
			"a duplicate id",
			(i: FixtureInput) => (bikes(i).items[0].id = "vehicles/zeta"),
			/duplicate id vehicles\/zeta/,
		],
		[
			"an unknown set",
			(i: FixtureInput) => (cars(i).items[0].set = "sedans"),
			/vehicles\/zeta: unknown set sedans/,
		],
		[
			"a group listed above its total",
			(i: FixtureInput) => (cars(i).total = 2),
			/vehicles\/cars: listed 3 above total 2/,
		],
		[
			"a set listed above its total",
			(i: FixtureInput) => {
				const [coupes] = cars(i).sets ?? []
				coupes.total = 1
			},
			/vehicles\/cars set coupes: listed 2 above total 1/,
		],
		[
			"a shipped id missing from the seed",
			(i: FixtureInput) => (i.shipped += "vehicles/gone\n"),
			/vehicles\/gone: shipped id is missing from the seed/,
		],
		[
			"a seed id that is not in shipped-ids.txt",
			(i: FixtureInput) => (i.shipped = i.shipped.replace("vehicles/zeta\n", "")),
			/vehicles\/zeta: not in shipped-ids\.txt/,
		],
		[
			"an invalid line in shipped-ids.txt",
			(i: FixtureInput) => (i.shipped += "Not An Id\n"),
			/shipped-ids\.txt: "Not An Id" is not an id/,
		],
		[
			"an id over 80 characters",
			(i: FixtureInput) => (cars(i).items[0].id = `vehicles/${"a".repeat(80)}`),
			/vehicles\/cars\.json items\.0\.id/,
		],
		[
			"two press sources under one allowlist entry",
			(i: FixtureInput) => (cars(i).items[2].sources = [ign, ignNordic]),
			/vehicles\/hoop-10: confirmed needs an official source, a game screen or two press sources/,
		],
		[
			"a tip source on an unlisted host",
			(i: FixtureInput) =>
				(pelican(i).tips = [
					{ text: "Look up.", sources: [{ url: "https://example.com/t", title: "T" }] },
				]),
			/animals\/pelican tip 1: source https:\/\/example\.com\/t is unlisted/,
		],
		[
			"a location link on an unlisted host",
			(i: FixtureInput) =>
				(pelican(i).locations = [
					{ area: "Piers", kind: "find", link: { url: "https://example.com/p", title: "Map" } },
				]),
			/animals\/pelican: location link https:\/\/example\.com\/p is unlisted/,
		],
		[
			"a category listed twice in categories.json",
			(i: FixtureInput) => i.categories.categories.push({ id: "vehicles" }),
			/categories\.json: vehicles is listed twice/,
		],
		[
			"an item with no sources under a header with none",
			(i: FixtureInput) => (cars(i).items[0].sources = []),
			/vehicles\/zeta: no sources, and the group header has none/,
		],
		[
			"a folder that is not in categories.json",
			(i: FixtureInput) =>
				(i.groups["weapons/guns.json"] = { group: "guns", order: 1, sort: "name", items: [] }),
			/weapons\/guns\.json: weapons is not in categories\.json/,
		],
		[
			"a file whose group field differs from its name",
			(i: FixtureInput) => (bikes(i).group = "motorbikes"),
			/vehicles\/bikes\.json: group must be bikes/,
		],
		[
			"two groups with one order",
			(i: FixtureInput) => (bikes(i).order = 1),
			/vehicles: groups bikes and cars share order 1/,
		],
		[
			"a file outside <category>/<group>.json",
			(i: FixtureInput) =>
				(i.groups["vehicles/extra/cars.json"] = {
					group: "cars",
					order: 9,
					sort: "name",
					items: [],
				}),
			/vehicles\/extra\/cars\.json: a group file sits at <category>\/<group>\.json/,
		],
		[
			"a new item with a retired item's name",
			(i: FixtureInput) => {
				cars(i).items.push({
					id: "vehicles/hoop-nine",
					name: "Hoop 9",
					status: "confirmed",
					sources: [ign, radar],
				})
				i.shipped += "vehicles/hoop-nine\n"
			},
			/vehicles\/hoop-nine: same name as retired vehicles\/hoop-9; add replaces/,
		],
		[
			"an alias that is another item's name",
			(i: FixtureInput) => (birds(i).items[1].aliases = ["Pelican"]),
			/animals\/heron: alias Pelican is already a name or alias in animals/,
		],
		[
			"a tip without a source",
			(i: FixtureInput) => (pelican(i).tips = [{ text: "Look up.", sources: [] }]),
			/animals\/birds\.json items\.0\.tips\.0\.sources/,
		],
		[
			"a game source with a url",
			(i: FixtureInput) =>
				(cars(i).items[1].sources = [{ ...game, url: "https://www.rockstargames.com/VI" }]),
			/vehicles\/cars\.json items\.1\.sources\.0/,
		],
		[
			"markup in a specs value",
			(i: FixtureInput) => (cars(i).items[1].specs = { style: "<b>Classic</b>" }),
			/vehicles\/cars\.json items\.1\.specs\.style/,
		],
		[
			"an unknown spec key",
			(i: FixtureInput) => (cars(i).items[1].specs = { style: "Classic", paint: "Red" }),
			/vehicles\/alpha: unknown spec key paint for vehicles\/cars/,
		],
		[
			"empty specs, which would show an empty Specs row",
			(i: FixtureInput) => (cars(i).items[1].specs = {}),
			/vehicles\/alpha: specs is empty/,
		],
		[
			"specs on a group that takes none",
			(i: FixtureInput) => (pelican(i).specs = { speed: 5 }),
			/animals\/pelican: animals\/birds takes no specs/,
		],
		[
			"a bar outside 1 to 10",
			(i: FixtureInput) => addStandout(i, { rating: "A", speed: 11 }),
			/vehicles\/standout\.json items\.0\.specs\.speed/,
		],
		[
			"text where a bar belongs",
			(i: FixtureInput) => addStandout(i, { speed: "fast" }),
			/vehicles\/blazing: spec speed must be a 1 to 10 bar/,
		],
		[
			"a number where text belongs",
			(i: FixtureInput) => addStandout(i, { rating: 7 }),
			/vehicles\/blazing: spec rating must be text from the screen/,
		],
		[
			"an online item",
			(i: FixtureInput) => (pelican(i).mode = "online"),
			/animals\/pelican: online and platform-limited items wait for the Settings preference/,
		],
		[
			"a platform-limited item",
			(i: FixtureInput) => (pelican(i).platforms = ["pc"]),
			/animals\/pelican: online and platform-limited items wait for the Settings preference/,
		],
		[
			"a story spoiler tip",
			(i: FixtureInput) =>
				(pelican(i).tips = [{ text: "Look up.", spoiler: "story", sources: [ign, radar] }]),
			/animals\/pelican tip 1: a tip can't be a story spoiler; mark the item \(spoiler switch spec §3\)/,
		],
		[
			"replaces naming an id that is not a retired item in the category",
			(i: FixtureInput) => (cars(i).items[0].replaces = ["vehicles/hoop-99"]),
			/vehicles\/zeta: replaces vehicles\/hoop-99, which is not a retired item in vehicles/,
		],
		[
			"a gate spoiler item",
			(i: FixtureInput) => (pelican(i).spoiler = "gate"),
			/animals\/pelican: only tips can be gate spoilers \(spoiler switch spec §3\)/,
		],
		[
			"a gate spoiler group",
			(i: FixtureInput) => (birds(i).spoiler = "gate"),
			/animals\/birds: only tips can be gate spoilers \(spoiler switch spec §3\)/,
		],
		[
			"a plus item, which has no tier yet",
			(i: FixtureInput) => (pelican(i).edition = "plus"),
			/animals\/pelican: plus items wait for their tier's spec \(edition spec §8\)/,
		],
		[
			"an edition item in a counts: false group",
			(i: FixtureInput) => (i.groups["animals/mammals.json"].items[0].edition = "ultimate"),
			/animals\/cougar: an edition item cannot sit in a counts: false group \(edition spec §8\)/,
		],
		[
			"a spoiler item whose id names it",
			(i: FixtureInput) => (pelican(i).spoiler = "story"),
			/animals\/pelican: a spoiler item's id must not name it \(pelican\) \(spoiler switch spec §3\)/,
		],
		[
			"a spoiler group whose id names one of its items",
			(i: FixtureInput) => storyFile(i, "lucia", [storyItem(i, "story/story-contact-1", "Lucia")]),
			/story\/lucia: a group holding spoilers must not name one \(lucia\) \(spoiler switch spec §3\)/,
		],
		[
			"a spoiler set whose id names one of its items",
			(i: FixtureInput) =>
				storyFile(
					i,
					"chapters",
					[storyItem(i, "story/story-contact-1", "Lucia", { set: "lucia" })],
					{
						sets: [{ id: "lucia" }],
					}
				),
			/story\/chapters\/lucia: a set holding spoilers must not name one \(lucia\) \(spoiler switch spec §3\)/,
		],
		[
			"an alias named in a spoiler id",
			(i: FixtureInput) =>
				storyFile(i, "chapters", [
					storyItem(i, "story/story-cal-1", "Contact One", { aliases: ["Cal"] }),
				]),
			/story\/story-cal-1: a spoiler item's id must not name it \(cal\)/,
		],
		[
			"a spoiler item whose id names another spoiler item",
			(i: FixtureInput) =>
				storyFile(i, "chapters", [
					storyItem(i, "story/story-contact-lucia-2", "Boris"),
					storyItem(i, "story/story-contact-3", "Lucia"),
				]),
			/story\/story-contact-lucia-2: a spoiler item's id must not name it \(lucia\)/,
		],
		[
			"a gate spoiler on a category",
			(i: FixtureInput) => (i.categories.categories[0].spoiler = "gate"),
			/categories\.json/,
		],
		[
			"a set listed twice",
			(i: FixtureInput) => cars(i).sets?.push({ id: "coupes" }),
			/vehicles\/cars: set coupes is listed twice/,
		],
		[
			"a header source on an unlisted host",
			(i: FixtureInput) => (bikes(i).sources = [{ url: "https://example.com/", title: "Blog" }]),
			/vehicles\/bikes/,
		],
	])("%s", (_name, change, error) => {
		expect(errorsAfter(change)).toMatch(error)
	})
})

describe("header sources", () => {
	it("keeps a header game screen that only looks like the item's when joined with a slash", () => {
		const input = validInput()
		cars(input).sources = [game]
		cars(input).items[0].sources = [{ kind: "game", screen: ["Progress", "Vehicles/Cars"] }]
		const result = buildSeed(input)
		const zeta = result.items.find((i) => i.id === "vehicles/zeta")
		expect(zeta?.sources.map((s) => ("kind" in s ? s.screen : s.url))).toEqual([
			["Progress", "Vehicles/Cars"],
			["Progress", "Vehicles", "Cars"],
		])
	})
})

describe("buildSeed accepts", () => {
	it("a total that only the counted items fit, since edition items do not count", () => {
		expect(errorsAfter((i) => (birds(i).total = 1))).toBe("")
	})
	it("a header with two press sources on different entries over an item with no sources", () => {
		expect(errorsAfter((i) => (bikes(i).sources = [ign, radar]))).toBe("")
	})
	it("a twin name when the new item replaces the retired one", () => {
		expect(
			errorsAfter((i) => {
				cars(i).total = 4
				cars(i).items.push({
					id: "vehicles/hoop-nine",
					name: "Hoop 9",
					status: "confirmed",
					sources: [ign, radar],
					replaces: ["vehicles/hoop-9"],
				})
				i.shipped += "vehicles/hoop-nine\n"
			})
		).toBe("")
	})
	it("a twin name that replaces one of two retired items with that name", () => {
		expect(
			errorsAfter((i) => {
				cars(i).total = 4
				cars(i).items.push(
					{
						id: "vehicles/hoop-9-old",
						name: "Hoop 9",
						status: "confirmed",
						sources: [ign, radar],
						retired: true,
					},
					{
						id: "vehicles/hoop-nine",
						name: "Hoop 9",
						status: "confirmed",
						sources: [ign, radar],
						replaces: ["vehicles/hoop-9"],
					}
				)
				i.shipped += "vehicles/hoop-9-old\nvehicles/hoop-nine\n"
			})
		).toBe("")
	})
	it("an alias equal to a retired name when the item replaces it", () => {
		expect(
			errorsAfter((i) => {
				cars(i).items[0].aliases = ["Hoop 9"]
				cars(i).items[0].replaces = ["vehicles/hoop-9"]
			})
		).toBe("")
	})
	it("every platform listed and story mode", () => {
		expect(
			errorsAfter((i) => {
				pelican(i).platforms = ["ps5", "xbox", "pc"]
				pelican(i).mode = "story"
			})
		).toBe("")
	})
	it("a gate spoiler tip, which waits behind its own disclosure on the card", () => {
		expect(
			errorsAfter((i) => {
				pelican(i).tips = [{ text: "Look up.", spoiler: "gate", sources: [ign, radar] }]
			})
		).toBe("")
	})
	it("Standout specs with every key", () => {
		expect(
			errorsAfter((i) =>
				addStandout(i, {
					rating: "A",
					speed: 7,
					acceleration: 6,
					asphaltHandling: 5,
					offRoadHandling: 4,
					strength: 3,
				})
			)
		).toBe("")
	})
})

describe("story spoilers (spoiler switch spec §3)", () => {
	it("builds a story category and marks every item in it", () => {
		const input = validInput()
		storyFile(input, "chapters", [storyItem(input, "story/story-contact-1", "Contact Lucia")], {
			total: 1,
		})
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		expect(built.categories.map((c) => c.id)).toContain("story")
		expect(built.items.find((i) => i.id === "story/story-contact-1")?.spoiler).toBe("story")
		expect(built.groups.find((g) => g.category === "story")).toMatchObject({
			total: 1,
			spoiler: "story",
		})
	})
	it("lets story-contact-1 pass beside a name holding Contact", () => {
		const input = validInput()
		storyFile(input, "chapters", [storyItem(input, "story/story-contact-1", "The Contact")])
		expect(buildSeed(input).errors).toEqual([])
	})
	it("lets story-contact-3 pass beside a name holding a number (ordinals are not names)", () => {
		const input = validInput()
		storyFile(input, "chapters", [storyItem(input, "story/story-contact-3", "3 Kings")])
		expect(buildSeed(input).errors).toEqual([])
	})
	it("marks the items of a story group in a normal category", () => {
		const input = validInput()
		input.groups["animals/secrets.json"] = {
			group: "secrets",
			order: 99,
			sort: "file",
			spoiler: "story",
			items: [storyItem(input, "animals/story-animal-1", "Hidden Beast")],
		}
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		expect(built.items.find((i) => i.id === "animals/story-animal-1")?.spoiler).toBe("story")
		expect(built.items.find((i) => i.id.startsWith("animals/pelican"))?.spoiler).toBeUndefined()
	})
	it("accepts a story item with a neutral id in a normal group", () => {
		const input = validInput()
		birds(input).items.push(
			storyItem(input, "animals/story-animal-2", "Night Heron King", { spoiler: "story" })
		)
		expect(buildSeed(input).errors).toEqual([])
	})
})

describe("Standout bases (spec §3)", () => {
	// Standouts built on the given bases, ids "vehicles/standout-<n>".
	function withStandouts(input: FixtureInput, items: Record<string, unknown>[]) {
		input.groups["vehicles/standout.json"] = {
			group: "standout",
			order: 3,
			sort: "file",
			items: items.map((extra, n) => ({
				id: `vehicles/standout-${n}`,
				name: `Standout ${n}`,
				status: "confirmed",
				sources: [game],
				...extra,
			})),
		}
		input.shipped += items.map((_, n) => `vehicles/standout-${n}\n`).join("")
	}
	const built = (change: (input: FixtureInput) => void) => {
		const input = validInput()
		change(input)
		return buildSeed(input)
	}
	const typeOf = (result: ReturnType<typeof buildSeed>, id: string) =>
		result.items.find((item) => item.id === id)?.type

	it("gives a Standout the type its base's tab holds, or none for a car", () => {
		const result = built((i) =>
			withStandouts(i, [{ base: "vehicles/first" }, { base: "vehicles/zeta" }])
		)
		expect(result.errors).toEqual([])
		expect(typeOf(result, "vehicles/standout-0")).toBe("bike")
		expect(typeOf(result, "vehicles/standout-1")).toBeUndefined()
	})
	it("gives a Standout the type its base names", () => {
		const result = built((i) => {
			i.groups["vehicles/service.json"] = {
				group: "service",
				order: 4,
				sort: "file",
				items: [
					{
						id: "vehicles/caddy",
						name: "Caddy",
						status: "confirmed",
						sources: [game],
						type: "golf-cart",
					},
				],
			}
			i.shipped += "vehicles/caddy\n"
			withStandouts(i, [{ base: "vehicles/caddy" }])
		})
		expect(result.errors).toEqual([])
		expect(typeOf(result, "vehicles/caddy")).toBe("golf-cart")
		expect(typeOf(result, "vehicles/standout-0")).toBe("golf-cart")
	})
	it.each([
		[
			"a base with an unknown id",
			(i: FixtureInput) => withStandouts(i, [{ base: "vehicles/nowhere" }]),
			/vehicles\/standout-0: base vehicles\/nowhere is not an item in vehicles/,
		],
		[
			"a base in another category",
			(i: FixtureInput) => withStandouts(i, [{ base: "animals/pelican" }]),
			/vehicles\/standout-0: base animals\/pelican is not an item in vehicles/,
		],
		[
			"a base that is another Standout",
			(i: FixtureInput) => withStandouts(i, [{}, { base: "vehicles/standout-0" }]),
			/vehicles\/standout-1: base vehicles\/standout-0 sits in standout too/,
		],
		[
			"a base outside Standout",
			(i: FixtureInput) => (bikes(i).items[1].base = "vehicles/zeta"),
			/vehicles\/first: only a Standout names a base/,
		],
		[
			"a type outside Service, on a Standout too",
			(i: FixtureInput) => {
				cars(i).items[0].type = "bike"
				withStandouts(i, [{ base: "vehicles/first", type: "boat" }])
			},
			/vehicles\/zeta: only a Service vehicle names its type[\s\S]*vehicles\/standout-0: only a Service vehicle/,
		],
	])("rejects %s", (_name, change, error) => {
		expect(built(change).errors.join("\n")).toMatch(error)
	})
})

describe("sortKey (spec §3)", () => {
	it("drops a leading model year and punctuation, keeps other digits", () => {
		expect(sortKey("'70 Vapid Ganado")).toBe("Vapid Ganado")
		expect(sortKey("’70 Vapid Ganado")).toBe("Vapid Ganado")
		expect(sortKey("1955 Vapid Stanier")).toBe("Vapid Stanier")
		expect(sortKey("“Quoted” Name")).toBe("Quoted” Name")
		expect(sortKey("300R")).toBe("300R")
	})
})

describe("parseShipped", () => {
	it("names the file it reads in its errors", () => {
		expect(parseShipped("Animals/A\n").errors).toEqual([
			'shipped-ids.txt: "Animals/A" is not an id',
		])
		expect(parseShipped("Animals/A\n", "missing-descriptions.txt").errors).toEqual([
			'missing-descriptions.txt: "Animals/A" is not an id',
		])
	})
	it("reads LF and CRLF the same and skips comments and blank lines", () => {
		const lf = parseShipped("# list\nanimals/a\n\nanimals/b\n")
		const crlf = parseShipped("# list\r\nanimals/a\r\n\r\nanimals/b\r\n")
		expect(lf).toEqual({ ids: ["animals/a", "animals/b"], errors: [] })
		expect(crlf).toEqual(lf)
	})
})

describe("shippedIdErrors (spec §6 checks 2 and 3)", () => {
	const seed = [
		{ id: "wildlife/pelican", category: "animals" },
		{ id: "animals/heron", category: "animals" },
	]
	it("passes when main's ids stay and new ids start with their category", () => {
		expect(
			shippedIdErrors(["wildlife/pelican"], ["wildlife/pelican", "animals/heron"], seed)
		).toEqual([])
	})
	it("fails when the list drops a line that is on main", () => {
		expect(
			shippedIdErrors(
				["wildlife/pelican", "wildlife/gone"],
				["wildlife/pelican", "animals/heron"],
				seed
			)
		).toEqual(["shipped-ids.txt drops wildlife/gone, which is on main"])
	})
	it("fails when a new id starts with another category", () => {
		const added = [...seed, { id: "wildlife/heron2", category: "animals" }]
		expect(
			shippedIdErrors(
				["wildlife/pelican"],
				["wildlife/pelican", "animals/heron", "wildlife/heron2"],
				added
			)
		).toEqual(["wildlife/heron2: a new id must start with animals/"])
	})
})

describe("ciShippedErrors", () => {
	it("passes while main has no list yet (the PR that adds it)", () => {
		expect(
			ciShippedErrors("", "wildlife/pelican\n", [{ id: "wildlife/pelican", category: "animals" }])
		).toEqual([])
	})
	it("checks once main has a list", () => {
		expect(ciShippedErrors("# ids\nanimals/a\n", "", [])).toEqual([
			"shipped-ids.txt drops animals/a, which is on main",
		])
	})
})

describe("gapsListErrors (item descriptions spec §4)", () => {
	const items = [
		{ id: "animals/dodo", retired: true },
		{ id: "animals/gull" },
		{ id: "animals/heron", description: "A wading bird of the Leonida wetlands." },
		{ id: "animals/pelican" },
	]
	const list = "# Live items still waiting for a description.\nanimals/gull\nanimals/pelican\n"

	it("passes when the list names exactly the live items without a description", () => {
		expect(gapsListErrors(list, items)).toEqual([])
	})
	it("reads CRLF, a byte order mark and blank lines the same as LF", () => {
		expect(
			gapsListErrors("\uFEFF# gaps\r\nanimals/gull\r\n\r\nanimals/pelican\r\n", items)
		).toEqual([])
	})
	it("names a live item without a description that the list misses", () => {
		expect(gapsListErrors("animals/gull\n", items)).toEqual([
			"animals/pelican: no description; add it to missing-descriptions.txt or write one",
		])
	})
	it("names a listed item that has a description now (a stale id)", () => {
		expect(gapsListErrors("animals/gull\nanimals/heron\nanimals/pelican\n", items)).toEqual([
			"missing-descriptions.txt: animals/heron has a description now; take it off",
		])
	})
	it("names a retired item and an id that is not in the seed", () => {
		expect(
			gapsListErrors("animals/dodo\nanimals/gull\nanimals/pelican\nanimals/zebra\n", items)
		).toEqual([
			"missing-descriptions.txt: animals/dodo is retired; take it off",
			"missing-descriptions.txt: animals/zebra is not a seed item",
		])
	})
	it("names a duplicate id and an unsorted list", () => {
		expect(gapsListErrors("animals/pelican\nanimals/gull\nanimals/gull\n", items)).toEqual([
			"missing-descriptions.txt: animals/gull is listed twice",
			"missing-descriptions.txt: animals/gull is out of order; keep the list sorted",
		])
	})
	it("names a line that is not an id, with this file's name", () => {
		expect(gapsListErrors("Animals/Gull\nanimals/gull\nanimals/pelican\n", items)).toEqual([
			'missing-descriptions.txt: "Animals/Gull" is not an id',
		])
	})
})

describe("ciGapsErrors (item descriptions spec §5)", () => {
	const mainShipped = "# ids\nanimals/gull\nanimals/heron\nanimals/pelican\n"
	const mainGaps = "# gaps\nanimals/gull\n"
	const seed = [
		{ id: "animals/egret" },
		{ id: "animals/gull" },
		{ id: "animals/heron" },
		{ id: "animals/pelican" },
	]

	it("lets a new item join the list", () => {
		expect(ciGapsErrors(mainGaps, "animals/egret\nanimals/gull\n", mainShipped, seed)).toEqual([])
	})
	it("stops a shipped item with a description from joining", () => {
		expect(ciGapsErrors(mainGaps, "animals/gull\nanimals/heron\n", mainShipped, seed)).toEqual([
			"animals/heron: shipped off missing-descriptions.txt, so it can't join it; keep its description (or write one, if it was retired without one)",
		])
	})
	it("lets an id leave the list", () => {
		expect(ciGapsErrors(mainGaps, "# gaps\n", mainShipped, seed)).toEqual([])
	})
	it("stops a new item that replaces a shipped id with a description", () => {
		const renamed = [...seed, { id: "animals/great-heron", replaces: ["animals/heron"] }]
		expect(
			ciGapsErrors(mainGaps, "animals/great-heron\nanimals/gull\n", mainShipped, renamed)
		).toEqual([
			"animals/great-heron: replaces animals/heron, which shipped off missing-descriptions.txt; write a description for animals/great-heron (this also fires when animals/heron was retired without one)",
		])
	})
	it("lets a new item replace an id that was on main's list", () => {
		const renamed = [...seed, { id: "animals/laughing-gull", replaces: ["animals/gull"] }]
		expect(ciGapsErrors(mainGaps, "animals/laughing-gull\n", mainShipped, renamed)).toEqual([])
	})
	it("still holds when main's list has no ids left", () => {
		expect(ciGapsErrors("# gaps\n", "animals/heron\n", mainShipped, seed)).toEqual([
			"animals/heron: shipped off missing-descriptions.txt, so it can't join it; keep its description (or write one, if it was retired without one)",
		])
	})
})

describe("source notes (item descriptions spec §3)", () => {
	it("carry from the group file onto the built item", () => {
		const input = validInput()
		const note = "Only one guide names this bird so far."
		pelican(input).sourceNote = note
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		expect(built.items.find((i) => i.id === pelican(input).id)?.sourceNote).toBe(note)
	})
})
