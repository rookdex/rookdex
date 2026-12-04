import { describe, expect, it } from "vitest"
import { openingView, parseSavedView } from "./savedView"
import { namesSeveral, parseShow } from "./tracker"

describe("saved tracker view", () => {
	const saved = {
		params: "show=wildlife&group=wildlife%2Fbirds",
		query: "peli",
		scroll: 640,
		several: false,
	}
	const bare = { search: "", hash: "" }

	it("parseSavedView keeps a well-formed view and rejects anything else", () => {
		expect(parseSavedView(JSON.stringify(saved))).toEqual(saved)
		expect(parseSavedView(null)).toBeNull()
		expect(parseSavedView("show=wildlife")).toBeNull()
		expect(parseSavedView("[]")).toBeNull()
		expect(parseSavedView(JSON.stringify({ ...saved, query: 3 }))).toBeNull()
		expect(parseSavedView(JSON.stringify({ ...saved, params: null }))).toBeNull()
		expect(parseSavedView(JSON.stringify({ ...saved, scroll: "9" }))).toBeNull()
	})

	it("parseSavedView caps the query like the field does and keeps the scroll sane", () => {
		const long = parseSavedView(JSON.stringify({ ...saved, query: "a".repeat(150) }))
		expect(long?.query).toHaveLength(100)
		expect(parseSavedView(JSON.stringify({ ...saved, scroll: -20 }))?.scroll).toBe(0)
		expect(parseSavedView(JSON.stringify({ ...saved, scroll: 12.6 }))?.scroll).toBe(13)
		expect(parseSavedView('{"params":"","query":"","scroll":1e999}')).toBeNull()
	})

	it("openingView restores the whole saved view on a bare tracker URL", () => {
		expect(openingView(bare, saved)).toEqual({
			search: saved.params,
			query: "peli",
			scroll: 640,
			several: false,
			cards: null,
			closed: [],
		})
		expect(openingView({ search: "?phase=after", hash: "" }, saved).query).toBe("peli")
		expect(openingView(bare, null)).toEqual({
			search: "",
			query: "",
			scroll: null,
			several: false,
			cards: null,
			closed: [],
		})
	})

	it("openingView keeps the search and scroll when the URL names the saved filters (reload, Back)", () => {
		const url = { search: "?show=wildlife&group=wildlife%2Fbirds", hash: "" }
		expect(openingView(url, saved)).toEqual({
			search: url.search,
			query: "peli",
			scroll: 640,
			several: false,
			cards: null,
			closed: [],
		})
	})

	it("openingView starts fresh when a link names other filters or an item", () => {
		const other = { search: "?show=vehicles", hash: "" }
		expect(openingView(other, saved)).toEqual({
			search: other.search,
			query: "",
			scroll: null,
			several: false,
			cards: null,
			closed: [],
		})
		const item = { search: "", hash: "#item-wildlife/pelican" }
		expect(openingView(item, saved)).toEqual({
			search: "",
			query: "",
			scroll: null,
			several: false,
			cards: null,
			closed: [],
		})
	})

	it("parseSavedView keeps the cards on the page as a whole number, and reads a view without them", () => {
		expect(parseSavedView(JSON.stringify({ ...saved, cards: 96 }))?.cards).toBe(96)
		expect(parseSavedView(JSON.stringify({ ...saved, cards: 95.6 }))?.cards).toBe(96)
		expect(parseSavedView(JSON.stringify({ ...saved, cards: -3 }))?.cards).toBe(0)
		expect(parseSavedView(JSON.stringify({ ...saved, cards: "96" }))).not.toHaveProperty("cards")
		expect(parseSavedView(JSON.stringify(saved))).not.toHaveProperty("cards")
	})

	it("openingView brings the card count back with the saved scroll, never with a fresh link", () => {
		const withCards = { ...saved, cards: 144 }
		expect(openingView(bare, withCards).cards).toBe(144)
		expect(openingView({ search: "?show=vehicles", hash: "" }, withCards).cards).toBeNull()
		expect(openingView({ search: "", hash: "#item-wildlife/pelican" }, withCards).cards).toBeNull()
	})

	it("parseSavedView keeps well-formed fold keys only, and leaves the field out when none are left", () => {
		const closed = ["vehicles/cars", "collections/collectible-cards/gators"]
		expect(parseSavedView(JSON.stringify({ ...saved, closed }))?.closed).toEqual(closed)
		const mixed = [...closed, 3, "cars", "a/b/c/d", "<b>/x", null]
		expect(parseSavedView(JSON.stringify({ ...saved, closed: mixed }))?.closed).toEqual(closed)
		expect(parseSavedView(JSON.stringify({ ...saved, closed: ["x"] }))).not.toHaveProperty("closed")
		expect(
			parseSavedView(JSON.stringify({ ...saved, closed: "vehicles/cars" }))
		).not.toHaveProperty("closed")
		const many = Array.from({ length: 600 }, (_, n) => `vehicles/g-${n}`)
		expect(parseSavedView(JSON.stringify({ ...saved, closed: many }))?.closed).toHaveLength(500)
	})

	it("openingView brings the folds back with the saved scroll, never with a fresh link", () => {
		const withFolds = { ...saved, closed: ["wildlife/birds"] }
		expect(openingView(bare, withFolds).closed).toEqual(["wildlife/birds"])
		expect(openingView({ search: "?show=vehicles", hash: "" }, withFolds).closed).toEqual([])
		expect(openingView({ search: "", hash: "#item-wildlife/pelican" }, withFolds).closed).toEqual(
			[]
		)
	})

	it("parseSavedView reads several as true only when it is true", () => {
		const base = { params: "show=vehicles", query: "", scroll: 0 }
		expect(parseSavedView(JSON.stringify(base))?.several).toBe(false)
		expect(parseSavedView(JSON.stringify({ ...base, several: "yes" }))?.several).toBe(false)
		expect(parseSavedView(JSON.stringify({ ...base, several: true }))?.several).toBe(true)
	})

	it("openingView brings the saved mode back with the saved view, never with a fresh link", () => {
		const saved = { params: "show=vehicles", query: "x", scroll: 10, several: true }
		expect(openingView({ search: "", hash: "" }, saved).several).toBe(true)
		expect(openingView({ search: "?show=vehicles", hash: "" }, saved).several).toBe(true)
		expect(openingView({ search: "?show=weapons", hash: "" }, saved).several).toBe(false)
		expect(openingView({ search: "", hash: "" }, null).several).toBe(false)
	})

	it("openingView treats ?set= as naming a view and compares it too", () => {
		const saved = {
			params: "show=vehicles&group=vehicles%2Fcars&set=vehicles%2Fcars%2Fcoupes",
			query: "x",
			scroll: 10,
			several: false,
		}
		const same = "?show=vehicles&group=vehicles/cars&set=vehicles/cars/coupes"
		expect(openingView({ search: same, hash: "" }, saved).query).toBe("x")
		const other = "?show=vehicles&group=vehicles/cars&set=vehicles/cars/muscle"
		expect(openingView({ search: other, hash: "" }, saved).query).toBe("")
		expect(openingView({ search: "?set=vehicles/cars/coupes", hash: "" }, saved).query).toBe("")
	})

	it("a saved view that names two tiles opens in Select several even if saved off", () => {
		const view = openingView(
			{ search: "", hash: "" },
			{ params: "show=vehicles,weapons", query: "", scroll: 0, several: false }
		)
		const selected = parseShow(view.search, ["vehicles", "weapons"])
		expect(view.several || namesSeveral(selected, [], [])).toBe(true)
	})
})
