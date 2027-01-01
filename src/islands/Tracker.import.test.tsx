// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest"
import { axe } from "vitest-axe"
import { createProfile } from "../model/profiles"
import { setDone } from "../model/progress"
import { openStore } from "../model/store"
import { renderReady, resetBrowser } from "../test/tracker-fixtures"
import { BACKUP_KEY } from "./seenFlag"
import { HINT_KEY, Tracker } from "./Tracker"
import { SETTLE_MS, SPEECH_MS_PER_CHAR } from "./tracker/useLiveStatus"

// jsdom's File may lack text(); the island only needs size + text().
if (typeof File.prototype.text !== "function") {
	File.prototype.text = function () {
		return new Promise((resolve) => {
			const reader = new FileReader()
			reader.onload = () => resolve(String(reader.result))
			reader.readAsText(this)
		})
	}
}

function stubPersist(granted: boolean) {
	Object.defineProperty(navigator, "storage", {
		value: { persist: () => Promise.resolve(granted) },
		configurable: true,
	})
}

beforeEach(() => {
	resetBrowser()
	stubPersist(true)
	localStorage.clear()
})

const ready = () => renderReady(<Tracker locale="en" />)

// The page's title-row slot comes before the island, as on /tracker/, so the profile button is
// portaled above the search field, the hint and the reminder, where it is on the site.
async function readyWithTitleSlot() {
	const slot = document.createElement("div")
	slot.id = "tracker-profile"
	document.body.append(slot)
	onTestFinished(() => slot.remove())
	await ready()
}

function pickFile(container: HTMLElement, contents: string, name = "rookdex-dad.json") {
	const input = container.querySelector<HTMLInputElement>('input[type="file"]')
	if (!input) throw new Error("no file input")
	const file = new File([contents], name, { type: "application/json" })
	fireEvent.change(input, { target: { files: [file] } })
}

const dadExport = JSON.stringify({
	version: 1,
	exported_at: "2026-09-16T10:00:00.000Z",
	profile_name: "Dad",
	records: [
		{
			item_id: "wildlife/american-alligator",
			done: true,
			updated_at: "2026-09-16T09:00:00.000Z",
			origin: "manual",
		},
	],
})

describe("import", () => {
	it("shows an invalid file as words in the alert region", async () => {
		const { container } = await ready()
		pickFile(container, "{not json")
		await waitFor(() =>
			expect(screen.getByRole("alert")).toHaveTextContent("That file is damaged and can't be read.")
		)
		expect(screen.queryByRole("heading", { name: /^Import / })).not.toBeInTheDocument()
	})

	it("names both sides and imports into the current profile", async () => {
		const { container } = await ready()
		pickFile(container, dadExport)
		const dialog = await screen.findByRole("dialog", { name: "Import Dad into Player 1?" })
		fireEvent.click(within(dialog).getByRole("button", { name: "Import into Player 1" }))
		await waitFor(() =>
			expect(screen.queryByRole("heading", { name: /^Import / })).not.toBeInTheDocument()
		)
		expect(screen.getByRole("checkbox", { name: "American alligator" })).toBeChecked()
	})

	it("can create the profile named in the file instead", async () => {
		const { container } = await ready()
		pickFile(container, dadExport)
		const dialog = await screen.findByRole("dialog", { name: "Import Dad into Player 1?" })
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Create profile Dad from this file" })
		)
		await screen.findByRole("button", { name: "Profile: Dad" })
		expect(screen.getByRole("checkbox", { name: "American alligator" })).toBeChecked()
	})

	it("cancel keeps everything as it was", async () => {
		const { container } = await ready()
		pickFile(container, dadExport)
		const dialog = await screen.findByRole("dialog", { name: "Import Dad into Player 1?" })
		fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }))
		await waitFor(() =>
			expect(screen.queryByRole("heading", { name: /^Import / })).not.toBeInTheDocument()
		)
		expect(screen.getByRole("checkbox", { name: "American alligator" })).not.toBeChecked()
		// Focus goes to the menu button, not to whatever the file picker left focused.
		expect(screen.getByRole("button", { name: "Profile: Player 1" })).toHaveFocus()
	})
})

const liveText = () => document.querySelector(".tracker > p.visually-hidden[role='status']")

