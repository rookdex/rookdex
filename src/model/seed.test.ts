import { describe, expect, it } from "vitest"
import { locales } from "../i18n/locales"
import en from "../locales/en.json"
import nb from "../locales/nb.json"
import type { Allowlist } from "./schema"
import {
	allowlist,
	categoryIds,
	facts,
	matchesPrefix,
	resolveTier,
	rumours,
	seedGroups,
	seedItems,
	validateFacts,
	validateRumours,
} from "./seed"
import { type SeedGroup, sortKey } from "./seedBuild"

const list: Allowlist = {
	official: ["rockstargames.com", "youtube.com/@RockstarGames/"],
	press: ["ign.com"],
	blocklist: ["leaksite.example"],
}
const official = { url: "https://www.rockstargames.com/VI", title: "GTA VI site" }
const trailer = { url: "https://www.youtube.com/@RockstarGames/videos", title: "Trailer 1" }
const press = { url: "https://nordic.ign.com/gta-6/1", title: "IGN on wildlife" }

describe("src/seed/ holds only what the build reads", () => {
	it("has no stray file, such as an old seed file kept in a merge", async () => {
		const { readdirSync } = await import("node:fs")
		const names = readdirSync(new URL("../seed/", import.meta.url)).sort()
		expect(names).toEqual([
			"categories",
			"categories.json",
			"facts.json",
			"rumours.json",
			"shipped-ids.txt",
		])
	})
})

describe("matchesPrefix", () => {
	it("bare domain covers www and subdomains, case-insensitively", () => {
		expect(matchesPrefix(new URL("https://www.IGN.com/a"), "ign.com")).toBe(true)
		expect(matchesPrefix(new URL("https://nordic.ign.com/a"), "ign.com")).toBe(true)
		expect(matchesPrefix(new URL("https://notign.com/a"), "ign.com")).toBe(false)
	})
	it("a prefix with a path covers that path only", () => {
		const prefix = "youtube.com/@RockstarGames/"
		expect(matchesPrefix(new URL("https://www.youtube.com/@rockstargames/videos"), prefix)).toBe(
			true
		)
		expect(matchesPrefix(new URL("https://www.youtube.com/@someoneelse/videos"), prefix)).toBe(
			false
		)
	})
	it("a prefix with a query names one exact page, which is how a trailer gets allowlisted", () => {
		const prefix = "youtube.com/watch?v=abc123"
		expect(matchesPrefix(new URL("https://www.youtube.com/watch?v=abc123"), prefix)).toBe(true)
		expect(matchesPrefix(new URL("https://www.youtube.com/watch?v=abc123&t=5"), prefix)).toBe(true)
		expect(matchesPrefix(new URL("https://www.youtube.com/watch?v=abc1234"), prefix)).toBe(false)
		expect(matchesPrefix(new URL("https://www.youtube.com/watch?v=other"), prefix)).toBe(false)
	})
})

describe("resolveTier", () => {
	it("derives official, press, blocked and unlisted", () => {
		expect(resolveTier(official.url, list)).toBe("official")
		expect(resolveTier(press.url, list)).toBe("press")
		expect(resolveTier("https://leaksite.example/dump", list)).toBe("blocked")
		expect(resolveTier("https://random.example/post", list)).toBe("unlisted")
	})
	it("blocklist wins over an allow entry", () => {
		const both = { ...list, blocklist: ["ign.com"] }
		expect(resolveTier(press.url, both)).toBe("blocked")
	})
})

describe("validateRumours", () => {
	const rumour = {
		id: "rumours/stock-market",
		name: "Stock market",
		claim_key: "stock-market",
		summary: "A returning stock market has been reported.",
		added: "2026-09-18",
		sources: [press],
	}
	it("needs one press source", () => {
		expect(validateRumours([rumour], list).errors).toEqual([])
		expect(validateRumours([{ ...rumour, sources: [official] }], list).errors).toEqual([
			"rumours/stock-market: rumour needs a press source",
		])
	})

	it("needs an added date as YYYY-MM-DD (dashboard spec §6.3)", () => {
		const { added: _added, ...undated } = rumour
		expect(validateRumours([undated], list).errors).not.toEqual([])
		expect(validateRumours([{ ...rumour, added: "18.09.2026" }], list).errors).not.toEqual([])
		expect(validateRumours([{ ...rumour, added: "2026-02-30" }], list).errors).not.toEqual([])
	})
})

