// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
	LATER_KEY,
	RECHECK_AFTER,
	RELOAD_FALLBACK,
	type UpdateEnv,
	type WorkerLike,
	wireUpdateNotice,
} from "./update-notice"

class FakeWorker extends EventTarget implements WorkerLike {
	state = "installing"
	postMessage = vi.fn()
	become(state: string) {
		this.state = state
		this.dispatchEvent(new Event("statechange"))
	}
}

class FakeRegistration extends EventTarget {
	waiting: FakeWorker | null = null
	installing: FakeWorker | null = null
	active: object | null = null
	update = vi.fn((): Promise<unknown> => Promise.resolve())
}

class FakeContainer extends EventTarget {
	controller: object | null = null
}

function memoryStorage() {
	const map = new Map<string, string>()
	return {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => {
			map.set(key, value)
		},
	}
}

function setup(options: {
	controller?: boolean
	waiting?: boolean
	installing?: boolean
	active?: boolean
	storage?: UpdateEnv["storage"]
	/** Adds Settings' "Check for updates" row to the page. */
	check?: boolean
	/** Runs after the markup exists and before the script wires, for state the page already had. */
	beforeWire?: () => void
	/** A worker took over between the page's first script and the wiring. */
	takenOver?: boolean
}) {
	document.body.innerHTML = `
		<button id="field">field</button>
		<div data-update-notice data-text="A new version is ready" data-busy="Updating…" hidden>
			<p>A new version is ready</p>
			<button type="button" data-update-reload>Reload</button>
			<button type="button" data-update-later>Later</button>
		</div>
		<p role="status" data-update-status></p>
		${
			options.check
				? `<div data-update-check data-checking="Checking…" data-current="Up to date" data-ready="New version ready" data-failed="Couldn't check" hidden>
					<span role="status" data-update-check-status></span>
					<button type="button" data-update-check-button>Check for updates</button>
				</div>`
				: ""
		}`
	document.documentElement.style.removeProperty("--notice-h")
	const container = new FakeContainer()
	container.controller = options.controller === false ? null : {}
	const registration = new FakeRegistration()
	if (options.waiting) registration.waiting = new FakeWorker()
	if (options.installing) registration.installing = new FakeWorker()
	if (options.active) registration.active = {}
	const reload = vi.fn()
	const deferred: (() => void)[] = []
	const timers: { at: number; task: () => void }[] = []
	const clock = { now: 0 }
	const store = memoryStorage()
	options.beforeWire?.()
	const startController = container.controller
	if (options.takenOver) container.controller = {}
	wireUpdateNotice(document, {
		container,
		startController,
		registration,
		storage: options.storage ?? (() => store),
		reload,
		defer: (task) => deferred.push(task),
		after: (ms, task) => timers.push({ at: clock.now + ms, task }),
		now: () => clock.now,
	})
	const card = document.querySelector<HTMLElement>("[data-update-notice]") as HTMLElement
	const live = document.querySelector<HTMLElement>("[data-update-status]") as HTMLElement
	const flush = () => {
		for (const task of deferred.splice(0)) task()
	}
	const click = (selector: string) =>
		(document.querySelector(selector) as HTMLButtonElement).click()
	/** Moves the clock on and runs every timer that is due. */
	const advance = (ms: number) => {
		clock.now += ms
		for (const timer of timers.filter((t) => t.at <= clock.now)) {
			timers.splice(timers.indexOf(timer), 1)
			timer.task()
		}
	}
	return { container, registration, reload, card, live, flush, click, store, advance }
}

beforeEach(() => {
	vi.restoreAllMocks()
})

