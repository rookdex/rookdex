import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { cheatSchema } from "../../model/cheats"
import { renderDoc } from "../../test/render"
import CheatCard from "./CheatCard.astro"

const one = [{ url: "https://allthings.how/gta-6-cheats/", title: "Cheats" }]
const two = [...one, { url: "https://www.ign.com/wikis/gta-6/Cheats", title: "Cheats" }]
const cheat = (extra: object) =>
	cheatSchema.parse({
		id: "noir",
		group: "screen-filters",
		name: "Noir",
		effect: { en: "Turns the screen black and white.", nb: "Gjør skjermen svart-hvit." },
		...extra,
	})
const input = (sources: object[]) => ({
	input: {
		hold: { ps: ["L1", "R1"], xbox: ["LB", "RB"] },
		dial: ["up", "right", "down", "left"],
		sources,
	},
})
const card = (props: object, locale = "en") =>
	renderDoc(CheatCard, { props: { locale, heading: true, groupUrls: [], ...props } })
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()

describe("CheatCard (guides-nav spec §4.2)", () => {
	it("names the cheat in an h3, in English on nb", async () => {
		const doc = await card({ cheat: cheat({}) }, "nb")
		const name = doc.querySelector("h3")
		expect(text(name)).toBe("Noir")
		expect(name?.getAttribute("lang")).toBe("en")
		expect(text(doc.querySelector(".cheat-effect"))).toBe("Gjør skjermen svart-hvit.")
	})

	it("names it in a plain line in the search results, with no id", async () => {
		const doc = await card({ cheat: cheat({}), heading: false })
		expect(doc.querySelector("h3")).toBeNull()
		expect(text(doc.querySelector(".cheat-name"))).toBe("Noir")
		expect(doc.querySelector("[id]")).toBeNull()
	})

	it("shows only name and effect when no field has a source (Review Focus 5)", async () => {
		const doc = await card({ cheat: cheat({}) })
		expect(doc.querySelector(".cheat-line")).toBeNull()
		expect(doc.querySelector(".tag")).toBeNull()
		expect(doc.querySelector(".source-list")).toBeNull()
	})

	it("reads the input as one line, arrows hidden and directions named", async () => {
		const doc = await card({ cheat: cheat(input(two)) })
		const line = doc.querySelector(".cheat-input")
		expect(text(line)).toContain("Hold L1 + R1 / LB + RB, then dial")
		const arrows = [...(line?.querySelectorAll('[aria-hidden="true"]') ?? [])].map((a) => text(a))
		expect(arrows).toEqual(["↑", "→", "↓", "←"])
		const hidden = [...(line?.querySelectorAll(".visually-hidden") ?? [])].map((s) => text(s))
		expect(hidden.join(" ")).toMatch(/Up.*Right.*Down.*Left/)
		expect(line?.querySelector("span[aria-label]")).toBeNull()
	})

	it("names the directions in Norwegian on nb", async () => {
		const doc = await card({ cheat: cheat(input(two)) }, "nb")
		expect(text(doc.querySelector(".cheat-input .visually-hidden"))).toContain("Opp")
	})

	it("tags a field from one outlet, and not one from two", async () => {
		expect(text((await card({ cheat: cheat(input(one)) })).querySelector(".tag"))).toBe(
			"Not confirmed yet"
		)
		expect((await card({ cheat: cheat(input(two)) })).querySelector(".tag")).toBeNull()
	})

	it("lists the field's own sources on the card", async () => {
		const doc = await card({ cheat: cheat(input(two)) })
		expect(doc.querySelectorAll(".source-list a")).toHaveLength(2)
	})

	it("leaves off a source its group already lists, and keeps one it does not", async () => {
		const doc = await card({
			cheat: cheat(input(two)),
			groupUrls: ["https://allthings.how/gta-6-cheats/"],
		})
		const urls = [...doc.querySelectorAll(".source-list a")].map((a) => a.getAttribute("href"))
		expect(urls).toEqual(["https://www.ign.com/wikis/gta-6/Cheats"])
	})

	it("renders no source list when its group lists every field source, and still tags it", async () => {
		const doc = await card({
			cheat: cheat(input(one)),
			groupUrls: ["https://allthings.how/gta-6-cheats/"],
		})
		expect(doc.querySelector(".source-list")).toBeNull()
		expect(text(doc.querySelector(".tag"))).toBe("Not confirmed yet")
		const two2 = await card({ cheat: cheat(input(two)), groupUrls: two.map((s) => s.url) })
		expect(two2.querySelector(".source-list")).toBeNull()
		expect(two2.querySelector(".tag")).toBeNull()
	})

	it("lets the card's one grid column shrink, so a long source title cannot widen it", () => {
		const css = readFileSync(new URL("./CheatCard.astro", import.meta.url), "utf8")
		expect(css).toMatch(/\.cheat \{[^}]*grid-template-columns: minmax\(0, 1fr\)/)
	})

	// A parent's scoped style never reaches a child component's spans, so the bold arrow rule has to
	// live in CheatInput, which renders them.
	it("styles the arrows in CheatInput, where the scoped rule can reach them", () => {
		const own = readFileSync(new URL("./CheatInput.astro", import.meta.url), "utf8")
		const card = readFileSync(new URL("./CheatCard.astro", import.meta.url), "utf8")
		expect(own.slice(own.search(/<style[\s>]/))).toMatch(/\.arrow \{[^}]*font-weight: 700/)
		expect(card).not.toMatch(/\.arrow\b/)
	})

	it("resets the global .tag fill so the muted text keeps its contrast", () => {
		const css = readFileSync(new URL("./CheatCard.astro", import.meta.url), "utf8")
		const tag = css.match(/\s\.tag \{[^}]*\}/)?.[0] ?? ""
		expect(tag).toMatch(/background:\s*none/)
		expect(tag).toMatch(/text-transform:\s*none/)
	})
})
