// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createProfile } from "../model/profiles"
import { setDone } from "../model/progress"
import { openStore } from "../model/store"
import { categoryIds } from "../model/trackItems"
import {
	deferChunks,
	delivered,
	fixtures,
	installSeed,
	renderReady,
	resetBrowser,
	stubChunks,
	stubIndex,
} from "../test/tracker-fixtures"
import { Dashboard } from "./hub/Dashboard"
import { Tracker } from "./Tracker"

beforeEach(resetBrowser)

const INDEX_OFFLINE = "The list could not load. Check your connection and try again."
const STALE = "Rookdex was updated. Reload to see the new list."
/** Each category's first card in the fixtures. */
const CARD: Record<string, string> = { vehicles: "Bike", animals: "American alligator" }

const failChunks = () =>
	stubChunks(async () => {
		throw new TypeError("Failed to fetch")
	})
const failIndex = () =>
	stubIndex(async () => {
		throw new TypeError("Failed to fetch")
	})
const box = (name: string) => screen.queryByRole("checkbox", { name })
const tile = (name: RegExp) => screen.getByRole("button", { name })
/** The visible notice's text, never the status line (amendment 7). */
const notice = (text: string | RegExp) =>
	screen.findByText(text, { selector: ".chunk-notice > span" })
const liveRegion = (container: HTMLElement) => container.querySelector('p[aria-live="polite"]')
const wait = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms))
const precedes = (a: Element, b: Element) =>
	Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe("chunks in the tracker (spec §5, §10)", () => {
	it("shows each card's text from its chunk", async () => {
		await renderReady(<Tracker locale="en" />)
		expect(screen.getByText("Everglades native.")).toBeInTheDocument()
	})

	it("names every category in one message when all chunks fail offline (Review Focus 1)", async () => {
		failChunks()
		const { container } = render(<Tracker locale="en" />)
		const text =
			"Can't load Vehicles and Animals offline yet. Open them once while online and they stay available."
		expect(await notice(text)).toBeInTheDocument()
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent(text))
		expect(screen.queryByRole("checkbox")).toBeNull()
		expect(screen.queryByText("Nothing here yet.")).toBeNull()
	})

	it("asks for a reload when a chunk is gone after an update (Review Focus 2)", async () => {
		stubChunks(async () => new Response("<!doctype html>", { status: 404 }))
		render(<Tracker locale="en" />)
		expect(await notice(STALE)).toBeInTheDocument()
		// The index loaded, so this is the chunk's notice, not the index's: the tracker is on screen.
		expect(await screen.findByRole("button", { name: "Profile: Player 1" })).toBeInTheDocument()
		// jsdom can't reload or spy on `location`; Task 8 clicks it in a real browser.
		expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument()
	})

	it("says it in Norwegian too", async () => {
		failChunks()
		window.history.replaceState(null, "", "/nb/tracker/?show=animals")
		render(<Tracker locale="nb" />)
		expect(
			await notice(/kan ikke lastes uten nett ennå\. Åpne den én gang på nett/)
		).toBeInTheDocument()
	})

	it("focuses a Sources back link's item once a late chunk lands (Review Focus 3)", async () => {
		const chunks = deferChunks()
		window.history.replaceState(
			null,
			"",
			"/en/tracker/?show=animals#item-wildlife/american-alligator"
		)
		render(<Tracker locale="en" />)
		await waitFor(() => expect(chunks.requested("animals")).toBe(true))
		expect(screen.queryByRole("checkbox")).toBeNull()
		chunks.release("animals")
		const alligator = await screen.findByRole("checkbox", { name: "American alligator" })
		await waitFor(() => expect(alligator).toHaveFocus())
	})

	describe("once the user has moved before the list is ready", () => {
		const scrollIntoView = Element.prototype.scrollIntoView
		afterEach(() => {
			Element.prototype.scrollIntoView = scrollIntoView
			vi.restoreAllMocks()
		})

		it("leaves focus and the page alone on a Sources back link", async () => {
			const scroll = vi.fn()
			Element.prototype.scrollIntoView = scroll
			const chunks = deferChunks()
			window.history.replaceState(
				null,
				"",
				"/en/tracker/?show=animals#item-wildlife/american-alligator"
			)
			render(<Tracker locale="en" />)
			await waitFor(() => expect(chunks.requested("animals")).toBe(true))
			fireEvent.wheel(window)
			chunks.release("animals")
			const alligator = await screen.findByRole("checkbox", { name: "American alligator" })
			await waitFor(() => expect(alligator).toBeEnabled())
			await wait()
			expect(alligator).not.toHaveFocus()
			expect(scroll).not.toHaveBeenCalled()
		})

		it("does not restore the saved scroll position", async () => {
			const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
			sessionStorage.setItem(
				"rookdex.tracker-view",
				JSON.stringify({ params: "show=animals", query: "", scroll: 480 })
			)
			const chunks = deferChunks()
			render(<Tracker locale="en" />)
			await waitFor(() => expect(chunks.requested("animals")).toBe(true))
			fireEvent.keyDown(document.body, { key: "ArrowDown" })
			chunks.release("animals")
			const alligator = await screen.findByRole("checkbox", { name: "American alligator" })
			await waitFor(() => expect(alligator).toBeEnabled())
			await wait()
			expect(scrollTo).not.toHaveBeenCalledWith({ top: 480, behavior: "instant" })
		})

		it("still restores it when the user has not moved", async () => {
			const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
			sessionStorage.setItem(
				"rookdex.tracker-view",
				JSON.stringify({ params: "show=animals", query: "", scroll: 480 })
			)
			const chunks = deferChunks()
			render(<Tracker locale="en" />)
			await waitFor(() => expect(chunks.requested("animals")).toBe(true))
			chunks.release("animals")
			await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ top: 480, behavior: "instant" }))
		})
	})

	it("the hub fetches the index file and never a chunk (Review Focus 4)", async () => {
		render(
			<Dashboard
				locale="en"
				today="2026-11-26"
				daysSince={7}
				guideHref="/en/guides/before-you-start/"
				trackerHref="/en/tracker/"
				dexHref="/en/dex/"
				announce={() => {}}
				categories={[
					{ id: "vehicles", groups: [] },
					{ id: "animals", groups: [] },
				]}
			/>
		)
		await screen.findByRole("button", { name: /^Profile: / })
		expect(delivered.fetch.mock.calls.map(([url]) => url)).toEqual([delivered.index.url])
	})
})