describe("import feedback", () => {
	it("says how many items came in and into which profile", async () => {
		const { container } = await ready()
		pickFile(container, dadExport)
		const dialog = await screen.findByRole("dialog", { name: "Import Dad into Player 1?" })
		fireEvent.click(within(dialog).getByRole("button", { name: "Import into Player 1" }))
		await screen.findByText("Imported 1 item into Player 1.", { selector: ".tracker-note" })
		expect(liveText()).toHaveTextContent("Imported 1 item into Player 1.")
	})

	it("names the new profile when the file creates one", async () => {
		const { container } = await ready()
		pickFile(container, dadExport)
		const dialog = await screen.findByRole("dialog", { name: "Import Dad into Player 1?" })
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Create profile Dad from this file" })
		)
		await screen.findByText("Imported 1 item into Dad.", { selector: ".tracker-note" })
	})

	it.each([
		[JSON.stringify({ version: 9 }), "That file comes from a newer Rookdex."],
		[JSON.stringify({ hello: "world" }), "That file isn't a Rookdex backup or export."],
		["{broken", "That file is damaged and can't be read."],
	])("gives the reason a file is refused", async (contents, reason) => {
		const { container } = await ready()
		pickFile(container, contents)
		await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(reason))
	})

	it("opens the restore dialog for a version 3 backup, not the single-profile one", async () => {
		const { container } = await ready()
		pickFile(
			container,
			JSON.stringify({
				version: 3,
				exported_at: "2026-11-12T10:00:00.000Z",
				profiles: [{ name: "Dad", edition: "standard", records: [] }],
			})
		)
		await screen.findByRole("dialog", { name: "Restore the backup from 12.11.2026?" })
		expect(screen.queryByRole("dialog", { name: /^Import / })).not.toBeInTheDocument()
	})

	it("restores every profile from a backup file", async () => {
		const backup = JSON.stringify({
			version: 2,
			exported_at: "2026-11-12T10:00:00.000Z",
			profiles: [
				{ name: "Player 1", records: [] },
				{
					name: "Dad",
					records: [
						{
							item_id: "wildlife/american-alligator",
							done: true,
							updated_at: "2026-11-12T09:00:00.000Z",
							origin: "manual",
						},
					],
				},
			],
		})
		const { container } = await ready()
		pickFile(container, backup)
		const dialog = await screen.findByRole("dialog", {
			name: "Restore the backup from 12.11.2026?",
		})
		expect(dialog).toHaveTextContent("It holds Player 1, Dad.")
		fireEvent.click(within(dialog).getByRole("button", { name: "Restore all" }))
		await screen.findByText("Restored 2 profiles: Player 1, Dad. 1 item came in.", {
			selector: ".tracker-note",
		})
		fireEvent.click(screen.getByRole("button", { name: "Profile: Player 1" }))
		expect(await screen.findByRole("menuitemradio", { name: "Dad" })).toBeInTheDocument()
	})
})

