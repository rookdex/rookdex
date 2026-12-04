// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { axe } from "vitest-axe"
import { type Locale, translator } from "../../i18n"
import { CategoryNav } from "./CategoryNav"

const categories = [
	{ id: "vehicles", label: "Vehicles", done: 40, total: 148 },
	{ id: "wildlife", label: "Wildlife", done: 5, total: 24 },
]

function renderNav(selected: string[] = [], locale: Locale = "en", several = false) {
	const onPick = vi.fn()
	const onAll = vi.fn()
	const onSeveral = vi.fn()
	const view = render(
		<CategoryNav
			categories={categories}
			overall={{ done: 45, total: 172 }}
			selected={selected}
			several={several}
			onPick={onPick}
			onAll={onAll}
			onSeveral={onSeveral}
			allLabel="All"
			navLabel="Categories"
			t={translator(locale).t}
		/>
	)
	return { onPick, onAll, onSeveral, ...view }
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
		expect(vehicles.querySelector(".tile-done")).toHaveAttribute("data-total", "148")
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
				several={false}
				onPick={vi.fn()}
				onAll={vi.fn()}
				onSeveral={vi.fn()}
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
				several={false}
				onPick={vi.fn()}
				onAll={vi.fn()}
				onSeveral={vi.fn()}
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

	it("hands a tile tap to onPick and the All tile to onAll", () => {
		const { onPick, onAll } = renderNav(["vehicles"])
		fireEvent.click(screen.getByRole("button", { name: /^Wildlife,/ }))
		expect(onPick).toHaveBeenLastCalledWith("wildlife")
		fireEvent.click(screen.getByRole("button", { name: /^All,/ }))
		expect(onAll).toHaveBeenCalledOnce()
	})

	it("has a Select several button that hands its tap to onSeveral", () => {
		const { onSeveral } = renderNav()
		const mode = screen.getByRole("button", { name: "Select several" })
		expect(mode).toHaveAttribute("aria-pressed", "false")
		fireEvent.click(mode)
		expect(onSeveral).toHaveBeenCalledOnce()
	})

	it("keeps the button's name while the mode is on, and shows a hidden ✓ only then", () => {
		renderNav([], "en", true)
		const mode = screen.getByRole("button", { name: "Select several" })
		expect(mode).toHaveAttribute("aria-pressed", "true")
		expect(mode.querySelector(".tile-check")?.textContent).toBe("✓")
	})

	it("leaves the mode button's ✓ slot empty while the mode is off", () => {
		renderNav()
		const mode = screen.getByRole("button", { name: "Select several" })
		expect(mode.querySelector(".tile-check")?.textContent).toBe("")
	})

	it("shows a hidden ✓ on every pressed tile, All included, and keeps its slot when unpressed", () => {
		const { container } = renderNav()
		const all = screen.getByRole("button", { name: /^All,/ })
		const vehicles = screen.getByRole("button", { name: /^Vehicles,/ })
		expect(all.querySelector(".tile-check")?.textContent).toBe("✓")
		expect(vehicles.querySelector(".tile-check")?.textContent).toBe("")
		expect(container.querySelectorAll(".tiles .tile-check[aria-hidden='true']")).toHaveLength(3)
	})

	it("says Select several in Norwegian on nb", () => {
		renderNav([], "nb")
		expect(screen.getByRole("button", { name: "Velg flere" })).toBeInTheDocument()
	})

	it("holds only the filter tiles, no Sources link, and has no axe violations", async () => {
		const { container } = renderNav()
		expect(screen.queryByRole("link")).toBeNull()
		expect(container.querySelectorAll("li")).toHaveLength(categories.length + 1)
		expect(await axe(container)).toHaveNoViolations()
	})
})