describe("the list while chunks arrive (amendment 6, ruling 9)", () => {
	it("hides loaded cards behind the reserve while an earlier pressed category loads (plan ruling 9)", async () => {
		const chunks = deferChunks(["animals"])
		window.history.replaceState(null, "", "/en/tracker/?show=animals")
		const { container } = render(<Tracker locale="en" />)
		const results = () => container.querySelector(".tracker-results")
		const alligator = await screen.findByRole("checkbox", { name: "American alligator" })
		await waitFor(() => expect(alligator).toBeEnabled())
		fireEvent.click(tile(/^Select several$/))
		// The background load (amendment 5) asks for Vehicles once Animals is in; it is held.
		await waitFor(() => expect(chunks.requested("vehicles")).toBe(true))
		expect(box("Bike")).toBeNull()
		fireEvent.click(tile(/^Vehicles,/))
		expect(box("American alligator")).toBeNull()
		expect(results()).toHaveClass("pending")
		chunks.release("vehicles")
		// The list fills from the top: Vehicles first, then Animals below it.
		const bike = await screen.findByRole("checkbox", { name: "Bike" })
		const shown = box("American alligator")
		expect(shown).not.toBeNull()
		expect(precedes(bike, shown as Element)).toBe(true)
		expect(results()).not.toHaveClass("pending")
	})

	it("shows no heading or chips for a pressed category until its text is in (pre-flight I8)", async () => {
		const chunks = deferChunks(["vehicles"])
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles")
		render(<Tracker locale="en" />)
		const bike = await screen.findByRole("checkbox", { name: "Bike" })
		await waitFor(() => expect(bike).toBeEnabled())
		fireEvent.click(tile(/^Select several$/))
		await waitFor(() => expect(chunks.requested("animals")).toBe(true))
		fireEvent.click(tile(/^Animals,/))
		expect(document.getElementById("cat-animals")).toBeNull()
		expect(screen.queryByRole("button", { name: /^Birds,/ })).toBeNull()
		chunks.release("animals")
		await screen.findByRole("checkbox", { name: "American alligator" })
		expect(document.getElementById("cat-animals")).not.toBeNull()
		expect(screen.getByRole("button", { name: /^Birds,/ })).toBeInTheDocument()
		expect(box("Bike")).toBe(bike)
	})

	it("renders only the pressed category when chunks land in reverse order (spec §10, B3)", async () => {
		const chunks = deferChunks()
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles")
		render(<Tracker locale="en" />)
		await screen.findByRole("button", { name: "Profile: Player 1" })
		fireEvent.click(tile(/^Select several$/))
		await waitFor(() => expect(chunks.requested("vehicles")).toBe(true))
		fireEvent.click(tile(/^Animals,/))
		await waitFor(() => expect(chunks.requested("animals")).toBe(true))
		fireEvent.click(tile(/^Vehicles,/))
		chunks.release("animals")
		await screen.findByRole("checkbox", { name: "American alligator" })
		expect(box("Pelican")).toBeInTheDocument()
		chunks.release("vehicles")
		await wait()
		expect(box("Bike")).toBeNull()
	})

	it("on All, never paints a later category above an earlier one still loading (ruling 9)", async () => {
		const [first, second] = categoryIds(fixtures)
		const chunks = deferChunks()
		render(<Tracker locale="en" />)
		await waitFor(() => expect(chunks.requested(second)).toBe(true))
		chunks.release(second)
		await wait()
		expect(box(CARD[second])).toBeNull()
		chunks.release(first)
		const firstCard = await screen.findByRole("checkbox", { name: CARD[first] })
		const secondCard = screen.getByRole("checkbox", { name: CARD[second] })
		expect(precedes(firstCard, secondCard)).toBe(true)
	})

	it("offers no jump to a last find whose category failed to load (amendment 6)", async () => {
		const db = await openStore(indexedDB)
		await createProfile(db, "Player 1", new Date("2026-11-20T10:00:00Z"), () => "p1")
		await setDone(db, "p1", "wildlife/american-alligator", true, new Date("2026-11-20T11:00:00Z"))
		db.close()
		stubChunks(async (category, url) => {
			if (category === "animals") throw new TypeError("Failed to fetch")
			return delivered.serve(url)
		})
		render(<Tracker locale="en" />)
		expect(
			await notice(
				"Can't load Animals offline yet. Open it once while online and it stays available."
			)
		).toBeInTheDocument()
		await waitFor(() => expect(document.querySelector("p.last-found")).not.toBeNull())
		expect(document.querySelector("button.last-found")).toBeNull()
	})

	it("shows no empty-state text while the list is still loading (pre-flight I9)", async () => {
		const chunks = deferChunks()
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("button", { name: "Profile: Player 1" })
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Bike" } })
		const results = container.querySelector(".tracker-results") as HTMLElement
		expect(within(results).queryByText('No match for "Bike".')).toBeNull()
		chunks.release("vehicles")
		chunks.release("animals")
		expect(await screen.findByRole("checkbox", { name: "Bike" })).toBeInTheDocument()
		expect(within(results).queryByText('No match for "Bike".')).toBeNull()
	})

	it("holds the list, with no empty-state text, while landed cards wait for the store (edition plan A5)", async () => {
		// The chunks are served at once; the store's open waits until the test lets it go.
		const real = indexedDB
		let letGo = () => {}
		const gate = new Promise<void>((resolve) => {
			letGo = resolve
		})
		Object.defineProperty(globalThis, "indexedDB", {
			configurable: true,
			value: {
				open(name: string, version?: number) {
					const request = real.open(name, version)
					const opened = new Promise<Event>((resolve) =>
						request.addEventListener("success", resolve)
					)
					Object.defineProperty(request, "onsuccess", {
						set(handler: (event: Event) => void) {
							void Promise.all([opened, gate]).then(([event]) => handler(event))
						},
					})
					return request
				},
			},
		})
		const { container } = render(<Tracker locale="en" />)
		fireEvent.change(await screen.findByRole("searchbox"), { target: { value: "Bike" } })
		await wait(100)
		const results = container.querySelector(".tracker-results") as HTMLElement
		expect(results).toHaveClass("pending")
		expect(results).toHaveAttribute("aria-busy", "true")
		expect(within(results).queryByText('No match for "Bike".')).toBeNull()
		expect(liveRegion(container)).not.toHaveTextContent(/No match/)
		letGo()
		expect(await screen.findByRole("checkbox", { name: "Bike" })).toBeInTheDocument()
		expect(within(results).queryByText('No match for "Bike".')).toBeNull()
	})

	it("holds a screen of height on the first load but not on a retry", async () => {
		// The first animals request fails when the test says so; the retry waits for answer().
		let fail: (() => void) | undefined
		let answer: (() => void) | undefined
		stubChunks((category, url) => {
			if (category !== "animals") return delivered.serve(url)
			return new Promise<Response>((resolve, reject) => {
				if (fail) answer = () => resolve(delivered.serve(url))
				else fail = () => reject(new TypeError("Failed to fetch"))
			})
		})
		const { container } = render(<Tracker locale="en" />)
		const results = () => container.querySelector(".tracker-results") as HTMLElement
		await waitFor(() => expect(fail).toBeDefined())
		await waitFor(() => expect(results()).toHaveClass("pending"))
		// The store first: landed cards hold the reserve until it is ready (edition plan A5).
		await screen.findByRole("button", { name: "Profile: Player 1" })
		fail?.()
		await notice(/^Can't load Animals offline yet/)
		expect(results()).not.toHaveClass("pending")
		window.dispatchEvent(new Event("online"))
		await waitFor(() => expect(answer).toBeDefined())
		expect(results()).toHaveAttribute("aria-busy", "true")
		expect(results()).not.toHaveClass("pending")
		answer?.()
		expect(await screen.findByRole("checkbox", { name: "American alligator" })).toBeInTheDocument()
		expect(results()).not.toHaveClass("pending")
	})

	it("speaks the notice again when a retried category fails again", async () => {
		// The first animals request fails at once; the retry fails when the test says so.
		let first = true
		let fail: (() => void) | undefined
		stubChunks((category, url) => {
			if (category !== "animals") return delivered.serve(url)
			if (first) {
				first = false
				return Promise.reject(new TypeError("Failed to fetch"))
			}
			return new Promise<Response>((_, reject) => {
				fail = () => reject(new TypeError("Failed to fetch"))
			})
		})
		const { container } = render(<Tracker locale="en" />)
		const text = /^Can't load Animals offline yet/
		await notice(text)
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent(text))
		window.dispatchEvent(new Event("online"))
		await waitFor(() => expect(fail).toBeDefined())
		// Emptied while the retry runs, so the same text again is a change.
		await waitFor(() => expect(liveRegion(container)?.textContent).toBe(""))
		fail?.()
		await notice(text)
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent(text))
	})

	it("does not speak results for cards the screen does not show", async () => {
		const chunks = deferChunks(["animals"])
		window.history.replaceState(null, "", "/en/tracker/?show=animals")
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("checkbox", { name: "American alligator" })
		fireEvent.click(tile(/^Vehicles,/))
		const field = screen.getByRole("searchbox")
		fireEvent.change(field, { target: { value: "Bike" } })
		fireEvent.keyDown(field, { key: "Enter" })
		await wait()
		// Vehicles is still on its way: Bike is not on screen, so no "1 result" and no count.
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
		expect(liveRegion(container)).not.toHaveTextContent(/No match/)
		chunks.release("vehicles")
		await screen.findByRole("checkbox", { name: "Bike" })
		fireEvent.keyDown(field, { key: "Enter" })
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent("1 result"))
	})

	it("does not speak results for a category that failed to load", async () => {
		stubChunks(async (category, url) => {
			if (category === "vehicles") throw new TypeError("Failed to fetch")
			return delivered.serve(url)
		})
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles")
		const { container } = render(<Tracker locale="en" />)
		await notice(/Vehicles/)
		const field = screen.getByRole("searchbox")
		fireEvent.change(field, { target: { value: "Bike" } })
		fireEvent.keyDown(field, { key: "Enter" })
		await wait()
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
		expect(liveRegion(container)).not.toHaveTextContent(/No match/)
	})
	it("speaks a query typed during the first load once the list lands, without Enter", async () => {
		const chunks = deferChunks()
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("button", { name: "Profile: Player 1" })
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Bike" } })
		await wait()
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
		chunks.release("vehicles")
		chunks.release("animals")
		await screen.findByRole("checkbox", { name: "Bike" })
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent("1 result"))
	})

	it("stays silent when the query was cleared before the list landed", async () => {
		const chunks = deferChunks()
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("button", { name: "Profile: Player 1" })
		const field = screen.getByRole("searchbox")
		fireEvent.change(field, { target: { value: "Bike" } })
		fireEvent.change(field, { target: { value: "" } })
		chunks.release("vehicles")
		chunks.release("animals")
		await screen.findByRole("checkbox", { name: "Bike" })
		await wait()
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
	})

	it("Clear filters does not speak cards of a category that is still loading", async () => {
		const chunks = deferChunks(["animals"])
		window.history.replaceState(null, "", "/en/tracker/?show=animals")
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("checkbox", { name: "American alligator" })
		await waitFor(() => expect(chunks.requested("vehicles")).toBe(true))
		const field = screen.getByRole("searchbox")
		fireEvent.change(field, { target: { value: "Bike" } })
		fireEvent.click(await screen.findByRole("button", { name: "Clear filters" }))
		await wait()
		expect(box("Bike")).toBeNull()
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
		chunks.release("vehicles")
		await screen.findByRole("checkbox", { name: "Bike" })
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent("1 result"))
	})

	it("counts only categories on screen in the Hide found count", async () => {
		const db = await openStore(indexedDB)
		await createProfile(db, "Player 1", new Date("2026-11-20T10:00:00Z"), () => "p1")
		await setDone(db, "p1", "wildlife/american-alligator", true, new Date("2026-11-20T11:00:00Z"))
		db.close()
		localStorage.setItem("rookdex.hide-found", "1")
		stubChunks(async (category, url) => {
			if (category === "animals") throw new TypeError("Failed to fetch")
			return delivered.serve(url)
		})
		render(<Tracker locale="en" />)
		await notice(/Animals/)
		await screen.findByRole("checkbox", { name: "Bike" })
		// The found alligator is in the failed category, so it is not hidden from anything on screen.
		await wait()
		expect(document.querySelector(".search-count")).toHaveTextContent("0")
	})
	const failVehicles = () =>
		stubChunks(async (category, url) => {
			if (category === "vehicles") throw new TypeError("Failed to fetch")
			return delivered.serve(url)
		})

	it("still speaks a non-zero count for the loaded cards when another category failed", async () => {
		failVehicles()
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles,animals")
		const { container } = render(<Tracker locale="en" />)
		await notice(/Vehicles/)
		await screen.findByRole("checkbox", { name: "American alligator" })
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "alligator" } })
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent("1 result"))
	})

	it("stays silent for zero matches while another category failed", async () => {
		failVehicles()
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles,animals")
		const { container } = render(<Tracker locale="en" />)
		await notice(/Vehicles/)
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } })
		await wait(800)
		expect(liveRegion(container)).not.toHaveTextContent(/No match|result/)
	})

	it("drops the last keystroke's pending count when the next one has nothing to say", async () => {
		failVehicles()
		window.history.replaceState(null, "", "/en/tracker/?show=vehicles,animals")
		const { container } = render(<Tracker locale="en" />)
		await notice(/Vehicles/)
		await screen.findByRole("checkbox", { name: "American alligator" })
		const field = screen.getByRole("searchbox")
		// "alligator" queues "1 result"; "zzz" matches nothing with Vehicles missing, so it is silent.
		fireEvent.change(field, { target: { value: "alligator" } })
		fireEvent.change(field, { target: { value: "zzz" } })
		await wait(800)
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
	})

	it("waits out the settle delay before speaking a query typed during loading", async () => {
		const chunks = deferChunks()
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("button", { name: "Profile: Player 1" })
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Bike" } })
		chunks.release("vehicles")
		chunks.release("animals")
		await screen.findByRole("checkbox", { name: "Bike" })
		expect(liveRegion(container)).not.toHaveTextContent(/result/)
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent("1 result"))
	})

	it("Clear filters cancels a typing result that is still pending", async () => {
		const chunks = deferChunks(["animals"])
		window.history.replaceState(null, "", "/en/tracker/?show=animals")
		const { container } = render(<Tracker locale="en" />)
		await screen.findByRole("checkbox", { name: "American alligator" })
		await waitFor(() => expect(chunks.requested("vehicles")).toBe(true))
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Bike" } })
		fireEvent.click(await screen.findByRole("button", { name: "Clear filters" }))
		await wait(800)
		expect(liveRegion(container)).not.toHaveTextContent(/outside|result/)
	})
})