describe("update notice (feedback spec §10.3)", () => {
	it("never shows on a first visit, when no worker controls the page", () => {
		const { card } = setup({ controller: false, waiting: true })
		expect(card.hidden).toBe(true)
	})

	it("shows for a worker already waiting, and announces on the next task", () => {
		const { card, live, flush } = setup({ waiting: true })
		expect(card.hidden).toBe(false)
		expect(live.textContent).toBe("")
		flush()
		expect(live.textContent).toBe("A new version is ready")
	})

	it("shows when a worker that was installing at startup finishes", () => {
		const { card, registration } = setup({ installing: true })
		expect(card.hidden).toBe(true)
		registration.installing?.become("installed")
		expect(card.hidden).toBe(false)
	})

	it("shows when an update is found later", () => {
		const { card, registration } = setup({})
		const worker = new FakeWorker()
		registration.installing = worker
		registration.dispatchEvent(new Event("updatefound"))
		worker.become("installed")
		expect(card.hidden).toBe(false)
	})

	it("never moves focus when it appears", () => {
		const field = () => document.getElementById("field") as HTMLElement
		const { registration } = setup({ installing: true })
		field().focus()
		registration.installing?.become("installed")
		expect(document.activeElement).toBe(field())
	})

	it("posts SKIP_WAITING to the worker waiting at click time, not the one it first saw", () => {
		const { registration, click } = setup({ waiting: true })
		const first = registration.waiting as FakeWorker
		const newer = new FakeWorker()
		registration.waiting = newer
		click("[data-update-reload]")
		expect(newer.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" })
		expect(first.postMessage).not.toHaveBeenCalled()
	})

	it("reloads at once when another tab already switched", () => {
		const { registration, click, reload } = setup({ waiting: true })
		registration.waiting = null
		click("[data-update-reload]")
		expect(reload).toHaveBeenCalledOnce()
	})

	it("says it is updating at once, keeps the button focusable and announces it", () => {
		const { click, live, flush } = setup({ waiting: true })
		flush()
		const button = document.querySelector("[data-update-reload]") as HTMLButtonElement
		button.focus()
		click("[data-update-reload]")
		expect(button.getAttribute("aria-disabled")).toBe("true")
		expect(button.disabled).toBe(false)
		expect(button.textContent).toBe("Updating…")
		expect(document.activeElement).toBe(button)
		expect(live.textContent).toBe("Updating…")
	})

	it("ignores further clicks while it updates", () => {
		const { registration, click } = setup({ waiting: true })
		const waiting = registration.waiting as FakeWorker
		click("[data-update-reload]")
		click("[data-update-reload]")
		expect(waiting.postMessage).toHaveBeenCalledOnce()
	})

	it("turns Later off while it updates, since the take-over reloads the page anyway", () => {
		const { card, click, store } = setup({ waiting: true })
		click("[data-update-reload]")
		const later = document.querySelector("[data-update-later]") as HTMLButtonElement
		expect(later.getAttribute("aria-disabled")).toBe("true")
		click("[data-update-later]")
		expect(card.hidden).toBe(false)
		expect(store.getItem(LATER_KEY)).toBeNull()
	})

	it("reloads anyway when the new version has not taken over in time", () => {
		const { click, reload, advance } = setup({ waiting: true })
		click("[data-update-reload]")
		advance(RELOAD_FALLBACK - 1)
		expect(reload).not.toHaveBeenCalled()
		advance(1)
		expect(reload).toHaveBeenCalledOnce()
	})

	it("reloads only once when the new version takes over before the fallback", () => {
		const { container, click, reload, advance } = setup({ waiting: true })
		click("[data-update-reload]")
		container.dispatchEvent(new Event("controllerchange"))
		advance(RELOAD_FALLBACK)
		expect(reload).toHaveBeenCalledOnce()
	})

	it("reloads a page an old worker served when the new one took over before it listened", () => {
		expect(setup({ takenOver: true }).reload).toHaveBeenCalledOnce()
		expect(setup({}).reload).not.toHaveBeenCalled()
		expect(setup({ controller: false, takenOver: true }).reload).not.toHaveBeenCalled()
	})

	it("reloads once when the new version takes over", () => {
		const { container, reload } = setup({ waiting: true })
		container.dispatchEvent(new Event("controllerchange"))
		container.dispatchEvent(new Event("controllerchange"))
		expect(reload).toHaveBeenCalledOnce()
	})

	it("treats the first install's claim as no update, then reloads on the next change", () => {
		const { container, reload } = setup({ controller: false })
		container.dispatchEvent(new Event("controllerchange"))
		expect(reload).not.toHaveBeenCalled()
		container.dispatchEvent(new Event("controllerchange"))
		expect(reload).toHaveBeenCalledOnce()
	})

	it("hides on Later for the rest of the tab's session", () => {
		const first = setup({ waiting: true })
		first.flush()
		first.click("[data-update-later]")
		expect(first.card.hidden).toBe(true)
		expect(first.live.textContent).toBe("")
		expect(first.store.getItem(LATER_KEY)).toBe("1")
		const storage = () => first.store
		const again = setup({ waiting: true, storage })
		expect(again.card.hidden).toBe(true)
	})

	it("survives blocked storage: Later still hides, and the notice can return", () => {
		const blocked = () => {
			throw new DOMException("blocked", "SecurityError")
		}
		const first = setup({ waiting: true, storage: blocked })
		expect(first.card.hidden).toBe(false)
		first.click("[data-update-later]")
		expect(first.card.hidden).toBe(true)
		expect(setup({ waiting: true, storage: blocked }).card.hidden).toBe(false)
	})

	it("sends focus back to where it was when Later hides the card", () => {
		setup({ waiting: true })
		const field = document.getElementById("field") as HTMLElement
		const later = document.querySelector<HTMLElement>("[data-update-later]") as HTMLElement
		field.focus()
		later.focus()
		later.click()
		expect(document.activeElement).toBe(field)
	})

	it("sends focus back to a control that already had it when the script wired", () => {
		setup({
			waiting: true,
			beforeWire: () => (document.getElementById("field") as HTMLElement).focus(),
		})
		const field = document.getElementById("field") as HTMLElement
		const later = document.querySelector<HTMLElement>("[data-update-later]") as HTMLElement
		later.focus()
		later.click()
		expect(document.activeElement).toBe(field)
	})

	it("reloads a hard-reloaded tab (no controller, an active worker) when the update takes over", () => {
		const { container, reload } = setup({ controller: false, active: true })
		container.dispatchEvent(new Event("controllerchange"))
		expect(reload).toHaveBeenCalledOnce()
	})

	it("asks for a newer worker when the tab comes back and the last check is an hour old", () => {
		const { registration, advance } = setup({})
		const visibility = vi.spyOn(document, "visibilityState", "get")
		const toggle = (state: "visible" | "hidden") => {
			visibility.mockReturnValue(state)
			document.dispatchEvent(new Event("visibilitychange"))
		}
		toggle("hidden")
		advance(RECHECK_AFTER - 1)
		toggle("visible")
		expect(registration.update).not.toHaveBeenCalled()
		toggle("hidden")
		advance(1)
		toggle("visible")
		expect(registration.update).toHaveBeenCalledOnce()
		toggle("hidden")
		toggle("visible")
		expect(registration.update).toHaveBeenCalledOnce()
	})

	it("checks again when the clock was set back", () => {
		const { registration, advance } = setup({})
		advance(-RECHECK_AFTER * 24)
		vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
		document.dispatchEvent(new Event("visibilitychange"))
		expect(registration.update).toHaveBeenCalledOnce()
	})

	it("counts a check from Settings toward the hourly limit", async () => {
		const { registration, advance, click } = setup({ check: true })
		advance(RECHECK_AFTER)
		click("[data-update-check-button]")
		await vi.waitFor(() => expect(registration.update).toHaveBeenCalledOnce())
		vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
		document.dispatchEvent(new Event("visibilitychange"))
		expect(registration.update).toHaveBeenCalledOnce()
	})

	it("stays quiet when that check fails, and tries again on the next return", async () => {
		const { registration, advance } = setup({})
		registration.update.mockRejectedValueOnce(new TypeError("offline"))
		advance(RECHECK_AFTER)
		vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
		document.dispatchEvent(new Event("visibilitychange"))
		await Promise.resolve()
		expect(registration.update).toHaveBeenCalledOnce()
		advance(60_000)
		document.dispatchEvent(new Event("visibilitychange"))
		expect(registration.update).toHaveBeenCalledTimes(2)
	})

	it("sets --notice-h while visible and clears it when hidden (WCAG 2.4.11)", () => {
		const { click } = setup({ waiting: true })
		const root = document.documentElement
		expect(root.style.getPropertyValue("--notice-h")).toMatch(/^\d+px$/)
		click("[data-update-later]")
		expect(root.style.getPropertyValue("--notice-h")).toBe("")
	})
})

describe("Check for updates in Settings", () => {
	const row = () => document.querySelector<HTMLElement>("[data-update-check]") as HTMLElement
	const status = () => row().querySelector("[data-update-check-status]")?.textContent
	const check = () => row().querySelector<HTMLButtonElement>("[data-update-check-button]")?.click()
	/** Lets the awaited update() and the steps after it run. */
	const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

	it("shows the row once the service worker is registered", () => {
		setup({ check: true })
		expect(row().hidden).toBe(false)
	})

	it("says it is checking, then that this is the newest version", async () => {
		const { registration, card } = setup({ check: true })
		check()
		expect(status()).toBe("Checking…")
		await settle()
		expect(registration.update).toHaveBeenCalledTimes(1)
		expect(status()).toBe("Up to date")
		expect(card.hidden).toBe(true)
	})

	it("shows the notice for a new version, even after Later, and speaks once", async () => {
		const { registration, card, live, flush, store } = setup({ check: true })
		store.setItem(LATER_KEY, "1")
		const worker = new FakeWorker()
		registration.update.mockImplementation(() => {
			registration.installing = worker
			registration.dispatchEvent(new Event("updatefound"))
			return Promise.resolve()
		})
		check()
		await settle()
		expect(status()).toBe("Checking…")
		registration.installing = null
		registration.waiting = worker
		worker.become("installed")
		await settle()
		flush()
		expect(status()).toBe("New version ready")
		expect(card.hidden).toBe(false)
		// The row's status speaks; the notice's own region stays quiet, so it is said once.
		expect(live.textContent).toBe("")
	})

	it("reports a worker that was already waiting as ready", async () => {
		const { card } = setup({ check: true, waiting: true })
		check()
		await settle()
		expect(status()).toBe("New version ready")
		expect(card.hidden).toBe(false)
	})

	it("says it could not check when update() fails, offline for one", async () => {
		const { registration } = setup({ check: true })
		registration.update.mockImplementation(() => Promise.reject(new TypeError("offline")))
		check()
		await settle()
		expect(status()).toBe("Couldn't check")
	})

	it("says it could not check when the new version failed to install", async () => {
		const { registration } = setup({ check: true })
		const worker = new FakeWorker()
		registration.update.mockImplementation(() => {
			registration.installing = worker
			return Promise.resolve()
		})
		check()
		worker.become("redundant")
		await settle()
		expect(status()).toBe("Couldn't check")
	})

	it("ignores clicks while a check runs", async () => {
		const { registration } = setup({ check: true })
		check()
		check()
		await settle()
		expect(registration.update).toHaveBeenCalledTimes(1)
	})
})
