// Dev-only helper for the Play listing (Android spec §5). Screenshots a production build on a
// 360 × 640 phone at device scale 3 (1080 × 1920) in English and Norwegian, with a fresh browser
// profile and a few demo ticks, never real profiles. One command from the repo root:
// `node docs/android/screenshots.mjs` builds the current checkout with its commit (so Settings
// shows a commit, as production does, instead of "dev"), serves it with Wrangler on port 8797
// (SCREENSHOT_PORT to change it), takes the ten shots and stops the server. Pass an origin as the
// first argument to shoot a build that is already running instead. Never deployed.
// The harness started as a copy of docs/readme/capture.mjs on purpose: both are dev-only scripts.
// This one waits on page state instead of fixed delays and fails loudly when a shot is wrong.
import { spawn, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const browserPath =
	process.env.BROWSER_PATH ?? "C:/Program Files/BraveSoftware/Brave-Origin/Application/brave.exe"
const port = process.env.SCREENSHOT_PORT ?? "8797"
const base = process.argv[2] ?? `http://127.0.0.1:${port}`
const root = fileURLToPath(new URL("../../", import.meta.url))
const out = fileURLToPath(new URL("./screenshots/", import.meta.url))
const tickIndexes = [0, 1, 3, 4, 6, 8, 10, 12, 15]
// Where each shot should sit, tried in order: "top" is the top of the page, a start selector puts
// that block 16 px below the top edge, an end selector puts it 16 px above the tab bar. The first
// framing that pickScroll can make clean, within 40 px, wins.
const pages = [
	["1-hub", "", [{ start: "section.hub-state" }]],
	[
		"2-tracker",
		"tracker/",
		[{ start: "top" }, { start: "main h1" }, { start: "button.last-found" }],
	],
	// Vehicles, not animals: the animal cards sit 12 px apart, too close for the tab bar's edge.
	[
		"3-dex",
		"dex/vehicles/",
		[
			{ start: "top" },
			{ start: "main h1" },
			{ start: ".dex-card" },
			{ start: "section.dex-group" },
			{ end: "section.dex-group" },
		],
	],
	[
		"4-news",
		"news/",
		[
			{ start: "top" },
			{ start: "#confirmed" },
			{ start: ".fact-list > li" },
			{ start: '[aria-labelledby="rumours"] .rumour-list' },
		],
	],
	[
		"5-settings",
		"settings/",
		[
			{ start: "top" },
			{ start: '[aria-labelledby="settings-data"]' },
			{ start: "#about" },
			{ end: "#delete-data" },
		],
	],
]
const viewport = { width: 360, height: 640, deviceScaleFactor: 3 }

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const withTimeout = (promise, ms, what) =>
	Promise.race([
		promise,
		wait(ms).then(() => {
			throw new Error(`Timed out after ${ms / 1000} s: ${what}`)
		}),
	])

/** The HTTP status of the build's English home page, or 0 when nothing answers within 2 s. */
const status = async () => {
	try {
		return (await fetch(`${base}/en/`, { signal: AbortSignal.timeout(2000) })).status
	} catch {
		return 0
	}
}
/** Runs a command from the repo root through the shell, so `npm` and `npx` resolve on Windows. */
const run = (command, options = {}) =>
	spawn(command, { cwd: root, shell: true, stdio: "inherit", ...options })

let server
let serverLog = ""
/** Stops the server this script started, with the processes Wrangler starts under it. */
const stopServer = () => {
	if (!server || server.exitCode !== null) return
	try {
		if (process.platform === "win32") {
			spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"])
		} else {
			process.kill(-server.pid)
		}
	} catch {
		// The server already exited.
	}
}
// Every way out stops the server: a normal end, process.exit, a crash, Ctrl+C.
process.on("exit", stopServer)
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(130))

