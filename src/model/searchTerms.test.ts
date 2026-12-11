import { describe, expect, it } from "vitest"
import en from "../locales/en.json"
import nb from "../locales/nb.json"
import { VEHICLE_TYPES, type VehicleType } from "./schema"
import { normalize, searchFields } from "./search"
import { ITEM_TERMS, missingTerms, SEARCH_TERMS } from "./searchTerms"
import { seedItems } from "./seed"
import { TAB_TYPES } from "./seedBuild"

function groupLabels(bundle: Record<string, string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries(bundle)
			.filter(([key]) => key.startsWith("group."))
			.map(([key, value]) => [key.slice("group.".length), value])
	)
}

// One seed item's search words, lowercased, by id.
function fieldsOf(id: string): string[] {
	const item = seedItems.find((i) => i.id === id)
	if (!item) throw new Error(`no seed item ${id}`)
	return searchFields(item, SEARCH_TERMS, ITEM_TERMS).map((word) => word.toLowerCase())
}

describe("search terms (spec §3.2)", () => {
	it("cover every seed group with both of its labels", () => {
		// The key searchFields reads: "category/group" when that entry exists, else the group id.
		const groups = [
			...new Set(
				seedItems.map((item) => {
					const scoped = `${item.category}/${item.group}`
					return Object.hasOwn(SEARCH_TERMS, scoped) ? scoped : item.group
				})
			),
		]
		expect(groups.length).toBeGreaterThan(0)
		expect(
			missingTerms(groups, SEARCH_TERMS, { en: groupLabels(en), nb: groupLabels(nb) })
		).toEqual([])
	})

	it("give Challenges' Exploration tab its own words, not Collections' (two categories share the id)", () => {
		const tab = seedItems.find(
			(item) => item.category === "challenges" && item.group === "exploration"
		)
		const collectible = seedItems.find(
			(item) => item.category === "collections" && item.group === "exploration"
		)
		if (!tab || !collectible) throw new Error("both Exploration groups need an item")
		expect(searchFields(tab, SEARCH_TERMS, {})).not.toContain("hidden")
		expect(searchFields(tab, SEARCH_TERMS, {})).toContain("utfordring")
		expect(searchFields(collectible, SEARCH_TERMS, {})).toContain("hidden")
	})

	it("keep the challenge words on Challenges and give the vehicle words to every vehicle", () => {
		const fields = (category: string) =>
			seedItems
				.filter((item) => item.category === category)
				.map((item) => searchFields(item, SEARCH_TERMS, {}))
		for (const words of fields("activities")) expect(words).not.toContain("challenge")
		// Cheats' Combat tab shares the id "combat" with the Combat challenges.
		for (const words of fields("cheats")) {
			expect(words).not.toContain("challenge")
			expect(words).toContain("cheat")
			expect(words).toContain("juksekode")
		}
		const money = seedItems.find((item) => item.id === "cheats/250000")
		expect(money && searchFields(money, SEARCH_TERMS, ITEM_TERMS)).toEqual(
			expect.arrayContaining(["250000", "money", "penger"])
		)
		for (const words of fields("vehicles")) {
			expect(words).toContain("vehicle")
			expect(words).toContain("kjøretøy")
		}
	})

	it("give every animal the category word, and every pet on the Other tab its dog or cat word", () => {
		const animals = seedItems.filter((item) => item.category === "animals" && !item.retired)
		expect(animals).toHaveLength(255)
		for (const item of animals) {
			const words = fieldsOf(item.id)
			expect(words, item.id).toContain("animal")
			expect(words, item.id).toContain("dyr")
		}
		expect(fieldsOf("wildlife/duck")).toContain("jakt")
		expect(fieldsOf("animals/american-eel")).toContain("fisk")
		expect(fieldsOf("animals/border-collie")).toContain("hund")
		expect(fieldsOf("animals/gertrude")).toContain("hund")
		expect(fieldsOf("animals/gomez")).toContain("katt")
		expect(fieldsOf("animals/dodo")).not.toContain("hund")
		// The kind words the moved seed animals had in their old tabs.
		expect(fieldsOf("wildlife/duck")).toContain("fugl")
		expect(fieldsOf("wildlife/american-alligator")).toContain("krypdyr")
		expect(fieldsOf("wildlife/deer")).toContain("pattedyr")
		expect(fieldsOf("animals/cane-toad")).toContain("amfibie")
		expect(fieldsOf("animals/dodo")).toContain("fugl")
		expect(fieldsOf("animals/stone-crab")).toContain("krabbe")
	})

	it("give every animal on the Hunting and Other tabs a word for its kind", () => {
		const kinds = ["fugl", "krypdyr", "amfibie", "pattedyr", "hund", "katt", "krabbe"]
		const mixed = seedItems.filter(
			(item) =>
				item.category === "animals" &&
				!item.retired &&
				["hunting", "other-animals"].includes(item.group)
		)
		expect(mixed).toHaveLength(84)
		const bare = mixed.filter((item) => !kinds.some((kind) => fieldsOf(item.id).includes(kind)))
		expect(bare.map((item) => item.id)).toEqual([])
	})

	it("report a group with no entry and an entry missing a label", () => {
		const labels = {
			en: { boats: "Boats", bikes: "Bikes" },
			nb: { boats: "Båter", bikes: "Sykler" },
		}
		expect(missingTerms(["boats", "bikes"], { boats: ["boat", "boats"] }, labels)).toEqual([
			'boats: no nb label "Båter"',
			"bikes: no terms",
		])
	})

	it("key item words by ids the seed holds, so a rename cannot drop them silently", () => {
		const ids = new Set(seedItems.map((item) => item.id))
		const keys = Object.keys(ITEM_TERMS)
		expect(keys.length).toBeGreaterThan(0)
		expect(keys.filter((id) => !ids.has(id))).toEqual([])
	})

	it("put every live car and service vehicle under its Progress class, whose words it carries", () => {
		// The class sets hold the type words (truck, van, lastebil) the Service items once carried
		// one by one, so an item outside a class would lose them.
		const classed = seedItems.filter(
			(item) =>
				item.category === "vehicles" && ["cars", "service"].includes(item.group) && !item.retired
		)
		expect(classed.length).toBeGreaterThan(0)
		expect(classed.filter((item) => item.set === undefined).map((item) => item.id)).toEqual([])
		const vans = classed.filter((item) => item.set === "vans")
		expect(vans.length).toBeGreaterThan(0)
		for (const van of vans)
			expect(searchFields(van, SEARCH_TERMS, ITEM_TERMS), van.id).toContain("varebil")
	})

	it("find a vehicle by its type outside its type's tab", () => {
		const fields = fieldsOf
		// Military aircraft sit in Service, and Standouts take the type of their base model.
		expect(fields("vehicles/nagasaki-buzzard-attack-chopper")).toContain("helikopter")
		expect(fields("vehicles/buckingham-valkyrie")).toContain("helicopter")
		expect(fields("vehicles/buckingham-avalanche-supervolito")).toContain("helikopter")
		expect(fields("vehicles/hulls-seacab")).toContain("båt")
		expect(fields("vehicles/shitzu-typhoon-squalo")).toContain("boat")
		expect(fields("vehicles/airgator-big-game-airboat")).toContain("båt")
		expect(fields("vehicles/maibatsu-tropical-manchez")).toContain("motorsykkel")
		expect(fields("vehicles/maibatsu-tactical-caddy")).toContain("golfbil")
		// The old Commercial group's word, and the one truck outside the Trucks class.
		expect(fields("vehicles/maibatsu-mule")).toContain("commercial")
		expect(fields("vehicles/brute-stockade")).toContain("lastebil")
		// A Standout carries its base model's type words exactly when the base is a bike, boat, aircraft
		// or golf cart, in its own tab or in Service: the seed's `base`, resolved by seedBuild.
		const byId = new Map(seedItems.map((item) => [item.id, item]))
		const TYPE_WORD: Record<VehicleType, string> = {
			bike: "motorsykkel",
			boat: "båt",
			aircraft: "fly",
			"golf-cart": "golfbil",
			truck: "lastebil",
		}
		const standouts = seedItems.filter((i) => i.group === "standout")
		const typed = standouts.flatMap((standout) => {
			const base = standout.base === undefined ? undefined : byId.get(standout.base)
			const type = base && (base.type ?? TAB_TYPES[`${base.category}/${base.group}`])
			return type === undefined ? [] : [[standout.id, TYPE_WORD[type]] as const]
		})
		expect(typed.length).toBeGreaterThan(90)
		for (const [id, word] of typed) expect(fields(id), id).toContain(word)
		// A Standout of a car takes no type word, only its set's words.
		const typedIds = new Set(typed.map(([id]) => id))
		for (const standout of standouts.filter((i) => !typedIds.has(i.id)))
			expect(standout.type, standout.id).toBeUndefined()
		expect(fields("vehicles/principe-burnished-alvino")).toContain("motorsykkel")
		expect(fields("vehicles/grotti-preziosa-cheetah")).not.toContain("boat")
	})

	it("name each Standout's base by its own name, and leave no Standout of a typed base without one", () => {
		// A guard on the hand-set `base` values: the base has the Standout's make (the first name word
		// after any year) and its model, as written or by a shared model word ("Burnished Alvino" on
		// "Principe Alvino V1", "Stolen Valor 300-H" on "Lapwing 300-H"). A Standout with no base must
		// share no model word with a bike, boat, aircraft or typed Service vehicle of its make.
		const words = (name: string) =>
			name
				.toLowerCase()
				.split(/[^a-z0-9]+/)
				.filter(Boolean)
		const compact = (name: string) => words(name).join("")
		const makeOf = (name: string) => words(name).find((word) => !/^\d+$/.test(word))
		const byId = new Map(seedItems.map((item) => [item.id, item]))
		const standouts = seedItems.filter((i) => i.group === "standout")
		const fits = (standout: (typeof seedItems)[number], base: (typeof seedItems)[number]) => {
			const make = standout.id.slice("vehicles/".length).split("-")[0]
			const model = words(base.name).filter((word) => word !== make)
			const own = words(standout.name)
			return (
				makeOf(base.name) === make &&
				(compact(standout.name).includes(model.join("")) ||
					model.some((word) => word.length > 1 && !/^\d+$/.test(word) && own.includes(word)))
			)
		}
		const misfits = standouts.filter((s) => {
			const base = s.base === undefined ? undefined : byId.get(s.base)
			return base !== undefined && !fits(s, base)
		})
		expect(misfits.map((s) => `${s.id} on ${s.base}`)).toEqual([])
		const typedBases = seedItems.filter(
			(i) => i.group !== "standout" && (i.type ?? TAB_TYPES[`${i.category}/${i.group}`])
		)
		const missing = standouts.filter(
			(s) => s.base === undefined && typedBases.some((base) => fits(s, base))
		)
		expect(missing.map((s) => s.id)).toEqual([])
	})

	it("give each typed tab the words of its type, so a Standout matches what its base matches", () => {
		for (const [tab, type] of Object.entries(TAB_TYPES)) {
			const group = SEARCH_TERMS[tab.slice(tab.indexOf("/") + 1)] ?? []
			expect(group, tab).toEqual(expect.arrayContaining([...(SEARCH_TERMS[`type:${type}`] ?? [])]))
		}
	})

	it("cover every seed set with both of its labels, under the key searchFields reads", () => {
		const setLabels = (bundle: Record<string, string>) =>
			Object.fromEntries(
				Object.entries(bundle)
					.filter(([key]) => key.startsWith("set."))
					.map(([key, value]) => [`set:${key.slice("set.".length)}`, value])
			)
		const sets = [
			...new Set(seedItems.flatMap((item) => (item.set === undefined ? [] : [`set:${item.set}`]))),
		]
		expect(sets.length).toBeGreaterThan(0)
		expect(missingTerms(sets, SEARCH_TERMS, { en: setLabels(en), nb: setLabels(nb) })).toEqual([])
	})

	it("give every vehicle type its words, under the key searchFields reads", () => {
		for (const type of VEHICLE_TYPES)
			expect(SEARCH_TERMS[`type:${type}`]?.length ?? 0, type).toBeGreaterThan(0)
	})

	it("find guns and their variants by class word", () => {
		const fields = fieldsOf
		expect(fields("weapons/klose-k17")).toContain("pistol")
		expect(fields("weapons/nite-raptor-k17")).toContain("pistol")
		expect(fields("weapons/duke-mustang-357")).toContain("revolver")
		expect(fields("weapons/mason-keen-longshot")).toContain("hagle")
		expect(fields("weapons/shrewsbury-sm-69")).toContain("sniper rifle")
		expect(fields("weapons/firebreak-sm-69")).toContain("sniper rifle")
		expect(fields("weapons/mason-keen-longshot")).toContain("haglgevær")
		expect(fields("weapons/hauners-h-at")).toContain("rpg")
		// English "pistol" stays on the handguns: no SMG word holds it in English.
		expect(fields("weapons/vom-feuer-vf5")).not.toContain("machine pistol")
		// The launcher type words sit on the one launcher they describe, not on the whole set.
		expect(fields("weapons/hauners-h-at").some((word) => word.includes("grenade"))).toBe(false)
		expect(fields("weapons/deever-tech-glr40").some((word) => word.includes("rocket"))).toBe(false)
	})

	it('let "gun" find every gun variant and no melee variant', () => {
		const variants = seedItems.filter((i) => i.category === "weapons" && i.group === "variants")
		const hasGun = (item: (typeof seedItems)[number]) =>
			searchFields(item, SEARCH_TERMS, ITEM_TERMS).some((word) =>
				word.toLowerCase().includes("gun")
			)
		expect(variants.filter((v) => v.set !== "melee" && !hasGun(v)).map((v) => v.id)).toEqual([])
		expect(variants.filter((v) => v.set === "melee" && hasGun(v)).map((v) => v.id)).toEqual([])
	})

	it("find Places' Pay 'n' Sprays, mod shops and garages by the retired umbrella items' words", () => {
		const live = (group: string) =>
			seedItems.filter((i) => i.category === "places" && i.group === group && !i.retired)
		const cases: Record<string, string[]> = {
			"pay-n-sprays": ["pay n spray", "pay 'n' spray", "garage", "shop", "workshop", "verksted"],
			"mod-shops": ["mod shop", "vehicle customization", "verksted", "garage", "workshop"],
			garages: ["garage", "garasje", "vehicle garage"],
		}
		for (const [group, queries] of Object.entries(cases)) {
			const items = live(group)
			expect(items.length, group).toBeGreaterThan(0)
			for (const query of queries)
				for (const item of items)
					expect(
						searchFields(item, SEARCH_TERMS, ITEM_TERMS).some((word) =>
							word.toLowerCase().includes(query)
						),
						`${item.id} ${query}`
					).toBe(true)
		}
		expect(
			seedItems
				.filter((i) => i.retired && i.category === "places")
				.map((i) => i.id)
				.sort()
		).toEqual([
			// Round 5 (10.12.2026): a county, a garage outside the 8 for sale and two bodies of water.
			"places/gambit-bay",
			"places/kelly-county",
			"places/paradise-garage",
			"places/the-lake",
			"vehicles/pay-n-spray",
			"vehicles/vehicle-customization",
			"vehicles/vehicle-garages",
		])
	})

	it("find the activities the retired pre-launch guesses stood for by the guesses' names", () => {
		// Street Races, Off-Road Races, Time Trials, Stunt Jumps and Base Jumps were retired for the
		// venue, tab or tile that holds them.
		expect(fieldsOf("activities/race-shoreline")).toContain("street races")
		expect(fieldsOf("activities/race-wetlands-circuit")).toContain("off-road races")
		expect(fieldsOf("activities/gellhorn-raceway-trial")).toContain("time trials")
		expect(fieldsOf("activities/stunt-jump-gellhorn-pylons")).toContain("stunt jumps")
		expect(fieldsOf("activities/base-jump-mount-kalaga")).toContain("base jumps")
		// Activities' Sports tab shares Challenges' id, without the challenge words.
		expect(fieldsOf("activities/basketball-hoop-1")).toContain("sport")
		expect(fieldsOf("activities/basketball-hoop-1")).not.toContain("utfordring")
		expect(fieldsOf("activities/target-deck-hog-endocrine-glands")).toContain("bret")
	})

	it("let the drone races answer to time trials and the Keep It PG races to their series", () => {
		// The game calls both the Race Challenges and the drone races time trials.
		expect(fieldsOf("activities/drone-deep-roots")).toEqual(
			expect.arrayContaining(["time trials", "tidsløp"])
		)
		expect(fieldsOf("activities/race-rallycross-loop")).toContain("keep it pg")
		// The venue's other series stay without it, and no race answers to "bike" or "car".
		expect(fieldsOf("activities/race-full-loop-ccw")).not.toContain("keep it pg")
		// Search matches inside words, so this checks the joined text the way a query does.
		const races = seedItems.filter(
			(i) => i.category === "activities" && ["racing", "race-challenges"].includes(i.group)
		)
		const hits = races.filter((i) => {
			const text = normalize(searchFields(i, SEARCH_TERMS, ITEM_TERMS).join(" "))
			return text.includes("bike") || text.includes("car")
		})
		expect(hits.map((i) => i.id)).toEqual([])
	})

	it("find Collections by the old umbrella items' names and by tile words", () => {
		const fields = fieldsOf
		// The retired Kenton's Treasures and Find Cars for Wyman items left their names to the tiles.
		expect(fields("collections/kenton-golden-chalice")).toContain("sunken treasure")
		expect(fields("collections/kenton-ocio-doubloon-1")).toContain("sunken treasure")
		expect(fields("collections/wyman-riata-70")).toContain("classic car collection")
		expect(fields("collections/wyman-riata-70")).toContain("ultimate")
		expect(fields("collections/card-vc-flamingos-1")).toContain("samlekort")
		expect(fields("collections/cocaine-flamingo-12")).toContain("kokainflamingo")
		expect(fields("collections/watch-crowex-submerge")).toContain("klokke")
		// Right Wing's last nine cards keep the character names as aliases.
		expect(fields("collections/card-right-wing-29")).toContain("right wing vs left wing (white)")
	})

	it("compare labels the way search does, ignoring case and accents", () => {
		const labels = { en: { boats: "Boats" }, nb: { boats: "Båter" } }
		expect(missingTerms(["boats"], { boats: ["BOATS", "bater"] }, labels)).toEqual([])
	})
})
