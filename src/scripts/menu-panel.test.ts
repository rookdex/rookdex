// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest"
import { SCROLL_SLACK } from "../model/panel"
import { wireMenuPanel } from "./menu-panel"

/** jsdom has no popover, so the toggle events are sent by hand, as the browser would. */
const toggle = (panel: HTMLElement, type: "beforetoggle" | "toggle", newState: string) =>
	panel.dispatchEvent(Object.assign(new Event(type), { newState }))

let panel: HTMLElement
let button: HTMLElement
let outside: HTMLElement
let hide: Mock<() => void>

function mount(width: number) {
	document.body.innerHTML = `
		<nav class="tabbar"><ul><li><button type="button" data-menu-button>Menu</button></li></ul>
			<div data-menu-panel popover="auto"><ul><li><a href="/en/news/">News</a></li>
			<li><a href="/en/settings/">Settings</a></li></ul></div></nav>
		<a href="#x" id="outside">Outside</a>`
	panel = document.querySelector("[data-menu-panel]") as HTMLElement
	button = document.querySelector("[data-menu-button]") as HTMLElement
	outside = document.getElementById("outside") as HTMLElement
	hide = vi.fn<() => void>()
	panel.hidePopover = hide
	Object.defineProperty(window, "innerWidth", { configurable: true, value: width })
	Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
	Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: 0 })
	const nav = document.querySelector("nav") as HTMLElement
	nav.getBoundingClientRect = () => ({ top: 700, bottom: 760, left: 0, right: width }) as DOMRect
	wireMenuPanel(panel, button, window)
}

const open = () => {
	toggle(panel, "beforetoggle", "open")
	toggle(panel, "toggle", "open")
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
	toggle(panel, "toggle", "closed")
	vi.useRealTimers()
})

describe("Menu panel closes (guides-nav spec §2.2)", () => {
	it("when focus leaves the panel for a control outside it", () => {
		mount(400)
		open()
		panel
			.querySelector("a")
			?.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }))
		vi.runAllTimers()
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("stays open while focus moves between its rows or back to the Menu button", () => {
		mount(400)
		open()
		const [first, second] = panel.querySelectorAll("a")
		first.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: second }))
		second.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: button }))
		vi.runAllTimers()
		expect(hide).not.toHaveBeenCalled()
	})

	it("when focus leaves the Menu button for a control outside the panel", () => {
		mount(400)
		open()
		button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }))
		vi.runAllTimers()
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("on a scroll past the slack, not within it", () => {
		mount(400)
		open()
		window.scrollY = SCROLL_SLACK
		window.dispatchEvent(new Event("scroll"))
		expect(hide).not.toHaveBeenCalled()
		window.scrollY = SCROLL_SLACK + 1
		window.dispatchEvent(new Event("scroll"))
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("on any width change: a turned phone moves the bar, and from 768 px the Menu goes (P8)", () => {
		mount(400)
		open()
		Object.defineProperty(window, "innerWidth", { configurable: true, value: 740 })
		window.dispatchEvent(new Event("resize"))
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("not on a resize that keeps the width (a phone's toolbar showing or hiding)", () => {
		mount(400)
		open()
		Object.defineProperty(window, "innerHeight", { configurable: true, value: 700 })
		window.dispatchEvent(new Event("resize"))
		expect(hide).not.toHaveBeenCalled()
	})

	it("on pagehide, so Back never returns to an open panel", () => {
		mount(400)
		open()
		window.dispatchEvent(new Event("pagehide"))
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("stops listening once it is closed", () => {
		mount(400)
		open()
		toggle(panel, "toggle", "closed")
		window.scrollY = 500
		window.dispatchEvent(new Event("scroll"))
		window.dispatchEvent(new Event("pagehide"))
		expect(hide).not.toHaveBeenCalled()
	})
})

describe("Menu panel placement (spec §2.2, plan P4)", () => {
	it("sits on the bar's top edge on phones", () => {
		mount(400)
		open()
		expect(panel.style.bottom).toBe("100px")
		expect(panel.style.maxHeight).toBe("692px")
	})

	it("does nothing on a close", () => {
		mount(400)
		toggle(panel, "beforetoggle", "closed")
		expect(panel.style.bottom).toBe("")
		expect(panel.style.maxHeight).toBe("")
	})
})
