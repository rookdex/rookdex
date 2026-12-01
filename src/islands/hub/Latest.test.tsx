// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { translator } from "../../i18n"
import { Latest } from "./Latest"
import type { NewsItem } from "./NewsTile"

const news: NewsItem[] = [
	{ id: "rumours/a", kind: "rumour", name: "Online in 2027", lang: "en", date: "2026-11-22" },
	{ id: "facts/b", kind: "confirmed", name: "Forhåndslasting 12. november", date: "2026-11-20" },
]

describe("Latest (phone news block)", () => {
	it("puts a row's lang on its link, so an English rumor name is marked on nb", () => {
		render(
			<Latest
				news={news}
				today="2026-11-22"
				locale="nb"
				newsHref="/nb/news/"
				t={translator("nb").t}
			/>
		)
		expect(screen.getByRole("link", { name: "Online in 2027" })).toHaveAttribute("lang", "en")
		expect(screen.getByRole("link", { name: "Forhåndslasting 12. november" })).not.toHaveAttribute(
			"lang"
		)
	})
})
