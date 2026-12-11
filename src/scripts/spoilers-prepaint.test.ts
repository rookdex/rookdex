// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"
import { spoilersPrepaintScript } from "./spoilers-prepaint"

const PAGE = `
	<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="contacts/contacts"><article id="contacts/story-contact-1"><h3>A</h3></article></div>
	<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="story/chapter-1"><article id="story/story-beat-1"><h3>B</h3></article></div>
	<p data-spoiler-line="contacts/contacts">2 more</p>
	<p data-spoiler-line="story/chapter-1">1 more</p>
	<details class="tip-gate"><summary>Show the tip</summary><div data-nosnippet>Tip</div></details>`

function run() {
	document.body.innerHTML = PAGE
	new Function(spoilersPrepaintScript())()
	const wrap = (key: string) =>
		(document.querySelector(`[data-spoiler-list="${key}"]`) as HTMLElement).hidden
	const line = (key: string) =>
		(document.querySelector(`[data-spoiler-line="${key}"]`) as HTMLElement).hidden
	const gate = (document.querySelector(".tip-gate") as HTMLDetailsElement).open
	return { wrap, line, gate }
}

describe("Dex pre-paint (spoiler switch spec §5)", () => {
	beforeEach(() => {
		localStorage.clear()
		vi.restoreAllMocks()
	})

	it("keeps everything hidden with nothing stored", () => {
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(true)
		expect(page.line("contacts/contacts")).toBe(false)
		expect(page.gate).toBe(false)
	})

	it("shows everything and opens unlock tips with the switch off", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(false)
		expect(page.wrap("story/chapter-1")).toBe(false)
		expect(page.line("story/chapter-1")).toBe(true)
		expect(page.gate).toBe(true)
	})

	it("shows only an opened list", () => {
		localStorage.setItem(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(false)
		expect(page.line("contacts/contacts")).toBe(true)
		expect(page.wrap("story/chapter-1")).toBe(true)
		expect(page.gate).toBe(false)
	})

	it.each([
		["invalid JSON", "{"],
		["a non-array", '{"contacts/contacts":true}'],
		["a key holding a quote and bracket", '["\\"]","contacts/contacts\\"]"]'],
		["a prototype key", '["__proto__","constructor"]'],
	])("opens nothing for %s", (_name, stored) => {
		localStorage.setItem(SPOILER_LISTS_KEY, stored)
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(true)
		expect(page.wrap("story/chapter-1")).toBe(true)
	})

	it("still honors show when the lists are broken (plan P11)", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		localStorage.setItem(SPOILER_LISTS_KEY, "{")
		expect(run().wrap("contacts/contacts")).toBe(false)
	})

	it("leaves everything hidden when storage throws", () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(true)
		expect(page.gate).toBe(false)
	})

	it("is ES5, so it runs before any bundle on every browser the site supports", () => {
		expect(spoilersPrepaintScript()).not.toMatch(/=>|\bconst\b|\blet\b|`/)
	})
})
