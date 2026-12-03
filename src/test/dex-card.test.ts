import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import DexCard from "../components/dex/DexCard.astro"
import type { SeedItem } from "../model/schema"
import { axeViolations } from "./axe"
import { renderDoc } from "./render"

const src = {
	url: "https://www.rockstargames.com/VI",
	title: "Trailer 2",
	tier: "official" as const,
}
const base: SeedItem = {
	id: "vehicles/grotti-cheetah",
	category: "vehicles",
	group: "cars",
	name: "Grotti Cheetah",
	status: "confirmed",
	sources: [src],
}
const card = (item: SeedItem, locale: "en" | "nb" = "en", level: 3 | 4 = 3) =>
	renderDoc(DexCard, { props: { item, locale, level, trackerHref: `/${locale}/tracker/` } })

describe("DexCard", () => {
	it("keeps today's card: name heading, status, sources row and the tick link", async () => {
		const doc = await card(base)
		const article = doc.querySelector("article.dex-card")
		expect(article?.id).toBe("vehicles/grotti-cheetah")
		expect(article?.querySelector("h3")?.textContent).toBe("Grotti Cheetah")
		expect(article?.querySelector("details.card-sources summary")?.textContent).toContain(
			"Sources (1)"
		)
		expect(article?.querySelector("a.tick")?.getAttribute("href")).toBe(
			"/en/tracker/#item-vehicles/grotti-cheetah"
		)
	})

	it("uses h4 inside a set and marks seed text as English on nb", async () => {
		const doc = await card(base, "nb", 4)
		expect(doc.querySelector("h4")?.getAttribute("lang")).toBe("en")
		expect(doc.querySelector("h3")).toBeNull()
	})

	it("marks only the precedent game title English in an expected item's status on nb", async () => {
		const expected: SeedItem = { ...base, status: "expected", precedent: "GTA V" }
		const nb = await card(expected, "nb")
		const status = nb.querySelector(".status")
		expect(status?.textContent?.trim()).toBe("Forventet, som i GTA V")
		const marked = status?.querySelectorAll("[lang]")
		expect(marked).toHaveLength(1)
		expect(marked?.[0].getAttribute("lang")).toBe("en")
		expect(marked?.[0].textContent).toBe("GTA V")
		const en = await card(expected)
		expect(en.querySelector(".status")?.textContent?.trim()).toBe("Expected, as in GTA V")
		expect(en.querySelectorAll(".status [lang]")).toHaveLength(0)
	})

	it("adds the Ultimate Edition label after the status, English on nb (edition spec §6)", async () => {
		const marked = { ...base, edition: "ultimate" as const, uncounted: true as const }
		const en = await card(marked)
		// Exact text, one space on each side of the dot, so a screen reader and the layout agree.
		expect(en.querySelector("p.status")?.textContent).toBe("Confirmed · Ultimate Edition")
		const nb = await card(marked, "nb")
		expect(nb.querySelector("p.status .edition [lang]")?.getAttribute("lang")).toBe("en")
		const plain = await card(base)
		expect(plain.querySelector("p.status .edition")).toBeNull()
	})

	it("gives the folding row the card's scoped-style attribute", async () => {
		const doc = await card(base)
		const attr = (el: Element | null) =>
			el?.getAttributeNames().find((n) => n.startsWith("data-astro-cid-"))
		const own = attr(doc.querySelector("article.dex-card"))
		expect(own).toBeDefined()
		expect(attr(doc.querySelector("details.card-row"))).toBe(own)
	})
})

const press = {
	url: "https://www.ign.com/articles/gta-6-cheetah",
	title: "Where to find the Cheetah",
	tier: "press" as const,
}
const full: SeedItem = {
	...base,
	tips: [
		{ text: "Parked behind the Vice City marina most mornings.", sources: [press] },
		{ text: "Unlocks after the first heist.", spoiler: "gate", sources: [press] },
	],
	locations: [{ area: "Vice City marina, north lot", kind: "spawn", link: press }],
	specs: { style: "Supercar", era: "Modern", modShop: "Yes" },
}
const standout: SeedItem = {
	...base,
	id: "vehicles/standout-cheetah",
	group: "standout",
	specs: { rating: "S", speed: 7, acceleration: 8 },
}
const flat = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()
// The card is a fragment: axe needs a page around it (language, title, a landmark).
const page = (doc: Document) =>
	`<!doctype html><html lang="en"><title>Card</title><main>${doc.body.innerHTML}</main></html>`

