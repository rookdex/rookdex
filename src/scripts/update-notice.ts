// The "new version is ready" notice (feedback spec §10.3). The new service worker waits; this
// shows the notice, sends SKIP_WAITING on Reload and reloads every open tab once when the new
// version takes over. It also wires Settings' "Check for updates" row when the page has one, and
// asks for a newer worker when a tab comes back and the last check is an hour old. Everything the browser
// owns comes in through `env`, so it is testable.

export const LATER_KEY = "rookdex.update-later"
/** The card's gap to the tab bar or the screen edge, added to its height for scroll padding. */
const GAP = 16
/** How long Reload waits for the new version to take over before it reloads the page anyway.
 *  Longer than the old worker may stay busy with a page refresh (REFRESH_TIMEOUT in sw.js): a
 *  reload any sooner is served by the old worker, and the take-over can then land before the
 *  reloaded page listens for it, which would leave that page on the old build. */
export const RELOAD_FALLBACK = 12_000
/** How old the last check may be before a tab coming back into view asks for a newer worker. */
export const RECHECK_AFTER = 60 * 60 * 1000

export interface WorkerLike extends EventTarget {
	readonly state: string
	postMessage(message: unknown): void
}

export interface UpdateEnv {
	container: EventTarget & { readonly controller: unknown }
	/** The worker that controlled the page when its scripts first ran, before register() resolved. */
	startController: unknown
	registration: EventTarget & {
		readonly waiting: WorkerLike | null
		readonly installing: WorkerLike | null
		readonly active: unknown
		update(): Promise<unknown>
	}
	storage: () => Pick<Storage, "getItem" | "setItem"> | undefined
	reload: () => void
	defer: (task: () => void) => void
	/** Runs `task` once, `ms` from now. */
	after: (ms: number, task: () => void) => void
	now: () => number
}

