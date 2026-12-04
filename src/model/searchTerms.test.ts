import { describe, expect, it } from "vitest"
import en from "../locales/en.json"
import nb from "../locales/nb.json"
import { VEHICLE_TYPES } from "./schema"
import { searchFields } from "./search"
import { ITEM_TERMS, missingTerms, SEARCH_TERMS } from "./searchTerms"
import { seedItems } from "./seed"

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
		for (const words of fields("vehicles")) {
			expect(words).toContain("vehicle")
			expect(words).toContain("kjøretøy")
		}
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
		const TAB_WORD: Record<string, string> = {
			bikes: "motorsykkel",
			watercraft: "båt",
			aircraft: "fly",
		}
		const TYPE_WORD: Record<string, string> = {
			...TAB_WORD,
			"golf-cart": "golfbil",
			truck: "lastebil",
		}
		const standouts = seedItems.filter((i) => i.group === "standout")
		const typed = standouts.flatMap((standout) => {
			const base = standout.base === undefined ? undefined : byId.get(standout.base)
			const word = base && (base.type ? TYPE_WORD[base.type] : TAB_WORD[base.group])
			return word === undefined ? [] : [[standout.id, word] as const]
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

	it("compare labels the way search does, ignoring case and accents", () => {
		const labels = { en: { boats: "Boats" }, nb: { boats: "Båter" } }
		expect(missingTerms(["boats"], { boats: ["BOATS", "bater"] }, labels)).toEqual([])
	})
})
