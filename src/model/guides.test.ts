import { describe, expect, it } from "vitest"
import { guideCards, guideSchema, guideSlugs, resolveGuide, splitGuideId } from "./guides"

const entries = [{ id: "en/before-you-start" }, { id: "nb/before-you-start" }, { id: "en/regions" }]

describe("splitGuideId", () => {
	it("splits locale and slug", () => {
		expect(splitGuideId("nb/before-you-start")).toEqual({ locale: "nb", slug: "before-you-start" })
	})
})

describe("guideSlugs", () => {
	it("lists every slug once, across languages", () => {
		expect(guideSlugs(entries)).toEqual(["before-you-start", "regions"])
	})
})

describe("resolveGuide", () => {
	it("returns the entry in the requested language", () => {
		expect(resolveGuide(entries, "nb", "before-you-start")).toEqual({
			entry: { id: "nb/before-you-start" },
			fellBack: false,
		})
	})
	it("falls back to English and says so", () => {
		expect(resolveGuide(entries, "nb", "regions")).toEqual({
			entry: { id: "en/regions" },
			fellBack: true,
		})
	})
	it("is undefined when no language has the guide", () => {
		expect(resolveGuide(entries, "en", "missing")).toBeUndefined()
	})
})

describe("guideSchema (spec §9)", () => {
	const guide = { title: "T", summary: "S", updated: "2026-09-23" }

	it("accepts one page per outlet", () => {
		const result = guideSchema.safeParse({
			...guide,
			sources: ["https://www.rockstargames.com/VI", "https://www.ign.com/articles/x"],
		})
		expect(result.success).toBe(true)
	})

	it("defaults to no sources", () => {
		expect(guideSchema.parse(guide).sources).toEqual([])
	})

	it("fails a guide that cites one outlet twice, naming the outlet", () => {
		const result = guideSchema.safeParse({
			...guide,
			sources: ["https://www.ign.com/articles/a", "https://ign.com/articles/b"],
		})
		expect(result.success).toBe(false)
		expect(result.error?.issues[0]?.message).toContain("ign.com")
	})

	it("takes an optional search title of at most 65 characters", () => {
		expect(guideSchema.parse(guide).searchTitle).toBeUndefined()
		expect(guideSchema.safeParse({ ...guide, searchTitle: "x".repeat(65) }).success).toBe(true)
		expect(guideSchema.safeParse({ ...guide, searchTitle: "x".repeat(66) }).success).toBe(false)
	})

	it("takes an optional search description of at most 160 characters", () => {
		expect(guideSchema.parse(guide).searchDescription).toBeUndefined()
		expect(guideSchema.safeParse({ ...guide, searchDescription: "x".repeat(160) }).success).toBe(
			true
		)
		expect(guideSchema.safeParse({ ...guide, searchDescription: "x".repeat(161) }).success).toBe(
			false
		)
	})
})

describe("guide sources are https only (feedback spec §9)", () => {
	const base = { title: "T", summary: "S", updated: "2026-09-30" }

	it.each(["http://example.com/", "javascript:alert(1)", "data:text/html,x"])(
		"rejects %s",
		(url) => {
			expect(guideSchema.safeParse({ ...base, sources: [url] }).success).toBe(false)
		}
	)

	it("accepts https", () => {
		expect(guideSchema.safeParse({ ...base, sources: ["https://example.com/"] }).success).toBe(true)
	})
})

const cardEntry = (id: string, title: string, updated: string) => ({
	id,
	data: { title, summary: `${title}.`, updated: new Date(updated) },
})

describe("guideCards (guides-nav spec §3)", () => {
	const cardEntries = [
		cardEntry("en/b-guide", "B", "2026-11-27"),
		cardEntry("en/a-guide", "A", "2026-11-27"),
		cardEntry("en/newest", "Newest", "2026-12-01"),
		cardEntry("nb/b-guide", "B nb", "2026-11-27"),
		cardEntry("nb/a-guide", "A nb", "2026-11-27"),
	]

	it("puts the newest first, then sorts by slug, the same in both languages", () => {
		expect(guideCards(cardEntries, "en").map((c) => c.slug)).toEqual([
			"newest",
			"a-guide",
			"b-guide",
		])
		expect(guideCards(cardEntries, "nb").map((c) => c.slug)).toEqual([
			"newest",
			"a-guide",
			"b-guide",
		])
	})

	it("falls back to English on nb, flagged, with the English date", () => {
		const newest = guideCards(cardEntries, "nb")[0]
		expect(newest).toMatchObject({ title: "Newest", fellBack: true })
		expect(newest.updated.toISOString().slice(0, 10)).toBe("2026-12-01")
		expect(guideCards(cardEntries, "nb")[1]).toMatchObject({ title: "A nb", fellBack: false })
	})

	it("fails loudly on a slug with no English copy to fall back to", () => {
		expect(() => guideCards([cardEntry("nb/only-nb", "X", "2026-12-01")], "en")).toThrow("only-nb")
	})
})
