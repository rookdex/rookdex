import { describe, expect, it, vi } from "vitest"
import { seedLabel, translator } from "../i18n"
import { dexCategory } from "../model/dex"
import { itemType } from "../model/itemType"
import { categoryIds, seedGroups, seedItems } from "../model/seed"
import { isGameSource } from "../model/tiers"
import Page from "../pages/[locale]/dex/[category].astro"
import { axeViolations } from "./axe"
import { renderDoc } from "./render"

const live = seedItems.filter((item) => !item.retired)
const page = (locale: "en" | "nb", category: string) =>
	renderDoc(Page, { params: { locale, category } })
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()

describe("Dex category page (category pages spec §5)", () => {
	it("takes the card pages' wide steps but stops at 120rem, centered (02.12.2026)", async () => {
		const main = (await page("en", "animals")).querySelector("main")
		expect(main?.classList.contains("cards-wide")).toBe(true)
		expect(main?.classList.contains("fill-screen")).toBe(false)
	})

	it("is a titled sub page under the Dex tab, with its counts in the lede", async () => {
		const doc = await page("en", "animals")
		const dex = dexCategory(live, "animals")
		expect(doc.querySelectorAll("h1")).toHaveLength(1)
		expect(text(doc.querySelector("h1"))).toBe("Animals")
		expect(text(doc.querySelector(".lede"))).toBe(`${dex.total} animals.`)
		expect(doc.title).toBe("GTA 6 animals: every species in the Dex · Rookdex")
		const lit = doc.querySelector('nav[aria-label="Main"] [aria-current]')
		expect(text(lit)).toBe("Dex")
		expect(lit?.getAttribute("aria-current")).toBe("true")
		expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
			"https://rookdex.app/en/dex/animals/"
		)
	})

	it.each(categoryIds(live))(
		"has chips (two groups or more), a section and one card per item for %s",
		async (c) => {
			const doc = await page("en", c)
			const dex = dexCategory(live, c)
			// One chip would only jump to the section below it, so a one-group category gets none.
			const chipped = dex.groups.length > 1 ? dex.groups : []
			const chips = [...doc.querySelectorAll('nav[aria-label="Groups"] a')]
			expect(chips.map((a) => a.getAttribute("href"))).toEqual(chipped.map((g) => `#group-${g.id}`))
			expect(chips.map((a) => text(a.querySelector(".count")))).toEqual(
				chipped.map((g) => String(g.items.length))
			)
			for (const group of dex.groups) {
				const h2 = doc.getElementById(`group-${group.id}`)
				expect(h2?.tagName).toBe("H2")
				const section = h2?.closest("section")
				expect(section?.getAttribute("aria-labelledby")).toBe(`group-${group.id}`)
				const ids = [...(section?.querySelectorAll("article.dex-card") ?? [])].map((a) => a.id)
				// Set by set (the weapon classes), loose items first: the order the page renders.
				const cards = group.sections.flatMap((section) => section.items)
				expect(ids).toEqual(cards.map((item) => item.id))
				// And every item of the group renders, so a set that drops one fails here.
				expect([...ids].sort()).toEqual(group.items.map((item) => item.id).sort())
			}
		}
	)

	it("shows each item's name, type and group, and description", async () => {
		const doc = await page("en", "collections")
		const { t } = translator("en")
		for (const item of live.filter((i) => i.category === "collections")) {
			const card = doc.getElementById(item.id)
			// A card inside a set takes an h4 under the set's h3.
			expect(text(card?.querySelector("h3, h4"))).toBe(item.name)
			const meta = [itemType(t, item), seedLabel(t, "group", item.group)]
				.filter((part) => part !== undefined)
				.join(" · ")
			expect(text(card?.querySelector(".meta"))).toBe(
				item.edition ? `${meta} · ${t("edition.ultimate")}` : meta
			)
			expect(card?.querySelector(".status, .dot")).toBeNull()
			expect(text(card?.querySelector(".desc")) ?? null).toBe(item.description ?? null)
		}
	})

	it("names a vehicle's type before its group", async () => {
		const doc = await page("nb", "vehicles")
		const coupe = live.find((i) => i.set === "coupes")
		expect(coupe).toBeDefined()
		expect(text(doc.getElementById(coupe?.id ?? "")?.querySelector(".meta"))).toMatch(/^Kupé · /)
	})

	it("adds the Ultimate sentence to the lede of a category with Ultimate items", async () => {
		const dex = dexCategory(live, "vehicles")
		expect(dex.ultimate).toBeGreaterThan(0)
		const lede = text((await page("en", "vehicles")).querySelector(".lede"))
		expect(lede).toBe(`${dex.total} vehicles. ${dex.ultimate} of them need the Ultimate Edition.`)
		// The product name alone is English on nb (edition spec §6).
		const nb = (await page("nb", "vehicles")).querySelector(".lede")
		expect(text(nb)).toBe(`${dex.total} kjøretøy. ${dex.ultimate} av dem krever Ultimate Edition.`)
		const marked = [...(nb?.querySelectorAll("[lang]") ?? [])]
		expect(marked.map((el) => [el.getAttribute("lang"), el.textContent])).toEqual([
			["en", "Ultimate Edition"],
		])
	})

	it("keeps sources in a closed dropdown that counts them", async () => {
		const doc = await page("nb", "vehicles")
		for (const item of live.filter((i) => i.category === "vehicles")) {
			const details = doc.getElementById(item.id)?.querySelector("details.card-sources")
			expect(details?.hasAttribute("open")).toBe(false)
			expect(text(details?.querySelector("summary"))).toBe(`Kilder (${item.sources.length})`)
			expect(details?.querySelector("summary svg")?.getAttribute("aria-hidden")).toBe("true")
			const links = [...(details?.querySelectorAll('a[target="_blank"]') ?? [])]
			expect(links.map((a) => a.getAttribute("href"))).toEqual(
				item.sources.flatMap((s) => (isGameSource(s) ? [] : [s.url]))
			)
		}
	})

	it("links each card to its checkbox in the tracker, after the sources", async () => {
		const doc = await page("en", "places")
		for (const item of live.filter((i) => i.category === "places")) {
			const card = doc.getElementById(item.id)
			const tick = card?.querySelector("a.tick")
			// ItemList.tsx gives each checkbox the id `item-${item.id}`.
			expect(tick?.getAttribute("href")).toBe(`/en/tracker/#item-${item.id}`)
			expect(text(tick)).toBe(`Tick it off in the tracker: ${item.name}`)
			const focusable = [...(card?.querySelectorAll("summary, a") ?? [])]
			expect(focusable.at(0)?.tagName).toBe("SUMMARY")
			expect(focusable.at(-1)).toBe(tick)
		}
	})

	it("marks English seed text on nb and leaves Norwegian text outside it", async () => {
		const doc = await page("nb", "animals")
		const card = doc.querySelector("article.dex-card")
		expect(card?.querySelector("h3")?.getAttribute("lang")).toBe("en")
		if (card?.querySelector(".desc")) {
			expect(card.querySelector(".desc")?.getAttribute("lang")).toBe("en")
		}
		expect(card?.querySelector("a.tick .visually-hidden [lang='en']")).not.toBeNull()
		for (const note of doc.querySelectorAll(".new-tab-note")) {
			expect(note.closest("[lang='en']")).toBeNull()
		}
		// Type and group are copy keys, Norwegian on nb, so the meta line carries no lang.
		expect(card?.querySelector(".meta")?.closest("[lang='en']")).toBeNull()
		const en = await page("en", "animals")
		expect(en.querySelector(".dex-group [lang='en']")).toBeNull()
	})

	it("ends with the other categories only, no Sources chip", async () => {
		const doc = await page("en", "animals")
		const more = doc.querySelector('nav[aria-labelledby="dex-more"]')
		expect(text(more?.querySelector("h2"))).toBe("More in the Dex")
		expect([...(more?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"))).toEqual([
			...categoryIds(live)
				.filter((c) => c !== "animals")
				.map((c) => `/en/dex/${c}/`),
		])
	})

	// The shipped seed has no sets and may run out of short groups, so this seed is made here: the
	// birds group counts 99 in the game, and its first two items form the set "coastal" of 50.
	it("folds a set under a short group, with both listed notes and the card levels", async () => {
		const birds = seedItems.filter((item) => item.category === "animals" && item.group === "birds")
		const inSet = new Set(birds.slice(0, 2).map((item) => item.id))
		vi.resetModules()
		vi.doMock("../model/seed", async (actual) => {
			const real = await actual<typeof import("../model/seed")>()
			return {
				...real,
				seedGroups: seedGroups.map((g) =>
					g.category === "animals" && g.id === "birds"
						? { ...g, total: 99, sets: [{ id: "coastal", total: 50 }] }
						: g
				),
				seedItems: seedItems.map((item) =>
					inSet.has(item.id) ? { ...item, set: "coastal" } : item
				),
			}
		})
		try {
			const { default: Mocked } = await import("../pages/[locale]/dex/[category].astro")
			const doc = await renderDoc(Mocked, { params: { locale: "en", category: "animals" } })
			const section = doc.getElementById("group-birds")?.closest("section")
			expect(text(section?.querySelector(":scope > .item-listed"))).toBe(
				`Listed ${birds.length} of 99`
			)
			const set = doc.getElementById("set-animals/birds/coastal")
			expect(set?.tagName).toBe("DETAILS")
			expect(set?.hasAttribute("open")).toBe(true)
			expect(text(set?.querySelector(":scope > summary > h3"))).toBe("coastal")
			expect(text(set?.querySelector(":scope > summary > .set-count"))).toBe("2")
			expect(text(set?.querySelector(":scope > .item-listed"))).toBe("Listed 2 of 50")
			// Cards sit one level under their heading: h4 inside a set, h3 loose under the group.
			expect(set?.querySelectorAll(".dex-card h4")).toHaveLength(2)
			expect(set?.querySelector(".dex-card h3")).toBeNull()
			const loose = section?.querySelector(":scope > .dex-grid")
			expect(loose?.querySelectorAll(".dex-card h3")).toHaveLength(birds.length - 2)
		} finally {
			vi.doUnmock("../model/seed")
			vi.resetModules()
		}
	})

	it("refuses a category the seed does not have", async () => {
		await expect(page("en", "boats")).rejects.toThrow('"boats"')
	})
})

