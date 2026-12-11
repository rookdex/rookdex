// The tracker's state and actions. No React, no DOM: the island subscribes and renders.
// Every action captures the current profile id before its first await and writes to the
// store before touching state, so a profile switch mid-write never misfiles a tick.

import type { ChunkFailure, ChunkOutcome } from "./chunks"
import { type Edition, type EditionGroup, forEdition, isEdition } from "./edition"
import { buildExport } from "./exportFile"
import { MAX_IMPORT_BYTES, TEXT } from "./limits"
import {
	activeProfiles,
	createProfile as createProfileRecord,
	ensureActiveProfile,
	listProfiles,
	purgeDeleted,
	renameProfile as renameProfileRecord,
	restoreProfile as restoreProfileRecord,
	setProfileEdition,
	softDeleteProfile,
} from "./profiles"
import { countDoneSince as countDoneRecords, listRecords, writeDone } from "./progress"
import type { ExportFile, Profile, ProgressRecord } from "./schema"
import { type SetMeta, setKey } from "./sets"
import {
	forSpoilers,
	knownSetting,
	memorySpoilers,
	type SpoilerSetting,
	type SpoilerStore,
	sameSetting,
	spoilerLists,
} from "./spoilers"
import { countItems, groupKey, type Records, shown } from "./stats"
import type { Store } from "./store"
import { categoryIds, groupItems, type TrackItem, withText } from "./trackItems"
import type { ImportError, ImportResult } from "./transfer"

/** The import and backup code. Loaded on first use, because it parses with Zod (Task 6b). */
type TransferModule = typeof import("./transfer")

export type Status = "loading" | "ready" | "error"
export type TrackerError = ImportError | "storage" | "name" | "closed" | "stale"

/** Per category: its card text chunk is on its way, on its way again after a failure, has landed,
 *  or failed (spec §5). */
export type ChunkState = "loading" | "retrying" | "ready" | ChunkFailure

/** On its way, the first time or again: the list waits for it. */
function inFlight(status: ChunkState | undefined): boolean {
	return status === undefined || status === "loading" || status === "retrying"
}

export interface Announcement {
	category: string
	done: number
	total: number
}

/** Where the active profile id is remembered between pages (dashboard spec §5). Must never throw. */
export interface ActiveProfileStore {
	read(): string | null
	write(id: string): void
}

export interface TrackerState {
	status: Status
	error?: TrackerError
	profiles: Profile[]
	profileId: string
	/** The items after the edition seam for the active profile, with any card text that has landed. */
	items: TrackItem[]
	/** The active profile's edition; undefined while it has not chosen (edition spec §4). */
	edition?: Edition
	/** Hide spoilers and the opened lists, as read at boot, on refresh and after each Show (spoiler switch spec §4). */
	spoilers: SpoilerSetting
	/** Group headers after the edition seam: each group's sets and the game's totals as this
	 *  profile counts them (edition spec §5). */
	seedGroups: EditionGroup[]
	/** Every category in list order, from the whole seed and not the edition seam's view of it:
	 *  reveal() and the chunk loads walk this list, so what the list waits for agrees with them. */
	categories: string[]
	/** Card text chunks by category. Empty on the hub, which never loads one. */
	chunks: Record<string, ChunkState>
	/** Needed categories the list may show, in list order (plan ruling 9, as changed on 27.11). */
	revealed: string[]
	records: Records
	selected: string[]
	/** Pressed group chips as `groupKey`s, in list order, only under pressed categories (spec §14.1). */
	groups: string[]
	/** Pressed type chips as `setKey`s, in list order, only in rows on screen (filters spec §4). */
	sets: string[]
	/** Select several (filters spec §2): taps toggle instead of showing one. Not a URL param. */
	several: boolean
	pendingImport?: ExportFile
	persistHint: boolean
	announcement?: Announcement
}

export interface TrackerDeps {
	openStore: () => Promise<Store>
	items: TrackItem[]
	/** Group headers in display order. The edition seam raises their totals for an Ultimate profile. */
	seedGroups?: EditionGroup[]
	/** The Hide spoilers setting; in memory and hiding when absent. */
	spoilers?: SpoilerStore
	/** Loads a category's card text. Leave undefined where no card is shown (the hub). */
	loadChunk?: (category: string) => Promise<ChunkOutcome>
	/** Calls `retry` when the browser comes back online; returns the unsubscribe. */
	onOnline?: (retry: () => void) => () => void
	defaultProfileName: string
	selected?: string[]
	groups?: string[]
	sets?: string[]
	several?: boolean
	now?: () => Date
	newId?: () => string
	/** `navigator.storage.persist`; leave undefined when unsupported. */
	persist?: () => Promise<boolean>
	installed?: boolean
	hintSeen?: boolean
	/** Remembers the active profile across pages and reloads. Leave undefined to always open the first. */
	activeProfile?: ActiveProfileStore
	/**
	 * Called after each saved change to an item's done state: +1 when it became done, -1 when it
	 * stopped being done, on any profile. A tick on an item that was already done calls nothing.
	 * An untick passes when the tick it undoes was made, so the backup reminder only takes back
	 * ticks made since the last backup.
	 */
	onTick?: (delta: 1 | -1, tickedAt?: string) => void
	/** Loads the import and backup code. A test seam; the default is import("./transfer"). */
	transfer?: () => Promise<TransferModule>
}

