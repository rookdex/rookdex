import { describe, expect, it } from "vitest"
import { tileColumns } from "./tileColumns"

describe("tileColumns (category model spec §7)", () => {
	it("never leaves a category tile alone in a row from 768 px", () => {
		for (let count = 2; count <= 12; count++) {
			const columns = tileColumns(count)
			expect(count % columns, `${count} categories in ${columns} columns`).not.toBe(1)
			expect(columns).toBeLessThanOrEqual(5)
		}
	})

	it("keeps to a smaller max and falls back to the max when no count avoids a lone tile", () => {
		expect(tileColumns(7, 4)).toBe(4)
		expect(tileColumns(7, 6)).toBe(4)
		expect(tileColumns(6, 6)).toBe(6)
		expect(tileColumns(11, 6)).toBe(6)
		expect(tileColumns(7, 3)).toBe(3)
	})

	it("keeps five in one row and splits six into two rows of three", () => {
		expect(tileColumns(5)).toBe(5)
		expect(tileColumns(6)).toBe(3)
		expect(tileColumns(11)).toBe(4)
	})
})
