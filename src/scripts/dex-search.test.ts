// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SETTLE_MS } from "../model/search"
import { type DexSearchWindow, wireDexSearch } from "./dex-search"

// Search text is normalized on the server (dexSearchRows), so "båt" is stored as "bat".
const HTML = `
	<div data-dex-search data-one="1 result" data-other="{count} results"
		data-no-match='No match for "{query}".' data-cleared="Search cleared">
		<div role="search">
			<div class="search-field">
				<input id="dex-search" type="search" data-dex-input />
				<button type="button" class="search-clear" data-dex-clear hidden>Clear search</button>
			</div>
			<p data-dex-count hidden aria-hidden="true"></p>
			<p role="status" data-dex-status></p>
		</div>
		<ul data-dex-tiles><li><a href="/en/dex/vehicles/">Vehicles</a></li></ul>
		<ul id="dex-results" data-dex-results hidden tabindex="-1">
			<li hidden data-search="declasse tulip car cars bil biler"><a href="#t">Declasse Tulip</a></li>
			<li hidden data-search="speedophile seashark boat boats bat bater"><a href="#s">Speedophile Seashark</a></li>
			<li hidden data-search="american alligator reptile reptiles animal animals krypdyr dyr"><a href="#a">American alligator</a></li>
		</ul>
		<div data-dex-empty hidden>
			<p data-dex-empty-text></p>
			<button type="button" data-dex-clear>Clear search</button>
		</div>
	</div>`

function setup(initial = "", innerHeight = 800) {
	document.body.innerHTML = HTML
	const pageshow: (() => void)[] = []
	const win: DexSearchWindow = {
		innerHeight,
		addEventListener: (_type, listener) => pageshow.push(listener),
	}
	const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
		document.querySelector(selector) as T
	const input = $<HTMLInputElement>("[data-dex-input]")
	input.value = initial
	wireDexSearch($("[data-dex-search]"), win)
	const results = $("[data-dex-results]")
	return {
		input,
		results,
		tiles: $("[data-dex-tiles]"),
		count: $("[data-dex-count]"),
		status: $("[data-dex-status]"),
		empty: $("[data-dex-empty]"),
		emptyText: $("[data-dex-empty-text]"),
		cross: $<HTMLButtonElement>(".search-field [data-dex-clear]"),
		emptyClear: $<HTMLButtonElement>("[data-dex-empty] [data-dex-clear]"),
		visible: () => [...results.querySelectorAll("li:not([hidden]) a")].map((a) => a.textContent),
		type(value: string) {
			input.value = value
			input.dispatchEvent(new Event("input", { bubbles: true }))
		},
		key(key: string, isComposing = false) {
			const event = new KeyboardEvent("keydown", {
				key,
				isComposing,
				bubbles: true,
				cancelable: true,
			})
			input.dispatchEvent(event)
			return event
		},
		pageshow: () => {
			for (const listener of pageshow) listener()
		},
	}
}

beforeEach(() => {
	vi.useFakeTimers()
})

afterEach(() => {
	vi.useRealTimers()
})

