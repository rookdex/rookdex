import { describe, expect, it } from "vitest"
import {
	type Cheat,
	type CheatGroup,
	cheatGroupSchema,
	cheatSchema,
	cheatSearchText,
	cheatSections,
	isConfirmed,
} from "./cheats"
import { normalize } from "./normalize"

const src = (url: string) => ({ url, title: "A page" })
const group: CheatGroup = cheatGroupSchema.parse({
	id: "screen-filters",
	name: { en: "Screen Filters", nb: "Skjermfiltre" },
	sources: [src("https://www.ign.com/wikis/gta-6/Cheats")],
})
const base = {
	id: "noir",
	group: "screen-filters",
	name: "Noir",
	effect: { en: "Turns the screen black and white.", nb: "Gjør skjermen svart-hvit." },
}

describe("cheat schema (guides-nav spec §4.3)", () => {
	it("takes a cheat with effect only", () => {
		expect(cheatSchema.parse(base).name).toBe("Noir")
	})

	it("takes an input with hold buttons, a dial and its sources", () => {
		const cheat = cheatSchema.parse({
			...base,
			input: {
				hold: { ps: ["L1", "R1"], xbox: ["LB", "RB"] },
				dial: ["up", "right", "down", "left"],
				sources: [src("https://allthings.how/gta-6-cheats/")],
			},
		})
		expect(cheat.input?.dial).toEqual(["up", "right", "down", "left"])
	})

	it("rejects an unknown dial direction", () => {
		const input = { dial: ["up", "sideways"], sources: [src("https://allthings.how/a")] }
		expect(() => cheatSchema.parse({ ...base, input })).toThrow()
	})

	it("needs the effect in both languages", () => {
		expect(() => cheatSchema.parse({ ...base, effect: { en: "Only English." } })).toThrow()
	})

	it("rejects a plain http source", () => {
		const unlock = {
			en: "Finish 50 meditations.",
			nb: "Fullfør 50 meditasjoner.",
			sources: [src("http://allthings.how/a")],
		}
		expect(() => cheatSchema.parse({ ...base, unlock })).toThrow()
	})

	it("rejects two pages from one outlet in one list", () => {
		const unlock = {
			en: "Finish 50 meditations.",
			nb: "Fullfør 50 meditasjoner.",
			sources: [src("https://allthings.how/a"), src("https://www.allthings.how/b")],
		}
		expect(() => cheatSchema.parse({ ...base, unlock })).toThrow("allthings.how")
	})

	it("has no confirmed flag to set by hand", () => {
		expect(() => cheatSchema.parse({ ...base, confirmed: true })).toThrow()
	})
})

describe("isConfirmed (spec §4.3)", () => {
	it("needs two distinct outlets", () => {
		expect(isConfirmed([src("https://allthings.how/a")])).toBe(false)
		expect(isConfirmed([src("https://allthings.how/a"), src("https://www.ign.com/b")])).toBe(true)
	})
})

describe("cheatSearchText and cheatSections (spec §4.1)", () => {
	const money: Cheat = cheatSchema.parse({
		...base,
		id: "money-250000",
		group: "player",
		name: "$250,000",
		aliases: { en: ["money", "cash", "250000"], nb: ["penger", "kontanter"] },
	})
	const player: CheatGroup = cheatGroupSchema.parse({
		id: "player",
		name: { en: "Player", nb: "Spiller" },
		sources: [src("https://www.ign.com/wikis/gta-6/Cheats")],
	})

	it("holds the name, both languages' aliases and group words, normalized", () => {
		const text = cheatSearchText(money, player)
		for (const word of ["money", "penger", "250000", "spiller", "player"]) {
			expect(text).toContain(normalize(word))
		}
		expect(cheatSearchText(cheatSchema.parse(base), group)).toContain("filter")
	})

	it("keeps the group order and sorts each group's cheats by name", () => {
		const b = cheatSchema.parse({ ...base, id: "b", name: "Blur" })
		const a = cheatSchema.parse({ ...base, id: "a", name: "Aged" })
		const sections = cheatSections([player, group], [b, money, a])
		expect(sections.map((s) => s.group.id)).toEqual(["player", "screen-filters"])
		expect(sections[1].cheats.map((c) => c.name)).toEqual(["Aged", "Blur"])
	})

	it("orders the groups as the spec lists them, whatever order they arrive in", () => {
		const a = cheatSchema.parse({ ...base, id: "a", name: "Aged" })
		const sections = cheatSections([group, player], [money, a])
		expect(sections.map((s) => s.group.id)).toEqual(["player", "screen-filters"])
	})

	it("fails on a cheat whose group is missing, and on an empty group", () => {
		expect(() => cheatSections([group], [money])).toThrow("player")
		expect(() => cheatSections([player, group], [money])).toThrow("screen-filters")
	})
})
