import { describe, expect, it } from "vitest"
import { isLocale, locales, seedGroupLine, seedPlace, translator } from "./index"

describe("locales", () => {
	it("lists en and nb, en first", () => {
		expect([...locales]).toEqual(["en", "nb"])
	})

	it("isLocale guards unknown prefixes", () => {
		expect(isLocale("nb")).toBe(true)
		expect(isLocale("xx")).toBe(false)
		expect(isLocale(undefined)).toBe(false)
	})
})

describe("seedPlace and seedGroupLine (category model spec §2)", () => {
	const { t } = translator("nb")

	it("names a category and group, or the category alone when its group shares its name", () => {
		expect(seedPlace(t, "animals", "birds")).toBe("Dyr · Fugler")
		expect(seedPlace(t, "equipment", "equipment")).toBe("Utstyr")
	})

	it("lists the groups, and nothing for a lone group named like its category", () => {
		expect(seedGroupLine(t, "animals", ["birds", "mammals"])).toBe("Fugler · Pattedyr")
		expect(seedGroupLine(t, "equipment", ["equipment"])).toBe("")
		expect(seedGroupLine(t, "collections", ["exploration"])).toBe("Utforsking")
	})
})