if (process.argv[2] === undefined) {
	if ((await status()) !== 0) {
		console.error(`Something already answers on ${base}. Stop it, or set SCREENSHOT_PORT.`)
		process.exit(1)
	}
	const git = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" }).stdout?.trim()
	const sha = git("rev-parse", "HEAD")
	if (!sha) {
		console.error("Could not read the commit with git rev-parse HEAD.")
		process.exit(1)
	}
	if (git("status", "--porcelain")) {
		console.warn(`Uncommitted changes: Settings will show ${sha.slice(0, 7)}, which lacks them.`)
	}
	const build = run("npm run build", {
		env: { ...process.env, GITHUB_SHA: sha, ASTRO_TELEMETRY_DISABLED: "1" },
	})
	const code = await new Promise((resolve) => build.on("exit", resolve))
	if (code !== 0) process.exit(code ?? 1)
	server = run(`npx wrangler dev --port ${port}`, {
		stdio: ["ignore", "ignore", "pipe"],
		detached: process.platform !== "win32",
		env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
	})
	server.stderr.on("data", (chunk) => {
		serverLog += chunk
	})
	const deadline = Date.now() + 60_000
	while ((await status()) !== 200) {
		if (server.exitCode !== null) {
			console.error(`Wrangler exited with code ${server.exitCode}:\n${serverLog}`)
			process.exit(1)
		}
		if (Date.now() > deadline) {
			console.error(`Wrangler did not serve ${base} within 60 s:\n${serverLog}`)
			process.exit(1)
		}
		await wait(500)
	}
} else if ((await status()) !== 200) {
	// Fail before starting a browser if nothing is serving the build.
	console.error(`No build at ${base}. Start it, or run this script without an origin.`)
	process.exit(1)
}

const profile = mkdtempSync(join(tmpdir(), "rookdex-capture-"))
const browser = spawn(browserPath, [
	"--headless",
	"--disable-gpu",
	"--no-first-run",
	"--hide-scrollbars",
	`--user-data-dir=${profile}`,
	"--remote-debugging-port=0",
	"about:blank",
])
let socket

/** PNG colour type from the IHDR chunk: 2 is RGB, 6 is RGBA. Play takes no alpha. */
const pngColourType = (buffer) => buffer[25]

