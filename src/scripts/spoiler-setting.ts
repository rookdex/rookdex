// The Spoilers section on Settings (spoiler switch spec §2). The box is checked while spoilers hide.
import { readSpoilerSetting, writeSpoilerMode } from "../islands/seenFlag"

/** Returns a sync that reads storage again; the page runs it after Delete all. */
export function wireSpoilerSetting(
	section: HTMLElement,
	win: { addEventListener(type: "pageshow", listener: () => void): void }
): () => void {
	const box = section.querySelector<HTMLInputElement>("[data-spoiler-switch]")
	const status = section.querySelector<HTMLElement>("[data-spoiler-status]")
	if (!box || !status) return () => {}
	const sync = () => {
		box.checked = readSpoilerSetting().mode === "hide"
		// A message about an earlier change no longer describes the box.
		status.textContent = ""
	}
	box.addEventListener("change", () => {
		const mode = box.checked ? "hide" : "show"
		const saved = writeSpoilerMode(mode)
		const said = mode === "hide" ? section.dataset.hidden : section.dataset.shown
		status.textContent = (saved ? said : section.dataset.blocked) ?? ""
	})
	// The browser may restore a stale box on Back; storage is what holds (plan Review Focus 3).
	win.addEventListener("pageshow", sync)
	return sync
}
