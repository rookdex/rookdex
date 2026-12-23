import { memo, useCallback, useLayoutEffect, useRef, useState } from "react"
import type { Translate } from "../../i18n"
import { barFill } from "../../model/percent"
import { itemReportUrl } from "../../model/report"
import {
	type Listed,
	listedNote,
	type SetMeta,
	type SetSection,
	setKey,
	setSections,
} from "../../model/sets"
import { type Count, groupKey, type Records } from "../../model/stats"
import { dexStatus } from "../../model/status"
import type { SetRow } from "../../model/tracker"
import { groupItems, type TrackItem } from "../../model/trackItems"
import { NAME_SLOT, Named } from "../Named"
import { ChipRow } from "./ChipRow"
import { BookIcon, ChevronIcon, categoryIcon, FlagIcon } from "./icons"
import { useCut } from "./useCut"
import { usePanel } from "./usePanel"

const none: Count = { done: 0, total: 0 }

/** One category's cards as the list renders them: its groups in item order, each cut into the
 *  run outside any set and then its sets (`setSections`). */
export interface CategoryCards {
	category: string
	groups: { group: string; sections: SetSection<TrackItem>[] }[]
}

/**
 * The shown cards in the order the list renders them, by category in `order`. Retired items are
 * left out. The list renders from it, and every jump that renders through to a card counts with
 * it (`cardsThrough`), so both agree on where a card sits.
 */
export function listCards(
	items: readonly TrackItem[],
	order: readonly string[],
	groupMeta: ReadonlyMap<string, { sets: SetMeta[] }>
): CategoryCards[] {
	const byCategory = new Map<string, TrackItem[]>()
	for (const item of items) {
		if (item.retired) continue
		const list = byCategory.get(item.category)
		if (list) list.push(item)
		else byCategory.set(item.category, [item])
	}
	return order.flatMap((category) => {
		const list = byCategory.get(category)
		if (!list) return []
		const groups = [...groupItems(list)].map(([group, groupList]) => ({
			group,
			sections: setSections(groupList, groupMeta.get(groupKey(category, group))?.sets ?? []),
		}))
		return [{ category, groups }]
	})
}

/** How many cards the list renders up to and including the card for `id`, or 0 when the list
 *  does not show it. */
export function cardsThrough(cards: readonly CategoryCards[], id: string): number {
	let count = 0
	for (const { groups } of cards) {
		for (const { sections } of groups) {
			for (const { items } of sections) {
				for (const item of items) {
					count++
					if (item.id === id) return count
				}
			}
		}
	}
	return 0
}

interface Props {
	items: TrackItem[]
	records: Records
	disabled: boolean
	categoryLabel: (id: string) => string
	groupLabel: (id: string) => string
	/** Over every item, never the filtered view, so the numbers hold still while typing (spec §2). */
	categoryCounts: Record<string, Count>
	/** Keyed by `groupKey`, also over every item. */
	groupCounts: Record<string, Count>
	/** Each group's sets and the game's total, keyed by `groupKey`. */
	groupMeta: ReadonlyMap<string, { sets: SetMeta[]; total?: number }>
	/** Per set, keyed by `setKey`, over every countable item. */
	setCounts: Record<string, Count>
	/** The search text; a new one opens every set again. */
	query: string
	setLabel: (id: string) => string
	onToggle: (id: string, done: boolean) => void
	/** Every category id in seed order, so a category with no card left keeps its place. */
	order: string[]
	/** Per pressed category, its chip groups (`chipGroups`); empty under All. */
	chips: Map<string, string[]>
	/** Pressed chips as `groupKey`s. */
	groups: string[]
	onToggleGroup: (key: string) => void
	/** The type chip rows on screen (`chipSets`), keyed by `groupKey`; empty under All. */
	setChips: Map<string, SetRow>
	/** Pressed types as `setKey`s. */
	sets: string[]
	onToggleSet: (key: string) => void
	/** The Dex; each book link adds "<category>/#<item id>". */
	dexHref: string
	/** "en" on a page that is not English: seed text stays English. */
	itemLang?: "en"
	/** How many cards to render, in list order (`useFill`); the rest follow as the reader scrolls. */
	limit: number
	t: Translate
}

