// The Menu panel's placement and the closes `popover="auto"` lacks (guides-nav spec §2.2). The
// browser already opens and closes it on the Menu button, Esc, a tap outside and Android Back. A
// picked row navigates away, and pagehide closes it. This adds: focus leaving the panel and its
// button (WCAG 2.4.11), a scroll past the slack, any width change, and pagehide (the
// back/forward cache). The panel only exists below 768 px; from there the Menu pages are tabs in
// the row. Without this script the panel still opens and every link works.
import { PANEL_EDGE, SCROLL_SLACK } from "../model/panel"

/** The slice of `window` the panel reads. `window` satisfies it. */
export type MenuPanelWindow = Pick<
	Window,
	| "innerWidth"
	| "innerHeight"
	| "scrollY"
	| "addEventListener"
	| "removeEventListener"
	| "setTimeout"
>

type Toggle = Event & { newState?: string }

export function wireMenuPanel(panel: HTMLElement, button: HTMLElement, win: MenuPanelWindow): void {
	const nav = button.closest("nav")
	let unwatch = () => {}

	// Set before the panel shows, so it never paints in the CSS fallback spot first. The real bar,
	// not --tabbar-h, so the bottom edge sits on it and the top row stays reachable however tall
	// the bar is (plan P4).
	const place = (event: Toggle) => {
		if (event.newState !== "open" || !nav) return
		const bar = nav.getBoundingClientRect()
		panel.style.maxHeight = `${bar.top - PANEL_EDGE}px`
		panel.style.bottom = `${win.innerHeight - bar.top}px`
	}

	const watch = (event: Toggle) => {
		unwatch()
		if (event.newState !== "open") return
		const startY = win.scrollY
		const startWidth = win.innerWidth
		const close = () => panel.hidePopover?.()
		const onScroll = () => {
			if (Math.abs(win.scrollY - startY) > SCROLL_SLACK) close()
		}
		// Width only (P8): a turned phone moves the bar, and from 768 px the Menu item is gone. A
		// phone's toolbar showing or hiding changes the height alone and keeps the panel open.
		const onResize = () => {
			if (win.innerWidth !== startWidth) close()
		}
		// Only when focus lands on a control outside the panel and its button. Deferred, so focus
		// has landed and hiding never pulls it back to the button.
		const onFocusOut = (out: FocusEvent) => {
			const next = out.relatedTarget as Node | null
			if (next && !panel.contains(next) && next !== button) win.setTimeout(close, 0)
		}
		win.addEventListener("scroll", onScroll, { passive: true })
		win.addEventListener("resize", onResize)
		win.addEventListener("pagehide", close)
		panel.addEventListener("focusout", onFocusOut)
		button.addEventListener("focusout", onFocusOut)
		unwatch = () => {
			win.removeEventListener("scroll", onScroll)
			win.removeEventListener("resize", onResize)
			win.removeEventListener("pagehide", close)
			panel.removeEventListener("focusout", onFocusOut)
			button.removeEventListener("focusout", onFocusOut)
			unwatch = () => {}
		}
	}

	panel.addEventListener("beforetoggle", place)
	panel.addEventListener("toggle", watch)
}
