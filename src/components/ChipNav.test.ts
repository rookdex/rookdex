import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const source = readFileSync(new URL("./ChipNav.astro", import.meta.url), "utf8")
const style = source.slice(source.indexOf("<style>"))
// Mobile-first: the phone rules come first, the 768 px block last.
const wideAt = style.indexOf("@media (min-width: 768px)")
const phone = style.slice(0, wideAt)
const wide = style.slice(wideAt)

/** The body of the first rule in `text` whose selector is exactly `selector`. */
function rule(text: string, selector: string): string {
	const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
	return text.match(new RegExp(`(?:^|[\\s}])${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ""
}

describe("ChipNav on phones: one row that scrolls sideways (guides-nav spec §5)", () => {
	it("has a 768 px block to wrap in", () => {
		expect(wideAt).toBeGreaterThan(0)
	})

	it("never wraps below 768 px and scrolls instead, snapping chips to the start", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/flex-wrap:\s*nowrap/)
		expect(row).toMatch(/overflow-x:\s*auto/)
		expect(row).toMatch(/scroll-snap-type:\s*x proximity/)
		expect(rule(phone, ".chip-list li")).toMatch(/flex:\s*none/)
		expect(rule(phone, ".chip-list li")).toMatch(/scroll-snap-align:\s*start/)
	})

	it("wraps only the label of a chip wider than the row, so its focus ring can clear the fade", () => {
		// Decided 12.12.2026: "Motorsykler og sykler 29" at 320 px and 200 % text wraps inside its
		// chip; a chip that fits stays one line, since nothing else sets its width.
		expect(rule(phone, ".chip-list li")).toMatch(/max-width:\s*100%/)
		const chip = rule(phone, ".chip-list a")
		expect(chip).toMatch(/max-width:\s*100%/)
		expect(chip).toMatch(/overflow-wrap:\s*anywhere/)
		expect(chip).not.toMatch(/white-space:\s*nowrap/)
	})

	it("rounds a wrapped chip's corners by half a one-line chip, so it gets corners, not round ends", () => {
		expect(rule(phone, ".chip-list a")).toMatch(
			/border-radius:\s*max\(calc\(var\(--tap\) \/ 2\), calc\(0\.75em \+ 1px\)\)/
		)
	})

	it("bleeds to the screen edges by exactly .wrap's phone padding", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/--chip-gutter:\s*min\(var\(--space-3\),\s*5vw\)/)
		expect(row).toMatch(/margin-inline:\s*calc\(-1 \* var\(--chip-gutter\)\)/)
		expect(row).toMatch(
			/padding-inline:\s*var\(--chip-gutter\) calc\(var\(--space-5\) \+ var\(--ring-room\)\)/
		)
	})

	it("leaves room above and below for the focus ring, which the scroll box would clip", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/padding-block:\s*var\(--ring-room\)/)
		expect(row).toMatch(
			/margin-block:\s*calc\(-1 \* var\(--ring-room\)\) calc\(var\(--space-4\) - var\(--ring-room\)\)/
		)
	})

	it("budgets the 4 px focus ring even below 100 % text, at both edges and above and below", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/--ring-room:\s*max\(var\(--space-1\),\s*4px\);/)
		expect(row).toMatch(/black calc\(var\(--chip-gutter\) - var\(--ring-room\)\)/)
		// The radius is half this line box, so the chip sets it instead of inheriting it.
		expect(rule(phone, ".chip-list a")).toMatch(/line-height:\s*1\.5;/)
	})

	it("fades the far edge and scrolls a focused chip clear of the fade", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/mask-image:\s*linear-gradient\(/)
		expect(row).toMatch(
			/scroll-padding-inline:\s*var\(--chip-gutter\) calc\(var\(--space-5\) \+ var\(--ring-room\)\)/
		)
	})

	it("stops snapping while a chip has focus, so the focus scroll is not undone", () => {
		expect(rule(phone, ".chip-list:focus-within")).toMatch(/scroll-snap-type:\s*none/)
	})

	it("hides the scrollbar on touch and shows a thin one with a mouse (plan P9)", () => {
		expect(rule(phone, ".chip-list")).toMatch(/scrollbar-width:\s*none/)
		expect(phone).toMatch(
			/@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*\.chip-list\s*\{\s*scrollbar-width:\s*thin;?\s*\}/
		)
	})
})

describe("ChipNav from 768 px: today's wrap", () => {
	it("wraps and drops the scroll row", () => {
		const row = rule(wide, ".chip-list")
		expect(row).toMatch(/flex-wrap:\s*wrap/)
		expect(row).toMatch(/overflow-x:\s*visible/)
		expect(row).toMatch(/mask-image:\s*none/)
		expect(row).toMatch(/margin:\s*0 0 var\(--space-4\)/)
		expect(row).toMatch(/padding:\s*0;/)
	})

	it("keeps the phone label wrap, so a long label at 200 % text never widens the page", () => {
		// "Tjenestekjøretøy" and "Neighborhoods" each pushed a page past its width when a label could
		// not break. The phone rules already cap and wrap it; the 768 px block must not touch either.
		expect(rule(wide, ".chip-list a")).toBe("")
		expect(rule(wide, ".chip-list li")).toBe("")
	})
})
