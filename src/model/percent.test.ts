import { describe, expect, it } from "vitest"
import { barFill, percentFound } from "./percent"

describe("percentFound", () => {
	it("rounds down, so a bar is never full before the last find", () => {
		expect(percentFound({ done: 199, total: 200 })).toBe(99)
		expect(percentFound({ done: 2, total: 3 })).toBe(66)
	})

	it("multiplies before dividing, so 29 of 100 is 29, not 28", () => {
		expect(percentFound({ done: 29, total: 100 })).toBe(29)
	})

	it("reads 100 only when everything is found, and 0 for an empty total", () => {
		expect(percentFound({ done: 200, total: 200 })).toBe(100)
		expect(percentFound({ done: 0, total: 0 })).toBe(0)
	})
})

describe("barFill", () => {
	const floor = "min(2px, 100%)"

	it("draws at least 1 % and 2px once something is found, so a first find always shows", () => {
		expect(barFill({ done: 1, total: 150 })).toEqual({ width: "1%", minWidth: floor })
		expect(barFill({ done: 1, total: 1000 })).toEqual({ width: "1%", minWidth: floor })
	})

	it("stays empty with nothing found and follows percentFound above 1 %", () => {
		expect(barFill({ done: 0, total: 150 })).toEqual({ width: "0%" })
		expect(barFill({ done: 0, total: 0 })).toEqual({ width: "0%" })
		expect(barFill({ done: 199, total: 200 })).toEqual({ width: "99%", minWidth: floor })
		expect(barFill({ done: 200, total: 200 })).toEqual({ width: "100%", minWidth: floor })
	})
})
