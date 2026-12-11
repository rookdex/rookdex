// @vitest-environment jsdom
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { wireChipFocus } from "./chip-focus"

const scrollIntoView = vi.fn()
const original = Element.prototype.scrollIntoView

// Wired once: the listener sits on the document, so wiring per test would stack one more each time.
beforeAll(() => {
	Element.prototype.scrollIntoView = scrollIntoView
	wireChipFocus(document)
})

afterAll(() => {
	Element.prototype.scrollIntoView = original
})

beforeEach(() => {
	scrollIntoView.mockClear()
	document.body.innerHTML = `
		<ul class="chip-list"><li><a href="#a" id="a">A</a></li><li><a href="#b" id="b">B</a></li></ul>
		<a href="#o" id="o">Outside</a>`
})

describe("wireChipFocus", () => {
	it("scrolls a focused chip fully into view, instantly", () => {
		document.getElementById("b")?.focus()
		expect(scrollIntoView).toHaveBeenCalledTimes(1)
		expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" })
	})

	// A press focuses the chip on mousedown. Scrolling then would move the row before mouseup, so
	// the click could land on the next chip or the gap. jsdom matches :focus-visible on every focus,
	// so the browser's answer after a press is stubbed here.
	it("leaves a chip alone when a press focused it", () => {
		const chip = document.getElementById("b") as HTMLElement
		const matches = chip.matches.bind(chip)
		Object.defineProperty(chip, "matches", {
			value: (selector: string) => selector !== ":focus-visible" && matches(selector),
		})
		chip.focus()
		expect(scrollIntoView).not.toHaveBeenCalled()
	})

	it("leaves links outside a chip row alone", () => {
		document.getElementById("o")?.focus()
		expect(scrollIntoView).not.toHaveBeenCalled()
	})
})