describe("validateFacts", () => {
	const fact = {
		id: "facts/stock-market",
		claim_key: "stock-market",
		name: { en: "Stock market", nb: "Aksjemarked" },
		summary: { en: "Rockstar confirmed a stock market.", nb: "Rockstar bekreftet et aksjemarked." },
		announced: "2026-10-15",
		sources: [official],
	}
	it("needs an official source, like a confirmed item (spec §4)", () => {
		expect(validateFacts([fact], list).errors).toEqual([])
		expect(validateFacts([{ ...fact, sources: [press] }], list).errors).toEqual([
			"facts/stock-market: confirmed needs an official source",
		])
	})
	it("needs a press source next to an official video", () => {
		expect(validateFacts([{ ...fact, sources: [trailer] }], list).errors).toEqual([
			"facts/stock-market: video-only official source needs a press source naming the item",
		])
		expect(validateFacts([{ ...fact, sources: [trailer, press] }], list).errors).toEqual([])
	})
	it("needs both languages and an announced date as YYYY-MM-DD", () => {
		expect(validateFacts([{ ...fact, name: { en: "Stock market" } }], list).errors).not.toEqual([])
		expect(validateFacts([{ ...fact, announced: "15.10.2026" }], list).errors).not.toEqual([])
	})
})

/** The `set.<id>` keys a group's sets need and a bundle lacks, as "<locale> set.<id>". */
function missingSetLabels(
	groups: Pick<SeedGroup, "sets">[],
	bundles: Record<string, Record<string, string>>
): string[] {
	return Object.entries(bundles).flatMap(([lang, bundle]) =>
		groups.flatMap((g) =>
			g.sets.filter((s) => !Object.hasOwn(bundle, `set.${s.id}`)).map((s) => `${lang} set.${s.id}`)
		)
	)
}

describe("missingSetLabels", () => {
	it("names every set that has no label in a locale (red fixture)", () => {
		const groups = [{ sets: [{ id: "flamingos" }, { id: "gators" }] }]
		expect(
			missingSetLabels(groups, {
				en: { "set.flamingos": "Flamingos" },
				nb: { "set.flamingos": "F" },
			})
		).toEqual(["en set.gators", "nb set.gators"])
	})
})

