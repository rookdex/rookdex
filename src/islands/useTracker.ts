import { useEffect, useRef, useSyncExternalStore } from "react"
import type { SavedView } from "../model/savedView"
import {
	groupParam,
	setParam,
	showParam,
	type Tracker,
	type TrackerState,
	viewParams,
} from "../model/tracker"
import { writeTrackerView } from "./seenFlag"

/** Controller: subscribes to the model and boots it once. The tracker page and the hub both use it. */
export function useTrackerState(tracker: Tracker): TrackerState {
	const state = useSyncExternalStore(tracker.subscribe, tracker.getState, tracker.getState)

	useEffect(() => {
		tracker.init()
	}, [tracker])

	// Back and Forward can restore the page from the bfcache with its old state, so a tick made on
	// another page would look lost. Re-read the store whenever that happens, and whenever the page
	// comes back into view: the installed app resuming, or a return from a second tab that ticked.
	useEffect(() => {
		const onShow = (event: PageTransitionEvent) => {
			if (event.persisted) tracker.refresh()
		}
		// The shown profile stays (a dialog may be open on it). Only card text that failed offline
		// is tried again, and only while online: text from an older deploy needs a reload, so a
		// return to the tab never fetches it again or repeats its failure notice.
		const onVisible = () => {
			if (document.visibilityState === "visible") {
				tracker.refresh({ follow: false, retry: navigator.onLine ? "offline" : false })
			}
		}
		window.addEventListener("pageshow", onShow)
		document.addEventListener("visibilitychange", onVisible)
		return () => {
			window.removeEventListener("pageshow", onShow)
			document.removeEventListener("visibilitychange", onVisible)
		}
	}, [tracker])

	return state
}

// Always re-serialized from state; the raw parameter is never echoed back. Keyed on the string,
// so a new array with the same content writes nothing.
function useSearchParam(name: string, value: string | null): void {
	useEffect(() => {
		const url = new URL(window.location.href)
		if (value) url.searchParams.set(name, value)
		else url.searchParams.delete(name)
		window.history.replaceState(null, "", url)
	}, [name, value])
}

/** Mirrors the category selection to `?show=`. Tracker page only. */
export function useShowParam(selected: string[]): void {
	useSearchParam("show", showParam(selected))
}

/** Mirrors the group chips to `?group=`, beside `?show=` (spec §14.1). Tracker page only. */
export function useGroupParam(groups: string[]): void {
	useSearchParam("group", groupParam(groups))
}

/** Mirrors the type chips to `?set=`, beside `?show=` and `?group=` (filters spec §4). Tracker page only. */
export function useSetParam(sets: string[]): void {
	useSearchParam("set", setParam(sets))
}

/**
 * Saves the tiles, chips, types, mode and search text for the session, with the scroll position
 * and the cards on the page, so the tracker reopens as it was left. It writes when the page is
 * hidden (a link, the nav, a reload, the app going to the background) and on unmount, not on
 * every scroll. Tracker page only.
 */
export function useRememberView(
	selected: string[],
	groups: string[],
	sets: string[],
	query: string,
	several: boolean,
	cards: number,
	closed: ReadonlySet<string>
): void {
	const latest = useRef<Omit<SavedView, "scroll">>({ params: "", query: "", several: false })
	latest.current = {
		params: viewParams(selected, groups, sets) ?? "",
		query,
		several,
		cards,
		...(closed.size > 0 ? { closed: [...closed] } : {}),
	}

	useEffect(() => {
		const save = () => writeTrackerView({ ...latest.current, scroll: window.scrollY })
		const onVisibility = () => {
			if (document.visibilityState === "hidden") save()
		}
		window.addEventListener("pagehide", save)
		document.addEventListener("visibilitychange", onVisibility)
		return () => {
			window.removeEventListener("pagehide", save)
			document.removeEventListener("visibilitychange", onVisibility)
			save()
		}
	}, [])
}
