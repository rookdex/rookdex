// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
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
			setChips={new Map()}
			sets={[]}
			onToggleSet={vi.fn()}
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

describe("type rows (filters spec §3)", () => {
	const typedCard = (n: number, set: string): TrackItem => ({ ...card(n), set })
	const props = (items: TrackItem[], sets: string[], limit = 50) => ({
		items,
		records: {},
		disabled: false,
		categoryLabel: (id: string) => id,
		groupLabel: (id: string) => id,
		categoryCounts: {},
		groupCounts: {},
		groupMeta: new Map([
			["collections/collectible-cards", { sets: [{ id: "flamingos" }, { id: "gators" }] }],
		]),
		setCounts: { "collections/collectible-cards/gators": { done: 0, total: 1 } },
		query: "",
		setLabel: (id: string) => id,
		onToggle: vi.fn(),
		order: ["collections"],
		chips: new Map<string, string[]>(),
		groups: [] as string[],
		onToggleGroup: vi.fn(),
		setChips: new Map([
			[
				"collections/collectible-cards",
				{ category: "collections", group: "collectible-cards", sets: ["flamingos", "gators"] },
			],
		]),
		sets,
		onToggleSet: vi.fn(),
		dexHref: "/en/dex/",
		limit,
		t,
	})
	const typedList = (items: TrackItem[], sets: string[], limit = 50) =>
		render(<ItemList {...props(items, sets, limit)} />)

	it("puts a Types row after the category's chips, outside the groups", () => {
		const { container } = typedList([typedCard(1, "flamingos"), typedCard(2, "gators")], [])
		const row = screen.getByRole("group", { name: "Types: collectible-cards" })
		expect(row.closest(".item-groups")).toBeNull()
		expect(row.classList.contains("group-chips")).toBe(true)
		expect(screen.getByRole("button", { name: "gators, 0 of 1" })).toBeInTheDocument()
		expect(container.querySelector(".item-category")?.contains(row)).toBe(true)
	})

	it("keeps the title and the row when no card is left, past the fill cut too (R17)", () => {
		typedList([], ["collections/collectible-cards/gators"], 0)
		expect(screen.getByRole("heading", { name: "collections" })).toBeInTheDocument()
		expect(screen.getByRole("group", { name: "Types: collectible-cards" })).toBeInTheDocument()
	})

	it("opens a closed set when its type is pressed", () => {
		const items = [typedCard(1, "flamingos"), typedCard(2, "gators")]
		const { rerender } = render(<ItemList {...props(items, [])} />)
		const gators = document.getElementById(
			"set-collections/collectible-cards/gators"
		) as HTMLDetailsElement
		gators.open = false
		fireEvent(gators, new Event("toggle"))
		rerender(<ItemList {...props(items, [])} />)
		expect(gators.open).toBe(false)
		rerender(<ItemList {...props(items, ["collections/collectible-cards/gators"])} />)
		expect(gators.open).toBe(true)
	})
})