describe("shipped seed", () => {
	it("validates against the shipped allowlist (this is the CI gate)", () => {
		expect(Array.isArray(seedItems)).toBe(true)
		expect(Array.isArray(rumours)).toBe(true)
		expect(facts.length).toBeGreaterThan(0)
		expect(allowlist.blocklist).toBeDefined()
	})
	it("finds the four renamed vehicles by their old names (#149)", () => {
		const byAlias = (alias: string) => seedItems.find((i) => i.aliases?.includes(alias))?.name
		expect(byAlias("Pegassi Zorrusso")).toBe("Granforma Zorrusso")
		expect(byAlias("Brute Ambulance")).toBe("Interstate Ambulance")
		expect(byAlias("Western Zombie Chopper")).toBe("Western Zombie Bobber")
		expect(byAlias("Vapid Ganado")).toBe("'70 Vapid Ganado")
	})
	it("lists all 255 animals in the game's eight Progress tabs, in the game's tab order", () => {
		const tabs = seedGroups.filter((group) => group.category === "animals")
		expect(tabs.map((group) => [group.id, group.total])).toEqual([
			["hunting", 61],
			["fishing", 35],
			["mammals", 18],
			["cats-dogs", 34],
			["reptiles-amphibians", 6],
			["birds", 60],
			["aquatic", 18],
			["other-animals", 23],
		])
		const animals = seedItems.filter((item) => item.category === "animals")
		for (const tab of tabs) {
			const live = animals.filter((item) => item.group === tab.id && !item.retired)
			expect(live, tab.id).toHaveLength(tab.total ?? 0)
		}
		expect(animals.filter((item) => item.retired).map((item) => item.id)).toEqual([
			"wildlife/beaver",
			"wildlife/loggerhead-sea-turtle",
			"wildlife/great-white-shark",
		])
	})
	it("lists all 61 cheats in the game's five Cheats tabs, each with a description", () => {
		const tabs = seedGroups.filter((group) => group.category === "cheats")
		expect(tabs.map((group) => [group.id, group.total])).toEqual([
			["player", 10],
			["combat", 11],
			["spawn-vehicle", 21],
			["environment", 3],
			["screen-filters", 16],
		])
		const cheats = seedItems.filter((item) => item.category === "cheats")
		for (const tab of tabs) {
			const live = cheats.filter((item) => item.group === tab.id && !item.retired)
			expect(live, tab.id).toHaveLength(tab.total ?? 0)
		}
		expect(cheats.every((item) => item.description !== undefined)).toBe(true)
	})
	it("keeps the pre-launch animal ids under their released names, the old name as an alias", () => {
		const item = (id: string) => seedItems.find((i) => i.id === id)
		expect(item("wildlife/pigeon")).toMatchObject({ name: "Rock Pigeon", aliases: ["Pigeon"] })
		expect(item("wildlife/herring-gull")).toMatchObject({
			name: "American Herring Gull",
			group: "birds",
			aliases: ["Herring Gull"],
		})
		expect(item("wildlife/florida-panther")).toMatchObject({
			name: "Leonida Panther",
			group: "hunting",
		})
		// A case-only alias adds nothing, since search ignores case.
		expect(item("wildlife/american-flamingo")?.aliases).toBeUndefined()
	})
	it("follows categories.json and keeps every shipped id", () => {
		expect(categoryIds(seedItems)).toEqual([
			"vehicles",
			"weapons",
			"animals",
			"equipment",
			"collections",
			"activities",
			"contacts",
			"gangs",
			"robberies",
			"challenges",
			"cheats",
			"places",
		])
		expect(seedItems).toHaveLength(3235)
		expect(seedItems.find((i) => i.id === "wildlife/pelican")).toMatchObject({
			category: "animals",
			group: "birds",
		})
		expect(seedItems.find((i) => i.id === "collectibles/stunt-jumps")).toMatchObject({
			category: "activities",
			group: "stunts",
		})
	})
	it("sorts '70 Vapid Ganado under V, not at the top", () => {
		const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })
		const names = seedItems.filter((i) => i.group === "cars").map((i) => i.name)
		const ganado = names.indexOf("'70 Vapid Ganado")
		expect(ganado).toBeGreaterThan(0)
		expect(collator.compare(sortKey(names[ganado - 1]), "Vapid Ganado")).toBeLessThan(0)
	})
	it("has an English name and a label in both languages for every category and group", () => {
		for (const item of seedItems) {
			expect(item.name, item.id).toMatch(/^[\x20-\x7E]+$/)
			for (const [lang, bundle] of [
				["en", en],
				["nb", nb],
			] as const) {
				const keys = bundle as Record<string, string>
				expect(keys[`category.${item.category}`], `${lang} category ${item.category}`).toBeTruthy()
				expect(keys[`group.${item.group}`], `${lang} group ${item.group}`).toBeTruthy()
			}
		}
	})
	it("has a label for every seed set in both locales", () => {
		expect(missingSetLabels(seedGroups, { en, nb })).toEqual([])
	})
	it("writes every fact in every shipped language", () => {
		for (const fact of facts) {
			expect(Object.keys(fact.name).sort(), fact.id).toEqual([...locales].sort())
			expect(Object.keys(fact.summary).sort(), fact.id).toEqual([...locales].sort())
		}
	})
	it("puts every gun and every variant under a weapon class", () => {
		const weapons = seedItems.filter(
			(item) => item.category === "weapons" && ["guns", "variants"].includes(item.group)
		)
		expect(weapons.length).toBeGreaterThan(0)
		expect(weapons.filter((item) => item.set === undefined).map((item) => item.id)).toEqual([])
	})
	it("files each variant under its base weapon's class", () => {
		// Variant descriptions name the base: "A variant of the Klose K17.". The base melee weapons
		// have no class of their own, so their variants sit under Melee.
		const guns = seedItems.filter((item) => item.category === "weapons" && item.group === "guns")
		const classOf = new Map(guns.map((gun) => [gun.name, gun.set]))
		for (const melee of seedItems.filter((i) => i.category === "weapons" && i.group === "melee"))
			classOf.set(melee.name, "melee")
		const variants = seedItems.filter(
			(item) => item.category === "weapons" && item.group === "variants"
		)
		const wrong = variants.filter((variant) => {
			const base = /^A variant of the (.+)\.$/.exec(variant.description ?? "")?.[1]
			return base === undefined || classOf.get(base) !== variant.set
		})
		expect(wrong.map((item) => item.id)).toEqual([])
	})
	it("lists exactly the game's count in every Activities tab and tile, with no item outside a tile", () => {
		// The build only stops a list above its total; Activities is meant to be complete, so a
		// dropped race or stunt shows here as a short list. Sports has no tab total in the game, only
		// tile totals, so the 665 at the end catches a tile dropped with its items.
		const live = seedItems.filter((item) => item.category === "activities" && !item.retired)
		const groups = seedGroups.filter((group) => group.category === "activities")
		const listed = (group: string, set?: string) =>
			live.filter((item) => item.group === group && (set === undefined || item.set === set)).length
		const short = groups.flatMap((group) => [
			...(group.total === undefined || listed(group.id) === group.total
				? []
				: [`${group.id}: ${listed(group.id)} of ${group.total}`]),
			...group.sets
				.filter((set) => listed(group.id, set.id) !== set.total)
				.map((set) => `${group.id}/${set.id}: ${listed(group.id, set.id)} of ${set.total}`),
		])
		expect(short).toEqual([])
		const tiled = new Set(groups.filter((group) => group.sets.length > 0).map((group) => group.id))
		expect(
			live.filter((item) => tiled.has(item.group) && item.set === undefined).map((item) => item.id)
		).toEqual([])
		expect(live).toHaveLength(665)
	})

	it("mirrors the game's Collections tabs, with every set listed in full", () => {
		const groups = seedGroups.filter((g) => g.category === "collections")
		expect(groups.map((g) => [g.id, g.total])).toEqual([
			["kentons-treasures", 51],
			["collectible-cards", 480],
			["waink", 108],
			["exploration", 294],
			["ahol-street-art", 112],
			["murals", 5],
		])
		const live = seedItems.filter((i) => i.category === "collections" && !i.retired)
		for (const group of groups) {
			const own = live.filter((i) => i.group === group.id)
			expect(
				own.filter((i) => !i.uncounted),
				group.id
			).toHaveLength(group.total ?? 0)
			for (const set of group.sets) {
				const listed = own.filter((i) => i.set === set.id && !i.uncounted)
				expect(listed, `${group.id}/${set.id}`).toHaveLength(set.total ?? 0)
			}
			// Every collectible sits in one of its tab's tiles, unless the tab has none.
			if (group.sets.length > 0)
				expect(own.filter((i) => i.set === undefined).map((i) => i.id)).toEqual([])
		}
		// Wyman's five cars are the Ultimate Edition's own tile, so the set has no Standard total.
		const wyman = live.filter((i) => i.set === "wymans-cars")
		expect(wyman).toHaveLength(5)
		expect(wyman.every((i) => i.edition === "ultimate")).toBe(true)
	})
	it("keeps brand tokens out of item, rumour and fact ids (whole segment only)", () => {
		const banned = ["gta", "gta6", "gtavi", "rockstar", "leonida", "vice"]
		for (const { id } of [...seedItems, ...rumours, ...facts]) {
			for (const segment of id.split(/[/-]/)) {
				expect(banned, id).not.toContain(segment)
			}
		}
	})
})