try {
	const socketUrl = await withTimeout(
		new Promise((resolve, reject) => {
			browser.on("error", reject)
			browser.on("exit", (code) => reject(new Error(`Browser exited with code ${code}`)))
			browser.stderr.on("data", (chunk) => {
				const match = /ws:\/\/\S+/.exec(String(chunk))
				if (match) resolve(match[0])
			})
		}),
		15_000,
		`starting ${browserPath} (set BROWSER_PATH to another Chromium browser)`
	)
	// The page target can appear a moment after the debugger socket does.
	let target
	for (let attempt = 0; !target; attempt += 1) {
		if (attempt === 50) throw new Error("The browser opened no page to drive")
		const list = await (await fetch(`http://127.0.0.1:${new URL(socketUrl).port}/json/list`)).json()
		target = list.find((entry) => entry.type === "page")
		if (!target) await wait(100)
	}
	socket = new WebSocket(target.webSocketDebuggerUrl)
	await new Promise((resolve) => socket.addEventListener("open", resolve))

	let nextId = 0
	const pending = new Map()
	socket.addEventListener("message", (event) => {
		const message = JSON.parse(event.data)
		// Only replies to our own numbered requests resolve; protocol events carry no id.
		if (!Number.isInteger(message.id)) return
		const resolve = pending.get(message.id)
		if (typeof resolve !== "function") return
		pending.delete(message.id)
		resolve(message)
	})
	const send = (method, params = {}) =>
		withTimeout(
			new Promise((resolve, reject) => {
				nextId += 1
				pending.set(nextId, (message) =>
					message.error
						? reject(new Error(`${method}: ${message.error.message}`))
						: resolve(message)
				)
				socket.send(JSON.stringify({ id: nextId, method, params }))
			}),
			30_000,
			method
		)
	const evaluate = async (expression) => {
		const { result } = await send("Runtime.evaluate", {
			expression,
			awaitPromise: true,
			returnByValue: true,
		})
		if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception.description)
		return result.result.value
	}
	/** Polls a page expression until it is truthy. */
	const waitFor = async (expression, what, ms = 15_000) => {
		const deadline = Date.now() + ms
		while (Date.now() < deadline) {
			if (await evaluate(expression).catch(() => false)) return
			await wait(100)
		}
		throw new Error(`Timed out after ${ms / 1000} s waiting for ${what}`)
	}
	/** Navigates and waits until the page is loaded, its fonts are in and every island hydrated. */
	const open = async (url) => {
		await send("Page.navigate", { url })
		await waitFor(
			`location.href === ${JSON.stringify(url)} && document.readyState === "complete" &&
			document.fonts.status === "loaded" && !document.querySelector("astro-island[ssr]")`,
			url
		)
	}

	await send("Emulation.setDeviceMetricsOverride", { ...viewport, mobile: true })
	// First visit: let the service worker take control, and mark the one-time hints as seen.
	await open(`${base}/en/`)
	await waitFor(
		"navigator.serviceWorker.ready.then((r) => Boolean(r.active))",
		"the service worker"
	)
	await evaluate(
		`localStorage.setItem("rookdex.install-prompt-seen", "1"); localStorage.setItem("rookdex.persist-hint-seen", "1")`
	)
	mkdirSync(out, { recursive: true })
	for (const locale of ["en", "nb"]) {
		// Each language starts from a fresh profile, so the tracker shows its own default name
		// ("Player 1" / "Spiller 1"). The privacy page opens no database, so the delete is not blocked.
		await open(`${base}/en/privacy/`)
		await evaluate(`new Promise((resolve, reject) => {
			localStorage.removeItem("rookdex.active-profile")
			const request = indexedDB.deleteDatabase("rookdex")
			request.onsuccess = () => resolve(true)
			request.onerror = request.onblocked = () => reject(new Error("could not delete the database"))
		})`)
		await open(`${base}/${locale}/tracker/`)
		await waitFor(
			`document.querySelectorAll("input[type=checkbox]:not(:disabled)").length > ${Math.max(...tickIndexes)}`,
			"the tracker's checkboxes"
		)
		const ticked = await evaluate(`(async () => {
			const boxes = [...document.querySelectorAll("input[type=checkbox]")]
			for (const i of ${JSON.stringify(tickIndexes)}) {
				boxes[i].click()
				await new Promise((r) => setTimeout(r, 60))
			}
			return document.querySelectorAll("input[type=checkbox]:checked").length
		})()`)
		if (ticked !== tickIndexes.length) {
			throw new Error(`${locale}: ticked ${ticked} items, expected ${tickIndexes.length}`)
		}
		for (const [name, path, framings] of pages) {
			await open(`${base}/${locale}/${path}`)
			const scroll = await evaluate(`(${pickScroll})(${JSON.stringify(framings)})`)
			await evaluate(`window.scrollTo({ top: ${scroll.top}, behavior: "instant" })`)
			await waitFor(`Math.round(scrollY) === ${scroll.top}`, "the scroll to settle")
			// A tracker card measures its text only when it comes near the screen, so a card that
			// just landed in view gets its chevron a moment after the scroll.
			await waitFor(
				`[...document.querySelectorAll(".item-desc")].every((desc) => {
					const box = desc.getBoundingClientRect()
					if (box.bottom < 0 || box.top > innerHeight) return true
					if (desc.scrollHeight <= desc.clientHeight + 1) return true
					return desc.closest(".item").querySelector(".item-foot [popovertarget]") !== null
				})`,
				"the chevrons on the cut-off cards in view"
			)
			const { result } = await send("Page.captureScreenshot", { format: "png" })
			const png = Buffer.from(result.data, "base64")
			const width = png.readUInt32BE(16)
			const height = png.readUInt32BE(20)
			const file = `${locale}-${name}.png`
			if (width !== 1080 || height !== 1920 || pngColourType(png) !== 2) {
				throw new Error(`${file} is ${width}x${height}, colour type ${pngColourType(png)}`)
			}
			writeFileSync(join(out, file), png)
			console.log(`${file} 1080x1920 RGB, scrolled ${scroll.top} px (${scroll.anchor})`)
		}
	}
} catch (error) {
	console.error(error.message)
	process.exitCode = 1
} finally {
	socket?.close()
	if (browser.exitCode === null) {
		const exited = new Promise((resolve) => browser.once("exit", resolve))
		browser.kill()
		await Promise.race([exited, wait(5000)])
	}
	// The pipe on Wrangler's stderr keeps Node alive, so stop the server here, not only on exit.
	server?.stderr.destroy()
	stopServer()
	// Windows can hold the profile's files for a moment after the browser exits.
	rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}