export interface ImportFileLike {
	size: number
	text(): Promise<string>
}

export interface Tracker {
	getState(): TrackerState
	subscribe(listener: () => void): () => void
	init(): Promise<void>
	/**
	 * Re-reads profiles and ticks. `follow` (the default) also follows a profile switch made on
	 * another page, for a page the browser restored from its back/forward cache. A return to a tab
	 * passes false: the shown profile stays while it is active, so a dialog open on it keeps its
	 * target. `retry` (the default) tries failed card text again; "offline" tries only text that
	 * failed for want of a network, since text from an older deploy ("stale") needs a reload.
	 */
	refresh(options?: { follow?: boolean; retry?: boolean | "offline" }): Promise<void>
	tick(itemId: string): Promise<void>
	untick(itemId: string): Promise<void>
	/** Sets the pressed tiles as given: All, Clear filters. */
	selectCategories(ids: string[]): void
	/** A tile tap (filters spec §2): shows only `id`, or toggles it in Select several. */
	pickCategory(id: string): void
	/** A group chip tap, by the same rule within its category. */
	toggleGroup(key: string): void
	/** A type chip tap, by the same rule within its group. */
	toggleSet(key: string): void
	setSeveral(on: boolean): void
	switchProfile(id: string): Promise<void>
	createProfile(name: string): Promise<void>
	renameProfile(id: string, name: string): Promise<void>
	/** Saves what the active profile owns and shows its items (edition spec §6). */
	setEdition(edition: Edition): Promise<void>
	/** Opens these lists on this device and shows their items. `saved` is false when storage refused. */
	showSpoilers(keys: readonly string[]): { saved: boolean }
	deleteProfile(id: string): Promise<void>
	restoreProfile(id: string): Promise<void>
	/**
	 * The shown profile as a version 1 file, read from the store so ticks from another tab are in it.
	 * `complete` is true when it is the only active profile and has no edition (version 1 does not carry it), so the file holds everything a backup would.
	 */
	exportProfile(): Promise<{ filename: string; json: string; complete: boolean } | undefined>
	/** Every active profile in one version 3 file (Settings' Back up, the backup reminder). */
	exportAll(): Promise<{ filename: string; json: string } | undefined>
	/**
	 * How many items are done on this device and changed after `since` (all of them when null):
	 * the ticks no backup holds, for the backup reminder. Imported records count, and deleted
	 * profiles not yet purged do too, since they can come back. Undefined before the store is
	 * ready or when it cannot be read.
	 */
	countDoneSince(since: string | null): Promise<number | undefined>
	readImport(file: ImportFileLike): Promise<void>
	cancelImport(): void
	/**
	 * "current" and "new" take a version 1 file; a version 2 or 3 backup always restores "all". Resolves
	 * with what each profile got, or undefined when nothing was imported.
	 */
	confirmImport(target: "current" | "new" | "all"): Promise<ImportResult[] | undefined>
	dismissPersistHint(): void
	clearError(): void
}

/** Spec §6: category ids renamed after launch. Old links and saved views still open what the old
 *  one held: Collectibles' races and jumps moved to Activities, so it opens both. */
export const CATEGORY_ALIASES: Readonly<Record<string, readonly string[]>> = {
	wildlife: ["animals"],
	collectibles: ["collections", "activities"],
}

/** Category ids named in `?show=`, kept in `known` order, unknown ones dropped. */
export function parseShow(search: string, known: string[]): string[] {
	const raw = new URLSearchParams(search).get("show") ?? ""
	const wanted = new Set(
		raw.split(",").flatMap((s) => {
			const id = s.trim()
			return Object.hasOwn(CATEGORY_ALIASES, id) ? CATEGORY_ALIASES[id] : [id]
		})
	)
	return known.filter((id) => wanted.has(id))
}

export function showParam(selected: string[]): string | null {
	return selected.length > 0 ? selected.join(",") : null
}

export interface ListChunks {
	/** Every chunk the view needs has landed or failed, and the store is ready to show the landed
	 *  ones. Until then the list holds its space. */
	settled: boolean
	/** Needed categories whose chunk is on its way or not started, in the order they are needed. */
	pending: string[]
	failed: { category: string; reason: ChunkFailure }[]
	/** The categories the list may show (TrackerState.revealed). */
	revealed: string[]
	/** A needed chunk is on its way for the first time, or has landed while the store is still
	 *  loading (edition plan A5), so the list holds a screen of height. This covers every category
	 *  the tracker holds back, since only such a chunk holds one back. A retry (the online event,
	 *  refresh(), a press on a failed tile) never does: the list keeps its own height instead of
	 *  jumping to a full screen and back. */
	reserve: boolean
}

/** The categories the list needs: the pressed ones, or every category under All. */
function neededCategories(state: Pick<TrackerState, "selected" | "categories">): string[] {
	return state.selected.length > 0 ? state.selected : state.categories
}