describe("backup reminder", () => {
	/** Puts `count` ticks on Player 1 before the page opens, so the device holds what the log counts. */
	async function holdTicks(count: number, profiles = ["Player 1"]) {
		const db = await openStore(indexedDB)
		// After every backup date the tests log, so the recount sees them as new.
		const at = new Date("2026-11-02T09:00:00.000Z")
		for (const [i, name] of profiles.entries()) {
			await createProfile(db, name, new Date(at.getTime() + i), () => `p${i + 1}`)
		}
		for (let i = 0; i < count; i++) await setDone(db, "p1", `wildlife/held-${i}`, true, at)
		db.close()
	}

	function stubDownload() {
		const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
		Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} })
		return click
	}

	it("appears after the 25th new tick, spoken politely, and Not now hides it", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 24 }))
		await holdTicks(24)
		await ready()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		const text =
			"25 ticks and no backup yet. A backup file keeps them safe if this browser is cleared."
		const nudge = (
			await screen.findByText(text, { exact: false, selector: ".backup-nudge > span" })
		).closest("p") as HTMLElement
		await waitFor(() => expect(liveText()).toHaveTextContent(text))
		expect(nudge.getAttribute("role")).toBeNull()
		expect(document.activeElement).not.toBe(
			within(nudge).getByRole("button", { name: "Back up now" })
		)
		fireEvent.click(within(nudge).getByRole("button", { name: "Not now" }))
		expect(
			screen.queryByText(text, { exact: false, selector: ".backup-nudge > span" })
		).not.toBeInTheDocument()
		expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(0)
		expect(liveText()).toHaveTextContent("Reminder hidden until 25 more ticks.")
	})

	it("Back up now saves every profile and stamps the date", async () => {
		const click = stubDownload()
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: "2026-11-01T10:00:00.000Z", ticks: 30 }))
		await holdTicks(30)
		await ready()
		const nudge = (
			await screen.findByText(/30 new ticks since your last backup/, {
				selector: ".backup-nudge > span",
			})
		).closest("p") as HTMLElement
		fireEvent.click(within(nudge).getByRole("button", { name: "Back up now" }))
		await waitFor(() => expect(click).toHaveBeenCalled())
		const anchor = click.mock.contexts[0] as HTMLAnchorElement
		expect(anchor.download).toMatch(/^rookdex-backup-\d{4}-\d{2}-\d{2}\.json$/)
		const log = JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "")
		expect(log.ticks).toBe(0)
		expect(log.at).not.toBe("2026-11-01T10:00:00.000Z")
		await waitFor(() => expect(liveText()).toHaveTextContent(`Backup saved as ${anchor.download}.`))
		expect(
			screen.queryByText(/new ticks since/, { selector: ".backup-nudge > span" })
		).not.toBeInTheDocument()
		click.mockRestore()
	})

	it("passes axe with the reminder and the restore dialog showing", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(30)
		const { container } = await ready()
		await screen.findByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		pickFile(
			container,
			JSON.stringify({
				version: 2,
				exported_at: "2026-11-12T10:00:00.000Z",
				profiles: [{ name: "Dad", records: [] }],
			})
		)
		await screen.findByRole("dialog", { name: "Restore the backup from 12.11.2026?" })
		expect(await axe(document.body)).toHaveNoViolations()
	})

	it("a single-profile export counts as a backup too", async () => {
		const click = stubDownload()
		await ready()
		fireEvent.click(screen.getByRole("button", { name: "Profile: Player 1" }))
		fireEvent.click(await screen.findByRole("menuitem", { name: "Export" }))
		await waitFor(() => expect(click).toHaveBeenCalled())
		expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").at).not.toBeNull()
		click.mockRestore()
	})

	it("an export that leaves another profile out keeps the reminder counting", async () => {
		const click = stubDownload()
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(30, ["Player 1", "Dad"])
		await ready()
		await screen.findByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		fireEvent.click(screen.getByRole("button", { name: "Profile: Player 1" }))
		fireEvent.click(await screen.findByRole("menuitem", { name: "Export" }))
		await waitFor(() => expect(click).toHaveBeenCalled())
		expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "")).toEqual({ at: null, ticks: 30 })
		expect(
			screen.getByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		).toBeInTheDocument()
		click.mockRestore()
	})

	it("shows no reminder when the device holds none of the counted ticks", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(2)
		await ready()
		await waitFor(() => expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(2))
		await waitFor(() =>
			expect(
				screen.queryByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
			).not.toBeInTheDocument()
		)
	})

	it("hides when a backup made in another tab is found on a return to the page", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(30)
		await ready()
		await screen.findByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: "2026-11-20T10:00:00.000Z", ticks: 0 }))
		document.dispatchEvent(new Event("visibilitychange"))
		await waitFor(() =>
			expect(
				screen.queryByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
			).not.toBeInTheDocument()
		)
	})

	it("leaves when an untick takes the count below the line", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 24 }))
		await holdTicks(24)
		await ready()
		const box = screen.getByRole("checkbox", { name: "American alligator" })
		fireEvent.click(box)
		await screen.findByText(/25 ticks and no backup yet/, { selector: ".backup-nudge > span" })
		fireEvent.click(box)
		await waitFor(() =>
			expect(
				screen.queryByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
			).not.toBeInTheDocument()
		)
	})

	it("leaves on the next tick after a backup made in another window", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(30)
		await ready()
		await screen.findByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		// Both windows stay in view, so no return to the page checks the log first.
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: "2026-11-20T10:00:00.000Z", ticks: 0 }))
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await waitFor(() => expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(1))
		await waitFor(() =>
			expect(screen.queryByText(/new ticks since/, { selector: ".backup-nudge > span" })).toBeNull()
		)
		expect(
			screen.queryByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		).toBeNull()
	})

	it("stays hidden when Not now is pressed while a return to the page recounts", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(30)
		await ready()
		const nudge = (
			await screen.findByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		).closest("p") as HTMLElement
		// The recount reads the store; Not now lands before that read comes back.
		document.dispatchEvent(new Event("visibilitychange"))
		fireEvent.click(within(nudge).getByRole("button", { name: "Not now" }))
		await new Promise((resolve) => setTimeout(resolve, 50))
		expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(0)
		expect(
			screen.queryByText(/ticks and no backup yet/, { selector: ".backup-nudge > span" })
		).toBeNull()
	})

	it("leaves out imported ticks older than the last backup, which the file still holds", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: "2026-11-20T10:00:00.000Z", ticks: 0 }))
		const { container } = await ready()
		const records = Array.from({ length: 30 }, (_, i) => ({
			item_id: `wildlife/imported-${i}`,
			done: true,
			updated_at: "2026-09-16T09:00:00.000Z",
			origin: "manual",
		}))
		pickFile(
			container,
			JSON.stringify({
				version: 1,
				exported_at: "2026-09-16T10:00:00.000Z",
				profile_name: "Dad",
				records,
			})
		)
		fireEvent.click(await screen.findByRole("button", { name: /^Import into Player 1/ }))
		await screen.findByText("Imported 30 items into Player 1.", { selector: ".tracker-note" })
		await waitFor(() => expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(0))
		expect(screen.queryByText(/new ticks since/, { selector: ".backup-nudge > span" })).toBeNull()
	})

	it("counts an import's ticks when this device has never made a backup", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 0 }))
		const { container } = await ready()
		const records = Array.from({ length: 30 }, (_, i) => ({
			item_id: `wildlife/imported-${i}`,
			done: true,
			updated_at: "2026-09-16T09:00:00.000Z",
			origin: "manual",
		}))
		pickFile(
			container,
			JSON.stringify({
				version: 1,
				exported_at: "2026-09-16T10:00:00.000Z",
				profile_name: "Dad",
				records,
			})
		)
		fireEvent.click(await screen.findByRole("button", { name: /^Import into Player 1/ }))
		await screen.findByText(/30 ticks and no backup yet/, { selector: ".backup-nudge > span" })
	})

	it("an untick takes one off the count", async () => {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 3 }))
		await holdTicks(3)
		await ready()
		const box = screen.getByRole("checkbox", { name: "American alligator" })
		fireEvent.click(box)
		await waitFor(() => expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(4))
		fireEvent.click(box)
		await waitFor(() => expect(JSON.parse(localStorage.getItem(BACKUP_KEY) ?? "").ticks).toBe(3))
	})

	// Where focus goes when the reminder leaves. Its buttons hand focus to the profile menu button
	// only when focus was in the reminder or already lost to the page.
	async function reminderShown() {
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: null, ticks: 30 }))
		await holdTicks(30)
		await readyWithTitleSlot()
		return {
			backUp: await screen.findByRole("button", { name: "Back up now" }),
			notNow: screen.getByRole("button", { name: "Not now" }),
			box: screen.getByRole("checkbox", { name: "American alligator" }),
			menu: screen.getByRole("button", { name: "Profile: Player 1" }),
		}
	}

	const reminderGone = () =>
		waitFor(() => expect(screen.queryByRole("button", { name: "Not now" })).toBeNull())

	it("moves focus from Not now to the profile menu button", async () => {
		const { notNow, menu } = await reminderShown()
		notNow.focus()
		fireEvent.click(notNow)
		await reminderGone()
		expect(document.activeElement).toBe(menu)
	})

	it("Not now leaves focus on another control where it is", async () => {
		const { notNow, box } = await reminderShown()
		box.focus()
		fireEvent.click(notNow)
		await reminderGone()
		expect(document.activeElement).toBe(box)
	})

	it("Not now takes a lost focus to the menu button without scrolling (Safari)", async () => {
		const { notNow, menu } = await reminderShown()
		const focus = vi.spyOn(menu, "focus")
		expect(document.activeElement).toBe(document.body)
		fireEvent.click(notNow)
		await reminderGone()
		expect(document.activeElement).toBe(menu)
		expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
	})

	it("moves focus from Back up now to the profile menu button", async () => {
		const click = stubDownload()
		const { backUp, menu } = await reminderShown()
		backUp.focus()
		fireEvent.click(backUp)
		await reminderGone()
		expect(document.activeElement).toBe(menu)
		click.mockRestore()
	})

	it("Back up now leaves focus on a control reached while the file was made", async () => {
		const click = stubDownload()
		const { backUp, box } = await reminderShown()
		backUp.focus()
		fireEvent.click(backUp)
		box.focus()
		await reminderGone()
		expect(document.activeElement).toBe(box)
		click.mockRestore()
	})

	it("Back up now takes a lost focus to the menu button without scrolling (Safari)", async () => {
		const click = stubDownload()
		const { backUp, menu } = await reminderShown()
		const focus = vi.spyOn(menu, "focus")
		fireEvent.click(backUp)
		await reminderGone()
		expect(document.activeElement).toBe(menu)
		expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
		click.mockRestore()
	})

	// In Chrome the press focuses the button, and a click on plain text then moves focus to <body>.
	it("Back up now leaves focus on <body> when the user clicked away while the file was made", async () => {
		const click = stubDownload()
		const { backUp } = await reminderShown()
		backUp.focus()
		fireEvent.click(backUp)
		backUp.blur()
		await reminderGone()
		expect(document.activeElement).toBe(document.body)
		click.mockRestore()
	})

	it("moves focus out of the reminder when Export in the profile menu makes the backup", async () => {
		const click = stubDownload()
		const { notNow, menu } = await reminderShown()
		fireEvent.click(menu)
		fireEvent.click(await screen.findByRole("menuitem", { name: "Export" }))
		notNow.focus()
		await reminderGone()
		expect(document.activeElement).toBe(menu)
		click.mockRestore()
	})

	// Nobody pressed a button in it, so a focus on <body> is not one the reminder lost.
	it("leaves focus on <body> when the reminder goes away by itself", async () => {
		await reminderShown()
		localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: "2026-11-20T10:00:00.000Z", ticks: 0 }))
		document.dispatchEvent(new Event("visibilitychange"))
		await reminderGone()
		expect(document.activeElement).toBe(document.body)
	})
})