/** Sections per category, groups inside, one checkbox row per item. Retired items are hidden. */
export function ItemList({
	items,
	records,
	disabled,
	categoryLabel,
	groupLabel,
	categoryCounts,
	groupCounts,
	groupMeta,
	setCounts,
	query,
	setLabel,
	onToggle,
	order,
	chips,
	groups,
	onToggleGroup,
	setChips,
	sets,
	onToggleSet,
	dexHref,
	itemLang,
	limit,
	t,
}: Props) {
	// The tracker passes new functions on every render. The rows get stable ones that call the
	// latest, so a tick or a new step re-renders only the rows whose own props changed. A row
	// re-renders for its own props alone, so it assumes `t` is fixed for the page (one locale).
	const latest = useRef({ onToggle, t })
	useLayoutEffect(() => {
		latest.current = { onToggle, t }
	})
	const rowToggle = useCallback(
		(id: string, done: boolean) => latest.current.onToggle(id, done),
		[]
	)
	const rowT = useCallback<Translate>((key, vars) => latest.current.t(key, vars), [])
	const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set())
	const [closedFor, setClosedFor] = useState(query)
	if (closedFor !== query) {
		// A new search opens every set again, so a match never sits in a set the reader closed.
		setClosedFor(query)
		setClosed(new Set())
	}
	// A pressed type opens its set if the reader had closed it (filters spec §3).
	const setsKey = sets.join(",")
	const [closedForSets, setClosedForSets] = useState(setsKey)
	if (closedForSets !== setsKey) {
		setClosedForSets(setsKey)
		setClosed((prev) => {
			if (!sets.some((key) => prev.has(key))) return prev
			const next = new Set(prev)
			for (const key of sets) next.delete(key)
			return next
		})
	}
	const onSetToggle = (key: string, open: boolean) =>
		setClosed((prev) => {
			if (open === !prev.has(key)) return prev
			const next = new Set(prev)
			if (open) next.delete(key)
			else next.add(key)
			return next
		})
	const listedText = (note: Listed | null) =>
		note && <p className="item-listed">{t("tracker.listed", note)}</p>

	const cards = new Map(listCards(items, order, groupMeta).map((c) => [c.category, c.groups]))
	const typeRows = (category: string) =>
		[...setChips.values()].filter((row) => row.category === category)
	// A category with a chip or type row keeps its title and rows when no card is left (R17), so a
	// press never unmounts the chip that has focus.
	const hasRow = (id: string) => chips.has(id) || typeRows(id).length > 0
	const sections = order.filter((id) => cards.has(id) || hasRow(id))
	if (sections.length === 0) return <p className="item-empty">{t("tracker.empty")}</p>

	const countText = (count: Count = none) =>
		t("tracker.count", { done: count.done, total: count.total })

	// Cards still to render in this pass. The list is cut after the `limit`th card, and a category
	// or group with no card before the cut waits until the reader scrolls near it, heading and all.
	// A category with a chip or type row always renders its title and rows, cards or not, so a chip
	// press never unmounts the chip that has focus (R17); only its cards wait. Such a row past the
	// cut moves down as earlier cards render. The maps below run in list order, so each call takes
	// the next cards.
	let left = limit
	const take = (list: TrackItem[]) => {
		const kept = list.slice(0, Math.max(left, 0))
		left -= kept.length
		return kept
	}

	return (
		<div className="item-list">
			{sections.map((category) => {
				if (left <= 0 && !hasRow(category)) return null
				const Icon = categoryIcon(category)
				const chipRow = chips.get(category)
				return (
					<section key={category} className="item-category" aria-labelledby={`cat-${category}`}>
						{/* The count is the heading's sibling, so the heading's name is the label alone. */}
						<div className="cat-head">
							<span className="cat-icon" aria-hidden="true">
								<Icon />
							</span>
							<h2 id={`cat-${category}`}>{categoryLabel(category)}</h2>
							<span className="cat-count">{countText(categoryCounts[category])}</span>
							<span className="cat-rule" aria-hidden="true" />
						</div>
						{chipRow && (
							<ChipRow
								name={t("tracker.groupChips", { category: categoryLabel(category) })}
								chips={chipRow.map((group) => ({
									key: groupKey(category, group),
									label: groupLabel(group),
								}))}
								pressed={groups}
								counts={groupCounts}
								onToggle={onToggleGroup}
								t={t}
							/>
						)}
						{typeRows(category).map((row) => (
							<ChipRow
								key={groupKey(row.category, row.group)}
								name={t("tracker.setChips", { group: groupLabel(row.group) })}
								chips={row.sets.map((set) => ({
									key: setKey(row.category, row.group, set),
									label: setLabel(set),
								}))}
								pressed={sets}
								counts={setCounts}
								onToggle={onToggleSet}
								t={t}
							/>
						))}
						{cards.has(category) && left > 0 && (
							<div className="item-groups">
								{(cards.get(category) ?? []).map(({ group, sections: groupSections }) => {
									const meta = groupMeta.get(groupKey(category, group))
									const groupCount = groupCounts[groupKey(category, group)]
									const parts = groupSections.flatMap((section) => {
										const kept = take(section.items)
										return kept.length > 0 ? [{ ...section, items: kept }] : []
									})
									if (parts.length === 0) return null
									return (
										<section
											key={group}
											className="item-group"
											aria-labelledby={`group-${category}/${group}`}
										>
											<div className="group-head">
												{/* A slash is valid in an HTML id and cannot appear in a slug, so no two ids collide. */}
												<h3 id={`group-${category}/${group}`}>{groupLabel(group)}</h3>
												<span className="group-count">{countText(groupCount)}</span>
												{listedText(listedNote(groupCount?.total ?? 0, meta?.total))}
											</div>
											{parts.map((section) => {
												const rows = (
													<ul key={section.set ? undefined : "loose"}>
														{section.items.map((item) => (
															<ItemRow
																key={item.id}
																item={item}
																done={records[item.id]?.done ?? false}
																disabled={disabled}
																groupName={groupLabel(group)}
																onToggle={rowToggle}
																dexHref={dexHref}
																itemLang={itemLang}
																t={rowT}
															/>
														))}
													</ul>
												)
												if (!section.set) return rows
												const key = setKey(category, group, section.set.id)
												const count = setCounts[key] ?? none
												return (
													<details
														key={key}
														id={`set-${key}`}
														className="item-set"
														open={!closed.has(key)}
														onToggle={(event) => onSetToggle(key, event.currentTarget.open)}
													>
														<summary>
															<h4>{setLabel(section.set.id)}</h4>
															{/* A set whose items are all uncounted (Ultimate items for a profile with
																    no choice) has nothing to count. */}
															{count.total > 0 && (
																<>
																	<span className="set-count">{countText(count)}</span>
																	<span className="set-bar" aria-hidden="true">
																		<span className="set-fill" style={barFill(count)} />
																	</span>
																</>
															)}
															<ChevronIcon />
														</summary>
														{listedText(listedNote(count.total, section.set.total))}
														{rows}
													</details>
												)
											})}
										</section>
									)
								})}
							</div>
						)}
					</section>
				)
			})}
		</div>
	)
}

