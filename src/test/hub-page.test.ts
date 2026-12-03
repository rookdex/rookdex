import reactRenderer from "@astrojs/react/server.js"
import { experimental_AstroContainer as AstroContainer } from "astro/container"
import { JSDOM } from "jsdom"
import { describe, expect, it, vi } from "vitest"
import { seedIndexFile } from "../model/seedDelivered"
import Hub from "../pages/[locale]/index.astro"

// One rumor and one fact as the newest news, so the news rows never depend on the shipped seed.
vi.mock("../model/seed", async (importOriginal) => {
	const press = {
		url: "https://www.ign.com/articles/gta-6",
		title: "Report",
		tier: "press" as const,
	}
	const official = {
		url: "https://www.rockstargames.com/newswire/article/1",
		title: "Newswire",
		tier: "official" as const,
	}
	return {
		...(await importOriginal<typeof import("../model/seed")>()),
		facts: [
			{
				id: "facts/test",
				claim_key: "test",
				name: { en: "Fact test", nb: "Faktum test" },
				summary: { en: "A fact.", nb: "Et faktum." },
				announced: "2026-11-20",
				sources: [official],
			},
		],
		rumours: [
			{
				id: "rumours/test",
				name: "Rumor test",
				claim_key: "rumor-test",
				summary: "A claim.",
				added: "2026-11-21",
				sources: [press],
			},
		],
	}
})

// Vitest has no content layer, so the guide entries the page links to are stubbed in each language.
vi.mock("astro:content", () => {
	const guide = (id: string, title: string) => ({ id, data: { title, summary: `${title}.` } })
	return {
		getCollection: async () => [
			guide("en/first-hour", "Your first hour"),
			guide("en/before-you-start", "Before you start"),
			guide("nb/before-you-start", "Før du begynner"),
			guide("nb/first-hour", "Den første timen"),
		],
	}
})

async function hubDoc(locale: "en" | "nb") {
	const container = await AstroContainer.create()
	container.addServerRenderer({ renderer: reactRenderer })
	container.addClientRenderer({ name: "@astrojs/react", entrypoint: "@astrojs/react/client.js" })
	const html = await container.renderToString(
		Hub as unknown as Parameters<typeof container.renderToString>[0],
		{ params: { locale } }
	)
	return new JSDOM(html).window.document
}

describe("Hub page", () => {
	it("marks rumor names English in the news rows on nb, and fact names not", async () => {
		const doc = await hubDoc("nb")
		const links = [...doc.querySelectorAll<HTMLAnchorElement>(".news-tile-list a")]
		const rumorRows = links.filter((a) => a.getAttribute("href")?.endsWith("#rumours"))
		const factRows = links.filter((a) => a.getAttribute("href")?.endsWith("#confirmed"))
		expect(rumorRows.map((a) => [a.textContent, a.getAttribute("lang")])).toEqual([
			["Rumor test", "en"],
		])
		expect(factRows.map((a) => [a.textContent, a.hasAttribute("lang")])).toEqual([
			["Faktum test", false],
		])
		const en = await hubDoc("en")
		expect(en.querySelectorAll(".news-tile-list a[lang]")).toHaveLength(0)
	})

	it("links the seed index file for the dashboard and preloads it", async () => {
		const doc = await hubDoc("en")
		expect(JSON.parse(doc.getElementById("seed-index")?.textContent ?? "")).toEqual({
			url: seedIndexFile.url,
		})
		const preload = doc.querySelector('link[rel="preload"][as="fetch"]')
		expect(preload?.getAttribute("href")).toBe(seedIndexFile.url)
		expect(preload?.getAttribute("crossorigin")).toBe("anonymous")
	})

	it("preloads no category chunk: the dashboard needs only the index", async () => {
		const doc = await hubDoc("en")
		expect(doc.querySelectorAll('link[rel="preload"][as="fetch"]')).toHaveLength(1)
	})
})
