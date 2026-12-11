// Search on the Dex front page (Dex search spec §3, §5.2). Plain DOM: the page renders every row,
// and this only toggles `hidden`. The query is never stored and never leaves the page.
import { matchesNormalized, normalize, SETTLE_MS } from "../model/search"
import { readSpoilerSetting } from "../model/spoilerSetting"

/** The slice of `window` the search reads. `window` satisfies it; the tests pass a fake. */
export interface DexSearchWindow {
	innerHeight: number
	addEventListener(type: "pageshow", listener: () => void): void
}

/** Fills `{name}` placeholders. A function as the replacement, so "$&" in a query stays text. */
function fill(template: string, vars: Record<string, string>): string {
	let text = template
	for (const [name, value] of Object.entries(vars)) text = text.replace(`{${name}}`, () => value)
	return text
}

export function wireDexSearch(root: HTMLElement, win: DexSearchWindow): void {
	const input = root.querySelector<HTMLInputElement>("[data-dex-input]")
	const cross = root.querySelector<HTMLElement>(".search-field [data-dex-clear]")
	const count = root.querySelector<HTMLElement>("[data-dex-count]")
	const status = root.querySelector<HTMLElement>("[data-dex-status]")
	const tiles = root.querySelector<HTMLElement>("[data-dex-tiles]")
	const results = root.querySelector<HTMLElement>("[data-dex-results]")
	const empty = root.querySelector<HTMLElement>("[data-dex-empty]")
	const emptyText = root.querySelector<HTMLElement>("[data-dex-empty-text]")
	if (!input || !cross || !count || !status || !tiles || !results || !empty || !emptyText) return

	const rows = [...results.querySelectorAll<HTMLElement>(":scope > li")]
	const searchOf = (row: HTMLElement) =>
		row.dataset.search ?? row.querySelector<HTMLElement>("[data-search]")?.dataset.search ?? ""
	const lines = root.querySelector<HTMLElement>("[data-dex-spoilers]")
	let setting = readSpoilerSetting()
	/** Rows a search Show revealed; a new query hides them again (spoiler switch spec §5). */
	let opened = new Set<HTMLElement>()
	const secret = (row: HTMLElement) => {
		const list = row.dataset.spoilerList
		return (
			list !== undefined &&
			setting.mode === "hide" &&
			!setting.lists.includes(list) &&
			!opened.has(row)
		)
	}
	const copy = {
		one: root.dataset.one ?? "",
		other: root.dataset.other ?? "",
		noMatch: root.dataset.noMatch ?? "",
		cleared: root.dataset.cleared ?? "",
		spoilerOne: root.dataset.spoilerOne ?? "",
		spoilerOther: root.dataset.spoilerOther ?? "",
		noneOne: root.dataset.spoilerNoneOne ?? "",
		noneOther: root.dataset.spoilerNoneOther ?? "",
		alsoOne: root.dataset.spoilerAlsoOne ?? "",
		alsoOther: root.dataset.spoilerAlsoOther ?? "",
		show: root.dataset.spoilerShow ?? "",
		named: root.dataset.spoilerNamed ?? "",
		shownOne: root.dataset.shownOne ?? "",
		shownOther: root.dataset.shownOther ?? "",
	}
	let timer: ReturnType<typeof setTimeout> | undefined

	// One writer for the status region: every write cancels what is pending, so the last event wins.
	const cancel = () => {
		clearTimeout(timer)
		timer = undefined
	}
	const say = (text: string) => {
		cancel()
		status.textContent = text
	}
	const sayLater = (text: string) => {
		cancel()
		timer = setTimeout(() => {
			timer = undefined
			status.textContent = text
		}, SETTLE_MS)
	}

	type Hits = Map<string, { label: string; rows: HTMLElement[] }>

	/** One line per list that holds hidden matches. Built with textContent: labels come from the
	 *  page and the query never reaches markup. */
	const renderLines = (hits: Hits) => {
		if (!lines) return
		lines.replaceChildren()
		for (const entry of hits.values()) {
			const n = entry.rows.length
			const vars = { count: String(n), list: entry.label }
			const p = document.createElement("p")
			p.className = "search-elsewhere spoiler-search"
			const text = document.createElement("span")
			text.textContent = fill(n === 1 ? copy.spoilerOne : copy.spoilerOther, vars)
			const button = document.createElement("button")
			button.type = "button"
			button.className = "spoiler-show"
			button.setAttribute("aria-controls", results.id)
			const label = document.createElement("span")
			label.setAttribute("aria-hidden", "true")
			label.textContent = copy.show
			const named = document.createElement("span")
			named.className = "visually-hidden"
			named.textContent = fill(copy.named, vars)
			button.append(label, named)
			button.addEventListener("click", () => {
				for (const row of entry.rows) opened.add(row)
				apply()
				entry.rows[0]?.querySelector<HTMLElement>("a")?.focus()
				say(fill(n === 1 ? copy.shownOne : copy.shownOther, { count: String(n) }))
			})
			p.append(text, " ", button)
			lines.append(p)
		}
		lines.hidden = hits.size === 0
	}

	/** Shows what the box holds. Returns the line a screen reader should hear, "" for an empty box. */
	const apply = (): string => {
		const query = input.value
		const active = normalize(query) !== ""
		let shown = 0
		const hiddenHits: Hits = new Map()
		for (const row of rows) {
			const hit = active && matchesNormalized(query, [searchOf(row)])
			const hide = hit && secret(row)
			row.hidden = !hit || hide
			if (hide) {
				const list = row.dataset.spoilerList ?? ""
				const entry = hiddenHits.get(list) ?? { label: row.dataset.spoilerLabel ?? "", rows: [] }
				entry.rows.push(row)
				hiddenHits.set(list, entry)
			} else if (hit) shown++
		}
		renderLines(hiddenHits)
		let hiddenCount = 0
		for (const entry of hiddenHits.values()) hiddenCount += entry.rows.length
		cross.hidden = query === ""
		tiles.hidden = active
		results.hidden = shown === 0
		count.hidden = shown === 0
		empty.hidden = !active || shown > 0 || hiddenHits.size > 0
		const vars = { count: String(hiddenCount) }
		if (shown > 0) {
			let line = fill(shown === 1 ? copy.one : copy.other, { count: String(shown) })
			if (hiddenCount > 0) {
				line += `. ${fill(hiddenCount === 1 ? copy.alsoOne : copy.alsoOther, vars)}`
			}
			count.textContent = line
			return line
		}
		count.textContent = ""
		if (!active) return ""
		if (hiddenCount > 0) return fill(hiddenCount === 1 ? copy.noneOne : copy.noneOther, vars)
		const line = fill(copy.noMatch, { query: query.trim() })
		emptyText.textContent = line
		return line
	}

	const clear = () => {
		input.value = ""
		apply()
		say(copy.cleared)
		input.focus()
	}

	// Enter hands focus to the results (as the tracker does, #89). The list starts right under the
	// field, so it stays on screen when a phone keyboard closes; I scroll only when it is not.
	const search = () => {
		const line = apply()
		if (line) say(line)
		if (results.hidden) return
		results.focus({ preventScroll: true })
		const top = results.getBoundingClientRect().top
		if (top < 0 || top >= win.innerHeight) results.scrollIntoView({ block: "start" })
	}

	input.addEventListener("input", () => {
		opened = new Set()
		const line = apply()
		// An emptied box empties the region too: a polite region does not repeat identical text, so
		// the same query typed again would otherwise be silent.
		if (line) sayLater(line)
		else say("")
	})
	input.addEventListener("keydown", (event) => {
		// The phone keyboard's Search key arrives as Enter. An Enter that commits an input method's
		// composition is still typing.
		if (event.key === "Enter" && !event.isComposing) {
			event.preventDefault()
			search()
			return
		}
		if (event.key !== "Escape" || input.value === "") return
		// Mine, not the browser's: a native clear would skip the "Search cleared" line.
		event.preventDefault()
		clear()
	})
	for (const button of root.querySelectorAll<HTMLButtonElement>("[data-dex-clear]")) {
		button.addEventListener("click", clear)
	}
	// A restored page (back/forward cache, or a value the browser refilled) must show what the box
	// says. Silent: the user did nothing new.
	win.addEventListener("pageshow", () => {
		// The switch may have changed on Settings while this page sat in the cache.
		setting = readSpoilerSetting()
		apply()
	})
	apply()
}