describe("Dex type rows (filters spec §5)", () => {
	it("gives each group with two sets or more a list of jump links, one per set, not a nav", async () => {
		const doc = await page("en", "vehicles")
		const dex = dexCategory(live, "vehicles")
		for (const group of dex.groups) {
			const sets = group.sections.flatMap((s) => (s.set ? [s.set.id] : []))
			const label = `Types: ${seedLabel(translator("en").t, "group", group.id)}`
			const list = doc.querySelector(`ul[aria-label="${label}"]`)
			if (sets.length < 2) {
				expect(list).toBeNull()
				continue
			}
			expect(list?.closest("nav")).toBeNull()
			expect([...(list?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"))).toEqual(
				sets.map((id) => `#set-vehicles/${group.id}/${id}`)
			)
		}
		expect(doc.querySelectorAll('ul[aria-label^="Types:"]').length).toBe(3)
	})

	it("keeps Vehicles to its two nav landmarks and passes axe", async () => {
		const doc = await page("en", "vehicles")
		expect(doc.querySelectorAll("main nav")).toHaveLength(2)
		// The card grids are cut first: axe over every vehicle card takes minutes in jsdom, and the
		// cards have their own axe test. What stays is the page's landmarks, headings and type rows.
		for (const grid of doc.querySelectorAll(".dex-grid")) grid.remove()
		expect(await axeViolations(doc.documentElement.outerHTML)).toEqual([])
	})

	it("names the row in Norwegian on nb", async () => {
		const doc = await page("nb", "vehicles")
		expect(doc.querySelector('ul[aria-label^="Typer: "]')).not.toBeNull()
	})
})
