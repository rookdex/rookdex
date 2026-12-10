import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const css = readFileSync(new URL("./global.css", import.meta.url), "utf8").replace(
	/\/\*[\s\S]*?\*\//g,
	""
)

const page = readFileSync(new URL("../pages/[locale]/tracker/index.astro", import.meta.url), "utf8")

/** The body of the first rule whose selector list is exactly `selector`. */
function rule(selector: string): string {
	const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
	return css.match(new RegExp(`(?:^|[}\\s])${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ""
}

describe("tracker refresh look (spec §3, §4)", () => {
	it("draws counts in Bebas Neue at its one real weight", () => {
		for (const selector of [".tile-count", ".cat-head h2", ".cat-count"]) {
			expect(rule(selector), selector).toMatch(/font-family:\s*var\(--font-display\)/)
			expect(rule(selector), selector).toMatch(/font-weight:\s*400/)
		}
	})

	it("widens the desktop tracker to tiles, list and rail with 48 px columns", () => {
		expect(css).toContain("--tracker-max-w: calc(200px + 624px + 200px + 2 * 48px)")
	})

	it("spaces categories 72 px, groups 40 px and cards 12 px apart", () => {
		expect(rule(".item-list")).toMatch(/gap:\s*72px/)
		expect(rule(".item-groups")).toMatch(/gap:\s*40px/)
		expect(rule(".item-group ul")).toMatch(/gap:\s*12px/)
		expect(rule(".item-group ul")).toMatch(/minmax\(min\(280px, 100%\), 1fr\)/)
	})

	it("makes the check a 24 px circle", () => {
		expect(rule(".item-check")).toMatch(/border-radius:\s*50%/)
		expect(rule(".item-check")).toMatch(/width:\s*24px/)
	})

	it("breaks a tile label only inside a word that cannot fit on its own line (R2)", () => {
		expect(rule(".tile-name")).toMatch(/overflow-wrap:\s*break-word/)
		expect(rule(".tile-name")).toMatch(/hyphens:\s*auto/)
	})

	it("keeps the desktop tile label at the phone size so a long Norwegian name fits on one line", () => {
		const sizes = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
			.filter(([, selectors]) => selectors.trim() === ".tile-name")
			.map(([, , body]) => body.match(/font-size:\s*([^;]+);/)?.[1]?.trim())
		expect(sizes.length).toBeGreaterThan(0)
		expect(sizes).toEqual(sizes.map(() => "0.75rem"))
	})

	it("lets a long category title break instead of widening the page at large text", () => {
		expect(rule(".cat-head h2")).toMatch(/min-width:\s*0/)
		expect(rule(".cat-head h2")).toMatch(/overflow-wrap:\s*break-word/)
		expect(rule(".item-list")).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/)
	})

	it("lets a long group name break so it never widens a phone at 200 % text", () => {
		// "Tjenestekjøretøy" needs 322 px as a heading and 275 px in a card's meta line at 200 % text.
		expect(rule(".group-head h3")).toMatch(/overflow-wrap:\s*anywhere/)
		expect(rule(".item-meta")).toMatch(/overflow-wrap:\s*anywhere/)
	})

	it("keeps the hub's uppercase label look off the tracker tile name", () => {
		const uppercased = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
			.filter(([, , body]) => /text-transform:\s*uppercase/.test(body))
			.map(([, selectors]) => selectors)
		expect(uppercased.some((selectors) => selectors.includes(".tile-label"))).toBe(true)
		expect(uppercased.some((selectors) => selectors.includes(".tile-name"))).toBe(false)
	})

	it("thickens the pressed tile edge so pressed differs from hover by more than color", () => {
		expect(rule('.tiles button[aria-pressed="true"]')).toMatch(
			/box-shadow:\s*inset 0 0 0 1px color-mix\(in srgb, var\(--accent\) 55%, transparent\)/
		)
	})

	it("draws the tile edge and top-aligns its rows itself, without the hub's .tile class", () => {
		expect(rule(".tiles button")).toMatch(/border:\s*1px solid var\(--border\)/)
		expect(rule(".tiles button")).toMatch(/align-content:\s*start/)
	})

	it("sets the All tile label to 12 px on desktop so every desktop tile has one height", () => {
		const desktop = css.slice(css.indexOf("@media (min-width: 1024px)"))
		expect(desktop).toMatch(/\.tiles \.tile-all \.tile-name\s*\{[^}]*font-size:\s*0\.75rem/)
	})

	it("stacks every desktop rail tile the same way: the label, the count under it, then the bar", () => {
		const desktop = css.slice(css.indexOf("@media (min-width: 1024px)"))
		expect(desktop).toMatch(
			/\.tiles button,\s*\.tiles \.tile-all button\s*\{[^}]*"icon label"\s*"icon count"\s*"bar bar"/
		)
		// A count beside the label squeezed it until it broke mid-word ("Collectio-ns").
		expect(desktop).not.toContain('"icon label count"')
		// At 200 % text the count is wider than the column beside the icon and takes the full width.
		expect(desktop).toMatch(
			/@container \(width < 11rem\)\s*\{\s*\.tiles button,\s*\.tiles \.tile-all button\s*\{[^}]*"icon label"\s*"count count"\s*"bar bar"/
		)
	})

	it("gives every desktop rail tile the tallest tile's height and the bar its bottom edge", () => {
		const desktop = css.slice(css.indexOf("@media (min-width: 1024px)"))
		expect(desktop).toMatch(/\.tiles,\s*\.tiles\[data-columns\]\s*\{[^}]*grid-auto-rows:\s*1fr/)
		expect(desktop).toMatch(/\n\s*\.tile-bar\s*\{[^}]*align-self:\s*end/)
	})

	it("lets the text size, never the count, put the rail's ✓ slot on a line of its own", () => {
		const desktop = css.slice(css.indexOf("@media (min-width: 1024px)"))
		// "1050/1050 ✓" needs 190 px of the tile's 178 at 200 % text; a tick to 1000 found must not
		// wrap the slot and grow the rail.
		expect(desktop).toMatch(
			/@container \(width < 6\.75rem\)\s*\{\s*\.tiles \.tile-check\s*\{[^}]*display:\s*block/
		)
		// An empty slot keeps its line, so a press does not grow the rail either (R19).
		expect(desktop).toMatch(
			/@container \(width < 6\.75rem\)\s*\{\s*\.tiles \.tile-check\s*\{[^}]*height:\s*0\.9em/
		)
	})

	it("gives the All tile's count a line of its own on a phone at large text", () => {
		expect(rule(".cat-nav")).toMatch(/container-type:\s*inline-size/)
		const phone = css.search(
			/@container \(width < 13rem\)\s*\{\s*\.tiles \.tile-all button\s*\{[^}]*"icon label"\s*"count count"\s*"bar bar"/
		)
		expect(phone).toBeGreaterThan(-1)
		// The 200 px rail matches 13rem too. The rail's own All rule has the same specificity and wins
		// only by coming later in the file.
		const rail = css.search(/\.tiles button,\s*\.tiles \.tile-all button\s*\{[^}]*"icon count"/)
		expect(rail).toBeGreaterThan(phone)
	})

	it("leaves no .chips selector behind", () => {
		expect(css).not.toMatch(/\.chips\b/)
	})
})

describe("icon-lead card (spec §5.1)", () => {
	it("clamps the description to two lines and keeps the 65ch cap off", () => {
		expect(rule(".item-desc")).toMatch(/-webkit-line-clamp:\s*2/)
		expect(rule(".item-desc")).toMatch(/max-width:\s*none/)
	})

	it("turns a found card's border and icon tile pink", () => {
		expect(rule(".item.found")).toMatch(/border-color:[^;]*var\(--accent\)/)
		expect(rule(".item.found .item-tile")).toMatch(/color:\s*var\(--accent\)/)
	})

	it("drops the popover's centered box, so the panel lands where usePanel puts it", () => {
		expect(rule(".item-panel")).toMatch(/inset:\s*auto/)
		expect(rule(".item-panel")).toMatch(/margin:\s*0/)
	})

	it("keeps a scroll past the end of a long text inside the panel", () => {
		expect(rule(".item-panel")).toMatch(/overscroll-behavior:\s*contain/)
	})

	it("sets the panel's display only while open, so a closed panel stays hidden", () => {
		expect(rule(".item-panel")).not.toMatch(/display:/)
		expect(rule(".item-panel:popover-open")).toMatch(/display:\s*flex/)
	})

	it("hides the panel and its chevron in a browser without popovers", () => {
		expect(css).toMatch(
			/@supports not selector\(:popover-open\)\s*\{\s*\.item-panel,\s*\.item-foot \[popovertarget\]\s*\{\s*display:\s*none;?\s*\}/
		)
	})
})

describe("layout without the rail below 1024 px (spec §3, §5.3)", () => {
	it("hides the rail below 1024 px and the Last found row from there", () => {
		expect(rule(".stats")).toMatch(/display:\s*none/)
		const desktop = css.slice(css.indexOf("@media (min-width: 1024px)"))
		expect(desktop).toMatch(/\.last-found\s*\{\s*display:\s*none/)
		expect(desktop).toMatch(/\.stats\s*\{[^}]*display:\s*block/)
	})
})

describe("profile in the title row (spec §5.5)", () => {
	it("sets the initial in --text and leaves the menu's side to ProfileMenu", () => {
		expect(rule(".avatar")).toMatch(/color:\s*var\(--text\)/)
		// A fixed side would fight the left or right ProfileMenu sets (ProfileMenu.test.tsx, menuLeft),
		// whether it lives in global.css or in the tracker page's own styles.
		// global.css keeps only the base `left: 0` the placement starts from.
		expect(css).not.toMatch(/\.menu(?![\w-])[^{]*\{[^}]*[\s;{](right|inset[\w-]*):/)
		expect(page).not.toMatch(/\.menu(?![\w-])[^{]*\{[^}]*[\s;{](left|right|inset[\w-]*):/)
	})
})

describe("wide steps (spec §14.2)", () => {
	it("widens the card pages in steps that each add a card column, then fills the screen", () => {
		const step = (px: number) =>
			css.match(new RegExp(`@media \\(min-width: ${px}px\\) \\{([\\s\\S]*?)\\n\\}`))?.[1] ?? ""
		expect(step(1600)).toMatch(/\.wrap\.cards-wide\s*\{[^}]*max-width:\s*90rem/)
		expect(step(1600)).toMatch(/\.wrap\.cards-wide\s*\{[^}]*--tracker-max-w:\s*none/)
		expect(step(1920)).toMatch(/\.wrap\.cards-wide\s*\{[^}]*max-width:\s*120rem/)
		// Only the pages that opt in fill the screen; the Dex stays at 120rem, centered.
		expect(step(2560)).toMatch(/\.wrap\.fill-screen\s*\{[^}]*max-width:\s*none/)
		expect(step(2560)).not.toMatch(/\.wrap\.cards-wide\s*\{/)
		// The search field stops at 120rem in the middle column; "Hide found" keeps the right edge.
		expect(step(2560)).toMatch(
			/\.search-row\s*\{[^}]*grid-template-columns:\s*1fr minmax\(0, 120rem\) 1fr/
		)
		expect(step(2560)).toMatch(/\.search-row > \.search-field\s*\{[^}]*grid-column:\s*2/)
		expect(step(2560)).toMatch(
			/\.search-row > \.search-toggle\s*\{[^}]*grid-column:\s*3;[^}]*justify-self:\s*end/
		)
		// The hub and News: 85rem from 1600, then the card pages' 120rem from 1920, never full width.
		expect(step(1600)).toMatch(/\.wrap\.wide\s*\{[^}]*max-width:\s*85rem/)
		expect(step(1920)).toMatch(/\.wrap\.wide,\s*\.wrap\.cards-wide\s*\{[^}]*max-width:\s*120rem/)
		expect(step(2560)).not.toMatch(/\.wrap\.wide/)
		// The hub's ledger takes a third column at 1920, while each column is at least 26rem.
		expect(step(1920)).toMatch(
			/\.ledger\s*\{[^}]*minmax\(max\(min\(100%, 26rem\), calc\(\(100% - 2 \* var\(--space-3\)\) \/ 3 - 1px\)\), 1fr\)/
		)
	})
})

describe("profile button size and the title row (final review E1, E3)", () => {
	it("holds the profile button at the tap height with no vertical padding", () => {
		expect(rule(".profile-menu > button")).toMatch(/padding-block:\s*0/)
	})

	it("keeps the title whole and lets the profile name ellipsise instead", () => {
		const h1 = page.match(/\.tracker-head h1\s*\{([^}]*)\}/)?.[1] ?? ""
		expect(h1).toMatch(/flex:\s*none/)
		expect(h1).not.toMatch(/min-width:\s*0/)
		expect(page).toMatch(/\.tracker-head\s*\{[^}]*flex-wrap:\s*wrap/)
		expect(page).toMatch(
			/#tracker-profile\s*\{[^}]*flex:\s*1 1 0[^}]*min-width:\s*calc\(2 \* var\(--space-2\) \+ var\(--space-3\) \+ 30px\)/
		)
		expect(css).toMatch(/\.profile-menu,\s*\.profile-menu > button\s*\{[^}]*max-width:\s*100%/)
	})

	it("caps the profile name by its row, not the viewport, so «Player 1» fits at 320 px and 200 % text", () => {
		expect(rule(".profile-name")).toMatch(/max-width:\s*20rem/)
		expect(rule(".profile-name")).not.toMatch(/vw/)
	})

	it("reserves the button's full height before it arrives, also at 200 % text", () => {
		// The button is one 1.5em line plus its 1 px borders, or 44 px, whichever is taller.
		expect(page).toMatch(
			/#tracker-profile\s*\{[^}]*min-height:\s*max\(var\(--tap\),\s*calc\(1\.5em \+ 2px\)\)/
		)
	})
})

describe("group chips (spec §14.1)", () => {
	it("makes chips 44 px pills in a row that wraps at every width", () => {
		expect(rule(".group-chips")).toMatch(/flex-wrap:\s*wrap/)
		expect(rule(".group-chips")).toMatch(/min-inline-size:\s*0/)
		expect(rule(".group-chips button")).toMatch(/min-height:\s*var\(--tap\)/)
		expect(rule(".group-chips button")).toMatch(/border-radius:\s*999px/)
	})

	it("keeps a chip's width when the ✓ appears (R19)", () => {
		expect(rule(".group-chips button")).toMatch(/padding:\s*4px calc\(13px \+ 0\.4375em\)/)
		expect(rule('.group-chips button[aria-pressed="true"]')).toMatch(/padding-inline:\s*10px/)
		expect(rule(":is(.group-chips, .type-chips) .chip-check")).toMatch(/width:\s*0\.875em/)
	})

	it("gives a pressed chip the white focus ring and the forced-colors Highlight", () => {
		expect(css).toMatch(
			/\.group-chips button\[aria-pressed="true"\]:focus-visible\s*\{\s*outline-color:\s*var\(--text\)/
		)
		const pressed =
			/\.group-chips button\[aria-pressed="true"\]\s*\{[^}]*background:\s*var\(--accent\)/
		const forced =
			/@media \(forced-colors: active\)\s*\{\s*\.group-chips button\[aria-pressed="true"\]\s*\{[^}]*background:\s*Highlight/
		expect(css).toMatch(forced)
		// Same specificity, so the forced-colors rule only wins if it comes after the pink one.
		expect(css.search(forced)).toBeGreaterThan(css.search(pressed))
		expect(css).toMatch(
			/\.group-chips button\[aria-pressed="true"\]:focus-visible\s*\{\s*outline-color:\s*CanvasText/
		)
	})

	it('guards every unpressed chip state with :not([aria-pressed="true"])', () => {
		const states = css.match(/\.group-chips button[^,{\s]*:(hover|active|focus-visible)/g) ?? []
		const unpressed = states.filter((s) => !s.includes('button[aria-pressed="true"]:'))
		expect(unpressed.length).toBeGreaterThanOrEqual(3)
		for (const s of unpressed) expect(s).toContain(':not([aria-pressed="true"])')
	})
})

describe("type chips (filters spec §3)", () => {
	it("rules the type rows off from the group chips", () => {
		expect(rule(".type-rows")).toMatch(/border-top:\s*1px solid var\(--border\)/)
	})

	it("keeps a 44 px hit area while the pill is smaller and the text lighter", () => {
		const button = rule(".type-chips button")
		expect(button).toMatch(/min-height:\s*var\(--tap\)/)
		expect(button).toMatch(/font-size:\s*0\.8125rem/)
		expect(button).toMatch(/color:\s*var\(--text-muted\)/)
		expect(rule(".type-chips button::before")).toMatch(/inset:\s*5px 0/)
	})

	it("keeps a chip's width when the ✓ appears (R19)", () => {
		expect(rule(".type-chips button")).toMatch(/padding:\s*10px calc\(11px \+ 0\.4375em\)/)
		expect(rule('.type-chips button[aria-pressed="true"]')).toMatch(/padding-inline:\s*8px/)
	})

	it("puts the forced-colors Highlight after the pink pressed pill", () => {
		const pressed = /\.type-chips button\[aria-pressed="true"\]::before\s*\{[^}]*var\(--accent\)/
		const forced =
			/@media \(forced-colors: active\)\s*\{\s*\.type-chips button\[aria-pressed="true"\]\s*\{[^}]*HighlightText/
		expect(css).toMatch(forced)
		expect(css.search(forced)).toBeGreaterThan(css.search(pressed))
	})
})