describe("persistence hint", () => {
	it("appears once when persist() is refused and remembers the dismissal", async () => {
		stubPersist(false)
		await ready()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		const hint = await screen.findByText(/Install Rookdex or export your profile/)
		fireEvent.click(within(hint).getByRole("button", { name: "Got it" }))
		// The visible notice goes.
		expect(screen.queryByRole("button", { name: "Got it" })).toBeNull()
		expect(document.querySelector(".hint")).toBeNull()
		expect(localStorage.getItem(HINT_KEY)).toBe("1")
	})

	it("moves focus to the profile menu button when Got it leaves with the hint", async () => {
		stubPersist(false)
		await readyWithTitleSlot()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		const gotIt = await screen.findByRole("button", { name: "Got it" })
		gotIt.focus()
		fireEvent.click(gotIt)
		const menu = screen.getByRole("button", { name: "Profile: Player 1" })
		expect(menu.closest("#tracker-profile")).not.toBeNull()
		expect(document.activeElement).toBe(menu)
	})

	it("moves focus the same way when a click left it on <body> (Safari)", async () => {
		stubPersist(false)
		await readyWithTitleSlot()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		const gotIt = await screen.findByRole("button", { name: "Got it" })
		;(document.activeElement as HTMLElement | null)?.blur()
		expect(document.activeElement).toBe(document.body)
		fireEvent.click(gotIt)
		expect(document.activeElement).toBe(screen.getByRole("button", { name: "Profile: Player 1" }))
	})

	// A guard against stealing focus: Got it only moves focus that was on it or already lost.
	it("leaves focus on another control where it is", async () => {
		stubPersist(false)
		await readyWithTitleSlot()
		const box = screen.getByRole("checkbox", { name: "American alligator" })
		fireEvent.click(box)
		box.focus()
		fireEvent.click(await screen.findByRole("button", { name: "Got it" }))
		expect(document.activeElement).toBe(box)
	})

	// NVDA walk 03.12: a status region added with its text already in it is not spoken. The hint
	// goes through the tracker's one status line on its own, once that line is quiet, so it never
	// replaces a count, an import result or a search result before it is heard.
	const HINT =
		"This browser may clear saved progress after a week without a visit. Install Rookdex or export your profile to keep it safe."
	// The hint waits 70 ms per character of the line before it (useLiveStatus).

	// Every text the status line holds, in order (empty lines left out).
	function recordStatus(): string[] {
		const region = screen.getByRole("status")
		const said: string[] = []
		new MutationObserver(() => {
			const text = region.textContent ?? ""
			if (text !== "" && text !== said.at(-1)) said.push(text)
		}).observe(region, { childList: true, characterData: true, subtree: true })
		return said
	}

	// The status line waits on a simulated clock in these tests. The store's own writes still run
	// on real time (fake-indexeddb schedules with setImmediate), so each round lets them go on,
	// then moves the clock 100 ms. A wait is bounded by rounds, not by real time: a busy machine
	// makes a test slower, never wrong. The order of the lines comes from the hook's rules.
	const realSetTimeout = globalThis.setTimeout
	// The tracker loads on real time; the clock is simulated from then on.
	async function readyOnClock() {
		const view = await ready()
		// A timer the load left on the real clock can still be cleared once the fake one is in.
		vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldClearNativeTimers: true })
		return view
	}
	afterEach(() => {
		vi.useRealTimers()
	})
	async function round() {
		await act(() => new Promise((resolve) => realSetTimeout(resolve, 0)))
		await act(() => vi.advanceTimersByTimeAsync(100))
	}
	async function elapse(ms: number) {
		for (let waited = 0; waited < ms; waited += 100) await round()
	}
	async function until<T>(check: () => T, rounds = 100): Promise<T> {
		for (let n = 0; ; n++) {
			try {
				return check()
			} catch (error) {
				if (n >= rounds) throw error
			}
			await round()
		}
	}

	// persist() answers when the test says so (a browser prompt still open).
	function deferPersist(): (granted: boolean) => void {
		let answer: (granted: boolean) => void = () => {}
		Object.defineProperty(navigator, "storage", {
			value: {
				persist: () =>
					new Promise<boolean>((resolve) => {
						answer = resolve
					}),
			},
			configurable: true,
		})
		return (granted) => answer(granted)
	}

	it("is said after the count when persist() answers during the tick", async () => {
		stubPersist(false)
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await until(() => expect(said).toEqual(["Animals: 1 of 2", HINT]))
		expect(within(screen.getByRole("status")).queryByRole("button")).toBeNull()
	})

	it("is said after the count when persist() answers after the tick was said", async () => {
		const answer = deferPersist()
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await until(() => expect(said).toEqual(["Animals: 1 of 2"]))
		answer(false)
		await until(() => expect(said).toEqual(["Animals: 1 of 2", HINT]))
	})

	it("waits for every overlapping tick to be said", async () => {
		stubPersist(false)
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		fireEvent.click(screen.getByRole("checkbox", { name: "Pelican" }))
		await until(() => expect(said.at(-1)).toBe(HINT))
		expect(said.slice(-2)).toEqual(["Animals: 2 of 2", HINT])
	})

	it("is said after an import's result when the import is the first write", async () => {
		stubPersist(false)
		const { container } = await readyOnClock()
		const said = recordStatus()
		pickFile(container, dadExport)
		const dialog = await until(() =>
			screen.getByRole("dialog", { name: "Import Dad into Player 1?" })
		)
		fireEvent.click(within(dialog).getByRole("button", { name: "Import into Player 1" }))
		await until(() => expect(said).toEqual(["Imported 1 item into Player 1.", HINT]))
	})

	// The hint's quiet wait (from when persist() answers and queues it) runs out halfway through
	// the search result's wait, so only the pending-write check keeps the hint back.
	it("waits for a pending search result", async () => {
		const answer = deferPersist()
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await until(() => expect(said).toEqual(["Animals: 1 of 2"]))
		answer(false)
		await until(() => screen.getByRole("button", { name: "Got it" }))
		const quiet = Math.max(SETTLE_MS, "Animals: 1 of 2".length * SPEECH_MS_PER_CHAR)
		await elapse(quiet - SETTLE_MS / 2)
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "peli" } })
		await until(() => expect(said).toEqual(["Animals: 1 of 2", "1 result", HINT]))
	})

	it("is said once: a later tick says only its count", async () => {
		stubPersist(false)
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await until(() => expect(said.at(-1)).toBe(HINT))
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await until(() => expect(said.at(-1)).toBe("Animals: 0 of 2"))
		await elapse(3000)
		expect(said.filter((text) => text === HINT)).toHaveLength(1)
		expect(said.at(-1)).toBe("Animals: 0 of 2")
	})

	it("is never said when Got it comes first", async () => {
		stubPersist(false)
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		fireEvent.click(await until(() => screen.getByRole("button", { name: "Got it" })))
		await elapse(3000)
		expect(said).toEqual(["Animals: 1 of 2"])
	})

	it("leaves the status line on Got it once said", async () => {
		stubPersist(false)
		await readyOnClock()
		const said = recordStatus()
		fireEvent.click(screen.getByRole("checkbox", { name: "American alligator" }))
		await until(() => expect(said.at(-1)).toBe(HINT))
		fireEvent.click(screen.getByRole("button", { name: "Got it" }))
		await until(() => expect(screen.getByRole("status").textContent).toBe(""))
	})
})
