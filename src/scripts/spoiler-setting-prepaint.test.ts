// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILERS_KEY } from "../islands/seenFlag"
import { spoilerSettingPrepaintScript } from "./spoiler-setting-prepaint"

function run() {
	document.body.innerHTML = `<section><input type="checkbox" checked data-spoiler-switch><script></script></section>`
	const script = document.querySelector("script") as HTMLScriptElement
	vi.spyOn(document, "currentScript", "get").mockReturnValue(script)
	new Function(spoilerSettingPrepaintScript())()
	return document.querySelector("[data-spoiler-switch]") as HTMLInputElement
}

describe("Settings pre-paint (spoiler switch spec §2)", () => {
	beforeEach(() => localStorage.clear())
	afterEach(() => vi.restoreAllMocks())
	it("unchecks the switch for a stored show", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		expect(run().checked).toBe(false)
	})
	it("keeps it checked for anything else, or blocked storage", () => {
		localStorage.setItem(SPOILERS_KEY, "SHOW")
		expect(run().checked).toBe(true)
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		expect(run().checked).toBe(true)
	})
	it("does nothing without a current script", () => {
		vi.spyOn(document, "currentScript", "get").mockReturnValue(null)
		expect(() => new Function(spoilerSettingPrepaintScript())()).not.toThrow()
	})
})
