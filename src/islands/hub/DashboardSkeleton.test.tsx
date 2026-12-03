// @vitest-environment jsdom
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { translator } from "../../i18n"
import type { CategoryRow } from "../../model/dashboard"
import { CategoryBars } from "./CategoryBars"
import { DashboardSkeleton } from "./DashboardSkeleton"

const { t } = translator("nb")
const rows: CategoryRow[] = [
	{ id: "vehicles", done: 3, total: 8, groups: ["bikes", "cars"] },
	{ id: "animals", done: 0, total: 23, groups: ["reptiles-amphibians", "birds"] },
]
const lines = (root: ParentNode) =>
	[...root.querySelectorAll(".cat-bars .ledger-row")].map((row) => [
		row.querySelector(".ledger-name")?.textContent,
		row.querySelector(".ledger-groups")?.textContent,
	])

describe("DashboardSkeleton category rows", () => {
	it("holds each row's name and group names, so the rows wrap as the loaded ones do", () => {
		const skeleton = render(<DashboardSkeleton categories={rows} t={t} />).container
		const loaded = render(
			<CategoryBars rows={rows} phase="after" trackerHref="/nb/tracker/" dexHref="/nb/dex/" t={t} />
		).container
		expect(lines(skeleton)).toEqual(lines(loaded))
		expect(lines(skeleton)[0][1]).toMatch(/ · /)
	})

	it("keeps the held text out of the accessibility tree", () => {
		const { container } = render(<DashboardSkeleton categories={rows} t={t} />)
		expect(container.querySelector(".cat-bars")).toHaveAttribute("aria-hidden", "true")
	})
})