describe("wireDexSearch (Dex search spec §3)", () => {
	it("shows the tiles and nothing else while the box is empty", () => {
		const page = setup()
		expect(page.tiles.hidden).toBe(false)
		expect(page.results.hidden).toBe(true)
		expect(page.empty.hidden).toBe(true)
		expect(page.count.hidden).toBe(true)
		expect(page.cross.hidden).toBe(true)
	})

	it("filters the rows and hides the tiles while typing", () => {
		const page = setup()
		page.type("bil")
		expect(page.visible()).toEqual(["Declasse Tulip"])
		expect(page.tiles.hidden).toBe(true)
		expect(page.results.hidden).toBe(false)
		expect(page.count.hidden).toBe(false)
		expect(page.count.textContent).toBe("1 result")
		expect(page.cross.hidden).toBe(false)
	})

	it("uses the plural template above one", () => {
		const page = setup()
		page.type("a")
		expect(page.visible()).toHaveLength(3)
		expect(page.count.textContent).toBe("3 results")
	})

	it("finds boats with the Norwegian word", () => {
		const page = setup()
		page.type("båt")
		expect(page.visible()).toEqual(["Speedophile Seashark"])
	})

	it("treats a query of only spaces as an empty box", () => {
		const page = setup()
		page.type("   ")
		expect(page.tiles.hidden).toBe(false)
		expect(page.results.hidden).toBe(true)
		expect(page.empty.hidden).toBe(true)
		vi.advanceTimersByTime(SETTLE_MS)
		expect(page.status.textContent).toBe("")
	})

	it("prints the query literally when nothing matches", () => {
		const page = setup()
		page.type("<b>$&$'")
		expect(page.results.hidden).toBe(true)
		expect(page.count.hidden).toBe(true)
		expect(page.empty.hidden).toBe(false)
		expect(page.emptyText.textContent).toBe(`No match for "<b>$&$'".`)
		expect(page.emptyText.querySelector("b")).toBeNull()
	})

	it("announces the result only after typing pauses", () => {
		const page = setup()
		page.type("bil")
		vi.advanceTimersByTime(SETTLE_MS - 1)
		expect(page.status.textContent).toBe("")
		vi.advanceTimersByTime(1)
		expect(page.status.textContent).toBe("1 result")
	})

	it("empties the status when the box is emptied by typing, so the same query is heard again", () => {
		const page = setup()
		page.type("bil")
		vi.advanceTimersByTime(SETTLE_MS)
		expect(page.status.textContent).toBe("1 result")
		page.type("")
		expect(page.status.textContent).toBe("")
	})

	it("clears with the ×, focuses the field and lets the clear win over a pending result", () => {
		const page = setup()
		page.type("bil")
		page.cross.click()
		vi.advanceTimersByTime(SETTLE_MS * 2)
		expect(page.input.value).toBe("")
		expect(page.status.textContent).toBe("Search cleared")
		expect(page.tiles.hidden).toBe(false)
		expect(page.results.hidden).toBe(true)
		expect(page.cross.hidden).toBe(true)
		expect(document.activeElement).toBe(page.input)
	})

	it("clears with the button under a no-match message", () => {
		const page = setup()
		page.type("zzz")
		page.emptyClear.click()
		expect(page.input.value).toBe("")
		expect(page.empty.hidden).toBe(true)
		expect(document.activeElement).toBe(page.input)
	})

	it("clears on Escape only when the box has text", () => {
		const page = setup()
		expect(page.key("Escape").defaultPrevented).toBe(false)
		page.type("bil")
		expect(page.key("Escape").defaultPrevented).toBe(true)
		expect(page.input.value).toBe("")
		expect(page.status.textContent).toBe("Search cleared")
	})

	it("focuses the list on Enter and announces at once", () => {
		const page = setup()
		page.input.focus()
		page.type("a")
		const event = page.key("Enter")
		expect(event.defaultPrevented).toBe(true)
		expect(page.status.textContent).toBe("3 results")
		expect(document.activeElement).toBe(page.results)
	})

	it("only announces on Enter when nothing matches", () => {
		const page = setup()
		page.input.focus()
		page.type("zzz")
		page.key("Enter")
		expect(page.status.textContent).toBe(`No match for "zzz".`)
		expect(document.activeElement).toBe(page.input)
	})

	it("ignores an Enter that commits an input method's composition", () => {
		const page = setup()
		page.input.focus()
		page.type("bil")
		page.key("Enter", true)
		expect(page.status.textContent).toBe("")
		expect(document.activeElement).toBe(page.input)
	})

	it("scrolls the list into view on Enter only when it is off screen", () => {
		const onScreen = setup("", 800)
		onScreen.results.scrollIntoView = vi.fn()
		onScreen.type("bil")
		onScreen.key("Enter")
		expect(onScreen.results.scrollIntoView).not.toHaveBeenCalled()

		// jsdom puts every box at top 0, so a 0 px tall window has the list below its bottom edge.
		const offScreen = setup("", 0)
		offScreen.results.scrollIntoView = vi.fn()
		offScreen.type("bil")
		offScreen.key("Enter")
		expect(offScreen.results.scrollIntoView).toHaveBeenCalledWith({ block: "start" })
	})

	it("applies a value the browser restored before the script ran", () => {
		const page = setup("bil")
		expect(page.visible()).toEqual(["Declasse Tulip"])
		expect(page.tiles.hidden).toBe(true)
	})

	it("re-applies the box on pageshow without announcing or moving focus", () => {
		const page = setup()
		page.input.value = "båt"
		page.pageshow()
		vi.advanceTimersByTime(SETTLE_MS * 2)
		expect(page.visible()).toEqual(["Speedophile Seashark"])
		expect(page.status.textContent).toBe("")
		expect(document.activeElement).toBe(document.body)
	})
})

