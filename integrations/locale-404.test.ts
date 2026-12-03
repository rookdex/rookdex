import { describe, expect, it } from "vitest"
import { notFoundMoves } from "./locale-404.mjs"

describe("notFoundMoves", () => {
	it("moves each locale 404 page to the 404.html Cloudflare looks for", () => {
		expect(
			notFoundMoves(["404.html", "nb/404/index.html", "nb/index.html", "en/news/index.html"])
		).toEqual([["nb/404/index.html", "nb/404.html"]])
	})

	it("leaves a page that only ends in 404 or sits deeper alone", () => {
		expect(notFoundMoves(["nb/guides/404/index.html", "nb/x404/index.html"])).toEqual([])
	})
})
