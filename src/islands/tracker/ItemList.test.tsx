// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { translator } from "../../i18n"
import type { TrackItem } from "../../model/trackItems"
import { cardsSpanned, cardsThrough, ItemList, listCards } from "./ItemList"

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
function list(limit: number, extra: TrackItem[] = [], closed: ReadonlySet<string> = new Set()) {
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
			closed={closed}
			onFold={vi.fn()}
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

/** A list with no chips and no cut, for checking the order cards render in. */
function listProps(
	items: TrackItem[],
	order: string[],
	groupMeta: Map<string, { sets: { id: string }[] }>,
	closed: ReadonlySet<string> = new Set()
) {
	return {
		items,
		records: {},
		disabled: false,
		categoryLabel: (id: string) => id,
		groupLabel: (id: string) => id,
		categoryCounts: {},
		groupCounts: {},
		groupMeta,
		setCounts: {},
		closed,
		onFold: vi.fn(),
		setLabel: (id: string) => id,
		onToggle: vi.fn(),
		order,
		chips: new Map<string, string[]>(),
		groups: [],
		onToggleGroup: vi.fn(),
		setChips: new Map(),
		sets: [],
		onToggleSet: vi.fn(),
		dexHref: "/en/dex/",
		limit: Number.POSITIVE_INFINITY,
		t,
	}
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

describe("listCards and cardsThrough (tracker scale)", () => {
	const typed = (n: number, set?: string): TrackItem => ({ ...card(n), set })
	const meta = new Map([
		["collections/collectible-cards", { sets: [{ id: "flamingos" }, { id: "gators" }] }],
	])
	// Out of list order on purpose: a gator, a loose card, a flamingo, a retired card, then a bird.
	const items = [
		typed(1, "gators"),
		typed(2),
		typed(3, "flamingos"),
		{ ...card(4), retired: true },
		bird,
	]
	const flat = (order: string[]) =>
		listCards(items, order, meta).flatMap(({ groups }) =>
			groups.flatMap(({ sections }) => sections.flatMap((s) => s.items.map((i) => i.id)))
		)

	it("puts the cards in the list's order: categories by `order`, loose cards first, then each set", () => {
		expect(flat(["animals", "collections"])).toEqual([
			"wildlife/pelican",
			"collections/card-2",
			"collections/card-3",
			"collections/card-1",
		])
	})

	it("matches the order the list renders", () => {
		render(<ItemList {...listProps(items, ["animals", "collections"], meta)} />)
		const rendered = screen.getAllByRole("checkbox").map((box) => box.id.slice("item-".length))
		expect(rendered).toEqual(flat(["animals", "collections"]))
	})

	it("counts the cards up to and including a card, or 0 for one the list does not show", () => {
		const cards = listCards(items, ["animals", "collections"], meta)
		expect(cardsThrough(cards, "wildlife/pelican")).toBe(1)
		expect(cardsThrough(cards, "collections/card-1")).toBe(4)
		expect(cardsThrough(cards, "collections/card-4")).toBe(0)
		expect(cardsThrough(listCards(items, ["collections"], meta), "wildlife/pelican")).toBe(0)
	})

	it("skips a closed group's cards, but counts through the closed group that holds the card", () => {
		const cards = listCards(items, ["animals", "collections"], meta)
		expect(cardsThrough(cards, "collections/card-1", new Set(["animals/birds"]))).toBe(3)
		// A jump opens the group it lands in, so that group's cards count.
		expect(cardsThrough(cards, "wildlife/pelican", new Set(["animals/birds"]))).toBe(1)
		const cardsClosed = new Set(["collections/collectible-cards"])
		expect(cardsThrough(cards, "collections/card-1", cardsClosed)).toBe(4)
	})
})

describe("cardsSpanned (a saved view with closed groups)", () => {
	const heron: TrackItem = { ...card(9), id: "collections/heron", name: "Heron", group: "zz" }
	const cards = listCards(
		[card(1), card(2), card(3), heron, bird],
		["collections", "animals"],
		new Map()
	)

	it("is the plain cut when nothing is closed", () => {
		expect(cardsSpanned(cards, 2, new Set())).toBe(2)
		expect(cardsSpanned(cards, 50, new Set())).toBe(5)
	})

	it("adds a closed group's cards before the cut, and stops at the cut", () => {
		const closed = new Set(["collections/collectible-cards"])
		// The three closed cards, then the heron and the pelican.
		expect(cardsSpanned(cards, 2, closed)).toBe(5)
		expect(cardsSpanned(cards, 1, closed)).toBe(4)
		// The heron's group closed: the cut after card 2 comes first, so it adds nothing.
		expect(cardsSpanned(cards, 2, new Set(["collections/zz"]))).toBe(2)
	})
})

describe("folding a group (filters spec §3)", () => {
	const fold = () =>
		document.getElementById("group-collections/collectible-cards")?.closest("details") ?? null

	it("folds each group like a set: the h3 in the summary with its count, a bar and a chevron", () => {
		render(
			<ItemList
				{...listProps([card(1), card(2)], ["collections"], new Map())}
				groupCounts={{ "collections/collectible-cards": { done: 1, total: 2 } }}
			/>
		)
		const details = fold() as HTMLDetailsElement
		expect(details.open).toBe(true)
		expect(details.closest("section")?.getAttribute("aria-labelledby")).toBe(
			"group-collections/collectible-cards"
		)
		const summary = details.querySelector(":scope > summary") as HTMLElement
		expect(summary.querySelector(":scope > h3")?.textContent).toBe("collectible-cards")
		expect(screen.getByRole("heading", { level: 3, name: "collectible-cards" })).toBeTruthy()
		expect(summary.querySelector(".group-count")?.textContent).toBe("1 of 2")
		expect(summary.querySelector(".set-bar")?.getAttribute("aria-hidden")).toBe("true")
		expect((summary.querySelector(".set-fill") as HTMLElement).style.width).toBe("50%")
		expect(summary.querySelector(":scope > svg")).not.toBeNull()
	})

	it("reports a group's own toggle under its groupKey", () => {
		const onFold = vi.fn()
		render(<ItemList {...listProps([card(1)], ["collections"], new Map())} onFold={onFold} />)
		const details = fold() as HTMLDetailsElement
		details.open = false
		fireEvent(details, new Event("toggle"))
		expect(onFold).toHaveBeenCalledWith("collections/collectible-cards", false)
	})

	it("renders a closed group's head and no cards, so the next group still fills", () => {
		list(2, [bird], new Set(["collections/collectible-cards"]))
		expect(fold()?.open).toBe(false)
		expect(fold()?.querySelectorAll(".item-check")).toHaveLength(0)
		expect(screen.getAllByRole("checkbox").map((box) => box.id)).toEqual(["item-wildlife/pelican"])
	})

	it("shows a closed group's head at an exact cut, and holds it back after a cut", () => {
		const heron: TrackItem = { ...card(9), id: "collections/heron", name: "Heron", group: "zz" }
		const closed = new Set(["collections/zz"])
		// Three cards fit exactly, so nothing before the closed group was cut.
		const { unmount } = list(3, [heron], closed)
		expect(screen.getByRole("heading", { level: 3, name: "zz" })).toBeTruthy()
		unmount()
		// Two fit: the third card is cut, so the closed group after it waits, heading and all.
		list(2, [heron], closed)
		expect(screen.queryByRole("heading", { level: 3, name: "zz" })).toBeNull()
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
		closed: new Set<string>() as ReadonlySet<string>,
		onFold: vi.fn(),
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
		// Its own class, one level down from the group chips, inside the ruled-off type block.
		expect(row.classList.contains("type-chips")).toBe(true)
		expect(row.classList.contains("group-chips")).toBe(false)
		expect(row.parentElement?.classList.contains("type-rows")).toBe(true)
		expect(screen.getByRole("button", { name: "gators, 0 of 1" })).toBeInTheDocument()
		expect(container.querySelector(".item-category")?.contains(row)).toBe(true)
	})

	it("keeps the title and the row when no card is left, past the fill cut too (R17)", () => {
		typedList([], ["collections/collectible-cards/gators"], 0)
		expect(screen.getByRole("heading", { name: "collections" })).toBeInTheDocument()
		expect(screen.getByRole("group", { name: "Types: collectible-cards" })).toBeInTheDocument()
	})

	// Which sets are closed lives in the tracker (useFolds); its tests cover a pressed type.
	it("renders a set closed when the tracker says so", () => {
		const items = [typedCard(1, "flamingos"), typedCard(2, "gators")]
		const closed = new Set(["collections/collectible-cards/gators"])
		render(<ItemList {...props(items, [])} closed={closed} />)
		const set = (id: string) =>
			document.getElementById(`set-collections/collectible-cards/${id}`) as HTMLDetailsElement
		expect(set("gators").open).toBe(false)
		expect(set("flamingos").open).toBe(true)
	})
})
