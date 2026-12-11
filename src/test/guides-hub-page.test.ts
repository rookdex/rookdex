import { readFileSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
import GuidesHub from "../pages/[locale]/guides/index.astro"
import { axeViolations } from "./axe"
import { renderDoc } from "./render"

vi.mock("astro:content", () => {
	const guide = (id: string, title: string, updated: string) => ({
		id,
		data: { title, summary: `${title} summary.`, updated: new Date(updated), sources: [] },
	})
	return {
		getCollection: async () => [
			guide("en/first-hour", "Your first hour", "2026-11-27"),
			guide("en/before-you-start", "Before you start", "2026-11-27"),
			guide("nb/before-you-start", "Før du begynner", "2026-11-27"),
		],
	}
})

const page = (locale: "en" | "nb") => renderDoc(GuidesHub, { params: { locale } })
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()

describe("Guides hub (guides-nav spec §3)", () => {
	it("lights the Guides tab as the page itself", async () => {
		const doc = await page("en")
		const lit = doc.querySelector('nav[aria-label="Main"] [aria-current]')
		expect(text(lit)).toBe("Guides")
		expect(lit?.getAttribute("aria-current")).toBe("page")
	})

	it("gives the page the wide layout for wide screens", async () => {
		const doc = await page("en")
		expect(doc.querySelector("main")?.classList.contains("wide")).toBe(true)
	})

	it.each([
		["en", ["Before you start", "Your first hour"]],
		["nb", ["Før du begynner", "Your first hour"]],
	] as const)("orders the cards by date, then slug, in %s", async (locale, titles) => {
		const doc = await page(locale)
		expect([...doc.querySelectorAll(".guide-card h2")].map((h) => text(h))).toEqual(titles)
	})

	it("makes the title the one link on each card, to the guide", async () => {
		const doc = await page("en")
		const card = doc.querySelector(".guide-card")
		expect(card?.querySelectorAll("a")).toHaveLength(1)
		expect(card?.querySelector("h2 a")?.getAttribute("href")).toBe("/en/guides/before-you-start/")
	})

	it("dates every card dd.mm.yyyy", async () => {
		const doc = await page("nb")
		for (const meta of doc.querySelectorAll(".guide-meta")) {
			expect(text(meta)).toMatch(/\d{2}\.\d{2}\.\d{4}/)
		}
	})

	it("marks the English fallback on nb with lang and the tag", async () => {
		const doc = await page("nb")
		const card = [...doc.querySelectorAll(".guide-card")].find((c) =>
			text(c)?.includes("Your first hour")
		)
		expect(card?.querySelector("h2")?.getAttribute("lang")).toBe("en")
		expect(card?.querySelector(".guide-summary")?.getAttribute("lang")).toBe("en")
		expect(text(card?.querySelector(".tag"))).toBe("På engelsk")
		const own = doc.querySelector(".guide-card")
		expect(own?.querySelector("h2")?.hasAttribute("lang")).toBe(false)
		expect(own?.querySelector(".tag")).toBeNull()
	})

	it.each([
		["en", "/en/cheats/"],
		["nb", "/nb/cheats/"],
	] as const)("links the Cheats page under the cards in %s", async (locale, href) => {
		const doc = await page(locale)
		expect(doc.querySelector(`main a[href="${href}"]`)).not.toBeNull()
	})

	it.each(["en", "nb"] as const)("has no axe violations in %s", async (locale) => {
		const doc = await page(locale)
		expect(await axeViolations(`<!doctype html>${doc.documentElement.outerHTML}`)).toEqual([])
	})
})

describe("Guides hub card focus", () => {
	it("draws one ring: the card's, with the title link's outline off only where :has() works", () => {
		const css = readFileSync(
			new URL("../pages/[locale]/guides/index.astro", import.meta.url),
			"utf8"
		)
		const block = css.match(/@supports selector\(:has\(\*\)\) \{([\s\S]*?\n\t\})/)?.[1] ?? ""
		expect(block).toMatch(/\.guide-card:has\(a:focus-visible\) \{[^}]*outline: 2px solid/)
		expect(block).toMatch(/\.guide-card h2 a:focus-visible \{[^}]*outline: none/)
	})
})

describe("Guides hub tag", () => {
	it("resets the global .tag fill so the muted text keeps its contrast", () => {
		const css = readFileSync(
			new URL("../pages/[locale]/guides/index.astro", import.meta.url),
			"utf8"
		)
		const tag = css.match(/\s\.tag \{[^}]*\}/)?.[0] ?? ""
		expect(tag).toMatch(/background:\s*none/)
		expect(tag).toMatch(/text-transform:\s*none/)
	})
})