/** The chunks the list needs: the pressed categories, or every category under All. */
export function listChunks(
	state: Pick<TrackerState, "status" | "chunks" | "selected" | "categories" | "revealed">
): ListChunks {
	const needed = neededCategories(state)
	const failed = needed.flatMap((category) => {
		const status = state.chunks[category]
		return status === "offline" || status === "stale" ? [{ category, reason: status }] : []
	})
	const pending = needed.filter((category) => inFlight(state.chunks[category]))
	// A5: text that landed before the store opened waits, unrevealed, for the profile's edition.
	const waiting =
		state.status === "loading" && needed.some((category) => state.chunks[category] === "ready")
	return {
		settled: pending.length === 0 && !waiting,
		pending,
		failed,
		revealed: state.revealed,
		reserve: waiting || pending.some((category) => state.chunks[category] !== "retrying"),
	}
}

/**
 * Per pressed category, the groups its chips offer (tracker refresh spec §14.1): every group with
 * a shown item, in the list's group order. A category with one group gets no chips, because
 * one chip would filter nothing. Categories come in seed order. A Map, so a category id such as
 * "constructor" can never read Object.prototype (R16).
 */
export function chipGroups(items: TrackItem[], selected: string[]): Map<string, string[]> {
	const live = shown(items)
	const chips = new Map<string, string[]>()
	for (const category of categoryIds(live)) {
		if (!selected.includes(category)) continue
		const groups = [...groupItems(live.filter((item) => item.category === category)).keys()]
		if (groups.length > 1) chips.set(category, groups)
	}
	return chips
}

/** The keys in `keys` that a chip offers, in list order (R20). */
function keepChips(keys: Iterable<string>, chips: Map<string, string[]>): string[] {
	const wanted = new Set(keys)
	return [...chips].flatMap(([category, groups]) =>
		groups.map((group) => groupKey(category, group)).filter((key) => wanted.has(key))
	)
}

/** Group keys named in `?group=`, read after `?show=`: only chips the pressed categories offer,
 *  in list order. Anything else is dropped, so the raw value is never echoed. */
export function parseGroups(search: string, chips: Map<string, string[]>): string[] {
	const raw = new URLSearchParams(search).get("group") ?? ""
	return keepChips(
		raw.split(",").map((s) => s.trim()),
		chips
	)
}

export function groupParam(groups: string[]): string | null {
	return groups.length > 0 ? groups.join(",") : null
}

/** The pressed tiles, chips and types as one query string, the form the tracker saves for the session. */
export function viewParams(
	selected: string[],
	groups: string[],
	sets: string[] = []
): string | null {
	const params = new URLSearchParams()
	const show = showParam(selected)
	const group = groupParam(groups)
	const set = setParam(sets)
	if (show) params.set("show", show)
	if (group) params.set("group", group)
	if (set) params.set("set", set)
	return show || group || set ? params.toString() : null
}

/** One row of type chips (filters spec §3): a group's sets that have a shown item, in the seed's
 *  set order. */
export interface SetRow {
	category: string
	group: string
	/** Set ids, two or more: one chip would filter nothing. */
	sets: string[]
}

/** What chipSets reads of a group header. The headers hold the seed's set order; the items do not
 *  (Guns and Variants list their items out of set order). */
export type SetSource = { category: string; id: string; sets: readonly SetMeta[] }

/**
 * The type chip rows on screen (filters spec §3), keyed by `groupKey`, in the headers' order: one
 * under each pressed group, and one under a pressed category whose only group has sets. None under
 * All. A Map, so an id such as "constructor" never reads Object.prototype (R16).
 */
export function chipSets(
	items: TrackItem[],
	seedGroups: readonly SetSource[],
	selected: string[],
	groups: string[]
): Map<string, SetRow> {
	const live = shown(items)
	const pressed = new Set(groups)
	const chips = chipGroups(items, selected)
	const rows = new Map<string, SetRow>()
	for (const header of seedGroups) {
		const { category, id: group } = header
		if (!selected.includes(category)) continue
		const key = groupKey(category, group)
		// A category with group chips shows types under its pressed groups; a lone group has no
		// chip, so its category being pressed is enough.
		if (chips.has(category) && !pressed.has(key)) continue
		const used = new Set(
			live.flatMap((item) =>
				item.category === category && item.group === group && item.set !== undefined
					? [item.set]
					: []
			)
		)
		const sets = header.sets.map((set) => set.id).filter((id) => used.has(id))
		if (sets.length > 1) rows.set(key, { category, group, sets })
	}
	return rows
}

/** The keys of the chip row that offers `key`, in list order, or undefined when none does. */
function chipRow(key: string, chips: Map<string, string[]>): string[] | undefined {
	for (const [category, groups] of chips) {
		const row = groups.map((group) => groupKey(category, group))
		if (row.includes(key)) return row
	}
	return undefined
}

/** The keys in `keys` that a type chip offers, in list order. */
function keepSets(keys: Iterable<string>, rows: Map<string, SetRow>): string[] {
	const wanted = new Set(keys)
	return [...rows.values()].flatMap((row) =>
		row.sets.map((set) => setKey(row.category, row.group, set)).filter((key) => wanted.has(key))
	)
}

/** Set keys named in `?set=`, read after `?show=` and `?group=`: only types a shown row offers,
 *  in list order. Anything else is dropped, so the raw value is never echoed. */
