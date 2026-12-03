// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"
import { type Locale, translator } from "../../i18n"
import { CategoryNav, tileColumns } from "./CategoryNav"

const categories = [
	{ id: "vehicles", label: "Vehicles", done: 40, total: 148 },
	{ id: "wildlife", label: "Wildlife", done: 5, total: 24 },
]

function renderNav(selected: string[] = [], locale: Locale = "en") {
	const onSelect = vi.fn()
	const view = render(
		<CategoryNav
			categories={categories}
			overall={{ done: 45, total: 172 }}
			selected={selected}
			onSelect={onSelect}
			allLabel="All"
			navLabel="Categories"
			t={translator(locale).t}
		/>
	)
	return { onSelect, ...view }
}

describe("CategoryNav tiles (tracker refresh spec §4.1)", () => {
	it("does not borrow the hub dashboard's tile class", () => {
		const { container } = renderNav()
		const buttons = container.querySelectorAll("button[aria-pressed]")
		expect(buttons.length).toBeGreaterThan(0)
		for (const button of buttons) expect(button).not.toHaveClass("tile")
	})

	it("names each tile with its count in words and hides the digits and the bar", () => {
		renderNav()
		expect(screen.getByRole("button", { name: "All, 45 of 172" })).toHaveAttribute(
			"aria-pressed",
			"true"
		)
		const vehicles = screen.getByRole("button", { name: "Vehicles, 40 of 148" })
		expect(vehicles).toHaveAttribute("aria-pressed", "false")
		expect(vehicles.querySelector(".tile-count")).toHaveAttribute("aria-hidden", "true")
		expect(vehicles.querySelector(".tile-count")).toHaveTextContent("40/148")
		expect(vehicles.querySelector(".tile-bar")).toHaveAttribute("aria-hidden", "true")
		expect(vehicles.querySelector(".bar-fill")).toHaveStyle({ width: "27%" })
		expect(vehicles.querySelector('[role="progressbar"]')).toBeNull()
	})

	it("rounds a tile's bar down, so 199 of 200 is not full", () => {
		render(
			<CategoryNav
				categories={[{ id: "wildlife", label: "Wildlife", done: 199, total: 200 }]}
				overall={{ done: 199, total: 200 }}
				selected={[]}
				onSelect={vi.fn()}
				allLabel="All"
				navLabel="Categories"
				t={translator("en").t}
			/>
		)
		const wildlife = screen.getByRole("button", { name: "Wildlife, 199 of 200" })
		expect(wildlife.querySelector(".bar-fill")).toHaveStyle({ width: "99%" })
	})

	it("draws a tile's first find in a big category as a 1 % sliver", () => {
		render(
			<CategoryNav
				categories={[{ id: "wildlife", label: "Wildlife", done: 1, total: 150 }]}
				overall={{ done: 1, total: 150 }}
				selected={[]}
				onSelect={vi.fn()}
				allLabel="All"
				navLabel="Categories"
				t={translator("en").t}
			/>
		)
		const wildlife = screen.getByRole("button", { name: "Wildlife, 1 of 150" })
		expect(wildlife.querySelector(".bar-fill")).toHaveStyle({
			width: "1%",
			minWidth: "min(2px, 100%)",
		})
	})

	it("says the count in the page language", () => {
		renderNav([], "nb")
		expect(screen.getByRole("button", { name: "All, 45 av 172" })).toBeInTheDocument()
	})

	it("keeps multi-select: a second category adds, a pressed one leaves, All clears", () => {
		const { onSelect } = renderNav(["vehicles"])
		fireEvent.click(screen.getByRole("button", { name: /^Wildlife,/ }))
		expect(onSelect).toHaveBeenLastCalledWith(["vehicles", "wildlife"])
		fireEvent.click(screen.getByRole("button", { name: /^Vehicles,/ }))
		expect(onSelect).toHaveBeenLastCalledWith([])
		fireEvent.click(screen.getByRole("button", { name: /^All,/ }))
		expect(onSelect).toHaveBeenLastCalledWith([])
	})

	it("holds only the filter tiles, no Sources link, and has no axe violations", async () => {
		const { container } = renderNav()
		expect(screen.queryByRole("link")).toBeNull()
		expect(container.querySelectorAll("li")).toHaveLength(categories.length + 1)
		expect(await axe(container)).toHaveNoViolations()
	})
})

describe("tileColumns (category model spec §7)", () => {
	it("never leaves a category tile alone in a row from 768 px", () => {
		for (let count = 2; count <= 12; count++) {
			const columns = tileColumns(count)
			expect(count % columns, `${count} categories in ${columns} columns`).not.toBe(1)
			expect(columns).toBeLessThanOrEqual(5)
		}
	})

	it("keeps five in one row and splits six into two rows of three", () => {
		expect(tileColumns(5)).toBe(5)
		expect(tileColumns(6)).toBe(3)
		expect(tileColumns(11)).toBe(4)
	})
})
