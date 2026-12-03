// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import type { SeedItem } from "../model/schema"
import { openStore } from "../model/store"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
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
const groupHead = () => document.getElementById("group-vehicles/cars")?.parentElement as HTMLElement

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