/**
 * Runs in the page. Takes the framings for this page and returns the first one it can make
 * clean by moving at most 40 px: the top edge is the top of the page or clear of everything, and
 * the line where the fixed tab bar begins falls in a gap, clear of every text line and control.
 * Without this, the last line of text is cut in half by the tab bar.
 */
function pickScroll(framings) {
	const gap = 16
	const clearance = 4
	const reach = 40
	const tabbar = document.querySelector("nav.tabbar")
	const tabTop = tabbar.getBoundingClientRect().top
	const maxTop = document.documentElement.scrollHeight - innerHeight
	const page = (rect) => ({ top: rect.top + scrollY, bottom: rect.bottom + scrollY })
	const visible = (rect) => rect.width > 1 && rect.height > 1
	// Closed menus and popovers hide with visibility or opacity but keep their boxes.
	const shown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
	// The site header counts as one solid block: cutting through it looks broken too.
	const obstacles = [page(document.querySelector("header.site-header").getBoundingClientRect())]
	const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
	while (walker.nextNode()) {
		const node = walker.currentNode
		if (!node.textContent.trim() || tabbar.contains(node) || !shown(node.parentElement)) continue
		const range = document.createRange()
		range.selectNodeContents(node)
		for (const rect of range.getClientRects()) if (visible(rect)) obstacles.push(page(rect))
	}
	// Icons and bars always count. A link or button counts as a whole box only when it has a
	// visible border or background (the language button, the footer pill); a plain link is covered
	// by its text. Every drawn top or bottom edge counts too, so an edge never sits in a
	// sliver of card border or right against a row divider.
	const transparent = (colour) => colour === "transparent" || /(,|\/)\s*0\)$/.test(colour)
	for (const el of document.body.querySelectorAll("*")) {
		if (tabbar.contains(el) || !shown(el)) continue
		const rect = el.getBoundingClientRect()
		if (!visible(rect)) continue
		const style = getComputedStyle(el)
		const drawn = (side) =>
			Number.parseFloat(style[`border${side}Width`]) > 0 &&
			!transparent(style[`border${side}Color`])
		const filled = !transparent(style.backgroundColor)
		const painted = filled || ["Top", "Right", "Bottom", "Left"].some(drawn)
		if (
			el.matches("svg, img, [role=progressbar], progress, meter") ||
			(painted && el.matches("a, button, input, select"))
		) {
			obstacles.push(page(rect))
		}
		const box = page(rect)
		if (filled || drawn("Top")) obstacles.push({ top: box.top - 2, bottom: box.top + 2 })
		if (filled || drawn("Bottom")) obstacles.push({ top: box.bottom - 2, bottom: box.bottom + 2 })
	}
	const clear = (y) => obstacles.every((o) => y < o.top - clearance || y > o.bottom + clearance)

	for (const framing of framings) {
		const selector = framing.start ?? framing.end
		let wanted = 0
		if (selector !== "top") {
			const el = document.querySelector(selector)
			if (!el) throw new Error(`${selector} not found on ${location.pathname}`)
			const rect = page(el.getBoundingClientRect())
			wanted = framing.start ? rect.top - gap : rect.bottom + gap - tabTop
		}
		wanted = Math.round(Math.min(Math.max(wanted, 0), maxTop))
		for (let step = 0; step <= 2 * reach; step += 1) {
			const top = wanted + (step % 2 ? -1 : 1) * Math.ceil(step / 2)
			if (top < 0 || top > maxTop) continue
			if ((top === 0 || clear(top)) && clear(top + tabTop)) {
				return { top, anchor: `${framing.start ? "start" : "end"} ${selector}` }
			}
		}
	}
	// Name the clean ranges that do exist, so a new framing is quick to pick.
	const ranges = []
	for (let top = 0; top <= maxTop; top += 1) {
		const ok = (top === 0 || clear(top)) && clear(top + tabTop)
		const last = ranges.at(-1)
		if (ok && last && last[1] === top - 1) last[1] = top
		else if (ok) ranges.push([top, top])
	}
	const where = ranges.map(([from, to]) => `${from}-${to}`).join(", ") || "none"
	throw new Error(`no clean framing on ${location.pathname}; clean scroll ranges: ${where}`)
}
