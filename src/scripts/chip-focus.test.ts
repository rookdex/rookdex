// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { wireChipFocus } from "./chip-focus"

const scrollIntoView = vi.fn()

beforeEach(() => {
	scrollIntoView.mockClear()
	Element.prototype.scrollIntoView = scrollIntoView
	document.body.innerHTML = `
		<ul class="chip-list"><li><a href="#a" id="a">A</a></li><li><a href="#b" id="b">B</a></li></ul>
		<a href="#o" id="o">Outside</a>`
	wireChipFocus(document)
})

describe("wireChipFocus", () => {
	it("scrolls a focused chip fully into view, instantly", () => {
		document.getElementById("b")?.focus()
		expect(scrollIntoView).toHaveBeenCalledTimes(1)
		expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" })
	})

	it("leaves links outside a chip row alone", () => {
		document.getElementById("o")?.focus()
		expect(scrollIntoView).not.toHaveBeenCalled()
	})
})
