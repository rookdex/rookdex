// The Dex and Sources pages' spoiler lines (spoiler switch spec §5): Show, the hash-link line and the
// bfcache re-apply. The pre-paint script (spoilers-prepaint.ts) did the first pass before paint.

import { openAncestors } from "../islands/tracker/hash"
import { openSpoilerLists, readSpoilerSetting } from "../model/spoilerSetting"

export interface SpoilerWindow {
	location: { hash: string }
	addEventListener(
		type: "pageshow" | "hashchange",
		listener: (event: { persisted?: boolean }) => void
	): void
}

export function wireSpoilers(doc: Document, win: SpoilerWindow): void {
	const status = doc.querySelector<HTMLElement>("[data-spoiler-status]")
	const gates = [...doc.querySelectorAll<HTMLDetailsElement>("details.tip-gate")]
	// A page with unlock tips and no spoiler items still needs the bfcache pass (plan A13).
	if (!status && gates.length === 0) return
	const linkLine = doc.querySelector<HTMLElement>("[data-spoiler-link]")
	const linkShow = linkLine?.querySelector<HTMLButtonElement>("[data-spoiler-link-show]")
	const wrappers = [...doc.querySelectorAll<HTMLElement>("[data-spoiler-list]")]
	const lines = [...doc.querySelectorAll<HTMLElement>("[data-spoiler-line]")]
	// Compared as strings, never put into a selector (spec §5).
	const inList = (nodes: HTMLElement[], attr: string, key: string) =>
		nodes.filter((node) => node.getAttribute(attr) === key)
	const say = (text: string) => {
		if (status) status.textContent = text
	}
	// The mode the pre-paint applied. Unlock tips follow only a change of mode, so a tip the reader
	// opened stays open after Back (plan A26).
	let mode = readSpoilerSetting().mode
	// Lists a Show opened for this page only because the save failed (spec §2): still open after Back.
	const unsaved = new Set<string>()

	/** The pre-paint's pass again, for a page the browser restored from the bfcache. */
	const apply = () => {
		const setting = readSpoilerSetting()
		const shows = (key: string | null) =>
			setting.mode === "show" || setting.lists.includes(key ?? "") || unsaved.has(key ?? "")
		for (const node of wrappers) node.hidden = !shows(node.getAttribute("data-spoiler-list"))
		for (const line of lines) line.hidden = shows(line.getAttribute("data-spoiler-line"))
		if (setting.mode !== mode) {
			for (const gate of gates) gate.open = setting.mode === "show"
			mode = setting.mode
		}
		checkHash()
	}

	const focus = (target: HTMLElement) => {
		target.tabIndex = -1
		target.focus()
	}

	/** Unhide, focus, then drop the line, in one task (plan P5). */
	const reveal = (key: string, focusId?: string) => {
		const list = inList(wrappers, "data-spoiler-list", key)
		for (const node of list) node.hidden = false
		const card =
			(focusId ? doc.getElementById(focusId) : null) ?? list[0]?.querySelector<HTMLElement>("[id]")
		if (card) {
			openAncestors(card)
			// A hash to an inner id has no card heading: the group's h2 takes focus (plan A14).
			const heading =
				card.querySelector<HTMLElement>("h3, h4") ??
				card.closest("section")?.querySelector<HTMLElement>("h2")
			if (heading) focus(heading)
		}
		for (const line of inList(lines, "data-spoiler-line", key)) line.hidden = true
		if (linkLine) linkLine.hidden = true
		const { saved } = openSpoilerLists([key])
		if (!saved) unsaved.add(key)
		if (!status) return
		const form =
			new Intl.PluralRules(doc.documentElement.lang || "en").select(list.length) === "one"
				? "one"
				: "other"
		const line = (status.dataset[form] ?? "").replace("{count}", String(list.length))
		say(saved ? line : `${line} ${status.dataset.blocked ?? ""}`)
	}

	for (const button of doc.querySelectorAll<HTMLButtonElement>("[data-spoiler-show]")) {
		const key = button.getAttribute("data-spoiler-show") ?? ""
		button.addEventListener("click", () => reveal(key))
		// Live only once it works (spec §5).
		button.hidden = false
	}

	/** A link to a hidden card (`#<item id>`) says why and offers Show (spec §5). */
	const checkHash = () => {
		if (!linkLine || !linkShow) return
		// A hashchange to a target that is not hidden clears a line left by the last one.
		linkLine.hidden = true
		let id = ""
		try {
			id = decodeURIComponent(win.location.hash.slice(1))
		} catch {
			return
		}
		const wrapper = (id ? doc.getElementById(id) : null)?.closest<HTMLElement>(
			"[data-spoiler-list]"
		)
		if (!wrapper?.hidden) return
		const key = wrapper.getAttribute("data-spoiler-list") ?? ""
		linkShow.onclick = () => reveal(key, id)
		linkShow.setAttribute("aria-controls", id)
		linkLine.hidden = false
		say(linkLine.querySelector("span")?.textContent ?? "")
	}

	win.addEventListener("pageshow", (event) => {
		if (event.persisted) apply()
	})
	win.addEventListener("hashchange", () => checkHash())
	checkHash()
}