describe("wireDexSearch hidden spoiler matches (spoiler switch spec §5)", () => {
	const SPOILER_HTML = HTML.replace(
		"<div data-dex-search ",
		`<div data-dex-search data-spoiler-one="1 match hidden in {list}"
			data-spoiler-other="{count} matches hidden in {list}"
			data-spoiler-none-one="No results you can see. 1 is hidden as a spoiler."
			data-spoiler-none-other="No results you can see. {count} are hidden as spoilers."
			data-spoiler-also-one="1 more is hidden as a spoiler."
			data-spoiler-also-other="{count} more are hidden as spoilers."
			data-spoiler-show="Show" data-spoiler-named="Show {count} hidden in {list}"
			data-shown-one="1 item shown" data-shown-other="{count} items shown" `
	)
		.replace(
			"<div data-dex-empty hidden>",
			`<div class="dex-spoiler-lines" hidden data-dex-spoilers></div>
			<div data-dex-empty hidden>`
		)
		.replace(
			'<li hidden data-search="american',
			`<li hidden data-spoiler-list="contacts/contacts" data-spoiler-label="Contacts"><div data-nosnippet data-search="secret one"><a class="dex-row" href="#x1">Secret One</a></div></li>
			<li hidden data-spoiler-list="contacts/contacts" data-spoiler-label="Contacts"><div data-nosnippet data-search="secret two"><a class="dex-row" href="#x2">Secret Two</a></div></li>
			<li hidden data-search="american`
		)

	beforeEach(() => {
		localStorage.clear()
	})

	function build(stored?: Record<string, string>) {
		for (const [key, value] of Object.entries(stored ?? {})) localStorage.setItem(key, value)
		const html = document.body
		html.innerHTML = SPOILER_HTML
		const pageshow: (() => void)[] = []
		const win: DexSearchWindow = {
			innerHeight: 800,
			addEventListener: (_type, listener) => pageshow.push(listener),
		}
		const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
			document.querySelector(selector) as T
		const input = $<HTMLInputElement>("[data-dex-input]")
		wireDexSearch($("[data-dex-search]"), win)
		return {
			input,
			lines: $("[data-dex-spoilers]"),
			status: $("[data-dex-status]"),
			count: $("[data-dex-count]"),
			empty: $("[data-dex-empty]"),
			visible: () =>
				[...document.querySelectorAll("[data-dex-results] > li:not([hidden]) a")].map(
					(a) => a.textContent
				),
			type(value: string) {
				input.value = value
				input.dispatchEvent(new Event("input", { bubbles: true }))
			},
		}
	}

	it("counts hidden matches per list and shows no row and no No-match box", () => {
		const page = build()
		page.type("secret")
		expect(page.visible()).toEqual([])
		expect(page.lines.hidden).toBe(false)
		expect(page.lines.querySelector("span")?.textContent).toBe("2 matches hidden in Contacts")
		const button = page.lines.querySelector("button")
		expect(button?.textContent).toBe("ShowShow 2 hidden in Contacts")
		expect(button?.querySelector(".visually-hidden")?.textContent).toBe("Show 2 hidden in Contacts")
		expect(page.empty.hidden).toBe(true)
		vi.advanceTimersByTime(SETTLE_MS * 2)
		expect(page.status.textContent).toBe("No results you can see. 2 are hidden as spoilers.")
	})

	it("adds the also sentence when plain rows match too", () => {
		const page = build()
		page.type("s")
		expect(page.visible()).toContain("Speedophile Seashark")
		expect(page.count.textContent).toMatch(/results?\. 2 more are hidden as spoilers\.$/)
	})

	it("Show unhides the rows, focuses the first link, says so and stores nothing", () => {
		const page = build()
		page.type("secret")
		page.lines.querySelector("button")?.click()
		expect(page.visible()).toEqual(["Secret One", "Secret Two"])
		expect(document.activeElement?.textContent).toBe("Secret One")
		expect(page.status.textContent).toBe("2 items shown")
		expect(page.lines.hidden).toBe(true)
		expect(localStorage.length).toBe(0)
	})

	it("points each Show at the results list it reveals into", () => {
		const page = build()
		page.type("secret")
		const target = page.lines.querySelector("button")?.getAttribute("aria-controls") ?? ""
		expect(target).not.toBe("")
		expect(document.getElementById(target)).toBe(document.querySelector("[data-dex-results]"))
	})

	it("hides them again on a new query", () => {
		const page = build()
		page.type("secret")
		page.lines.querySelector("button")?.click()
		page.type("secret one")
		expect(page.visible()).toEqual([])
		expect(page.lines.querySelector("span")?.textContent).toBe("1 match hidden in Contacts")
	})

	it("shows the rows like any other when the switch is off", () => {
		const page = build({ "rookdex.spoilers": "show" })
		page.type("secret")
		expect(page.visible()).toEqual(["Secret One", "Secret Two"])
		expect(page.lines.hidden).toBe(true)
	})

	it("shows the rows of an opened list", () => {
		const page = build({ "rookdex.spoiler-lists": '["contacts/contacts"]' })
		page.type("secret")
		expect(page.visible()).toEqual(["Secret One", "Secret Two"])
		expect(page.lines.hidden).toBe(true)
	})
})