describe("the seed index file (plan review ruling 3, Review Focus 5)", () => {
	it("shows a notice and Try again when the index fails, and the list once Try again works", async () => {
		failIndex()
		const { container } = render(<Tracker locale="en" />)
		expect(await notice(INDEX_OFFLINE)).toBeInTheDocument()
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent(INDEX_OFFLINE))
		expect(screen.queryByRole("checkbox")).toBeNull()
		installSeed()
		fireEvent.click(screen.getByRole("button", { name: "Try again" }))
		expect(await screen.findByRole("checkbox", { name: "American alligator" })).toBeInTheDocument()
	})

	it("tries the index again when the browser comes back online", async () => {
		failIndex()
		render(<Tracker locale="en" />)
		await notice(INDEX_OFFLINE)
		installSeed()
		window.dispatchEvent(new Event("online"))
		expect(await screen.findByRole("checkbox", { name: "American alligator" })).toBeInTheDocument()
	})

	it("offers a reload when the index file is gone after an update", async () => {
		stubIndex(async () => new Response("Not found", { status: 404 }))
		render(<Tracker locale="en" />)
		expect(await notice(STALE)).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument()
		expect(screen.queryByRole("button", { name: "Try again" })).toBeNull()
	})

	it("does not ask for a gone index again when the browser comes back online", async () => {
		stubIndex(async () => new Response("Not found", { status: 404 }))
		render(<Tracker locale="en" />)
		await notice(STALE)
		window.dispatchEvent(new Event("online"))
		await wait()
		const asked = delivered.fetch.mock.calls.filter(([url]) => url === delivered.index.url)
		expect(asked).toHaveLength(1)
		expect(screen.getByRole("button", { name: "Reload" })).not.toHaveAttribute("aria-disabled")
	})

	it("announces a repeat failure and returns focus to Try again", async () => {
		let reject: (() => void) | undefined
		stubIndex(async () => {
			throw new TypeError("Failed to fetch")
		})
		const { container } = render(<Tracker locale="en" />)
		await notice(INDEX_OFFLINE)
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent(INDEX_OFFLINE))
		stubIndex(
			() =>
				new Promise<Response>((_, fail) => {
					reject = () => fail(new TypeError("Failed to fetch"))
				})
		)
		fireEvent.click(screen.getByRole("button", { name: "Try again" }))
		// The region is emptied while the retry runs, so the same text again is a change.
		await waitFor(() => expect(liveRegion(container)?.textContent).toBe(""))
		await waitFor(() => expect(reject).toBeDefined())
		reject?.()
		await waitFor(() => expect(liveRegion(container)).toHaveTextContent(INDEX_OFFLINE))
		expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus()
	})

	it("keeps Try again focused and busy while it runs, then focuses the list", async () => {
		failIndex()
		const { container } = render(<Tracker locale="en" />)
		await notice(INDEX_OFFLINE)
		let answer: (() => void) | undefined
		stubIndex(
			() =>
				new Promise<Response>((resolve) => {
					answer = () => resolve(delivered.serve(delivered.index.url))
				})
		)
		const button = screen.getByRole("button", { name: "Try again" })
		button.focus()
		fireEvent.click(button)
		await waitFor(() => expect(answer).toBeDefined())
		expect(button).toBeInTheDocument()
		expect(button).toHaveFocus()
		expect(button).toHaveAttribute("aria-disabled", "true")
		// A second press while the first runs asks for nothing.
		fireEvent.click(button)
		await wait()
		const asked = delivered.fetch.mock.calls.filter(([url]) => url === delivered.index.url)
		expect(asked).toHaveLength(1)
		answer?.()
		expect(await screen.findByRole("checkbox", { name: "American alligator" })).toBeInTheDocument()
		expect(container.querySelector(".tracker-results")).toHaveFocus()
	})

	it("moves focus to Reload when Try again finds the index gone", async () => {
		failIndex()
		render(<Tracker locale="en" />)
		await notice(INDEX_OFFLINE)
		stubIndex(async () => new Response("Not found", { status: 404 }))
		fireEvent.click(screen.getByRole("button", { name: "Try again" }))
		expect(await notice(STALE)).toBeInTheDocument()
		await waitFor(() => expect(screen.getByRole("button", { name: "Reload" })).toHaveFocus())
	})

	it("shows the Reload notice when the index block is missing", async () => {
		document.getElementById("seed-index")?.remove()
		for (const node of document.querySelectorAll('script[type="application/json"]')) node.remove()
		render(<Tracker locale="en" />)
		expect(await notice(STALE)).toBeInTheDocument()
		expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument()
	})

	it("marks the index fallback busy with a loading cue", async () => {
		stubIndex(() => new Promise<Response>(() => {}))
		const { container } = render(<Tracker locale="en" />)
		const pending = container.querySelector(".index-pending") as HTMLElement
		expect(pending).toHaveAttribute("aria-busy", "true")
		expect(pending).toHaveTextContent("Loading your progress…")
	})
})
