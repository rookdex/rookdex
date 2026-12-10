// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import { IDBObjectStore } from "fake-indexeddb"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createProfile, listProfiles, softDeleteProfile } from "../model/profiles"
import type { SeedItem } from "../model/schema"
import { openStore } from "../model/store"
import { installSeed, openMenu, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { Tracker } from "./Tracker"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const car = (slug: string, name: string, extra: Partial<SeedItem> = {}): SeedItem => ({
	id: `vehicles/${slug}`,
	category: "vehicles",
	group: "cars",
	name,
	status: "confirmed",
	sources: [src],
	...extra,
})
const editionItems: SeedItem[] = [
	car("alpha", "Alpha"),
	car("beta", "Beta"),
	car("cheetah", "Cheetah", { edition: "ultimate", uncounted: true }),
	{
		id: "wildlife/fox",
		category: "animals",
		group: "mammals",
		name: "Fox",
		status: "confirmed",
		sources: [src],
	},
]
// The seed total is the Standard count (spec §3): 3 Standard cars, 2 of them listed.
const meta = { "vehicles/cars": { total: 3 } }

/** Puts the default profile in the store before the island opens it, with this edition. */
async function seedProfile(edition?: "standard" | "ultimate") {
	const db = await openStore(indexedDB)
	await db.put("profiles", {
		id: "p1",
		name: "Player 1",
		created_at: "2026-09-01T00:00:00.000Z",
		...(edition ? { edition } : {}),
	})
	db.close()
}

beforeEach(() => {
	resetBrowser()
	installSeed(editionItems, meta)
})

const ready = () => renderReady(<Tracker locale="en" />, "Alpha")
// The group's fold: its count sits in the summary, its listed note right under it.
const groupHead = () =>
	document.getElementById("group-vehicles/cars")?.closest("details") as HTMLElement

describe("The Ultimate Edition label (edition spec §6)", () => {
	it("shows on a marked card's meta line and describes its checkbox", async () => {
		await seedProfile()
		await ready()
		const box = document.getElementById("item-vehicles/cheetah") as HTMLInputElement
		const card = box.closest("li") as HTMLElement
		expect(card.querySelector(".item-meta")?.textContent).toBe(
			"Confirmed · Ultimate Edition · Cars"
		)
		expect(box.getAttribute("aria-describedby")).toBe("edition-vehicles/cheetah")
		expect(document.getElementById("edition-vehicles/cheetah")?.textContent).toBe(
			"Ultimate Edition"
		)
		const plain = document.getElementById("item-vehicles/alpha") as HTMLInputElement
		expect(plain.hasAttribute("aria-describedby")).toBe(false)
	})

	it("marks the label as English on a Norwegian page", async () => {
		await seedProfile()
		await renderReady(<Tracker locale="nb" />, "Alpha")
		expect(document.getElementById("edition-vehicles/cheetah")?.getAttribute("lang")).toBe("en")
	})

	it("leaves the label without lang on an English page", async () => {
		await seedProfile()
		await ready()
		expect(document.getElementById("edition-vehicles/cheetah")?.hasAttribute("lang")).toBe(false)
	})

	it("counts Standard for a profile with no choice: Listed 2 of 3", async () => {
		await seedProfile()
		await ready()
		expect(within(groupHead()).getByText("Listed 2 of 3")).toBeTruthy()
	})

	it("raises the total for an Ultimate profile: Listed 3 of 4", async () => {
		await seedProfile("ultimate")
		await ready()
		expect(within(groupHead()).getByText("Listed 3 of 4")).toBeTruthy()
		expect(within(groupHead()).getByText("0 of 3")).toBeTruthy()
	})

	it("hides the item for a Standard profile, in the list and in search", async () => {
		await seedProfile("standard")
		await ready()
		expect(document.getElementById("item-vehicles/cheetah")).toBeNull()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ultimate" } })
		await waitFor(() => expect(screen.queryByRole("checkbox", { name: "Alpha" })).toBeNull())
		expect(screen.queryByRole("checkbox", { name: "Cheetah" })).toBeNull()
	})

	it("finds the item with 'ultimate' for an Ultimate profile", async () => {
		await seedProfile("ultimate")
		await ready()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ultimate" } })
		await waitFor(() => expect(screen.queryByRole("checkbox", { name: "Alpha" })).toBeNull())
		expect(screen.getByRole("checkbox", { name: "Cheetah" })).toBeTruthy()
	})
})

const menuButton = () => screen.getByRole("button", { name: "Profile: Player 1" })
async function openEditionDialog() {
	openMenu()
	fireEvent.click(screen.getByRole("menuitem", { name: "Edition" }))
	return screen.findByRole("dialog", { name: "Which edition do you own?" })
}

describe("The edition dialog (edition spec §6)", () => {
	afterEach(() => vi.restoreAllMocks())

	it("opens from the profile menu with a named radio group and nothing checked", async () => {
		await seedProfile()
		await ready()
		const dialog = await openEditionDialog()
		const group = within(dialog).getByRole("group", { name: "Which edition do you own?" })
		const radios = within(group).getAllByRole("radio")
		expect(radios.map((r) => (r as HTMLInputElement).checked)).toEqual([false, false])
		expect(within(group).getByLabelText("Standard Edition")).toBeTruthy()
		expect(within(group).getByLabelText("Ultimate Edition")).toBeTruthy()
	})

	it("checks the saved edition when the profile has one", async () => {
		await seedProfile("ultimate")
		await ready()
		const dialog = await openEditionDialog()
		expect((within(dialog).getByLabelText("Ultimate Edition") as HTMLInputElement).checked).toBe(
			true
		)
	})

	it("Save with nothing checked shows the error, tied to the group, and focuses the first radio", async () => {
		await seedProfile()
		await ready()
		const dialog = await openEditionDialog()
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		const error = await within(dialog).findByText("Choose an edition.")
		const group = within(dialog).getByRole("group")
		expect(group.getAttribute("aria-describedby")).toBe(error.id)
		expect((dialog as HTMLDialogElement).open).toBe(true)
		expect(document.activeElement).toBe(within(dialog).getByLabelText("Standard Edition"))
	})

	it("Save writes the edition, closes, announces and returns focus to the menu button", async () => {
		await seedProfile()
		await ready()
		const dialog = await openEditionDialog()
		fireEvent.click(within(dialog).getByLabelText("Standard Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect(document.getElementById("item-vehicles/cheetah")).toBeNull())
		await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(false))
		expect(document.activeElement).toBe(menuButton())
		await waitFor(() =>
			expect(screen.getByRole("status").textContent).toBe("Showing items for the Standard Edition")
		)
	})

	// NVDA walk 03.12: written while the modal was open, the line changed in a region the modal
	// made inert and was not spoken. It changes only once the dialog has closed and focus is back.
	it("writes the status line only after the dialog has closed and focus is back", async () => {
		await seedProfile()
		await ready()
		const dialog = (await openEditionDialog()) as HTMLDialogElement
		const region = screen.getByRole("status")
		const seen: { text: string; open: boolean; focus: Element | null }[] = []
		new MutationObserver(() =>
			seen.push({
				text: region.textContent ?? "",
				open: dialog.open,
				focus: document.activeElement,
			})
		).observe(region, { childList: true, characterData: true, subtree: true })
		fireEvent.click(within(dialog).getByLabelText("Standard Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect(dialog.open).toBe(false))
		// Not in the same moment as the focus move, which NVDA's focus speech cuts off.
		expect(region.textContent).not.toBe("Showing items for the Standard Edition")
		await waitFor(() => expect(region.textContent).toBe("Showing items for the Standard Edition"))
		const first = seen.find((entry) => entry.text.startsWith("Showing"))
		expect(first?.open).toBe(false)
		expect(first?.focus).toBe(menuButton())
	})

	// NVDA walk 03.12: a second switch was not spoken. Patching only the edition name's text node
	// inside the region left the screen reader with a fragment, so each message is new nodes.
	it("replaces the status line's nodes when the edition changes again", async () => {
		await seedProfile()
		await ready()
		let dialog = await openEditionDialog()
		fireEvent.click(within(dialog).getByLabelText("Standard Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(false))
		const region = screen.getByRole("status")
		await waitFor(() => expect(region.textContent).toBe("Showing items for the Standard Edition"))
		const nodes = (root: Node): Node[] => [...root.childNodes].flatMap((n) => [n, ...nodes(n)])
		const before = nodes(region)
		expect(before.length).toBeGreaterThan(0)
		dialog = await openEditionDialog()
		fireEvent.click(within(dialog).getByLabelText("Ultimate Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect(region.textContent).toBe("Showing items for the Ultimate Edition"))
		expect(before.some((node) => region.contains(node))).toBe(false)
	})

	it("a failed write keeps the dialog open with the storage text and focuses the checked radio", async () => {
		await seedProfile()
		await ready()
		const dialog = await openEditionDialog()
		vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
			throw new DOMException("blocked", "UnknownError")
		})
		const ultimate = within(dialog).getByLabelText("Ultimate Edition")
		fireEvent.click(ultimate)
		ultimate.focus()
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		expect(
			await within(dialog).findByText("Saving failed. Your browser may be blocking storage.")
		).toBeTruthy()
		expect((dialog as HTMLDialogElement).open).toBe(true)
		expect(document.activeElement).toBe(within(dialog).getByLabelText("Ultimate Edition"))
	})

	it("marks both edition names as English on a Norwegian page", async () => {
		await seedProfile()
		await renderReady(<Tracker locale="nb" />, "Alpha")
		openMenu("Profil: Player 1")
		fireEvent.click(screen.getByRole("menuitem", { name: "Utgave" }))
		const dialog = await screen.findByRole("dialog", { name: "Hvilken utgave har du?" })
		const names = [...dialog.querySelectorAll(".edition-option span")]
		expect(names.map((n) => n.getAttribute("lang"))).toEqual(["en", "en"])
	})

	it("says the showing line with the product name as English on a Norwegian page", async () => {
		await seedProfile()
		await renderReady(<Tracker locale="nb" />, "Alpha")
		openMenu("Profil: Player 1")
		fireEvent.click(screen.getByRole("menuitem", { name: "Utgave" }))
		const dialog = await screen.findByRole("dialog", { name: "Hvilken utgave har du?" })
		fireEvent.click(within(dialog).getByLabelText("Standard Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Lagre" }))
		await waitFor(() => expect(screen.getByRole("status").textContent).not.toBe(""))
		expect(screen.getByRole("status").innerHTML).toBe(
			'Viser ting for <span lang="en">Standard Edition</span>'
		)
	})

	it("keeps a tick through Standard and back to Ultimate", async () => {
		await seedProfile("ultimate")
		await ready()
		const box = document.getElementById("item-vehicles/cheetah") as HTMLInputElement
		fireEvent.click(box)
		await waitFor(() => expect(box).toBeChecked())
		let dialog = await openEditionDialog()
		fireEvent.click(within(dialog).getByLabelText("Standard Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect(document.getElementById("item-vehicles/cheetah")).toBeNull())
		dialog = await openEditionDialog()
		fireEvent.click(within(dialog).getByLabelText("Ultimate Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() =>
			expect(document.getElementById("item-vehicles/cheetah") as HTMLInputElement).toBeChecked()
		)
	})

	it("opens with both alerts empty after an earlier import error (A9)", async () => {
		await seedProfile()
		const { container } = await ready()
		const input = container.querySelector<HTMLInputElement>(
			'input[type="file"]'
		) as HTMLInputElement
		const file = new File(["{not json"], "bad.json", { type: "application/json" })
		fireEvent.change(input, { target: { files: [file] } })
		await screen.findByText("That file is damaged and can't be read.")
		const dialog = await openEditionDialog()
		await waitFor(() =>
			expect(within(dialog).queryByText("That file is damaged and can't be read.")).toBeNull()
		)
		const alerts = dialog.querySelectorAll('[role="alert"]')
		expect(alerts).toHaveLength(2)
		for (const alert of alerts) expect(alert.textContent).toBe("")
	})

	it("closes when the shown profile changes under it (R-C)", async () => {
		await seedProfile()
		const seeded = await openStore(indexedDB)
		await createProfile(seeded, "Dad", new Date("2026-09-02T00:00:00.000Z"), () => "p2")
		seeded.close()
		await ready()
		const dialog = await openEditionDialog()
		const db = await openStore(indexedDB)
		const [shown] = await listProfiles(db)
		await softDeleteProfile(db, shown.id, new Date())
		db.close()
		document.dispatchEvent(new Event("visibilitychange"))
		await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(false))
	})
})

const NUDGE = "Some items here need the Ultimate Edition."

describe("The nudge line (edition spec §6)", () => {
	it("shows for a profile with no choice while an Ultimate item is on screen", async () => {
		await seedProfile()
		await ready()
		expect(screen.getByText(NUDGE)).toBeTruthy()
		expect(screen.getByRole("button", { name: "Choose edition" })).toBeTruthy()
	})

	it("does not show once the profile has chosen", async () => {
		await seedProfile("ultimate")
		await ready()
		expect(screen.queryByText(NUDGE)).toBeNull()
	})

	it("stays while typing, and goes when only categories without an Ultimate item are on screen", async () => {
		await seedProfile()
		await ready()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "alpha" } })
		await waitFor(() => expect(screen.queryByRole("checkbox", { name: "Beta" })).toBeNull())
		expect(screen.getByText(NUDGE)).toBeTruthy()
		fireEvent.click(screen.getByRole("button", { name: /^Animals/ }))
		await waitFor(() => expect(screen.queryByText(NUDGE)).toBeNull())
	})

	it("opens the dialog; after Save it is gone and focus is on the menu button", async () => {
		await seedProfile()
		await ready()
		fireEvent.click(screen.getByRole("button", { name: "Choose edition" }))
		const dialog = await screen.findByRole("dialog", { name: "Which edition do you own?" })
		fireEvent.click(within(dialog).getByLabelText("Ultimate Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect(screen.queryByText(NUDGE)).toBeNull())
		await waitFor(() => expect(document.activeElement).toBe(menuButton()))
		expect(within(groupHead()).getByText("Listed 3 of 4")).toBeTruthy()
	})

	it("stays away when the only Ultimate item in a category is retired", async () => {
		installSeed(
			[car("alpha", "Alpha"), car("gone", "Gone", { edition: "ultimate", retired: true })],
			{}
		)
		await seedProfile()
		await ready()
		expect(screen.queryByText(NUDGE)).toBeNull()
	})

	it("marks the product name as English on a Norwegian page", async () => {
		await seedProfile()
		await renderReady(<Tracker locale="nb" />, "Alpha")
		const line = document.querySelector(".edition-nudge span") as HTMLElement
		expect(line.textContent).toBe("Noen ting her krever Ultimate Edition.")
		expect(line.querySelector('span[lang="en"]')?.textContent).toBe("Ultimate Edition")
	})
})

describe("A link to a hidden item (edition spec §6)", () => {
	afterEach(() => window.history.replaceState(null, "", "/"))
	const sentence = "Cheetah needs the Ultimate Edition. This profile is set to Standard."

	it("says why for a Standard profile, in the visible line and the status region, and offers the dialog", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-vehicles/cheetah")
		await seedProfile("standard")
		await ready()
		const line = await waitFor(() => {
			const found = document.querySelector(".edition-hidden")
			expect(found).toBeTruthy()
			return found as HTMLElement
		})
		expect(line.querySelector("span")?.textContent).toBe(sentence)
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(sentence))
		fireEvent.click(within(line).getByRole("button", { name: "Change edition" }))
		expect(await screen.findByRole("dialog", { name: "Which edition do you own?" })).toBeTruthy()
	})

	it("marks the item name as English on a Norwegian page", async () => {
		window.history.replaceState(null, "", "/nb/tracker/#item-vehicles/cheetah")
		await seedProfile("standard")
		await renderReady(<Tracker locale="nb" />, "Alpha")
		const line = await waitFor(() => {
			const found = document.querySelector(".edition-hidden")
			expect(found).toBeTruthy()
			return found as HTMLElement
		})
		expect(line.querySelector("span")?.textContent).toBe(
			"Cheetah krever Ultimate Edition. Denne profilen er satt til Standard."
		)
		// The item name and both edition names are English words in a Norwegian sentence.
		const english = (el: Element) =>
			[...el.querySelectorAll('span[lang="en"]')].map((s) => s.textContent)
		expect(english(line)).toEqual(["Cheetah", "Ultimate Edition", "Standard"])
		// The status region speaks them as English too.
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Cheetah"))
		expect(english(screen.getByRole("status"))).toEqual(["Cheetah", "Ultimate Edition", "Standard"])
	})

	it("focuses the item after Change edition shows it", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-vehicles/cheetah")
		await seedProfile("standard")
		await ready()
		const line = await waitFor(() => {
			const found = document.querySelector(".edition-hidden")
			expect(found).toBeTruthy()
			return found as HTMLElement
		})
		fireEvent.click(within(line).getByRole("button", { name: "Change edition" }))
		const dialog = await screen.findByRole("dialog", { name: "Which edition do you own?" })
		fireEvent.click(within(dialog).getByLabelText("Ultimate Edition"))
		fireEvent.click(within(dialog).getByRole("button", { name: "Save" }))
		await waitFor(() => expect(document.getElementById("item-vehicles/cheetah")).not.toBeNull())
		await waitFor(() =>
			expect(document.activeElement).toBe(document.getElementById("item-vehicles/cheetah"))
		)
		expect(document.querySelector(".edition-hidden")).toBeNull()
	})

	it("stays away for a profile with no choice, which shows the item", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-vehicles/cheetah")
		await seedProfile()
		await ready()
		expect(document.querySelector(".edition-hidden")).toBeNull()
		expect(screen.queryByText(/This profile is set to Standard/)).toBeNull()
		expect(screen.getByRole("status").textContent).toBe("")
	})
})
