import {
	type KeyboardEvent,
	type RefObject,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react"
import { createPortal } from "react-dom"
import type { Translate } from "../../i18n"
import type { Profile } from "../../model/schema"

interface Props {
	profiles: Profile[]
	current: Profile | undefined
	onSwitch: (id: string) => void
	// The actions are optional: the hub shows the menu in switch mode with none of them
	// (dashboard spec §4). Each one given becomes a menu item.
	onNew?: () => void
	onRename?: () => void
	onEdition?: () => void
	onExport?: () => void
	onImport?: () => void
	onDelete?: () => void
	onDeleted?: () => void
	/** Adds a "Manage profiles" link under the profiles; the hub points it at the tracker. */
	manageHref?: string
	t: Translate
	/** The parent may own the trigger ref so a dialog opened from the menu can return focus to it. */
	triggerRef?: RefObject<HTMLButtonElement | null>
	/** Renders into the element with this id when it exists (the tracker's title row), in place otherwise. */
	slotId?: string
}

const ITEMS = '[role^="menuitem"]'

/** The profile's first character as the eye sees it: a whole emoji or a letter with its combining
 *  mark, upper-cased for the page's language (spec §5.5). */
export function initial(name: string, lang?: string): string {
	const trimmed = name.trim()
	if (trimmed === "") return ""
	const first =
		typeof Intl.Segmenter === "function"
			? new Intl.Segmenter(lang, { granularity: "grapheme" })
					.segment(trimmed)
					[Symbol.iterator]()
					.next().value?.segment
			: undefined
	return (first ?? Array.from(trimmed)[0]).toLocaleUpperCase(lang)
}

/** The room the open menu keeps from each screen edge, in px: the page's own gutter at 320 px. */
export const MENU_EDGE = 16

/** A trigger in the right half of the screen opens its menu leftwards, toward the middle. */
function onRightHalf(trigger: { left: number; right: number }, viewport: number) {
	return (trigger.left + trigger.right) / 2 > viewport / 2
}

/**
 * Where the open menu's left edge goes, in viewport px. It hangs from the trigger and opens toward
 * the middle of the screen: from the trigger's right edge when the trigger sits in the right half,
 * from its left edge otherwise. Then it shifts back inside the edges, and if it is still too wide,
 * its left edge (where the text starts) wins.
 */
export function menuLeft(
	trigger: { left: number; right: number },
	width: number,
	viewport: number
) {
	const preferred = onRightHalf(trigger, viewport) ? trigger.right - width : trigger.left
	return Math.max(MENU_EDGE, Math.min(preferred, viewport - MENU_EDGE - width))
}

/**
 * Keeps the open menu on screen at every width and text size: at most the viewport minus the edges
 * wide, placed by `menuLeft`, against `.profile-menu`. The width is the longest line between those
 * bounds, measured and then fixed (rounded up, so that line never wraps), because an absolute box
 * with an auto width shrinks to its narrow host. A name breaks only at the cap. A menu opening
 * leftwards is held by `right`, so it follows its host's right edge (the tracker's slot, the hub's
 * corner chip) the way a fixed `right: 0` did.
 */
function placeMenu(list: HTMLElement, button: HTMLElement) {
	const viewport = document.documentElement.clientWidth
	const host = list.parentElement
	if (viewport === 0 || !host) return
	const space = viewport - 2 * MENU_EDGE
	Object.assign(list.style, {
		left: "0px",
		right: "auto",
		width: "max-content",
		minWidth: `min(14rem, ${space}px)`,
		maxWidth: `${space}px`,
	})
	const width = Math.min(Math.ceil(list.getBoundingClientRect().width), space)
	const hostBox = host.getBoundingClientRect()
	const trigger = button.getBoundingClientRect()
	const left = menuLeft(trigger, width, viewport)
	list.style.width = `${width}px`
	if (onRightHalf(trigger, viewport)) {
		list.style.left = "auto"
		list.style.right = `${hostBox.right - (left + width)}px`
	} else {
		list.style.left = `${left - hostBox.left}px`
	}
}

/** The page's language; the hub renders on the server too, where there is no document. */
function pageLang(): string | undefined {
	return typeof document === "undefined" ? undefined : document.documentElement.lang || undefined
}

/**
 * Menu button (WAI-ARIA pattern): arrows move, Escape closes and returns focus to the trigger,
 * Tab closes and returns focus to the trigger too, so the browser's own Tab moves on from there
 * instead of from `body` (which would land at the top of the page).
 */
export function ProfileMenu({
	profiles,
	current,
	onSwitch,
	onNew,
	onRename,
	onEdition,
	onExport,
	onImport,
	onDelete,
	onDeleted,
	manageHref,
	t,
	triggerRef,
	slotId,
}: Props) {
	const [open, setOpen] = useState(false)
	// Read once: the island is client-only and the slot is server HTML, so it exists from the start.
	const [slot] = useState(() => (slotId ? document.getElementById(slotId) : null))
	const name = current?.name ?? ""
	const ownTrigger = useRef<HTMLButtonElement>(null)
	const trigger = triggerRef ?? ownTrigger
	const menu = useRef<HTMLUListElement>(null)
	const menuId = useId()

	function close() {
		setOpen(false)
		trigger.current?.focus()
	}

	function run(action: () => void) {
		close()
		action()
	}

	useEffect(() => {
		if (!open) return
		menu.current?.querySelector<HTMLElement>(ITEMS)?.focus()
		function onPointerDown(event: PointerEvent) {
			const target = event.target as Node
			if (!menu.current?.contains(target) && !trigger.current?.contains(target)) {
				setOpen(false)
			}
		}
		document.addEventListener("pointerdown", onPointerDown)
		return () => document.removeEventListener("pointerdown", onPointerDown)
	}, [open, trigger])

	// Before paint, so the menu never flashes off screen. Again while it is open whenever the trigger
	// changes width (a font swap, a text-size change) or the page does (a resize, a turn, a scrollbar).
	useLayoutEffect(() => {
		if (!open) return
		function place() {
			if (menu.current && trigger.current) placeMenu(menu.current, trigger.current)
		}
		place()
		// The root's box follows the viewport width, so this also covers window resizes and turns.
		// jsdom has no ResizeObserver.
		const watcher = typeof ResizeObserver === "function" ? new ResizeObserver(place) : undefined
		if (trigger.current) watcher?.observe(trigger.current)
		watcher?.observe(document.documentElement)
		return () => watcher?.disconnect()
	}, [open, trigger])

	function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
		const items = [...(menu.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])]
		const index = items.indexOf(document.activeElement as HTMLElement)
		if (event.key === "Escape") {
			event.preventDefault()
			close()
		} else if (event.key === "ArrowDown") {
			event.preventDefault()
			items[(index + 1) % items.length]?.focus()
		} else if (event.key === "ArrowUp") {
			event.preventDefault()
			items[(index - 1 + items.length) % items.length]?.focus()
		} else if (event.key === "Tab") {
			// Not prevented: focus goes back to the trigger and the browser's Tab moves on from there.
			close()
		}
	}

	const actions = (
		[
			[t("profile.new"), onNew],
			[t("profile.rename"), onRename],
			[t("profile.edition"), onEdition],
			[t("profile.export"), onExport],
			[t("profile.import"), onImport],
			[t("profile.delete"), onDelete],
			[t("profile.deleted"), onDeleted],
		] as const
	).filter((entry): entry is readonly [string, () => void] => entry[1] !== undefined)
	const hasExtras = actions.length > 0 || manageHref !== undefined

	const menuButton = (
		<div className="profile-menu">
			<button
				ref={trigger}
				type="button"
				aria-label={t("profile.menu", { name })}
				aria-haspopup="menu"
				aria-expanded={open}
				aria-controls={menuId}
				onClick={() => setOpen((value) => !value)}
			>
				{/* Its own element at a fixed size, so a picture can replace the letter later. */}
				<span className="avatar" aria-hidden="true">
					{initial(name, pageLang())}
				</span>
				<span className="profile-name">{name}</span>
			</button>
			{open && (
				// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: WAI-ARIA menu button pattern; the list is the menu and its buttons are the items.
				<ul ref={menu} id={menuId} className="menu" role="menu" onKeyDown={onKeyDown}>
					{profiles.map((profile) => (
						<li key={profile.id} role="none">
							<button
								type="button"
								role="menuitemradio"
								aria-checked={profile.id === current?.id}
								onClick={() => run(() => onSwitch(profile.id))}
							>
								{profile.name}
							</button>
						</li>
					))}
					{hasExtras && (
						<li role="none">
							<hr />
						</li>
					)}
					{actions.map(([label, action]) => (
						<li key={label} role="none">
							<button type="button" role="menuitem" onClick={() => run(action)}>
								{label}
							</button>
						</li>
					))}
					{manageHref && (
						<li role="none">
							<a role="menuitem" href={manageHref}>
								{t("hub.manageProfiles")}
							</a>
						</li>
					)}
				</ul>
			)}
		</div>
	)

	// A portal keeps React's events and state, so the menu pattern and the dialogs are unchanged.
	return slot ? createPortal(menuButton, slot) : menuButton
}
