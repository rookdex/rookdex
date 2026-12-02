import { describe, expect, it } from "vitest"
import { renderDoc } from "../test/render"
import AllSources from "./AllSources.astro"

const sources = [
	{
		url: "https://www.rockstargames.com/newswire/article/1",
		title: "Grand Theft Auto VI Trailer 2",
	},
	{ url: "https://www.ign.com/articles/gta-6", title: "GTA 6 Release Date" },
]

const titles = async (locale: "en" | "nb") => {
	const doc = await renderDoc(AllSources, { props: { sources, label: "All sources", locale } })
	return [...doc.querySelectorAll(".all-sources a > span:not(.new-tab-note)")]
}

describe("All sources (News redesign spec §3)", () => {
	it("marks each English source title as English on nb", async () => {
		const spans = await titles("nb")
		expect(spans.map((span) => [span.textContent, span.getAttribute("lang")])).toEqual([
			["Grand Theft Auto VI Trailer 2", "en"],
			["GTA 6 Release Date", "en"],
		])
	})

	it("adds no lang on en, where the page is English already", async () => {
		const spans = await titles("en")
		expect(spans).toHaveLength(2)
		for (const span of spans) expect(span.hasAttribute("lang")).toBe(false)
	})
})
