import { describe, expect, it } from "vitest"
import { barWidth, percentFound } from "./percent"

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

describe("barWidth", () => {
	it("draws at least 1 % and 2px once something is found, so a first find always shows", () => {
		expect(barWidth({ done: 1, total: 150 })).toBe("max(2px, 1%)")
		expect(barWidth({ done: 1, total: 1000 })).toBe("max(2px, 1%)")
	})

	it("stays empty with nothing found and follows percentFound above 1 %", () => {
		expect(barWidth({ done: 0, total: 150 })).toBe("0%")
		expect(barWidth({ done: 0, total: 0 })).toBe("0%")
		expect(barWidth({ done: 199, total: 200 })).toBe("max(2px, 99%)")
		expect(barWidth({ done: 200, total: 200 })).toBe("max(2px, 100%)")
	})
})
