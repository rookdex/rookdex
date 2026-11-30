import { describe, expect, it } from "vitest"
import DexCard from "../components/dex/DexCard.astro"
import type { SeedItem } from "../model/schema"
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

	it("gives the folding row the card's scoped-style attribute", async () => {
		const doc = await card(base)
		const attr = (el: Element | null) =>
			el?.getAttributeNames().find((n) => n.startsWith("data-astro-cid-"))
		const own = attr(doc.querySelector("article.dex-card"))
		expect(own).toBeDefined()
		expect(attr(doc.querySelector("details.card-row"))).toBe(own)
	})
})