interface RowProps {
	item: TrackItem
	done: boolean
	disabled: boolean
	groupName: string
	onToggle: (id: string, done: boolean) => void
	dexHref: string
	itemLang?: "en"
	t: Translate
}

/**
 * The icon-lead card (tracker refresh spec §5.1). The label's ::after covers the card, so a tap
 * anywhere toggles the one real checkbox; the footer icons sit above that layer. When the clamp
 * cuts the description, a chevron in the footer opens the full text in a panel over the card.
 * Memoized: a tick or a new step re-renders only the cards whose own props changed.
 */
const ItemRow = memo(function ItemRow({
	item,
	done,
	disabled,
	groupName,
	onToggle,
	dexHref,
	itemLang,
	t,
}: RowProps) {
	const cardRef = useRef<HTMLLIElement>(null)
	const descRef = useRef<HTMLParagraphElement>(null)
	const panelRef = useRef<HTMLDivElement>(null)
	const cut = useCut(descRef, item.description)
	// An open panel stays until it closes, even if its text stops being cut meanwhile.
	const shown = usePanel(panelRef, cardRef, cut) || cut
	// The seed id has exactly one slash (schema), so it is unique as a DOM id as it stands.
	const inputId = `item-${item.id}`
	const ultimate = item.edition === "ultimate"
	const editionId = `edition-${item.id}`
	const panelId = `more-${item.id}`
	const Icon = categoryIcon(item.category)
	// Worded as on the Dex card. The precedent is a game title, English like the seed, so it
	// alone carries lang on nb.
	const tier = (
		<Named text={dexStatus(t, item, NAME_SLOT)} name={item.precedent ?? ""} lang={itemLang} />
	)
	return (
		<li ref={cardRef} className={done ? "item found" : "item"}>
			{/* First in the DOM, so Tab runs checkbox, chevron, book, flag. CSS places it top right. */}
			<input
				id={inputId}
				className="item-check"
				type="checkbox"
				checked={done}
				disabled={disabled}
				aria-describedby={ultimate ? editionId : undefined}
				onChange={(event) => onToggle(item.id, event.target.checked)}
			/>
			<div className="item-main">
				<span className="item-tile" aria-hidden="true">
					<Icon />
				</span>
				<div className="item-text">
					<label htmlFor={inputId} lang={itemLang}>
						{item.name}
					</label>
					<span className="item-meta">
						<span className="item-dot" data-status={item.status} />
						<span className="item-tier">{tier}</span>
						{ultimate && (
							<>
								{" · "}
								{/* The product name; English on every page (edition spec §6). */}
								<span id={editionId} className="item-edition" lang={itemLang}>
									{t("edition.ultimate")}
								</span>
							</>
						)}
						{" · "}
						{groupName}
					</span>
				</div>
			</div>
			{item.description && (
				<p ref={descRef} className="item-desc" lang={itemLang}>
					{item.description}
				</p>
			)}
			{/* A flex row, so December can add "Entry →" and a star without a new layout. */}
			<div className="item-foot">
				{/* Only when the clamp cuts the text, so a chevron always means there is more to read. */}
				{shown && (
					<button type="button" className="item-icon has-tip tip-end" popoverTarget={panelId}>
						<ChevronIcon />
						<span className="visually-hidden">
							<Named
								text={t("tracker.moreLabel", { name: NAME_SLOT })}
								name={item.name}
								lang={itemLang}
							/>
						</span>
						<span className="tip" aria-hidden="true">
							{t("tracker.more")}
						</span>
					</button>
				)}
				<a
					className="item-icon item-book has-tip tip-end"
					href={`${dexHref}${item.category}/#${item.id}`}
				>
					<BookIcon />
					<span className="visually-hidden">
						{t("tracker.inDex")}: <span lang={itemLang}>{item.name}</span>
					</span>
					<span className="tip" aria-hidden="true">
						{t("tracker.inDex")}
					</span>
				</a>
				<a
					className="item-icon has-tip tip-end"
					href={itemReportUrl(item)}
					target="_blank"
					rel="noopener noreferrer"
				>
					<FlagIcon />
					<span className="visually-hidden">
						<Named
							text={t("tracker.reportLabel", { name: NAME_SLOT })}
							name={item.name}
							lang={itemLang}
						/>
					</span>
					<span className="tip" aria-hidden="true">
						{t("tracker.report")}
					</span>
				</a>
			</div>
			{/* The full text, over the card in the top layer, so no card ever changes size. It stays in
			    the DOM while the chevron shows, so the chevron always has its target. tabIndex -1 keeps
			    focus in the panel on a click on its text; otherwise it falls to the results region and
			    usePanel reads that as focus leaving. */}
			{shown && (
				<div ref={panelRef} id={panelId} className="item-panel" popover="auto" tabIndex={-1}>
					<p className="item-panel-name" lang={itemLang}>
						{item.name}
					</p>
					<p className="item-panel-desc" lang={itemLang}>
						{item.description}
					</p>
					<div className="item-panel-foot">
						<button
							type="button"
							className="item-icon"
							popoverTarget={panelId}
							popoverTargetAction="hide"
						>
							<ChevronIcon up />
							<span className="visually-hidden">
								<Named
									text={t("tracker.lessLabel", { name: NAME_SLOT })}
									name={item.name}
									lang={itemLang}
								/>
							</span>
						</button>
					</div>
				</div>
			)}
		</li>
	)
})