export function wireUpdateNotice(doc: Document, env: UpdateEnv): void {
	const card = doc.querySelector<HTMLElement>("[data-update-notice]")
	const live = doc.querySelector<HTMLElement>("[data-update-status]")
	const reloadButton = card?.querySelector<HTMLButtonElement>("[data-update-reload]")
	const laterButton = card?.querySelector<HTMLButtonElement>("[data-update-later]")
	if (!card || !live || !reloadButton || !laterButton) return
	const root = doc.documentElement

	// A first install's clients.claim() also fires controllerchange; only a change after the page
	// already had a controller is an update. This covers a tab kept open from the first install.
	// A hard reload leaves a page without a controller while a worker is active; that page reloads too.
	let hadController = Boolean(env.container.controller || env.registration.active)
	let reloading = false
	const reloadOnce = () => {
		if (reloading) return
		reloading = true
		env.reload()
	}
	env.container.addEventListener("controllerchange", () => {
		if (!hadController) {
			hadController = true
			return
		}
		reloadOnce()
	})
	// A page that an old worker served can see the new one take over before this listens: Reload's
	// fallback does that when the old worker is slow to let go. That page runs the old build, whose
	// files the new version just deleted, so it reloads.
	if (env.startController && env.container.controller !== env.startController) reloadOnce()

	const laterChosen = () => {
		try {
			return env.storage()?.getItem(LATER_KEY) === "1"
		} catch {
			return false
		}
	}

	// Re-measured on resize: a rotated phone can wrap the card taller than it first was.
	const measure = () => root.style.setProperty("--notice-h", `${card.offsetHeight + GAP}px`)

	// True while a check from Settings runs: its own status line speaks, so the notice stays quiet.
	let checking = false

	/** `asked`: the visitor pressed Check for updates, which outranks an earlier Later. */
	const show = (asked = false) => {
		if (!card.hidden) return
		if (!asked && (!env.container.controller || laterChosen())) return
		card.hidden = false
		measure()
		if (checking) return
		// Filled on the next task, once the region is known to be in the tree, so it is announced
		// once. Showing never moves focus.
		env.defer(() => {
			live.textContent = card.dataset.text ?? ""
		})
	}

	const hide = () => {
		card.hidden = true
		live.textContent = ""
		root.style.removeProperty("--notice-h")
	}

	const watch = (worker: WorkerLike) => {
		worker.addEventListener("statechange", () => {
			if (worker.state === "installed") show()
		})
	}

	if (env.registration.waiting) show()
	// register() resolves after load, so updatefound may already have fired for this worker.
	if (env.registration.installing) watch(env.registration.installing)
	env.registration.addEventListener("updatefound", () => {
		if (env.registration.installing) watch(env.registration.installing)
	})
	doc.defaultView?.addEventListener("resize", () => {
		if (!card.hidden) measure()
	})

	// Taking over can wait on the old worker finishing a page download, so the button says it is
	// busy at once, and the page reloads anyway if the new version has not taken over in time.
	// aria-disabled, not disabled: the button keeps focus, and a screen reader hears the new label.
	let updating = false
	reloadButton.addEventListener("click", () => {
		if (updating) return
		updating = true
		const busy = card.dataset.busy ?? ""
		// Later is out too: the new version is already asked to take over, which reloads the page.
		reloadButton.setAttribute("aria-disabled", "true")
		laterButton.setAttribute("aria-disabled", "true")
		reloadButton.textContent = busy
		live.textContent = busy
		measure()
		// Read now: a newer deploy may have replaced the worker the notice first saw.
		const waiting = env.registration.waiting
		if (!waiting) {
			reloadOnce()
			return
		}
		waiting.postMessage({ type: "SKIP_WAITING" })
		env.after(RELOAD_FALLBACK, reloadOnce)
	})

	// An installed app resumed from the background may never navigate, which is when the browser
	// looks for a new worker on its own. At most one check an hour.
	// The wall clock, because it keeps running while a phone sleeps (performance.now() does not on
	// Android). A clock set back counts as stale.
	let lastCheck = env.now()
	doc.addEventListener("visibilitychange", () => {
		const now = env.now()
		const elapsed = now - lastCheck
		if (doc.visibilityState !== "visible" || (elapsed >= 0 && elapsed < RECHECK_AFTER)) return
		const previous = lastCheck
		lastCheck = now
		env.registration.update().catch(() => {
			// Offline or a server error: the next return tries again.
			lastCheck = previous
		})
	})

	// Hiding the focused Later button would drop focus on <body>. Focus goes back to where it was
	// before it entered the card. Focus that was already on a control when this wired is kept too.
	const active = doc.activeElement
	let returnTo: HTMLElement | null =
		active instanceof HTMLElement && active !== doc.body && !card.contains(active) ? active : null
	doc.addEventListener("focusin", (event) => {
		const target = event.target as HTMLElement
		if (!card.contains(target)) returnTo = target
	})

	wireUpdateCheck(doc, env, {
		show: () => show(true),
		setChecking: (value) => {
			checking = value
			if (value) lastCheck = env.now()
		},
		isChecking: () => checking,
	})

	laterButton.addEventListener("click", () => {
		if (updating) return
		const hadFocus = card.contains(doc.activeElement)
		hide()
		if (hadFocus && returnTo?.isConnected) returnTo.focus()
		try {
			env.storage()?.setItem(LATER_KEY, "1")
		} catch {
			// Blocked storage: the notice can come back on the next page.
		}
	})
}

/** Resolves once a worker that is still installing has installed or failed. */
function settled(worker: WorkerLike | null): Promise<void> {
	if (worker?.state !== "installing") return Promise.resolve()
	return new Promise((resolve) => {
		worker.addEventListener("statechange", () => {
			if (worker.state !== "installing") resolve()
		})
	})
}

/**
 * Settings' "Check for updates" row. Shown only once a service worker is registered, since this
 * runs from that registration. update() asks the server for a newer worker; a new version shows
 * the notice above, and the row's status line says which way it went.
 */
function wireUpdateCheck(
	doc: Document,
	env: UpdateEnv,
	notice: { show(): void; setChecking(value: boolean): void; isChecking(): boolean }
): void {
	const row = doc.querySelector<HTMLElement>("[data-update-check]")
	const status = row?.querySelector<HTMLElement>("[data-update-check-status]")
	const button = row?.querySelector<HTMLButtonElement>("[data-update-check-button]")
	if (!row || !status || !button) return
	row.hidden = false

	button.addEventListener("click", async () => {
		if (notice.isChecking()) return
		notice.setChecking(true)
		status.textContent = row.dataset.checking ?? ""
		let result: "current" | "ready" | "failed"
		try {
			await env.registration.update()
			const installing = env.registration.installing
			await settled(installing)
			// A new worker that failed to install (the server still answering from the last build, for
			// one) means a newer version exists but could not be fetched: not "up to date".
			if (env.registration.waiting) result = "ready"
			else result = installing?.state === "redundant" ? "failed" : "current"
		} catch {
			result = "failed"
		}
		if (result === "ready") notice.show()
		notice.setChecking(false)
		status.textContent = row.dataset[result] ?? ""
	})
}