export function parseSets(search: string, rows: Map<string, SetRow>): string[] {
	const raw = new URLSearchParams(search).get("set") ?? ""
	return keepSets(
		raw.split(",").map((s) => s.trim()),
		rows
	)
}

export function setParam(sets: string[]): string | null {
	return sets.length > 0 ? sets.join(",") : null
}

/**
 * What a tap on `key` leaves pressed (filters spec §2). `row` is the tapped button's row in list
 * order. In Select several the tap toggles `key`. Otherwise it shows `key` alone in its row, and a
 * tap on the one already shown alone unpresses it, one level back. Keys outside the row stay.
 */
export function tapKey(
	pressed: readonly string[],
	key: string,
	row: readonly string[],
	several: boolean
): string[] {
	const inRow = new Set(row)
	const own = pressed.filter((k) => inRow.has(k))
	let next: Set<string>
	if (several) {
		next = new Set(own)
		if (next.has(key)) next.delete(key)
		else next.add(key)
	} else {
		next = own.length === 1 && own[0] === key ? new Set() : new Set([key])
	}
	return [...pressed.filter((k) => !inRow.has(k)), ...row.filter((k) => next.has(k))]
}

/**
 * Whether a plain tap gets "Showing …" (filters spec §2). aria-pressed tells only the tapped
 * button, so a tap that also unpresses another (All among the tiles, when `all`) or goes back a
 * level is spoken. A tap that only adds the tapped key is not.
 */
export function tapSpoken(
	before: readonly string[],
	after: readonly string[],
	key: string,
	all = false
): boolean {
	const added =
		after.length === before.length + 1 &&
		after.includes(key) &&
		before.every((k) => after.includes(k))
	return !added || (all && before.length === 0)
}

/** A view with more than one tile, or two chips or types in one row, can only be shown in Select
 *  several (filters spec §2, Opening). */
export function namesSeveral(selected: string[], groups: string[], sets: string[]): boolean {
	const twice = (keys: string[]) => {
		const parents = keys.map((key) => key.slice(0, key.lastIndexOf("/")))
		return new Set(parents).size < parents.length
	}
	return selected.length > 1 || twice(groups) || twice(sets)
}

/** What the store says about the shown profile. Its edition's items are worked out when it is set. */
type ProfilePatch = Pick<
	TrackerState,
	"profiles" | "profileId" | "records" | "edition" | "announcement" | "error"
>

/** The profiles, the shown profile and its records are what they were: nothing to re-render. */
function sameView(patch: Partial<TrackerState>, state: TrackerState): boolean {
	if (patch.profileId !== state.profileId) return false
	const profiles = patch.profiles ?? []
	if (
		profiles.length !== state.profiles.length ||
		profiles.some((p, i) => JSON.stringify(p) !== JSON.stringify(state.profiles[i]))
	) {
		return false
	}
	const records = patch.records ?? {}
	const ids = Object.keys(records)
	if (ids.length !== Object.keys(state.records).length) return false
	return ids.every((id) => {
		const a = records[id]
		const b = state.records[id]
		return (
			b !== undefined && a.done === b.done && a.updated_at === b.updated_at && a.note === b.note
		)
	})
}

function validName(name: string): boolean {
	const trimmed = name.trim()
	return trimmed.length > 0 && trimmed.length <= TEXT.profileName
}

