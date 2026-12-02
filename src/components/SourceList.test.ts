import { describe, expect, it } from "vitest"
import { renderDoc } from "../test/render"
import SourceList from "./SourceList.astro"

describe("SourceList", () => {
	it("shows a game screen as the in-game menu, its parts split by a hidden ›, and no link", async () => {
		const doc = await renderDoc(SourceList, {
			props: {
				locale: "en",
				sources: [{ kind: "game", screen: ["Progress", "Vehicles", "Cars"] }],
			},
		})
		expect(doc.querySelector(".game-source")?.textContent).toBe("In-game Progress menu")
		const screen = doc.querySelector(".outlet")
		expect(screen?.textContent?.replace(/\s+/g, " ").trim()).toBe("Progress › Vehicles › Cars")
		const marks = [...(screen?.querySelectorAll('span[aria-hidden="true"]') ?? [])]
		expect(marks.map((m) => m.textContent)).toEqual(["›", "›"])
		expect(doc.querySelector("a")).toBeNull()
	})

	it("keeps the ↗ with the title's last character, so it never wraps alone", async () => {
		const page = (title: string) =>
			renderDoc(SourceList, {
				props: {
					locale: "nb",
					lang: "en",
					sources: [{ url: "https://www.youtube.com/watch?v=x", title, tier: "official" }],
				},
			})
		const doc = await page("Grand Theft Auto VI Trailer 1 (YouTube)")
		const title = doc.querySelector(".source-list a > span.title[lang='en']")
		expect(title?.textContent).toBe("Grand Theft Auto VI Trailer 1 (YouTube)")
		// All but the last character may wrap; the last one ends the nowrap title span.
		expect(title?.querySelector(".head")?.textContent).toBe(
			"Grand Theft Auto VI Trailer 1 (YouTube"
		)
		expect(title?.lastChild?.textContent).toBe(")")
		// The ↗ comes right after the title span, with no text node between them to break at.
		expect(title?.nextSibling?.nodeName.toLowerCase()).toBe("svg")
		const oneWord = await page("GTABase")
		// A one-word title can still wrap inside the word when it is too long for the line.
		expect(oneWord.querySelector(".head")?.textContent).toBe("GTABas")
		expect(oneWord.querySelector(".title")?.textContent).toBe("GTABase")
	})
})
