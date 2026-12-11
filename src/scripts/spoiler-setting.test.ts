// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"
import { wireSpoilerSetting } from "./spoiler-setting"

let pageshow: () => void = () => {}
function mount() {
	document.body.innerHTML = `
		<section data-spoilers data-hidden="Spoilers hidden" data-shown="Spoilers shown" data-blocked="Couldn't save.">
			<input type="checkbox" checked data-spoiler-switch>
			<p role="status" data-spoiler-status></p>
		</section>`
	const section = document.querySelector("section") as HTMLElement
	const sync = wireSpoilerSetting(section, {
		addEventListener: (_type, listener) => {
			pageshow = listener
		},
	})
	return {
		box: section.querySelector("input") as HTMLInputElement,
		status: section.querySelector("[data-spoiler-status]") as HTMLElement,
		sync,
	}
}
const flip = (box: HTMLInputElement) => {
	box.checked = !box.checked
	box.dispatchEvent(new Event("change"))
}

describe("the Settings switch (spoiler switch spec §2)", () => {
	beforeEach(() => {
		localStorage.clear()
		vi.restoreAllMocks()
	})
	it("saves show at once and says so", () => {
		const { box, status } = mount()
		flip(box)
		expect(localStorage.getItem(SPOILERS_KEY)).toBe("show")
		expect(status.textContent).toBe("Spoilers shown")
	})
	it("turning it on clears the opened lists", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		localStorage.setItem(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		const { box, status } = mount()
		box.checked = false
		flip(box)
		expect(localStorage.getItem(SPOILERS_KEY)).toBeNull()
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBeNull()
		expect(status.textContent).toBe("Spoilers hidden")
	})
	it("says the write failed when storage refuses it", () => {
		const { box, status } = mount()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		flip(box)
		expect(status.textContent).toBe("Couldn't save.")
	})
	it("a restored page shows the stored mode, not the restored box", () => {
		const { box } = mount()
		localStorage.setItem(SPOILERS_KEY, "show")
		box.checked = true
		pageshow()
		expect(box.checked).toBe(false)
	})
	it("sync and a restored page clear a stale status line", () => {
		const { box, status, sync } = mount()
		flip(box)
		expect(status.textContent).toBe("Spoilers shown")
		localStorage.clear()
		sync()
		expect(status.textContent).toBe("")
		flip(box)
		pageshow()
		expect(status.textContent).toBe("")
	})
	it("the returned sync reads storage again after Delete all", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		const { box, sync } = mount()
		localStorage.clear()
		sync()
		expect(box.checked).toBe(true)
	})
})