export function createTracker(deps: TrackerDeps): Tracker {
	const now = deps.now ?? (() => new Date())
	const known = new Set(categoryIds(deps.items))
	const listeners = new Set<() => void>()
	let store: Store | undefined
	// Set when another tab deletes the database under us; writes stop until the page reloads.
	let closed = false
	const selected = (deps.selected ?? []).filter((id) => known.has(id))
	const seedGroups = deps.seedGroups ?? []
	// Every item with the card text that has landed. state.items is this list after the edition
	// seam, so text merges here and hidden items still get theirs for when they come back.
	let all: TrackItem[] = deps.items
	const spoilerStore = deps.spoilers ?? memorySpoilers()
	// Fixed for the page: Show can only open a list that holds a spoiler item.
	const knownLists = spoilerLists(deps.items)
	// Lists opened by a Show whose write failed: they stay open for this page, also across refresh().
	const unsaved = new Set<string>()
	const readSpoilers = (): SpoilerSetting => {
		const read = knownSetting(spoilerStore.read(), knownLists)
		if (read.mode === "show") {
			unsaved.clear()
			return read
		}
		return { mode: read.mode, lists: [...new Set([...read.lists, ...unsaved])] }
	}
	/** Both seams, always from `all`: edition first, so Standard never sees an Ultimate spoiler item. */
	const viewItems = (edition: Edition | undefined, spoilers: SpoilerSetting) => {
		const view = forEdition(all, seedGroups, edition)
		return {
			groups: view.groups,
			items: forSpoilers(view.items, spoilers.mode, new Set(spoilers.lists)),
		}
	}
	const groups = keepChips(deps.groups ?? [], chipGroups(deps.items, selected))
	const startSpoilers = readSpoilers()
	let state: TrackerState = {
		status: "loading",
		profiles: [],
		profileId: "",
		// Marked from the first state, so no card shows a spoiler item before boot lands.
		items: viewItems(undefined, startSpoilers).items,
		spoilers: startSpoilers,
		seedGroups,
		categories: categoryIds(deps.items),
		chunks: {},
		revealed: [],
		records: {},
		selected,
		groups,
		sets: keepSets(deps.sets ?? [], chipSets(deps.items, seedGroups, selected, groups)),
		several: deps.several ?? false,
		persistHint: false,
	}

	// Bumped by every change to the profiles, the shown profile or its records, so a refresh whose
	// reads started before such a change drops its patch instead of putting the old view back.
	let changes = 0

	// Set while a quiet change waits to be told to the listeners.
	let untold = false

	/** A quiet change is in the state at once but reaches the listeners on the next task, so the
	 *  chunks that land while the page is busy rendering cost one render together, not one each
	 *  (tracker load time). Any other change tells the listeners at once and carries it along. */
	function set(patch: Partial<TrackerState>, { quiet = false } = {}): void {
		if ("records" in patch || "profiles" in patch || "profileId" in patch) changes++
		state = { ...state, ...patch }
		if (quiet) {
			if (!untold) setTimeout(() => untold && tell(), 0)
			untold = true
			return
		}
		tell()
	}

	function tell(): void {
		untold = false
		for (const listener of listeners) listener()
	}

	/** Items, group headers and chips for `edition` and `spoilers`, worked out from every item (edition
	 *  spec §5, spoiler switch spec §4). Chips read `shown()`, so the switch never changes a chip row. */
	function editionView(
		edition: Edition | undefined,
		spoilers: SpoilerSetting = state.spoilers
	): Partial<TrackerState> {
		const view = viewItems(edition, spoilers)
		const groups = keepChips(state.groups, chipGroups(view.items, state.selected))
		return {
			edition,
			spoilers,
			items: view.items,
			seedGroups: view.groups,
			groups,
			sets: keepSets(state.sets, chipSets(view.items, view.groups, state.selected, groups)),
		}
	}

	const order = [...known]

	/** Unpressing a category drops its chips and types, so pressing it again starts with none
	 *  (spec §14.1, filters spec §2). */
	function applySelected(ids: string[]): void {
		const selected = ids.filter((id) => known.has(id))
		const groups = keepChips(state.groups, chipGroups(state.items, selected))
		set({
			selected,
			groups,
			sets: keepSets(state.sets, chipSets(state.items, state.seedGroups, selected, groups)),
			revealed: revealNow(state.chunks, selected),
		})
		loadChunks(selected)
	}

	/** Plan ruling 9, as changed on 27.11: a needed category shows once its text is in and every
	 *  needed category before it in list order has landed or failed. Worked out afresh on each
	 *  change, so a press that adds an earlier category still on its way hides the later ones
	 *  behind the reserve, and the list fills from the top: no card ever paints above one on
	 *  screen. A retry (a chunk that failed before) counts as settled, so the online event or
	 *  refresh() never hides cards. */
	function reveal(chunks: Record<string, ChunkState>, selected: string[]): string[] {
		const needed = selected.length > 0 ? order.filter((c) => selected.includes(c)) : order
		const next: string[] = []
		for (const category of needed) {
			const status = chunks[category]
			if (status === undefined || status === "loading") break
			if (status === "ready") next.push(category)
		}
		return next
	}

	/** reveal() once the store is ready, nothing before: the active profile's edition is not read
	 *  yet, so a card shown now could be one its edition hides (edition plan A5). boot() reveals
	 *  what has landed by then. */
	function revealNow(chunks: Record<string, ChunkState>, selected: string[]): string[] {
		return state.status === "ready" ? reveal(chunks, selected) : []
	}

	// Amendment 5: set once the view's own chunks have settled for the first time.
	let background = false

	/** Fetches one category's chunk and merges its text. A chunk that lands after its category
	 *  was unpressed is merged all the same: it is the same seed text, and the list only shows
	 *  revealed categories. */
	function start(category: string): void {
		const load = deps.loadChunk
		if (!load) return
		const before = state.chunks[category]
		const again = before === "offline" || before === "stale"
		set({ chunks: { ...state.chunks, [category]: again ? "retrying" : "loading" } })
		const failed: ChunkOutcome = { ok: false, reason: "offline" }
		void load(category)
			.catch(() => failed)
			.then((outcome) => {
				const chunks: Record<string, ChunkState> = {
					...state.chunks,
					[category]: outcome.ok ? "ready" : outcome.reason,
				}
				if (outcome.ok) all = withText(all, outcome.text)
				set(
					{
						...(outcome.ok ? { items: viewItems(state.edition, state.spoilers).items } : {}),
						chunks,
						revealed: revealNow(chunks, state.selected),
					},
					{ quiet: true }
				)
				// The rest follow quietly, so a later tile press is instant. Only never-started ones:
				// a failed chunk waits for a press, refresh() or the online event. Chunks only, not the
				// store: the rest need not wait for it.
				if (!background && neededCategories(state).every((c) => !inFlight(state.chunks[c]))) {
					background = true
					for (const other of order) if (state.chunks[other] === undefined) start(other)
				}
			})
	}

	/** Starts every needed chunk that is neither on its way nor in. A failed one is tried again. */
	function loadChunks(selected: string[]): void {
		if (!deps.loadChunk) return
		for (const category of selected.length > 0 ? selected : order) {
			const status = state.chunks[category]
			if (status === "loading" || status === "retrying" || status === "ready") continue
			start(category)
		}
	}

	/** Tries every failed chunk again (refresh(), the online event), or only the offline ones. */
	function retryFailed(offlineOnly = false): void {
		for (const category of order) {
			const status = state.chunks[category]
			if (status === "offline" || (status === "stale" && !offlineOnly)) start(category)
		}
	}

	function fail(error: TrackerError): void {
		set({ error })
	}

	/** A booted store that no other tab has closed. */
	function isOpen(): boolean {
		return state.status === "ready" && !closed && store !== undefined
	}

	function ready(): Store {
		if (closed) throw new Error("Store closed by another tab")
		if (!store) throw new Error("Tracker not initialised")
		return store
	}

	/** The error a failed write shows: the true cause when the store was closed under us. */
	function writeError(): TrackerError {
		return closed ? "closed" : "storage"
	}

	const loadTransfer = deps.transfer ?? (() => import("./transfer"))

	/** The import and backup code, loaded on first use (Task 6b). In an old tab after a deploy the
	 *  file can be gone; that reads as "stale", whose message asks for a reload. Never rejects. */
	async function transfer(): Promise<TransferModule | undefined> {
		try {
			return await loadTransfer()
		} catch {
			fail("stale")
			return undefined
		}
	}

	async function guard(fn: () => Promise<void>): Promise<void> {
		try {
			await fn()
		} catch {
			fail(writeError())
		}
	}

	// Actions that create a profile ignore a second call while the first is still writing, so a
	// double-clicked Save or "Create profile from this file" cannot make two profiles.
	let creating = false
	async function once(fn: () => Promise<void>): Promise<void> {
		if (creating) return
		creating = true
		try {
			await guard(fn)
		} finally {
			creating = false
		}
	}

	async function recordsOf(db: Store, profileId: string): Promise<Records> {
		const list = await listRecords(db, profileId)
		return Object.fromEntries(list.map((r) => [r.item_id, r]))
	}

	/**
	 * State for showing `profile`: refreshed list, its records, its edition, no stale announcement
	 * or error. `profiles` is a list the caller just read, so it is not read twice. Apply it with
	 * setProfile(), which adds the edition's items.
	 */
	async function profilePatch(
		db: Store,
		profile: Profile,
		profiles?: Profile[]
	): Promise<ProfilePatch> {
		const [list, records] = await Promise.all([
			profiles ?? listProfiles(db),
			recordsOf(db, profile.id),
		])
		return {
			profiles: list,
			profileId: profile.id,
			records,
			// A4: a value from a newer build reads as no choice, as isEdition says.
			edition: isEdition(profile.edition) ? profile.edition : undefined,
			announcement: undefined,
			error: undefined,
		}
	}

	/** Sets a profile patch with its edition's items, headers and chips, worked out here, after the
	 *  caller's last await: text a chunk merged while the profile was read is kept. */
	function setProfile(patch: ProfilePatch, extra: Partial<TrackerState> = {}): void {
		set({ ...patch, ...editionView(patch.edition), ...extra })
	}

	/** Shows `profile` and remembers it, so the next page or reload opens the same one. */
	async function show(
		db: Store,
		profile: Profile,
		extra: Partial<TrackerState> = {}
	): Promise<void> {
		setProfile(await profilePatch(db, profile), extra)
		deps.activeProfile?.write(profile.id)
	}

	// Spec §5: persistence is always requested on the player's first write; the hint about it
	// is shown only in the browser tab, and only once.
	function requestPersist(): void {
		if (!deps.persist) return
		const showHint = !deps.installed && !deps.hintSeen
		deps.persist().then(
			(granted) => {
				if (!granted && showHint) set({ persistHint: true })
			},
			() => {}
		)
	}

	async function setDoneFor(itemId: string, done: boolean): Promise<void> {
		const profileId = state.profileId
		try {
			const { record, changed, before } = await writeDone(ready(), profileId, itemId, done, now())
			// Before the profile check: the write landed, whichever profile is shown now.
			if (changed) deps.onTick?.(done ? 1 : -1, done ? undefined : before?.updated_at)
			if (state.profileId !== profileId) return
			const records = { ...state.records, [itemId]: record }
			const item = state.items.find((i) => i.id === itemId)
			const announcement = item
				? {
						category: item.category,
						...countItems(
							state.items.filter((i) => i.category === item.category),
							records
						),
					}
				: undefined
			set({ records, announcement, error: undefined })
		} catch {
			fail(writeError())
		}
	}

	/** The remembered profile when it still exists; otherwise the first active one. */
	async function pickProfile(db: Store): Promise<{ profile: Profile; saved: string | null }> {
		const saved = deps.activeProfile?.read() ?? null
		const remembered = saved
			? (await listProfiles(db)).find((p) => p.id === saved && !p.deleted_at)
			: undefined
		const profile =
			remembered ?? (await ensureActiveProfile(db, deps.defaultProfileName, now(), deps.newId))
		return { profile, saved }
	}

	async function boot(): Promise<void> {
		try {
			const db = await deps.openStore()
			store = db
			await purgeDeleted(db, now())
			const { profile, saved } = await pickProfile(db)
			// Armed after the silent default-profile write: the persistence request (and Firefox's
			// prompt for it) follows the first write the player makes.
			db.onFirstWrite(requestPersist)
			db.onClosed(() => {
				closed = true
				fail("closed")
			})
			const patch = await profilePatch(db, profile)
			setProfile(patch, { status: "ready", revealed: reveal(state.chunks, state.selected) })
			if (profile.id !== saved) deps.activeProfile?.write(profile.id)
		} catch {
			set({ status: "error" })
		}
	}
	let booted: Promise<void> | undefined

	let refreshing: Promise<void> = Promise.resolve()
	/** refresh()'s work. Never rejects: guard turns a failed read into the storage error. */
	async function reread(follow: boolean, retry: boolean | "offline"): Promise<void> {
		if (retry) retryFailed(retry === "offline")
		await guard(async () => {
			// Another tab may have flipped the switch (spoiler switch spec §10): apply it on return.
			const spoilers = readSpoilers()
			if (!sameSetting(spoilers, state.spoilers)) set(editionView(state.edition, spoilers))
			// A switch, tick or import while a read ran is newer than what it read, so the read
			// starts again from there. Three tries; a player still busy after that sees the
			// change on the next return to the page.
			for (let attempt = 0; attempt < 3; attempt++) {
				// Only a booted, open store: before init there is nothing on screen to bring up to date.
				if (!isOpen()) return
				const started = changes
				const shownId = state.profileId
				const db = ready()
				const profiles = follow ? undefined : await listProfiles(db)
				const kept = profiles && activeProfiles(profiles).find((p) => p.id === shownId)
				const { profile, saved } = kept ? { profile: kept, saved: kept.id } : await pickProfile(db)
				// pickProfile may have made a profile, so only a kept one reuses the list.
				const patch = await profilePatch(db, profile, kept ? profiles : undefined)
				if (changes !== started) continue
				// A refresh that finds nothing new leaves the state alone, so a return to the tab
				// re-renders nothing. It keeps any error but a storage one, which this read just
				// proved wrong: an import's "too large" may have landed while it ran.
				const error = state.error === "storage" ? undefined : state.error
				if (!sameView(patch, state)) setProfile(patch, { error })
				else if (error !== state.error) set({ error })
				if (profile.id !== saved) deps.activeProfile?.write(profile.id)
				return
			}
		})
	}

	return {
		getState: () => state,
		subscribe(listener) {
			listeners.add(listener)
			return () => {
				listeners.delete(listener)
			}
		},
		init() {
			// Idempotent: a second call (StrictMode, a remount) must not create a second default
			// profile or start a second set of loads.
			if (!booted) {
				// Wrapped: an event listener would pass its Event as the argument.
				deps.onOnline?.(() => retryFailed())
				// First, so the chunks travel while the store opens.
				loadChunks(state.selected)
			}
			booted ??= boot()
			return booted
		},
		refresh({ follow = true, retry = true } = {}) {
			// One at a time, each starting from what the last one left: a bfcache restore fires both
			// pageshow (follow) and visibilitychange (stay), and the follow must not be undone.
			const task = () => reread(follow, retry)
			const run = refreshing.then(task, task)
			refreshing = run
			return run
		},
		tick: (itemId) => setDoneFor(itemId, true),
		untick: (itemId) => setDoneFor(itemId, false),
		selectCategories: (ids) => applySelected(ids),
		pickCategory(id) {
			if (!known.has(id)) return
			applySelected(tapKey(state.selected, id, order, state.several))
		},
		toggleGroup(key) {
			const chips = chipGroups(state.items, state.selected)
			const row = chipRow(key, chips)
			if (!row) return
			const groups = keepChips(tapKey(state.groups, key, row, state.several), chips)
			set({
				groups,
				sets: keepSets(state.sets, chipSets(state.items, state.seedGroups, state.selected, groups)),
			})
		},
		toggleSet(key) {
			const rows = chipSets(state.items, state.seedGroups, state.selected, state.groups)
			const row = [...rows.values()]
				.map((r) => r.sets.map((s) => setKey(r.category, r.group, s)))
				.find((keys) => keys.includes(key))
			if (!row) return
			set({ sets: keepSets(tapKey(state.sets, key, row, state.several), rows) })
		},
		setSeveral(on) {
			if (on !== state.several) set({ several: on })
		},
		switchProfile: (id) =>
			guard(async () => {
				const db = ready()
				const profile = (await listProfiles(db)).find((p) => p.id === id && !p.deleted_at)
				if (profile) await show(db, profile)
			}),
		createProfile: (name) =>
			once(async () => {
				if (!validName(name)) return fail("name")
				const db = ready()
				const profile = await createProfileRecord(db, name, now(), deps.newId)
				await show(db, profile)
			}),
		renameProfile: (id, name) =>
			guard(async () => {
				if (!validName(name)) return fail("name")
				const db = ready()
				await renameProfileRecord(db, id, name)
				set({ profiles: await listProfiles(db), error: undefined })
			}),
		showSpoilers(keys) {
			const wanted = keys.filter((key) => knownLists.has(key))
			const saved = spoilerStore.open(wanted)
			if (!saved) for (const key of wanted) unsaved.add(key)
			// A saved write reads storage again, so a list another tab opened shows here too.
			const stored = saved ? readSpoilers() : state.spoilers
			const lists = [
				...new Set([...stored.lists, ...(saved ? [] : state.spoilers.lists), ...wanted]),
			]
			set(editionView(state.edition, { mode: stored.mode, lists }))
			return { saved }
		},
		setEdition: (edition) =>
			guard(async () => {
				const db = ready()
				const profileId = state.profileId
				await setProfileEdition(db, profileId, edition)
				const profiles = await listProfiles(db)
				// After the last await: a switch while either ran shows its own profile's edition.
				if (state.profileId !== profileId) return
				set({
					profiles,
					...editionView(edition),
					announcement: undefined,
					error: undefined,
				})
			}),
		deleteProfile: (id) =>
			guard(async () => {
				const db = ready()
				await softDeleteProfile(db, id, now())
				if (id !== state.profileId) {
					set({ profiles: await listProfiles(db), error: undefined })
					return
				}
				const next = await ensureActiveProfile(db, deps.defaultProfileName, now(), deps.newId)
				await show(db, next)
			}),
		restoreProfile: (id) =>
			guard(async () => {
				const db = ready()
				await restoreProfileRecord(db, id)
				set({ profiles: await listProfiles(db), error: undefined })
			}),
		async exportProfile() {
			const profileId = state.profileId
			const write = (profile: Profile, records: ProgressRecord[], complete: boolean) => {
				const { filename, file } = buildExport(profile, records, now())
				return { filename, json: JSON.stringify(file, null, "\t"), complete }
			}
			try {
				const db = ready()
				const profiles = await listProfiles(db)
				// Deleted in another tab still counts: its records stay in the store until the purge.
				const profile = profiles.find((p) => p.id === profileId)
				if (profile) {
					const active = activeProfiles(profiles)
					// Version 1 drops the edition, so a profile that has one is not fully backed up.
					const complete =
						active.length === 1 && active[0].id === profileId && !isEdition(profile.edition)
					return write(profile, await listRecords(db, profile.id), complete)
				}
			} catch {
				// The store is closed or unreadable: what is on screen is the last copy left.
			}
			// No store: the records on screen still make a file, as long as the screen still shows
			// the profile this export was asked for.
			const shown = state.profiles.find((p) => p.id === profileId)
			if (!shown || state.profileId !== profileId) return undefined
			return write(shown, Object.values(state.records), false)
		},
		async exportAll() {
			const mod = await transfer()
			if (!mod) return undefined
			try {
				const backup = await mod.collectBackup(ready(), now())
				if (!backup) return undefined
				return { filename: backup.filename, json: JSON.stringify(backup.file, null, "\t") }
			} catch {
				fail(writeError())
				return undefined
			}
		},
		async countDoneSince(since) {
			if (!isOpen()) return undefined
			try {
				return await countDoneRecords(ready(), since ? Date.parse(since) : Number.NEGATIVE_INFINITY)
			} catch {
				return undefined
			}
		},
		async readImport(file) {
			// Before the import code loads, so an oversized file never costs a download.
			if (file.size > MAX_IMPORT_BYTES) return fail("too-large")
			const mod = await transfer()
			if (!mod) return
			let text: string
			try {
				text = await file.text()
			} catch {
				return fail("not-json")
			}
			const result = mod.parseImport(text, file.size)
			if (result.ok) set({ pendingImport: result.file, error: undefined })
			else fail(result.error)
		},
		cancelImport() {
			set({ pendingImport: undefined })
		},
		async confirmImport(target) {
			let results: ImportResult[] | undefined
			await once(async () => {
				const file = state.pendingImport
				if (!file) return
				const profileId = state.profileId
				const mod = await transfer()
				if (!mod) return
				const db = ready()
				if (file.version !== 1 || target === "all") {
					results = await mod.restoreBackup(db, mod.backupEntries(file), now(), deps.newId)
					// The shown profile may have gained records; it stays the shown one.
					const profiles = activeProfiles(await listProfiles(db))
					const current = profiles.find((p) => p.id === state.profileId) ?? profiles[0]
					if (current) await show(db, current, { pendingImport: undefined })
					return
				}
				if (target === "new") {
					const { profile, count } = await mod.importAsNewProfile(
						db,
						file.profile_name,
						file.records,
						now(),
						deps.newId
					)
					results = [{ profileId: profile.id, name: profile.name, count, created: true }]
					await show(db, profile, { pendingImport: undefined })
					return
				}
				const name = state.profiles.find((p) => p.id === profileId)?.name ?? ""
				const { records, count } = await mod.importRecords(db, profileId, file.records, now())
				results = [{ profileId, name, count, created: false }]
				if (state.profileId !== profileId) {
					set({ pendingImport: undefined })
					return
				}
				set({
					records: Object.fromEntries(records.map((r) => [r.item_id, r])),
					pendingImport: undefined,
					error: undefined,
				})
			})
			return results
		},
		dismissPersistHint() {
			set({ persistHint: false })
		},
		clearError() {
			set({ error: undefined })
		},
	}
}
