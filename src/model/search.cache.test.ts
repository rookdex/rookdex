import { beforeEach, describe, expect, it, vi } from "vitest"
import { normalize } from "./normalize"
import type { SeedItem } from "./schema"
import { searchText, searchView } from "./search"

// The real normalize, counted, so the test sees how often search folds text.
vi.mock("./normalize", async (importOriginal) => {
	const real = await importOriginal<typeof import("./normalize")>()
	return { normalize: vi.fn(real.normalize) }
})

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const item = (id: string, group: string, name: string): SeedItem => ({
	id,
	category: "vehicles",
	group,
	name,
	status: "confirmed",
	sources: [src],
})
// New objects per test, so no test finds the text another one cached.
const fresh = () => [
	item("vehicles/albany-primo", "cars", "Albany Primo"),
	item("vehicles/ubermacht-sentinel", "cars", "Übermacht Sentinel"),
	item("vehicles/speedophile", "boats", "Speedophile Seashark"),
]
const terms = { cars: ["car", "bil"], boats: ["boat", "båt"] }
const itemTerms = { "vehicles/albany-primo": ["taxi"] }

describe("searchText", () => {
	beforeEach(() => {
		vi.mocked(normalize).mockClear()
	})

	it("normalizes each item once, then only the query on each keystroke", () => {
		const items = fresh()
		const search = (query: string) =>
			searchView({ items, selected: [], groups: [], query, hidden: new Set(), terms, itemTerms })
		const typed = ["b", "bi", "bil", "bil s", "bil se"]
		const shown = typed.map((query) => search(query).visible.map((i) => i.id))
		expect(shown.at(-1)).toEqual(["vehicles/ubermacht-sentinel"])
		// One call per item for its text, one per keystroke for the query.
		expect(vi.mocked(normalize)).toHaveBeenCalledTimes(items.length + typed.length)
	})

	it("is the item's search fields, normalized and joined", () => {
		const items = fresh()
		expect(searchText(items[1], terms, itemTerms)).toBe("ubermacht sentinel car bil")
		expect(searchText(items[0], terms, itemTerms)).toBe("albany primo car bil taxi")
	})

	it("works the text out again for other terms or a new item object", () => {
		const [, , boat] = fresh()
		const sea = { boats: ["sjø"] }
		searchText(boat, terms, itemTerms)
		searchText(boat, terms, itemTerms)
		searchText(boat, sea, itemTerms)
		searchText({ ...boat }, terms, itemTerms)
		expect(vi.mocked(normalize)).toHaveBeenCalledTimes(3)
		expect(searchText(boat, sea, itemTerms)).toBe("speedophile seashark sjø")
	})
})
