import { describe, expect, it } from "vitest"
import LocaleNotFound, { getStaticPaths } from "../pages/[locale]/404.astro"
import NotFound from "../pages/404.astro"
import { renderDoc } from "./render"

describe("404 page", () => {
	it("has a Norwegian twin for unknown /nb/ addresses, and only for nb", async () => {
		expect(getStaticPaths().map((path) => path.params.locale)).toEqual(["nb"])
		const doc = await renderDoc(LocaleNotFound, { params: { locale: "nb" } })
		expect(doc.documentElement.lang).toBe("nb")
		expect(doc.title).toBe("Siden finnes ikke · Rookdex")
		expect(doc.querySelector("h1")?.textContent).toBe("Siden finnes ikke")
		expect(doc.querySelector('link[rel="canonical"]')).toBeNull()
		expect(
			[...doc.querySelectorAll("main a[hreflang]")].map((a) => a.getAttribute("hreflang"))
		).toEqual(["en", "nb"])
	})

	it("keeps its English title with the site name", async () => {
		const doc = await renderDoc(NotFound)
		expect(doc.title).toBe("Page not found · Rookdex")
		expect(doc.querySelector("h1")?.textContent).toBe("Page not found")
	})

	it("claims no address of its own but keeps its language links", async () => {
		const doc = await renderDoc(NotFound)
		expect(doc.querySelector('link[rel="canonical"]')).toBeNull()
		expect(doc.querySelector('link[rel="alternate"][hreflang]')).toBeNull()
		expect(doc.querySelector('meta[property="og:url"]')).toBeNull()
		expect(doc.querySelector('script[type="application/ld+json"]')).toBeNull()
		expect(
			[...doc.querySelectorAll("main a[hreflang]")].map((a) => a.getAttribute("hreflang"))
		).toEqual(["en", "nb"])
		for (const link of doc.querySelectorAll("main a[hreflang]")) {
			expect(link.classList.contains("go-link")).toBe(true)
		}
	})
})
