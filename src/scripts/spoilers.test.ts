// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"
import { wireSpoilers } from "./spoilers"

const PAGE = `
	<p class="hint spoiler-hidden" hidden data-spoiler-link><span>This item is hidden as a spoiler.</span> <button type="button" data-spoiler-link-show>Show</button></p>
	<p class="visually-hidden" role="status" data-spoiler-status data-one="1 item shown" data-other="{count} items shown" data-blocked="Couldn't save."></p>
	<section><h2>Contacts</h2>
		<details class="item-set" open><summary><h3>Set</h3></summary>
			<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="contacts/contacts"><article id="contacts/story-contact-1"><h4>One</h4></article></div>
			<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="contacts/contacts"><article id="contacts/story-contact-2"><h4>Two</h4><p id="contacts/story-contact-2-note">Note</p></article></div>
		</details>
		<p class="spoiler-line" data-spoiler-line="contacts/contacts">2 more <button type="button" hidden data-spoiler-show="contacts/contacts">Show</button></p>
	</section>
	<section><h2>Other</h2>
		<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="vehicles/contacts"><article id="vehicles/story-car-1"><h3>Car</h3></article></div>
		<p class="spoiler-line" data-spoiler-line="vehicles/contacts">1 more <button type="button" hidden data-spoiler-show="vehicles/contacts">Show</button></p>
	</section>`

/** A Dex page with unlock tips and no spoiler items: no status region, no lines (plan A13). */
const GATE_PAGE = `
	<article id="animals/deer"><h3>Deer</h3>
		<details class="tip-gate"><summary>Show the tip</summary><div data-nosnippet>Tip</div></details>
	</article>`

const listeners: Record<string, (event: { persisted?: boolean }) => void> = {}
function wire(hash = "") {
	wireSpoilers(document, {
		location: { hash },
		addEventListener: (type, listener) => {
			listeners[type] = listener
		},
	})
}
function mount(hash = "") {
	document.body.innerHTML = PAGE
	wire(hash)
}
const wrap = (id: string) =>
	(document.getElementById(id) as HTMLElement).closest<HTMLElement>(".spoiler-wrap")?.hidden
const status = () => document.querySelector("[data-spoiler-status]")?.textContent
const show = (key: string) =>
	document.querySelector(`[data-spoiler-show="${key}"]`) as HTMLButtonElement
const gate = () => document.querySelector(".tip-gate") as HTMLDetailsElement

