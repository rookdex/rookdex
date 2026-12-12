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
	renderDoc(CheatCard, { props: { locale, groupUrls: [], ...props } })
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
		const doc = await card({ cheat: cheat({}), groupUrls: undefined })
		expect(doc.querySelector("h3")).toBeNull()
		expect(text(doc.querySelector(".cheat-name"))).toBe("Noir")
		expect(doc.querySelector("[id]")).toBeNull()
	})

	it("shows only name and effect when no field has a source (Review Focus 5)", async () => {
		const doc = await card({ cheat: cheat({}) })
		expect(doc.querySelector(".cheat-line")).toBeNull()
		expect(doc.querySelector(".tag")).toBeNull()
		expect(doc.querySelector(".cheat-sources")).toBeNull()
	})

	it("reads the input as one line, arrows hidden and directions named", async () => {
		const doc = await card({ cheat: cheat(input(two)) })
		const line = doc.querySelector(".cheat-input")
		expect(text(line)).toContain("Hold L1 + R1 / LB + RB, then dial")
		expect([...(line?.querySelectorAll("kbd") ?? [])].map((k) => text(k))).toEqual([
			"L1",
			"R1",
			"LB",
			"RB",
		])
		const arrows = [...(line?.querySelectorAll('.arrow[aria-hidden="true"]') ?? [])]
		expect(arrows.map((a) => a.getAttribute("data-dir"))).toEqual(["up", "right", "down", "left"])
		expect(arrows.every((a) => a.querySelector("svg") && text(a) === "")).toBe(true)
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
		expect(doc.querySelectorAll(".cheat-sources a")).toHaveLength(2)
	})

	it("leaves off a source its group already lists, and keeps one it does not", async () => {
		const doc = await card({
			cheat: cheat(input(two)),
			groupUrls: ["https://allthings.how/gta-6-cheats/"],
		})
		const urls = [...doc.querySelectorAll(".cheat-sources a")].map((a) => a.getAttribute("href"))
		expect(urls).toEqual(["https://www.ign.com/wikis/gta-6/Cheats"])
	})

	it("renders no source list when its group lists every field source, and still tags it", async () => {
		const doc = await card({
			cheat: cheat(input(one)),
			groupUrls: ["https://allthings.how/gta-6-cheats/"],
		})
		expect(doc.querySelector(".cheat-sources")).toBeNull()
		expect(text(doc.querySelector(".tag"))).toBe("Not confirmed yet")
		const two2 = await card({ cheat: cheat(input(two)), groupUrls: two.map((s) => s.url) })
		expect(two2.querySelector(".cheat-sources")).toBeNull()
		expect(two2.querySelector(".tag")).toBeNull()
	})

	it("lets the card's one grid column shrink, so a long source title cannot widen it", () => {
		const css = readFileSync(new URL("./CheatCard.astro", import.meta.url), "utf8")
		expect(css).toMatch(/\.cheat \{[^}]*grid-template-columns: minmax\(0, 1fr\)/)
	})

	// The site's CSP drops inline style attributes, so a rotate() in style="" left every arrow
	// pointing up. The turn lives in CheatInput's own styles, the only scope that reaches the svg.
	it("turns the arrows in CheatInput's CSS, never in a style attribute", async () => {
		const own = readFileSync(new URL("./CheatInput.astro", import.meta.url), "utf8")
		const css = own.slice(own.search(/<style[\s>]/))
		expect(css).toMatch(/\.arrow\[data-dir="right"\] svg \{\s*transform: rotate\(90deg\)/)
		expect(css).toMatch(/\.arrow\[data-dir="down"\] svg \{\s*transform: rotate\(180deg\)/)
		expect(css).toMatch(/\.arrow\[data-dir="left"\] svg \{\s*transform: rotate\(270deg\)/)
		const doc = await card({ cheat: cheat(input(two)) })
		expect(doc.querySelector(".cheat-input [style]")).toBeNull()
	})

	// A card stretched to its row neighbor's height spread the spare space between its lines.
	it("packs the card's lines at the top, and lets the field column shrink", () => {
		const css = readFileSync(new URL("./CheatCard.astro", import.meta.url), "utf8")
		expect(css).toMatch(/\.cheat \{[^}]*align-content: start/)
		expect(css).toMatch(/\.cheat-fields \{[^}]*grid-template-columns: minmax\(0, 1fr\)/)
	})

	it("puts each field's label on its own line over the value", async () => {
		const doc = await card({ cheat: cheat(input(two)) })
		const line = doc.querySelector("dl.cheat-fields > .cheat-line")
		expect(text(line?.querySelector("dt"))).toBe("Input")
		expect(line?.querySelector("dd .cheat-input")).not.toBeNull()
	})

	it("uses the quiet tag, so the muted text keeps its contrast", async () => {
		const tag = (await card({ cheat: cheat(input(one)) })).querySelector(".tag")
		expect(tag?.classList.contains("tag-quiet")).toBe(true)
	})
})
