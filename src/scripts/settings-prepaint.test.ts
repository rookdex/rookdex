// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { settingsPrepaintScript } from "./settings-prepaint"

const ROWS = ["[data-storage-row]", "[data-usage-row]", "[data-backup-date]", "[data-backup-row]"]
const full = { persisted: async () => false, estimate: async () => ({ usage: 0 }) }

// jsdom has neither API, so each test defines them as getters and afterEach takes them off again.
function define(target: object, key: string, get: () => unknown) {
	Object.defineProperty(target, key, { get, configurable: true })
}

/** The Data section as it ships, with the script right after the list, run the way the browser does. */
function runWith(storage: () => unknown, indexedDB: () => unknown): string[] {
	document.body.innerHTML = `
		<section>
			<dl>
				<div data-storage-row></div>
				<div data-usage-row></div>
				<div data-backup-date></div>
				<div data-backup-row></div>
			</dl>
			<script></script>
		</section>`
	const script = document.querySelector("script") as HTMLScriptElement
	vi.spyOn(document, "currentScript", "get").mockReturnValue(script)
	define(navigator, "storage", storage)
	define(window, "indexedDB", indexedDB)
	new Function(settingsPrepaintScript())()
	return ROWS.filter((selector) => document.querySelector(selector))
}

afterEach(() => {
	vi.restoreAllMocks()
	Reflect.deleteProperty(navigator, "storage")
	Reflect.deleteProperty(window, "indexedDB")
	document.body.innerHTML = ""
})

describe("settingsPrepaintScript", () => {
	it("keeps every row where the browser has every API", () => {
		expect(
			runWith(
				() => full,
				() => ({})
			)
		).toEqual(ROWS)
	})

	it("takes out the usage row without estimate(), as in Safari before 17", () => {
		expect(
			runWith(
				() => ({ persisted: full.persisted }),
				() => ({})
			)
		).toEqual(["[data-storage-row]", "[data-backup-date]", "[data-backup-row]"])
	})

	it("takes out the storage and usage rows without navigator.storage", () => {
		expect(
			runWith(
				() => undefined,
				() => ({})
			)
		).toEqual(["[data-backup-date]", "[data-backup-row]"])
	})

	it("takes out both backup rows without IndexedDB", () => {
		expect(
			runWith(
				() => full,
				() => undefined
			)
		).toEqual(["[data-storage-row]", "[data-usage-row]"])
	})

	it("takes out both backup rows when reading IndexedDB throws, as with blocked site data", () => {
		const blocked = () => {
			throw new Error("SecurityError")
		}
		expect(runWith(() => full, blocked)).toEqual(["[data-storage-row]", "[data-usage-row]"])
	})

	it("does nothing without its own script element", () => {
		document.body.innerHTML = "<section><dl><div data-usage-row></div></dl></section>"
		vi.spyOn(document, "currentScript", "get").mockReturnValue(null)
		define(navigator, "storage", () => undefined)
		expect(() => new Function(settingsPrepaintScript())()).not.toThrow()
		expect(document.querySelector("[data-usage-row]")).not.toBeNull()
	})
})