describe("DexCard extras (spec §8.8)", () => {
	it("folds tips, locations and specs in rows after the description", async () => {
		const doc = await card(full)
		const rows = [...doc.querySelectorAll("article details.card-row")].map((d) =>
			[...d.classList].find((c) => c !== "card-row")
		)
		expect(rows).toEqual(["card-tips", "card-locations", "card-specs", "card-sources"])
		for (const row of doc.querySelectorAll("details.card-row"))
			expect((row as HTMLDetailsElement).open).toBe(false)
		expect(doc.querySelector(".card-tips summary")?.textContent).toContain("Tips (2)")
	})

	it("keeps a gate tip behind its own disclosure, out of search snippets", async () => {
		const doc = await card(full)
		const gate = doc.querySelector(".card-tips details.tip-gate") as HTMLDetailsElement
		expect(gate.open).toBe(false)
		expect(flat(gate.querySelector("summary"))).toBe("Show the tip (it tells how this unlocks)")
		expect(flat(gate.querySelector("div[data-nosnippet]"))).toContain(
			"Unlocks after the first heist."
		)
		expect(doc.querySelectorAll(".card-tips [data-nosnippet]")).toHaveLength(1)
		expect(flat(doc.querySelector(".card-tips li p"))).toContain("Parked behind")
		// The gate tip's sources fold with its text (spec §8.2); a plain tip's stay visible.
		const items = [...doc.querySelectorAll(".card-tips .extra-list > li")]
		const gateLink = items[1].querySelector("a")
		expect(gateLink).not.toBeNull()
		expect(gateLink?.closest("details.tip-gate")).toBe(gate)
		expect(gateLink?.closest("[data-nosnippet]")).not.toBeNull()
		const plainLink = items[0].querySelector("a")
		expect(plainLink).not.toBeNull()
		expect(plainLink?.closest("details.tip-gate")).toBeNull()
	})

	it("numbers the gate tips when there is more than one", async () => {
		const two: SeedItem = {
			...base,
			tips: [
				{ text: "First.", spoiler: "gate", sources: [press] },
				{ text: "Open.", sources: [press] },
				{ text: "Second.", spoiler: "gate", sources: [press] },
			],
		}
		const nb = await card(two, "nb")
		expect([...nb.querySelectorAll("details.tip-gate summary")].map(flat)).toEqual([
			"Vis tips 1 (det forteller hvordan dette låses opp)",
			"Vis tips 2 (det forteller hvordan dette låses opp)",
		])
	})

	it("shows a location as kind and area, with its guide link", async () => {
		const doc = await card(full)
		const li = doc.querySelector(".card-locations li")
		expect(flat(li)).toContain("Spawns: Vice City marina, north lot")
		expect(li?.querySelector("a")?.getAttribute("href")).toBe(press.url)
	})

	it("shows text specs as text and bars as bars with a hidden equal text", async () => {
		const doc = await card(standout)
		const rating = doc.querySelector('.card-specs [data-spec="rating"]')
		expect(flat(rating?.querySelector("dt"))).toBe("Rating")
		expect(flat(rating?.querySelector("dd"))).toBe("S")
		const speed = doc.querySelector('.card-specs [data-spec="speed"]')
		expect(flat(speed?.querySelector("dt"))).toBe("Speed")
		expect(speed?.querySelector(".spec-bar")?.getAttribute("aria-hidden")).toBe("true")
		expect(speed?.querySelector(".spec-bar")?.getAttribute("data-value")).toBe("7")
		expect(flat(speed?.querySelector(".visually-hidden"))).toBe("about 7 of 10")
		expect(flat(speed?.querySelector("dd"))).toBe("about 7 of 10")
	})

	it("lists specs in the group's key order, whatever order the seed has", async () => {
		const doc = await card({ ...base, specs: { modShop: "Yes", style: "Supercar" } })
		const keys = [...doc.querySelectorAll(".card-specs [data-spec]")].map((e) =>
			e.getAttribute("data-spec")
		)
		expect(keys).toEqual(["style", "modShop"])
	})

	it("has no style attribute anywhere, so the CSP style-src 'self' holds", async () => {
		for (const item of [full, standout]) {
			const doc = await card(item)
			expect(doc.querySelectorAll("[style]")).toHaveLength(0)
		}
	})

	it("shows nothing extra for an item without extras", async () => {
		const doc = await card(base)
		expect(doc.querySelectorAll("details.card-row")).toHaveLength(1)
	})

	it("marks extras text as English on nb", async () => {
		const doc = await card(full, "nb")
		expect(doc.querySelector(".card-tips p")?.getAttribute("lang")).toBe("en")
		// Only the tip text: the gate's sources carry Norwegian (the new-tab note, the game label).
		const gate = doc.querySelector(".card-tips div[data-nosnippet]")
		expect(gate?.hasAttribute("lang")).toBe(false)
		expect(gate?.querySelector(":scope > p")?.getAttribute("lang")).toBe("en")
		expect(doc.querySelector(".card-locations .area")?.getAttribute("lang")).toBe("en")
		expect(doc.querySelector(".card-specs dd")?.getAttribute("lang")).toBe("en")
		expect(doc.querySelector(".card-locations .kind")?.textContent).toContain("Dukker opp")
	})

	// jsdom has no layout, so the rule is checked. Measured at 320 px, 200 % text, nb: with the
	// chevron centered on the whole summary it sat 39 px below the label's first line.
	it("keeps the gate chevron on the first line of a wrapping label", () => {
		const css = readFileSync(new URL("../components/dex/DexCard.astro", import.meta.url), "utf8")
		const summary = css.match(/\.tip-gate > summary \{[^}]*\}/)?.[0] ?? ""
		expect(summary).toContain("align-items: flex-start")
		expect(summary).not.toMatch(/min-height\s*:/)
		expect(css).toMatch(/\.row-chevron\) \{[^}]*margin-block-start: calc\(\(1lh - 16px\) \/ 2\)/)
	})

	// jsdom has no layout, so the rule itself is checked. Measured at 320 px, 200 % text, nb: with
	// max-content the label track never shrank and the values ended at 378 px, off the screen.
	it("lets the spec label column shrink so a long label wraps instead of pushing values off screen", () => {
		const css = readFileSync(new URL("../components/dex/SpecList.astro", import.meta.url), "utf8")
		expect(css).toMatch(/grid-template-columns:\s*fit-content\(/)
		expect(css).not.toMatch(/grid-template-columns:\s*max-content/)
	})

	it("passes axe with every extra", async () => {
		expect(await axeViolations(page(await card(full)))).toEqual([])
		expect(await axeViolations(page(await card(standout)))).toEqual([])
	})
})
