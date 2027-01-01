import {
	type ChangeEvent,
	Fragment,
	type ReactNode,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react"
import { flushSync } from "react-dom"
import { type Locale, seedLabel, seedLang, seedPlace, translator } from "../i18n"
import { type Edition, hiddenByEdition } from "../model/edition"
import { hubPhase } from "../model/launch"
import { activeProfiles, deletedProfiles } from "../model/profiles"
import { openingView } from "../model/savedView"
import {
	type EmptyState,
	emptyState,
	normalize,
	type SearchView,
	type SpoilerMatch,
} from "../model/search"
import { perSet } from "../model/sets"
import { hiddenBySpoilers } from "../model/spoilers"
import { countItems, groupKey, perCategory, perGroup, recentFinds, shown } from "../model/stats"
import {
	chipGroups,
	chipSets,
	listChunks,
	namesSeveral,
	parseGroups,
	parseSets,
	parseShow,
	tapSpoken,
} from "../model/tracker"
import { categoryIds, indexItems, type SeedIndex } from "../model/trackItems"
import type { ImportResult } from "../model/transfer"
import { downloadJson } from "../scripts/download"
import { buildTracker } from "./buildTracker"
import { IndexGate } from "./IndexGate"
import { NAME_SLOT, Named } from "./Named"
import {
	BACKUP_REMINDER_TICKS,
	type BackupLog,
	backupDue,
	backupStart,
	HINT_SEEN_KEY,
	readBackupLog,
	readTrackerView,
	recordBackup,
	setBackupTicks,
	snoozeBackupReminder,
	writeFlag,
} from "./seenFlag"
import { CategoryNav } from "./tracker/CategoryNav"
import { DeleteDialog } from "./tracker/DeleteDialog"
import { DeletedDialog } from "./tracker/DeletedDialog"
import { EditionDialog } from "./tracker/EditionDialog"
import { hashItemId, hashTarget, openAncestors } from "./tracker/hash"
import { ImportDialog } from "./tracker/ImportDialog"
import { cardsThrough, ItemList, listCards } from "./tracker/ItemList"
import { jumpable, LastFound } from "./tracker/LastFound"
import { NameDialog } from "./tracker/NameDialog"
import { ProfileMenu } from "./tracker/ProfileMenu"
import { SearchBar } from "./tracker/SearchBar"
import { StatsRail } from "./tracker/StatsRail"
import { useFill } from "./tracker/useFill"
import { useFolds } from "./tracker/useFolds"
import { useLiveStatus } from "./tracker/useLiveStatus"
import { useSearch } from "./tracker/useSearch"
import {
	useGroupParam,
	useRememberView,
	useSetParam,
	useShowParam,
	useTrackerState,
} from "./useTracker"

export const HINT_KEY = HINT_SEEN_KEY

interface Props {
	locale: Locale
}

// The phone keyboard closes after focus leaves the field, and the page height or the browser's
// pan changes under it as it goes. One scroll at Enter left the list mid-screen on my phone, so
// the scroll repeats on each viewport resize until the keyboard has settled, or until the user
// touches or scrolls the page themselves.
const KEYBOARD_SETTLE_MS = 1000
// Not keydown: the Enter that started this is still bubbling up to window.
const USER_SCROLL = ["touchstart", "wheel"] as const

function scrollToStart(element: HTMLElement) {
	const scroll = () => element.scrollIntoView({ block: "start" })
	scroll()
	const viewport = window.visualViewport
	if (!viewport) return
	const stop = () => {
		clearTimeout(timer)
		viewport.removeEventListener("resize", scroll)
		for (const type of USER_SCROLL) window.removeEventListener(type, stop)
	}
	const timer = setTimeout(stop, KEYBOARD_SETTLE_MS)
	viewport.addEventListener("resize", scroll)
	for (const type of USER_SCROLL) window.addEventListener(type, stop, { passive: true })
}

// Draws the card's ring where the browser skips :focus-visible (after a click or a page load, in
// Chromium); the mark goes when the checkbox loses focus.
function markCard(box: HTMLElement) {
	const card = box.closest(".item")
	if (!card) return
	card.setAttribute("data-arrived", "")
	box.addEventListener("blur", () => card.removeAttribute("data-arrived"), { once: true })
}

// The arrival steps for a linked item: open what holds it, mark the card, focus the checkbox and
// center it. Never throws into React: a browser without scrollIntoView options still got the focus.
function arriveAt(box: HTMLElement) {
	try {
		openAncestors(box)
		markCard(box)
		box.focus({ preventScroll: true, focusVisible: true })
		box.scrollIntoView({ block: "center" })
	} catch {
		// See above.
	}
}

const NO_IDS: ReadonlySet<string> = new Set()
/** No search Show in effect. */
const NOT_OPENED = { query: "", ids: NO_IDS }
/** The Hide found switch in the search row: a fallback focus target after a Show (plan P6). */
const HIDE_FOUND_SELECTOR = ".tracker .search-row .search-toggle"

// A reader's own move. Not `scroll`: a programmatic scroll fires it too.
const USER_MOVE = ["wheel", "touchstart", "keydown", "pointerdown"] as const

/** Set once the user scrolls, touches, clicks or presses a key on the page. */
function useUserMoved(): RefObject<boolean> {
	const moved = useRef(false)
	useEffect(() => {
		const detach = () => {
			for (const type of USER_MOVE) window.removeEventListener(type, mark)
		}
		const mark = () => {
			moved.current = true
			detach()
		}
		for (const type of USER_MOVE) window.addEventListener(type, mark, { passive: true })
		return detach
	}, [])
	return moved
}

interface ViewProps extends Props {
	index: SeedIndex
	/** The list container. Owned by the root, so the index gate can focus it after Try again. */
	results: RefObject<HTMLDivElement | null>
	/** Whether the user has moved on the page since it opened, the index wait included. */
	moved: RefObject<boolean>
}

/** Island root. `client:only`: once the seed index is in, the first render reads the URL and
 *  IndexedDB. The page and every test render this. */
export function Tracker({ locale }: Props) {
	const { t } = translator(locale)
	const results = useRef<HTMLDivElement>(null)
	const moved = useUserMoved()
	return (
		<IndexGate
			fallback={
				<div className="index-pending" aria-busy="true">
					<p className="visually-hidden">{t("tracker.loading")}</p>
				</div>
			}
			t={t}
			focusTarget={results}
		>
			{(index) => <TrackerView locale={locale} index={index} results={results} moved={moved} />}
		</IndexGate>
	)
}

function TrackerView({ locale, index, results, moved }: ViewProps) {
	const { t, plural } = translator(locale)
	// Read once: the filters, search and scroll the tracker opens with (saved view or the URL).
	const [startView] = useState(() => openingView(window.location, readTrackerView()))
	// Every item in the index, before the edition seam.
	const [allItems] = useState(() => indexItems(index))
	const [tracker] = useState(() => {
		const selected = parseShow(startView.search, categoryIds(allItems))
		const groups = parseGroups(startView.search, chipGroups(allItems, selected))
		const sets = parseSets(startView.search, chipSets(allItems, index.groups, selected, groups))
		return buildTracker(t("profile.defaultName"), index, {
			selected,
			groups,
			sets,
			// A view that names several opens in Select several, so the screen matches the link.
			several: startView.several || namesSeveral(selected, groups, sets),
			chunks: true,
		})
	})
	const state = useTrackerState(tracker)
	// The headers after the edition seam: an Ultimate profile's totals include its Ultimate items.
	const groupMeta = useMemo(
		() =>
			new Map(
				state.seedGroups.map((g) => [groupKey(g.category, g.id), { sets: g.sets, total: g.total }])
			),
		[state.seedGroups]
	)
	// Cards render once their text is in, so no card grows under the reader (data delivery plan).
	const chunkView = listChunks(state)
	useShowParam(state.selected)
	useGroupParam(state.groups)
	useSetParam(state.sets)
	// The item a Dex or Sources back link points at stays visible on arrival, even if found.
	const [arrival] = useState(() => hashItemId(window.location.hash) ?? undefined)
	// Ids a search Show revealed, with the query it was made under. useSearch reads them only while
	// that query stands, so a new query hides them in the same render (spoiler switch spec §5).
	const [opened, setOpened] = useState<{ query: string; ids: ReadonlySet<string> }>(NOT_OPENED)
	const search = useSearch({ ...state, opened }, arrival, startView.query)
	// Ruling 9 and I4: only categories the model revealed show cards or chips, in list order, so a
	// late or failed chunk never paints a card above one already on screen.
	const revealed = new Set(chunkView.revealed)
	// Memoized on the view and the revealed list, so the list items below hold between renders.
	const shownCards = useMemo(
		() => search.view.visible.filter((item) => chunkView.revealed.includes(item.category)),
		[search.view.visible, chunkView.revealed]
	)
	const searching = normalize(search.query) !== ""
	// Without a query, each list with hidden items ends in a more-hidden line; with one, the search
	// lines speak instead (spoiler switch spec §5).
	const lineIds = useMemo(
		() => (searching ? NO_IDS : new Set(search.view.spoilers.flatMap((match) => match.ids))),
		[searching, search.view.spoilers]
	)
	// The cards plus, in seed order, the hidden items that only count toward their list's line.
	const listItems = useMemo(() => {
		if (lineIds.size === 0) return shownCards
		const listedIds = new Set(shownCards.map((item) => item.id))
		return state.items.filter((item) => listedIds.has(item.id) || lineIds.has(item.id))
	}, [lineIds, shownCards, state.items])
	// The latest render's view, for a Show handler that reads the list right after its flushSync.
	const latestView = useRef({ reveal, shownCards, view: search.view })
	useLayoutEffect(() => {
		latestView.current = { reveal, shownCards, view: search.view }
	})
	// The store and every needed chunk are in.
	const dataReady = state.status === "ready" && chunkView.settled
	// Closed groups and sets. A closed group renders no cards, so the fill counts only the cards in
	// open groups.
	const folds = useFolds(search.query, state.groups, state.sets, startView.closed)
	const openCards =
		folds.closed.size === 0
			? shownCards.length
			: shownCards.filter((item) => !folds.closed.has(groupKey(item.category, item.group))).length
	// The first screen of cards renders at once and the rest as the reader scrolls toward them
	// (tracker scale). A new view starts again at the first screen. Folding a group is not a new view.
	const fill = useFill(
		openCards,
		JSON.stringify([state.selected, state.groups, state.sets, search.query, search.hideFound])
	)
	// The folds are saved with the view, so the count is the cards on the page with those groups closed.
	useRememberView(
		state.selected,
		state.groups,
		state.sets,
		search.query,
		state.several,
		Math.min(fill.limit, openCards),
		folds.closed
	)
	// Counted over every item, so a new step (a new limit) does not count them again.
	const groupCounts = useMemo(
		() => perGroup(state.items, state.records),
		[state.items, state.records]
	)
	const setCounts = useMemo(() => perSet(state.items, state.records), [state.items, state.records])
	// Back where the list was left, once it has loaded (the saved view's scroll position). Earlier
	// categories can be read while a later one loads, so once the user has moved, the page stays.
	// The cards the page had when it was left render first, or every card for a view saved without a
	// count, so the spot is there to scroll back to.
	const scrolled = useRef(false)
	useEffect(() => {
		if (scrolled.current || !dataReady) return
		// 0 is where a fresh page already sits, so there is nothing to restore.
		const top = startView.scroll ?? 0
		const cards = startView.cards ?? Number.POSITIVE_INFINITY
		if (top && !moved.current && fill.limit < Math.min(cards, openCards)) {
			fill.reach(cards)
			return
		}
		scrolled.current = true
		if (top && !moved.current) window.scrollTo({ top, behavior: "instant" })
	}, [dataReady, fill.limit, fill.reach, openCards, startView, moved])
	// A non-empty query was typed while the list could not be described yet.
	const unspoken = useRef(false)
	// The storage hint waits while a typed query is not yet described, and while one of the
	// tracker's modals makes the region behind it inert.
	const live = useLiveStatus(
		() => unspoken.current || document.querySelector(".tracker dialog[open]") !== null
	)
	// One message for every chunk that failed (spec §5): stale wins, because Reload fixes it.
	const notice = (() => {
		const { failed } = chunkView
		if (failed.length === 0) return ""
		if (failed.some((f) => f.reason === "stale")) return t("tracker.chunk.stale")
		const names = new Intl.ListFormat(locale, { type: "conjunction" }).format(
			failed.map((f) => seedLabel(t, "category", f.category))
		)
		return plural("tracker.chunk.offline", failed.length, { categories: names })
	})()
	const stale = chunkView.failed.some((f) => f.reason === "stale")
	const lastNotice = useRef("")
	// Spoken once per new text through the status line; the visible copy is not a live region.
	// When the notice goes (a retry has started), the region is emptied if it still holds it, so
	// the same text after a failed retry is a change a screen reader speaks.
	// biome-ignore lint/correctness/useExhaustiveDependencies: `live` is a new object each render; only a new text should speak
	useEffect(() => {
		if (notice) live.say(notice)
		else if (live.message !== "" && live.message === lastNotice.current) live.say("")
		lastNotice.current = notice
	}, [notice])
	// The persistence hint shows after the first write (phase 1b spec §5). A region added with its
	// text in it is not spoken, and the tracker keeps one status region, so the hint goes through
	// that line once it is quiet: after the tick's count, an import's result or a search result,
	// never in place of one. Like every message, it stays in the region until the next one, so
	// browse mode finds it twice until then; Got it empties it.
	const hintQueued = useRef(false)
	// biome-ignore lint/correctness/useExhaustiveDependencies: `live` is a new object each render; only the hint showing should speak
	useEffect(() => {
		if (!state.persistHint || hintQueued.current) return
		hintQueued.current = true
		live.sayWhenQuiet(t("tracker.persistHint"))
	}, [state.persistHint])
	const searchField = useRef<HTMLInputElement>(null)
	// From launch on the hub is the dashboard, so Overall links there (dashboard spec §4).
	const [hubHref] = useState(() => (hubPhase(new Date()) === "after" ? `/${locale}/` : undefined))
	const [dialog, setDialog] = useState<"new" | "rename" | "edition" | "delete" | "deleted" | null>(
		null
	)
	// Bumped per opening: the NameDialog keys on this alone, so its field resets on each opening
	// but the element is not remounted while it is closing (which would skip the focus return).
	const [opening, setOpening] = useState(0)
	// Owned here so dialogs opened from the menu can return focus to its button.
	const menuButton = useRef<HTMLButtonElement>(null)
	const fileInput = useRef<HTMLInputElement>(null)
	// The backup reminder (shown while set) and the last import's result, both in plain view. The
	// reminder is read on the first render, so it is in place before the list paints below it.
	const [nudge, setNudge] = useState<BackupLog | null>(() => {
		const log = readBackupLog()
		return backupDue(log) ? log : null
	})
	const [importNote, setImportNote] = useState("")
	const current = state.profiles.find((p) => p.id === state.profileId)
	const currentName = current?.name ?? ""

	// A return to the tab shows another profile when the shown one was deleted in another tab. A
	// dialog open on the old one closes, so Rename, Delete or Import into never lands on the new
	// one. The player's own switches and creates happen with no such dialog open.
	const shownProfile = useRef(state.profileId)
	useEffect(() => {
		if (shownProfile.current === state.profileId) return
		shownProfile.current = state.profileId
		if (dialog === "rename" || dialog === "edition" || dialog === "delete") setDialog(null)
		if (tracker.getState().pendingImport) tracker.cancelImport()
	}, [state.profileId, dialog, tracker])

	// Arriving from a Dex link or a Sources page back link (feedback spec §4): once, when the store
	// is ready and the checkboxes can take focus. focusVisible is passed because a focus right after
	// a page load counts as non-keyboard focus, so the ring would not draw. Chromium ignores focusVisible, so
	// the card is marked and styled while the checkbox keeps that focus. Nothing here may throw
	// into React: an uncaught error would unmount the whole Tracker, and the hash survives a reload.
	// A user who has moved since the page opened keeps their place: neither focus nor the page
	// jumps to the item under them. A target past the cards on the page renders every card up to it
	// first, worked out from the data; a target the list does not show is a hash for an item it
	// hides.
	const arrived = useRef(false)
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once, when the list is ready (the `arrived` ref); `live` is a new object each render
	useEffect(() => {
		if (!dataReady || arrived.current) return
		if (arrival === undefined || moved.current) {
			arrived.current = true
			return
		}
		const box = hashTarget(window.location.hash, document)
		if (!box) {
			const through = cardsTo(arrival)
			if (through > fill.limit) {
				fill.reach(through)
				return
			}
		}
		arrived.current = true
		try {
			if (box) return arriveAt(box)
			// The list does not show the target: say why when Hide spoilers or the edition hides it.
			// The spoiler line wins and never names the item (spoiler switch spec §5, edition spec §6).
			const current = tracker.getState()
			if (hiddenBySpoilers(allItems, arrival ?? "", current.spoilers)) live.say(t("spoilers.link"))
			else {
				const hidden = hiddenByEdition(allItems, arrival ?? "", current.edition)
				if (hidden) live.say(hiddenLine(hidden.name))
			}
		} catch {
			// A hash the page cannot read leaves the page as it is.
		}
	}, [dataReady, arrival, fill.limit, fill.reach, moved])

	// Spec §6: why a linked item is hidden. The item and both edition names are English words, so
	// each carries its own lang on a non-English page. The visible line and the status region share it.
	function hiddenLine(name: string): ReactNode {
		return (
			<Named
				text={t("edition.hiddenItem", {
					name: NAME_SLOT,
					ultimate: NAME_SLOT,
					standard: NAME_SLOT,
				})}
				name={[name, t("edition.ultimate"), t("edition.standardShort")]}
				lang={itemLang}
			/>
		)
	}

	// After "Change edition" shows a linked item that was hidden, the arrival steps run for it.
	// Set when saving, run once the dialog has given focus back to the menu button.
	const arriveAfterSave = useRef(false)
	// NVDA walk 03.12: written while the modal was still open, the line changed in a region the
	// modal made inert, and the screen reader went straight to the focused menu button. It is
	// written once the dialog has closed and focus has landed. Written at the same moment as the
	// focus move, NVDA's focus speech still cut it off (second NVDA walk 03.12), so it follows
	// SETTLE_MS later and is queued after the menu button is read.
	const savedEdition = useRef<Edition | undefined>(undefined)
	function afterEditionDialog() {
		const edition = savedEdition.current
		savedEdition.current = undefined
		if (arriveAfterSave.current) {
			arriveAfterSave.current = false
			const id = hashItemId(window.location.hash)
			const box = id === null ? null : reveal(id)
			if (box) arriveAt(box)
		}
		if (!edition) return
		live.sayLater(
			<Named
				text={t("edition.showing", { edition: NAME_SLOT })}
				name={t(`edition.${edition}`)}
				lang={itemLang}
			/>
		)
	}

	// The Last found row (spec §5.3). The card scrolls, not the checkbox: the checkbox sits 22 px
	// below the card's top, so a focus scroll would tuck the card under the sticky search row.
	// scroll-padding-top still clears the row for scrollIntoView. Instant: a focus move, not motion.
	// A card past the cards on the page renders every card up to it first: the reader asked for it.
	function jumpTo(id: string) {
		const box = reveal(id)
		if (!box) return
		openAncestors(box)
		markCard(box)
		box.focus({ preventScroll: true, focusVisible: true })
		box.closest(".item")?.scrollIntoView({ block: "start", behavior: "instant" })
	}

	/** How many cards the list renders up to and including the card for `id`, once its group is
	 *  open, or 0 when it does not show it. Worked out from the data, in the list's own order, so it
	 *  needs no card in the DOM. */
	function cardsTo(id: string): number {
		const order = categories.map((c) => c.id)
		return cardsThrough(listCards(shownCards, order, groupMeta), id, folds.closed)
	}

	/** Puts the card for `id` on the page at once: opens its group if the reader closed it, then
	 *  renders every card up to it. Returns its checkbox, or null when the list does not show it.
	 *  The set around it is opened by `openAncestors`, through the set's own toggle event. */
	function reveal(id: string): HTMLInputElement | null {
		const item = shownCards.find((card) => card.id === id)
		if (!item) return null
		const group = groupKey(item.category, item.group)
		if (folds.closed.has(group)) flushSync(() => folds.open([group]))
		if (!document.getElementById(`item-${id}`)) {
			const through = cardsTo(id)
			if (through > 0) flushSync(() => fill.reach(through))
		}
		const box = document.getElementById(`item-${id}`)
		return box instanceof HTMLInputElement ? box : null
	}

	/** A list's Show, from its line or from the hash-link line (spoiler switch spec §5, §7). The
	 *  items unhide, focus moves and the line leaves in this one handler (plan P5). `focusId` is
	 *  the linked item. */
	function showSpoilerList(key: string, focusId?: string) {
		const ids = new Set(
			state.items
				.filter((item) => item.spoilerHidden && groupKey(item.category, item.group) === key)
				.map((item) => item.id)
		)
		const elsewhere = view.elsewhere
		let saved = true
		flushSync(() => {
			saved = tracker.showSpoilers([key]).saved
		})
		const count = landAfterShow(ids, elsewhere, key, focusId)
		// A linked item the edition still hides: its line says why, in place of the count.
		const edition =
			focusId === undefined
				? undefined
				: hiddenByEdition(allItems, focusId, tracker.getState().edition)
		const line = edition ? hiddenLine(edition.name) : shownText(count)
		live.say(
			saved ? (
				line
			) : (
				<>
					{line} {t("spoilers.blocked")}
				</>
			)
		)
	}

	/** A search line's Show: these ids only, while the query stands, never saved (spec §5). */
	function showMatches(match: SpoilerMatch) {
		const elsewhere = view.elsewhere
		flushSync(() =>
			setOpened((old) => ({
				query: search.query,
				ids: new Set([...(old.query === search.query ? old.ids : []), ...match.ids]),
			}))
		)
		live.say(shownText(landAfterShow(new Set(match.ids), elsewhere, match.key)))
	}

	/**
	 * Focus after a Show, read from the list its flushSync rendered (plan P5, P6, P7, A9): the linked
	 * item's card, else the first revealed card; then the edition line when a link was shown, the
	 * group's summary, Clear filters (revealed matches outside the filters join that line), Hide
	 * found, and last the search field. Returns how many revealed items became visible, on the list
	 * or in the outside-your-filters count.
	 */
	function landAfterShow(
		ids: ReadonlySet<string>,
		elsewhereBefore: number,
		key: string,
		focusId?: string
	): number {
		const latest = latestView.current
		const cards = latest.shownCards.filter((item) => ids.has(item.id))
		const target = focusId ?? cards[0]?.id
		const box = target === undefined ? null : latest.reveal(target)
		if (box) arriveAt(box)
		else {
			const fallback =
				(focusId === undefined
					? null
					: document.querySelector<HTMLElement>(".edition-hidden button")) ??
				document.getElementById(`group-${key}`)?.closest("summary") ??
				document.querySelector<HTMLElement>(".search-elsewhere-btn") ??
				document.querySelector<HTMLElement>(HIDE_FOUND_SELECTOR) ??
				searchField.current
			fallback?.focus()
		}
		return cards.length + Math.max(latest.view.elsewhere - elsewhereBefore, 0)
	}

	/** What a Show says: how many items it made visible, or why none are when Hide found hides them. */
	function shownText(count: number): string {
		return count === 0 && search.hideFound
			? t("tracker.search.allFound")
			: plural("spoilers.shown", count)
	}

	/** A new query hides what a search Show revealed. Dropped here too, so typing the old query
	 *  again does not bring the reveal back. */
	function dropOpened() {
		if (opened.ids.size > 0) setOpened(NOT_OPENED)
	}

	function openDialog(kind: "new" | "rename" | "edition" | "delete" | "deleted") {
		// An old import or tick error would show under the radios of the edition dialog.
		if (kind === "edition") tracker.clearError()
		setOpening((n) => n + 1)
		setDialog(kind)
	}

	function closeDialog() {
		tracker.clearError()
		setDialog(null)
	}

	// Saves a file that holds every active profile (a backup): it stamps the date Settings shows
	// and starts the reminder's tick count again.
	function save(result: { filename: string; json: string }) {
		downloadJson(result.filename, result.json)
		recordBackup(new Date())
		showNudge(null)
	}

	// A one-profile export is a backup only when it is the only profile: with more, the others
	// are not in the file, so the reminder keeps counting and Settings keeps its date.
	async function exportNow() {
		const result = await tracker.exportProfile()
		if (!result) return
		if (result.complete) save(result)
		else downloadJson(result.filename, result.json)
	}

	/**
	 * The reminder's log when it is due, recounted from the store, so a purge or a cleared database
	 * never leaves a reminder about ticks that are gone. The recount reads every record, so it runs
	 * only while the count says due, or after an import (`recount`). An imported record counts by
	 * its own tick time like any other: one from before the last backup or Not now is in the file
	 * it came from, so only newer ones raise the count.
	 */
	async function dueLog(recount = false): Promise<BackupLog | null> {
		const before = readBackupLog()
		if (!recount && !backupDue(before)) return null
		const held = await tracker.countDoneSince(backupStart(before))
		// A backup or Not now while the store was read starts the count again: the recount is
		// about the old start, so it must not overwrite the new one.
		const latest = readBackupLog()
		const log =
			held === undefined || backupStart(latest) !== backupStart(before)
				? latest
				: setBackupTicks(held)
		return backupDue(log) ? log : null
	}

	// Checked once the store is open, again whenever the page comes back into view (a backup made
	// in Settings or another tab hides the reminder, ticks made on the hub can make it due), and
	// after an import. Only a reminder that turns up later than the page is spoken: on load it is
	// already in reading order above the list.
	const checkNudge = useRef((_options: { speak: boolean; recount: boolean }) => {})
	checkNudge.current = ({ speak, recount }) => {
		const shown = nudge !== null
		void dueLog(recount).then((log) => {
			showNudge(log)
			if (log && !shown && speak) live.say(nudgeText(log))
		})
	}
	useEffect(() => {
		if (state.status === "ready") checkNudge.current({ speak: false, recount: false })
	}, [state.status])
	useEffect(() => {
		const onVisible = () => {
			if (document.visibilityState === "visible" && tracker.getState().status === "ready") {
				checkNudge.current({ speak: true, recount: false })
			}
		}
		document.addEventListener("visibilitychange", onVisible)
		return () => document.removeEventListener("visibilitychange", onVisible)
	}, [tracker])

	// A notice's button leaves with the notice. Focus in the notice, or already lost to the page (a
	// click in Safari does not focus a button), moves to the profile menu button in the title row,
	// the home of Export. Focus on another control stays there. A lost focus came from a pointer,
	// which shows no focus ring, so that move does not scroll the page up to the title row.
	// An action that waits before the notice leaves passes `lostAtPress`: a focus lost during the
	// wait means the user clicked elsewhere on the page, so it stays too.
	function focusMenuFrom(notice: HTMLElement | null, lostAtPress = focusLost()) {
		const lost = lostAtPress && focusLost()
		if (lost || notice?.contains(document.activeElement)) {
			menuButton.current?.focus({ preventScroll: lost })
		}
	}

	function focusLost(): boolean {
		const focused = document.activeElement
		return !focused || focused === document.body || focused === document.documentElement
	}

	// The reminder as it is now, or gone. Focus inside it moves to the profile menu button first, so
	// it never falls back to <body>. Nobody pressed its buttons here, so a focus already on <body>
	// is where the page had it, and stays.
	const nudgeBox = useRef<HTMLParagraphElement>(null)
	function showNudge(log: BackupLog | null) {
		if (!log && nudgeBox.current?.contains(document.activeElement)) menuButton.current?.focus()
		setNudge(log)
	}

	function nudgeText(log: BackupLog): string {
		return t(log.at ? "tracker.backupNudge" : "tracker.backupNudgeFirst", { count: log.ticks })
	}

	async function backUpAll() {
		const lostAtPress = focusLost()
		const result = await tracker.exportAll()
		if (!result) return
		focusMenuFrom(nudgeBox.current, lostAtPress)
		save(result)
		live.say(t("tracker.backupSaved", { file: result.filename }))
	}

	function snoozeBackup() {
		focusMenuFrom(nudgeBox.current)
		snoozeBackupReminder()
		setNudge(null)
		live.say(t("tracker.backupSnoozed", { count: BACKUP_REMINDER_TICKS }))
	}

	function importText(results: ImportResult[]): string {
		const count = results.reduce((sum, r) => sum + r.count, 0)
		if (results.length === 1) return plural("tracker.imported", count, { name: results[0].name })
		const names = results.map((r) => r.name).join(", ")
		return plural("tracker.restored", count, { profiles: results.length, names })
	}

	async function saveName(name: string) {
		if (dialog === "rename" && current) await tracker.renameProfile(current.id, name)
		else await tracker.createProfile(name)
		if (!tracker.getState().error) setDialog(null)
	}

	// Focus goes back to the menu button through the dialog's returnTo; the status line then says
	// what the list now shows (edition spec §6). False keeps the dialog open on its error.
	async function saveEdition(edition: Edition): Promise<boolean> {
		await tracker.setEdition(edition)
		if (tracker.getState().error) return false
		// A hidden item the page was opened on is shown now: it gets the arrival steps once the
		// dialog has returned focus, so focus ends on the item and not on the menu button.
		arriveAfterSave.current =
			hiddenArrival !== undefined && !hiddenByEdition(allItems, hiddenArrival.id, edition)
		savedEdition.current = edition
		setDialog(null)
		search.resnapshot()
		return true
	}

	function deleteCurrent() {
		setDialog(null)
		if (current) tracker.deleteProfile(current.id)
	}

	async function onFile(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0]
		// Cleared first so picking the same file again still fires `change`.
		event.target.value = ""
		setImportNote("")
		if (file) await tracker.readImport(file)
	}

	const hintBox = useRef<HTMLParagraphElement>(null)
	function dismissHint() {
		focusMenuFrom(hintBox.current)
		writeFlag(HINT_KEY)
		tracker.dismissPersistHint()
		// Dismissed before it was said: never said. Said already: gone from the status line too, so
		// browse mode does not find a notice the reader put away.
		live.withdraw(t("tracker.persistHint"))
	}

	// The text that stands in for the list when it is empty (spec §4). "elsewhere" has none: the
	// list area shows only the outside-your-filters line, under any chip rows (R17).
	function emptyText(kind: EmptyState, query: string): string | undefined {
		if (kind === "no-match") return t("tracker.search.noMatch", { query: query.trim() })
		if (kind === "all-found") return t("tracker.search.allFound")
		return undefined
	}

	// Says what the screen shows: the same three empty states as the list (spec §4). Only called
	// with a non-empty query, so "none" here means the list has results.
	function resultsText(view: SearchView, query: string): string {
		const kind = emptyState(view, query)
		// Hidden matches are counted, never named (spoiler switch spec §5).
		const hidden = view.spoilers.reduce((sum, match) => sum + match.ids.length, 0)
		if (kind === "elsewhere") {
			const outside = t("tracker.search.resultsElsewhere", { count: view.elsewhere })
			return hidden > 0 ? `${outside} ${plural("spoilers.searchAlso", hidden)}` : outside
		}
		if (kind === "spoilers") return plural("spoilers.searchNone", hidden)
		const text = emptyText(kind, query)
		if (text !== undefined) {
			return kind === "all-found" && hidden > 0
				? `${text} ${plural("spoilers.searchAlso", hidden)}`
				: text
		}
		const results = plural("tracker.search.results", view.visible.length)
		return hidden > 0 ? `${results}. ${plural("spoilers.searchAlso", hidden)}` : results
	}

	// What to say for a view, or nothing. Nothing is spoken while a chunk is still on its
	// way. With a failed category, only a non-zero count is spoken: the view holds only categories
	// on screen, so it matches the list, while "No match" could be wrong with a category missing.
	function spoken(chunks: ReturnType<typeof listChunks>, view: SearchView, query: string) {
		if (!chunks.settled) return undefined
		if (chunks.failed.length > 0 && view.visible.length === 0) return undefined
		return resultsText(view, query)
	}

	/** "Showing {name}" for a plain tap that unpresses another or goes back a level (spec §2). */
	function sayShowing(before: string[], after: string[], key: string, name: string, all = false) {
		if (!state.several && tapSpoken(before, after, key, all)) {
			live.say(t("tracker.showing", { name }))
		}
	}

	// A typing result still pending would describe the old tiles.
	function pickCategory(id: string) {
		live.cancel()
		const before = state.selected
		tracker.pickCategory(id)
		const after = tracker.getState().selected
		const name = after.includes(id) ? seedLabel(t, "category", id) : t("tracker.all")
		sayShowing(before, after, id, name, true)
	}

	function pickAll() {
		live.cancel()
		const before = state.selected
		tracker.selectCategories([])
		if (!state.several && before.length > 0) {
			live.say(t("tracker.showing", { name: t("tracker.all") }))
		}
	}

	// A chip tap cancels a pending typing result, as a tile does. Ids are slugs, so a key splits
	// on "/" without ambiguity.
	function toggleGroup(key: string) {
		live.cancel()
		const before = state.groups
		tracker.toggleGroup(key)
		const after = tracker.getState().groups
		const [category, group] = key.split("/")
		const categoryName = seedLabel(t, "category", category)
		const name = after.includes(key)
			? `${categoryName}: ${seedLabel(t, "group", group)}`
			: categoryName
		sayShowing(before, after, key, name)
	}

	function toggleSet(key: string) {
		live.cancel()
		const before = state.sets
		tracker.toggleSet(key)
		const after = tracker.getState().sets
		const [category, group, set] = key.split("/")
		const groupName = seedLabel(t, "group", group)
		const name = after.includes(key)
			? `${groupName}: ${seedLabel(t, "set", set)}`
			: `${seedLabel(t, "category", category)}: ${groupName}`
		sayShowing(before, after, key, name)
	}

	function toggleSeveral() {
		const on = !state.several
		tracker.setSeveral(on)
		live.say(t(on ? "tracker.severalOn" : "tracker.severalOff"))
	}

	function onQuery(query: string) {
		dropOpened()
		search.setQuery(query)
		// An emptied box empties the region too: a polite region does not repeat identical text, so
		// the same query typed again would otherwise be silent.
		if (query.trim() === "") {
			unspoken.current = false
			live.say("")
		} else if (chunkView.settled) {
			unspoken.current = false
			const text = spoken(chunkView, search.viewFor({ query }), query)
			// Nothing to say still drops the last keystroke's pending count, which is out of date.
			if (text) live.sayLater(text)
			else live.cancel()
		} else {
			// A chunk is still on its way: the results are spoken once it lands.
			unspoken.current = true
			live.cancel()
		}
	}

	// Enter or the phone's Search key: the list already matches, so say it now and move focus
	// there. Leaving the field closes the phone keyboard, and the results are where the user
	// goes next, so a keyboard user's place moves forward instead of back to <body>.
	function finishSearch() {
		if (search.query.trim() !== "" && chunkView.settled) {
			unspoken.current = false
			const text = spoken(chunkView, search.view, search.query)
			if (text) live.say(text)
			else live.cancel()
		}
		const list = results.current
		if (!list) return
		// The browser's own focus scroll centers a long list and hides its first cards under the
		// sticky row. Scroll its start into view only when it is off screen, so a desktop page
		// with the list already showing stays put.
		list.focus({ preventScroll: true })
		const top = list.getBoundingClientRect().top
		const rowBottom = searchField.current?.closest(".search-row")?.getBoundingClientRect().bottom
		if (top < Math.max(rowBottom ?? 0, 0) || top >= window.innerHeight) scrollToStart(list)
	}

	function clearSearch() {
		dropOpened()
		search.clearQuery()
		live.say(t("tracker.search.cleared"))
	}

	function toggleHideFound() {
		const on = !search.hideFound
		search.toggleHideFound()
		live.say(
			on
				? t("tracker.search.hideFoundOn", {
						count: search.viewFor({ hideFound: true }).hiddenCount,
					})
				: t("tracker.search.hideFoundOff")
		)
	}

	// Clears the tiles, chips and types together (the model drops chips with their category); Hide
	// found and the query stay. The button disappears with its line, so focus goes to the field
	// rather than to <body>.
	function clearFilters() {
		live.cancel()
		tracker.selectCategories([])
		searchField.current?.focus()
		// selectCategories is synchronous: the state read here already has the new chunks, revealed
		// categories and their items, so only what the list will show is spoken, and nothing while it
		// loads.
		const next = tracker.getState()
		const nextChunks = listChunks(next)
		if (nextChunks.settled) {
			const view = search.viewFor({
				selected: [],
				groups: [],
				sets: [],
				revealed: next.revealed,
				items: next.items,
			})
			const text = spoken(nextChunks, view, search.query)
			if (text) live.say(text)
		} else if (search.query.trim() !== "") {
			unspoken.current = true
		}
	}

	// A tick is announced as before, and it cancels a pending typing result (spec §5). The tick
	// that makes a backup due adds the reminder to the same polite line; focus stays on the box.
	async function toggleItem(id: string, done: boolean) {
		live.cancel()
		setImportNote("")
		const before = tracker.getState().announcement
		// Held until the count is said, so a hint queued by this write waits for it (one per tick, so
		// overlapping ticks all finish first).
		const release = live.hold()
		try {
			await (done ? tracker.tick(id) : tracker.untick(id))
			const after = tracker.getState().announcement
			if (!after || after === before) return
			let text = t("tracker.announce", {
				category: seedLabel(t, "category", after.category),
				done: after.done,
				total: after.total,
			})
			const log = readBackupLog()
			if (done && !nudge && backupDue(log)) {
				setNudge(log)
				text = `${text}. ${nudgeText(log)}`
			} else if (nudge) {
				// Shown already: it keeps the count current, and leaves once the count is below the
				// line (an untick, or a backup or Not now in another window).
				showNudge(backupDue(log) ? log : null)
			}
			live.say(text)
		} finally {
			release()
		}
	}

	async function confirmImport(target: "current" | "new" | "all") {
		const release = live.hold()
		try {
			const results = await tracker.confirmImport(target)
			search.resnapshot()
			if (!results) return
			const text = importText(results)
			setImportNote(text)
			live.say(text)
			// The import can bring ticks newer than the last backup; the reminder is shown, not
			// spoken, so it does not cut off the import's own line.
			checkNudge.current({ speak: false, recount: true })
		} finally {
			release()
		}
	}

	// A restore keeps the current profile, but the list can change under a new snapshot (F16).
	async function restoreProfile(id: string) {
		await tracker.restoreProfile(id)
		search.resnapshot()
	}

	// Each of these walks every item, so they are worked out again only when the items or the
	// records change, not on every render (a scroll step, a spoken line).
	const counted = useMemo(
		() => ({
			perCategory: perCategory(shown(state.items), state.records),
			overall: countItems(state.items, state.records),
			recent: recentFinds(state.items, state.records),
		}),
		[state.items, state.records]
	)
	const categories = counted.perCategory.map((c) => ({
		...c,
		id: c.category,
		label: seedLabel(t, "category", c.category),
	}))
	const { overall, recent } = counted
	const categoryCounts = Object.fromEntries(categories.map((c) => [c.id, c]))
	const error = state.error ? t(`tracker.errors.${state.error}`) : ""
	const nameError = state.error === "name" ? error : ""
	// A failed edition write shows in its dialog, which stays open; the page line would sit behind it.
	const editionError = dialog === "edition" ? error : ""
	const pageError = state.error === "name" || dialog === "edition" ? "" : error

	const dexHref = `/${locale}/dex/`
	// Seed names and descriptions are English only, so a non-English page marks them as such.
	const itemLang = seedLang(locale)
	const { view } = search
	const chips = useMemo(
		() => chipGroups(state.items, state.selected),
		[state.items, state.selected]
	)
	const shownChips = new Map([...chips].filter(([id]) => revealed.has(id)))
	const setChips = useMemo(
		() => chipSets(state.items, state.seedGroups, state.selected, state.groups),
		[state.items, state.seedGroups, state.selected, state.groups]
	)
	const shownSetChips = new Map([...setChips].filter(([, row]) => revealed.has(row.category)))
	// Spec §6: a profile with no choice and an Ultimate item in a category on screen is asked, until
	// it chooses. It reads categories, not search results, so typing never moves the list.
	const showEditionNudge =
		dataReady &&
		current !== undefined &&
		state.edition === undefined &&
		state.items.some(
			(item) => item.edition === "ultimate" && !item.retired && revealed.has(item.category)
		)
	// Spoiler switch spec §5: a link to an item Hide spoilers hides. It wins over the edition line,
	// because that line names the item.
	const spoilerArrival =
		dataReady && arrival ? hiddenBySpoilers(allItems, arrival, state.spoilers) : undefined
	// Spec §6: a Dex or Sources link to an item this profile's edition hides.
	const hiddenArrival =
		!spoilerArrival && dataReady && arrival
			? hiddenByEdition(allItems, arrival, state.edition)
			: undefined
	// I9: no empty-state text while a needed chunk is on its way or has failed. The notice speaks then.
	const listSettled = chunkView.settled && chunkView.failed.length === 0
	const empty = emptyState({ ...view, visible: shownCards }, search.query)
	// A query typed while the list was loading is spoken once, when the list settles.
	// biome-ignore lint/correctness/useExhaustiveDependencies: `live` is a new object each render; only the list settling should speak
	useEffect(() => {
		if (!chunkView.settled || !unspoken.current) return
		unspoken.current = false
		const text = spoken(chunkView, search.view, search.query)
		if (search.query.trim() !== "" && text) live.sayLater(text)
		else live.cancel()
	}, [chunkView.settled])
	// Without a query, a list with hidden items keeps its more-hidden line on screen, so no empty
	// text ever stands in for it (spoiler switch spec §5).
	const moreLines = !searching && lineIds.size > 0
	const emptyMessage = listSettled && !moreLines ? emptyText(empty, search.query) : undefined
	// A chip or type row keeps its category on screen when no card is left (R17). A failed or
	// loading view with no chips shows only the notice and the reserve, never "Nothing here yet."
	// (amendment 6).
	const showList =
		shownChips.size > 0 ||
		shownSetChips.size > 0 ||
		(empty === "none" && (shownCards.length > 0 || listSettled)) ||
		moreLines

	if (state.status === "error") {
		return (
			<p className="tracker-alert" role="alert">
				{t("tracker.storageError")}
			</p>
		)
	}

	return (
		<div className="tracker" aria-busy={state.status === "loading"}>
			{state.status === "loading" && <p className="visually-hidden">{t("tracker.loading")}</p>}
			<SearchBar
				query={search.query}
				hideFound={search.hideFound}
				hiddenCount={view.hiddenCount}
				inputRef={searchField}
				onQuery={onQuery}
				onClear={clearSearch}
				onSearch={finishSearch}
				onToggleHideFound={toggleHideFound}
				t={t}
			/>
			{/* Not a live region: one added with its text in it is not spoken. The status line says it. */}
			{state.persistHint && (
				<p className="hint" ref={hintBox}>
					{t("tracker.persistHint")}{" "}
					<button type="button" onClick={dismissHint}>
						{t("tracker.dismiss")}
					</button>
				</p>
			)}
			{/* Not a live region: the tick that brings it speaks it once through the status line. */}
			{nudge && (
				<p className="hint backup-nudge" ref={nudgeBox}>
					<span>{nudgeText(nudge)}</span>{" "}
					<button type="button" onClick={backUpAll}>
						{t("tracker.backupNow")}
					</button>{" "}
					<button type="button" onClick={snoozeBackup}>
						{t("tracker.backupLater")}
					</button>
				</p>
			)}
			<div className="tracker-layout">
				<div className="tracker-top">
					{current && (
						<ProfileMenu
							triggerRef={menuButton}
							slotId="tracker-profile"
							profiles={activeProfiles(state.profiles)}
							current={current}
							onSwitch={tracker.switchProfile}
							onNew={() => openDialog("new")}
							onRename={() => openDialog("rename")}
							onEdition={() => openDialog("edition")}
							onExport={exportNow}
							onImport={() => fileInput.current?.click()}
							onDelete={() => openDialog("delete")}
							onDeleted={() => openDialog("deleted")}
							t={t}
						/>
					)}
				</div>
				<CategoryNav
					categories={categories}
					overall={overall}
					selected={state.selected}
					several={state.several}
					onPick={pickCategory}
					onAll={pickAll}
					onSeveral={toggleSeveral}
					allLabel={t("tracker.all")}
					navLabel={t("tracker.categories")}
					t={t}
				/>
				<LastFound
					find={recent[0]}
					canJump={jumpable(recent[0], shownCards, dataReady)}
					onJump={jumpTo}
					locale={locale}
					itemLang={itemLang}
					hiddenLabel={t("spoilers.hiddenItem")}
					t={t}
				/>
				<div
					className={chunkView.reserve ? "tracker-results pending" : "tracker-results"}
					id="tracker-results"
					ref={results}
					tabIndex={-1}
					aria-busy={!chunkView.settled}
				>
					{notice && (
						<p className="hint chunk-notice">
							<span>{notice}</span>
							{stale && (
								<>
									{" "}
									<button type="button" onClick={() => window.location.reload()}>
										{t("tracker.chunk.reload")}
									</button>
								</>
							)}
						</p>
					)}
					{spoilerArrival && (
						<p className="hint spoiler-hidden">
							<span>{t("spoilers.link")}</span>{" "}
							{/* A hint's button, like Change edition on the edition line below. */}
							<button
								type="button"
								aria-controls="tracker-results"
								onClick={() =>
									showSpoilerList(
										groupKey(spoilerArrival.category, spoilerArrival.group),
										spoilerArrival.id
									)
								}
							>
								<span aria-hidden="true">{t("spoilers.show")}</span>
								<span className="visually-hidden">{t("spoilers.showLink")}</span>
							</button>
						</p>
					)}
					{hiddenArrival && (
						<p className="hint edition-hidden">
							<span>{hiddenLine(hiddenArrival.name)}</span>{" "}
							<button type="button" onClick={() => openDialog("edition")}>
								{t("edition.change")}
							</button>
						</p>
					)}
					{/* Not a live region: it shows with the list, and choosing is one tap away. */}
					{showEditionNudge && (
						<p className="hint edition-nudge">
							<span>
								<Named
									text={t("edition.nudge", { edition: NAME_SLOT })}
									name={t("edition.ultimate")}
									lang={itemLang}
								/>
							</span>{" "}
							<button type="button" onClick={() => openDialog("edition")}>
								{t("edition.choose")}
							</button>
						</p>
					)}
					{showList && (
						<ItemList
							items={listItems}
							records={state.records}
							disabled={state.status !== "ready"}
							categoryLabel={(id) => seedLabel(t, "category", id)}
							groupLabel={(id) => seedLabel(t, "group", id)}
							categoryCounts={categoryCounts}
							groupCounts={groupCounts}
							groupMeta={groupMeta}
							setCounts={setCounts}
							closed={folds.closed}
							onFold={folds.onFold}
							setLabel={(id) => seedLabel(t, "set", id)}
							onToggle={toggleItem}
							order={categories.map((c) => c.id)}
							chips={shownChips}
							groups={state.groups}
							onToggleGroup={toggleGroup}
							setChips={shownSetChips}
							sets={state.sets}
							onToggleSet={toggleSet}
							dexHref={dexHref}
							itemLang={itemLang}
							limit={fill.limit}
							hiddenIds={lineIds}
							onShowSpoilers={showSpoilerList}
							t={t}
							plural={plural}
						/>
					)}
					{/* After the last card on the page: once it comes within a screen, more cards render. */}
					{showList && fill.limit < openCards && (
						<div ref={fill.sentinel} className="fill-more" aria-hidden="true" />
					)}
					{emptyMessage && <p className="item-empty">{emptyMessage}</p>}
					{listSettled && view.elsewhere > 0 && (
						<p className="search-elsewhere">
							{plural("tracker.search.elsewhere", view.elsewhere)}{" "}
							<button type="button" className="search-elsewhere-btn" onClick={clearFilters}>
								{t("tracker.search.showAll")}
							</button>
						</p>
					)}
					{/* Hidden matches per list: how many, never which (spoiler switch spec §5). */}
					{listSettled &&
						searching &&
						view.spoilers.map((match) => {
							const list = seedLabel(t, "group", match.group)
							return (
								<p key={match.key} className="search-elsewhere spoiler-search">
									<span>{plural("spoilers.search", match.ids.length, { list })}</span>{" "}
									<button
										type="button"
										className="spoiler-show"
										aria-controls="tracker-results"
										onClick={() => showMatches(match)}
									>
										<span aria-hidden="true">{t("spoilers.show")}</span>
										<span className="visually-hidden">
											{t("spoilers.showNamed", {
												count: match.ids.length,
												list: seedPlace(t, match.category, match.group),
											})}
										</span>
									</button>
								</p>
							)
						})}
				</div>
				<StatsRail
					overall={overall}
					recent={recent}
					hubHref={hubHref}
					locale={locale}
					itemLang={itemLang}
					hiddenLabel={t("spoilers.hiddenItem")}
					t={t}
				/>
			</div>
			<p className="visually-hidden" role="status" aria-live="polite">
				<Fragment key={live.key}>{live.message}</Fragment>
			</p>
			{importNote && <p className="tracker-note">{importNote}</p>}
			<p className="tracker-alert" role="alert">
				{pageError}
			</p>
			<NameDialog
				key={opening}
				open={dialog === "new" || dialog === "rename"}
				title={
					dialog === "rename"
						? t("profile.renameTitle", { name: currentName })
						: t("profile.newTitle")
				}
				initial={dialog === "rename" ? currentName : ""}
				error={nameError}
				t={t}
				onSave={saveName}
				onCancel={closeDialog}
			/>
			<EditionDialog
				key={`edition-${opening}`}
				open={dialog === "edition"}
				current={state.edition}
				error={editionError}
				t={t}
				onSave={saveEdition}
				onCancel={closeDialog}
				returnTo={menuButton}
				onReturned={afterEditionDialog}
				nameLang={itemLang}
			/>
			<DeleteDialog
				open={dialog === "delete"}
				name={currentName}
				t={t}
				onExport={exportNow}
				onDelete={deleteCurrent}
				onCancel={closeDialog}
			/>
			<DeletedDialog
				open={dialog === "deleted"}
				profiles={deletedProfiles(state.profiles)}
				t={t}
				onRestore={restoreProfile}
				onClose={closeDialog}
			/>
			<ImportDialog
				file={state.pendingImport}
				into={currentName}
				t={t}
				onInto={() => confirmImport("current")}
				onCreate={() => confirmImport("new")}
				onRestore={() => confirmImport("all")}
				onCancel={tracker.cancelImport}
				returnTo={menuButton}
			/>
			<input
				ref={fileInput}
				type="file"
				accept=".json,application/json"
				className="visually-hidden"
				tabIndex={-1}
				aria-label={t("profile.import")}
				onChange={onFile}
			/>
		</div>
	)
}