describe("Dex page module (spoiler switch spec §5)", () => {
	beforeEach(() => {
		localStorage.clear()
		vi.restoreAllMocks()
		for (const key of Object.keys(listeners)) delete listeners[key]
	})

	it("unhides each Show button once it works", () => {
		mount()
		expect(show("contacts/contacts").hidden).toBe(false)
	})

	it("Show opens the folded set, focuses the first card heading, then hides the line and saves", () => {
		mount()
		;(document.querySelector("details") as HTMLDetailsElement).open = false
		show("contacts/contacts").click()
		expect(wrap("contacts/story-contact-1")).toBe(false)
		expect(wrap("contacts/story-contact-2")).toBe(false)
		expect((document.querySelector("details") as HTMLDetailsElement).open).toBe(true)
		const heading = document.querySelector("#contacts\\/story-contact-1 h4") as HTMLElement
		expect(document.activeElement).toBe(heading)
		expect(heading.tabIndex).toBe(-1)
		expect(
			(document.querySelector('[data-spoiler-line="contacts/contacts"]') as HTMLElement).hidden
		).toBe(true)
		expect(status()).toBe("2 items shown")
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBe('["contacts/contacts"]')
	})

	it("reveals two groups that share a group id in different categories separately", () => {
		mount()
		show("contacts/contacts").click()
		expect(wrap("vehicles/story-car-1")).toBe(true)
	})

	it("says why for a hash to a hidden card, and Show focuses that card", () => {
		mount("#contacts%2Fstory-contact-2")
		const line = document.querySelector("[data-spoiler-link]") as HTMLElement
		expect(line.hidden).toBe(false)
		expect(status()).toBe("This item is hidden as a spoiler.")
		;(line.querySelector("button") as HTMLButtonElement).click()
		expect(document.activeElement).toBe(document.querySelector("#contacts\\/story-contact-2 h4"))
		expect(line.hidden).toBe(true)
	})

	it("points the link Show at the linked card", () => {
		mount("#contacts%2Fstory-contact-2")
		const target = document
			.querySelector("[data-spoiler-link-show]")
			?.getAttribute("aria-controls") as string
		expect(document.getElementById(target)).toBe(
			document.getElementById("contacts/story-contact-2")
		)
	})

	it("clears a stale line when the hash moves to a card that is not hidden", () => {
		mount("#contacts%2Fstory-contact-2")
		const line = document.querySelector("[data-spoiler-link]") as HTMLElement
		expect(line.hidden).toBe(false)
		const shown = document.createElement("article")
		shown.id = "plain"
		document.body.append(shown)
		wire("#plain")
		listeners.hashchange?.({})
		expect(line.hidden).toBe(true)
	})

	it("focuses the group heading for a hash to an inner id with no card heading (plan A14)", () => {
		mount("#contacts%2Fstory-contact-2-note")
		const line = document.querySelector("[data-spoiler-link]") as HTMLElement
		expect(line.hidden).toBe(false)
		;(line.querySelector("button") as HTMLButtonElement).click()
		const h2 = document.querySelector("section h2") as HTMLElement
		expect(wrap("contacts/story-contact-2")).toBe(false)
		expect(document.activeElement).toBe(h2)
		expect(h2.tabIndex).toBe(-1)
		expect(line.hidden).toBe(true)
	})

	it("ignores a hash to a shown card or a broken hash", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		document.body.innerHTML = PAGE
		for (const node of document.querySelectorAll<HTMLElement>("[data-spoiler-list]"))
			node.hidden = false
		wire("#contacts%2Fstory-contact-2")
		expect((document.querySelector("[data-spoiler-link]") as HTMLElement).hidden).toBe(true)
		mount("#%E0%A4%A")
		expect((document.querySelector("[data-spoiler-link]") as HTMLElement).hidden).toBe(true)
	})

	it("still reveals for this page and says why when storage refuses", () => {
		mount()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		show("contacts/contacts").click()
		expect(wrap("contacts/story-contact-1")).toBe(false)
		expect(status()).toBe("2 items shown Couldn't save.")
	})

	it("a bfcache restore hides cards again after the switch turned on", () => {
		mount()
		show("contacts/contacts").click()
		localStorage.removeItem(SPOILER_LISTS_KEY)
		listeners.pageshow?.({ persisted: true })
		expect(wrap("contacts/story-contact-1")).toBe(true)
		expect(
			(document.querySelector('[data-spoiler-line="contacts/contacts"]') as HTMLElement).hidden
		).toBe(false)
	})

	it("a bfcache restore checks the hash again, so the link line matches the restored cards", () => {
		mount("#contacts%2Fstory-contact-2")
		const line = document.querySelector("[data-spoiler-link]") as HTMLElement
		;(line.querySelector("button") as HTMLButtonElement).click()
		expect(line.hidden).toBe(true)
		localStorage.removeItem(SPOILER_LISTS_KEY)
		listeners.pageshow?.({ persisted: true })
		expect(wrap("contacts/story-contact-2")).toBe(true)
		expect(line.hidden).toBe(false)
	})

	it("a bfcache restore keeps a list open that a failed save revealed for this page", () => {
		mount()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		show("contacts/contacts").click()
		listeners.pageshow?.({ persisted: true })
		expect(wrap("contacts/story-contact-1")).toBe(false)
		expect(wrap("vehicles/story-car-1")).toBe(true)
		expect(
			(document.querySelector('[data-spoiler-line="contacts/contacts"]') as HTMLElement).hidden
		).toBe(true)
	})

	it("a bfcache restore closes unlock tips after the switch turned on, on a page with no status region (plan A13)", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		document.body.innerHTML = GATE_PAGE
		// The pre-paint opened it.
		gate().open = true
		wire()
		localStorage.removeItem(SPOILERS_KEY)
		listeners.pageshow?.({ persisted: true })
		expect(gate().open).toBe(false)
	})

	it("a bfcache restore opens unlock tips after the switch turned off (plan A13)", () => {
		document.body.innerHTML = GATE_PAGE
		wire()
		localStorage.setItem(SPOILERS_KEY, "show")
		listeners.pageshow?.({ persisted: true })
		expect(gate().open).toBe(true)
	})

	it("keeps a tip the reader opened when the mode did not change (plan A26)", () => {
		document.body.innerHTML = GATE_PAGE
		wire()
		gate().open = true
		listeners.pageshow?.({ persisted: true })
		expect(gate().open).toBe(true)
	})

	it("does nothing on a page with neither a status region nor an unlock tip", () => {
		document.body.innerHTML = "<article id='places/x'><h3>X</h3></article>"
		wire("#places%2Fx")
		expect(listeners.pageshow).toBeUndefined()
	})
})
