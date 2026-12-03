// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { translator } from "../../i18n"
import type { TrackItem } from "../../model/trackItems"
import { ItemList } from "./ItemList"

const { t } = translator("en")
const card = (n: number): TrackItem => ({
	id: `collections/card-${n}`,
	category: "collections",
	group: "collectible-cards",
	name: `Card ${n}`,
	status: "confirmed",
})

const bird: TrackItem = {
	id: "wildlife/pelican",
	category: "animals",
	group: "birds",
	name: "Pelican",
	status: "confirmed",
}

/** Collections with three cards, then Animals with chips and, unless given, no card left (a
 *  search hid them). */
function list(limit: number, extra: TrackItem[] = []) {
	return render(
		<ItemList
			items={[card(1), card(2), card(3), ...extra]}
			records={{}}
			disabled={false}
			categoryLabel={(id) => id}
			groupLabel={(id) => id}
			categoryCounts={{}}
			groupCounts={{}}
			groupMeta={new Map()}
			setCounts={{}}
			query=""
			setLabel={(id) => id}
			onToggle={vi.fn()}
			order={["collections", "animals"]}
			chips={new Map([["animals", ["birds", "reptiles-amphibians"]]])}
			groups={[]}
			onToggleGroup={vi.fn()}
			dexHref="/en/dex/"
			limit={limit}
			t={t}
		/>
	)
}

describe("ItemList cut at the fill limit", () => {
	it("renders the cards before the cut only", () => {
		list(2)
		expect(screen.getAllByRole("checkbox").map((box) => box.id)).toEqual([
			"item-collections/card-1",
			"item-collections/card-2",
		])
	})

	// R17: a chip press never unmounts the chip that has focus, so a category with chips and no
	// card keeps its title and chips even past the cut.
	it("keeps a category with chips and no card after the cut", () => {
		list(2)
		expect(screen.getByRole("heading", { level: 2, name: "animals" })).toBeTruthy()
		expect(screen.getByRole("button", { name: /^birds/ })).toBeTruthy()
	})

	it("keeps the chips of a category with cards after the cut, and holds back only its cards", () => {
		list(2, [bird])
		expect(screen.getByRole("heading", { level: 2, name: "animals" })).toBeTruthy()
		expect(screen.getByRole("button", { name: /^birds/ })).toBeTruthy()
		expect(document.getElementById("item-wildlife/pelican")).toBeNull()
		expect(document.querySelectorAll(".item-category:last-child .item-groups")).toHaveLength(0)
	})

	it("drops a category with cards that falls wholly after the cut, heading and all", () => {
		list(0)
		expect(screen.queryByRole("heading", { level: 2, name: "collections" })).toBeNull()
		expect(screen.getByRole("heading", { level: 2, name: "animals" })).toBeTruthy()
	})
})
