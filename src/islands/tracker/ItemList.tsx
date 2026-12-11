import { memo, useCallback, useLayoutEffect, useRef } from "react"
import { seedPlace, type Translate, type Translator } from "../../i18n"
import { itemType } from "../../model/itemType"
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
	/** `hidden`: spoiler items in this group that get the more-hidden line (spoiler switch spec §5). */
	groups: { group: string; sections: SetSection<TrackItem>[]; hidden: number }[]
}

const NO_IDS: ReadonlySet<string> = new Set()

/**
 * The shown cards in the order the list renders them, by category in `order`. Retired items are
 * left out. The list renders from it, and every jump that renders through to a card counts with
 * it (`cardsThrough`), so both agree on where a card sits. `items` may also hold, in seed order,
 * the hidden items in `hiddenIds`: a hidden item never becomes a card, it counts toward its
 * group's line, so a group of hidden items still shows.
 */
export function listCards(
	items: readonly TrackItem[],
	order: readonly string[],
	groupMeta: ReadonlyMap<string, { sets: SetMeta[] }>,
	hiddenIds: ReadonlySet<string> = NO_IDS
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
		const groups = [...groupItems(list)].map(([group, groupList]) => {
			const cards = groupList.filter((item) => !hiddenIds.has(item.id))
			return {
				group,
				sections: setSections(cards, groupMeta.get(groupKey(category, group))?.sets ?? []),
				hidden: groupList.length - cards.length,
			}
		})
		return [{ category, groups }]
	})
}

/** How many cards the list renders up to and including the card for `id`, or 0 when the list
 *  does not show it. A closed group renders no cards, so its cards are not counted, unless it
 *  holds `id`: a jump opens that group first. */
export function cardsThrough(
	cards: readonly CategoryCards[],
	id: string,
	closed: ReadonlySet<string> = new Set()
): number {
	let count = 0
	for (const { category, groups } of cards) {
		for (const { group, sections } of groups) {
			const items = sections.flatMap((section) => section.items)
			const at = items.findIndex((item) => item.id === id)
			if (at >= 0) return count + at + 1
			if (!closed.has(groupKey(category, group))) count += items.length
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
	/** Closed groups (`groupKey`) and sets (`setKey`), from `useFolds`. */
	closed: ReadonlySet<string>
	/** A group's or set's toggle event. */
	onFold: (key: string, open: boolean) => void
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
	/** Hidden spoiler items inside `items` that only count toward their group's line (spec §5). */
	hiddenIds: ReadonlySet<string>
	/** The line's Show: opens the group's list (`groupKey`). */
	onShowSpoilers: (key: string) => void
	t: Translate
	plural: Translator["plural"]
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
	closed,
	onFold,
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
	hiddenIds,
	onShowSpoilers,
	t,
	plural,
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
	const listedText = (note: Listed | null) =>
		note && <p className="item-listed">{t("tracker.listed", note)}</p>

	const cards = new Map(
		listCards(items, order, groupMeta, hiddenIds).map((c) => [c.category, c.groups])
	)
	const typeRows = (category: string) =>
		[...setChips.values()].filter((row) => row.category === category)
	// A category with a chip or type row keeps its title and rows when no card is left (R17), so a
	// press never unmounts the chip that has focus.
	const hasRow = (id: string) => chips.has(id) || typeRows(id).length > 0
	const sections = order.filter((id) => cards.has(id) || hasRow(id))
	if (sections.length === 0) return <p className="item-empty">{t("tracker.empty")}</p>

	const countText = (count: Count = none) =>
		t("tracker.count", { done: count.done, total: count.total })

	// The cut (`useFill`): the list renders its first `limit` cards, in list order, and a category
	// or group with no card before the cut waits until the reader scrolls near it, heading and all.
	// A closed group renders no cards, so it spends none of the limit and the groups after it still
	// fill; its heading shows as long as no card before it was cut. A category with a chip or type
	// row always renders its title and rows, cards or not, so a chip press never unmounts the chip
	// that has focus (R17); only its cards wait. Such a row past the cut moves down as earlier cards
	// render. Planned in list order before rendering, so each group takes the next cards. A group's
	// more-hidden line marks the end of its list, so it waits until the group's last card renders. A
	// group of hidden items spends none of the limit; it shows while no card before it was cut.
	let left = limit
	let cut = false
	const plan = sections.flatMap((category) => {
		const shownGroups = (cards.get(category) ?? []).flatMap(
			({ group, sections: parts, hidden }) => {
				const key = groupKey(category, group)
				if (closed.has(key)) return cut ? [] : [{ group, key, parts: [], hidden }]
				const kept = parts.flatMap((section) => {
					const items = section.items.slice(0, Math.max(left, 0))
					left -= items.length
					if (items.length < section.items.length) cut = true
					return items.length > 0 ? [{ ...section, items }] : []
				})
				const line = cut ? 0 : hidden
				return kept.length > 0 || line > 0 ? [{ group, key, parts: kept, hidden: line }] : []
			}
		)
		return shownGroups.length > 0 || hasRow(category) ? [{ category, groups: shownGroups }] : []
	})

	return (
		<div className="item-list">
			{plan.map(({ category, groups: shownGroups }) => {
				const Icon = categoryIcon(category)
				const chipRow = chips.get(category)
				const types = typeRows(category)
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
						{/* One level down from the group chips: a line above, smaller and lighter chips. */}
						{types.length > 0 && (
							<div className="type-rows">
								{types.map((row) => (
									<ChipRow
										key={groupKey(row.category, row.group)}
										kind="type"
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
							</div>
						)}
						{shownGroups.length > 0 && (
							<div className="item-groups">
								{shownGroups.map(({ group, key: groupId, parts, hidden }) => {
									const meta = groupMeta.get(groupId)
									const groupCount = groupCounts[groupId] ?? none
									return (
										<section
											key={group}
											id={`list-${groupId}`}
											className="item-group"
											aria-labelledby={`group-${category}/${group}`}
										>
											{/* A group folds like a set. The summary is the flex row, so the heading is
											    its direct child and screen readers reach it. */}
											<details
												className="group-fold"
												open={!closed.has(groupId)}
												onToggle={(event) => {
													// A set's toggle bubbles here in React; only the group's own counts.
													if (event.target === event.currentTarget)
														onFold(groupId, event.currentTarget.open)
												}}
											>
												<summary className="group-head">
													{/* A slash is valid in an HTML id and cannot appear in a slug, so no two ids collide. */}
													<h3 id={`group-${category}/${group}`}>{groupLabel(group)}</h3>
													<span className="group-count">{countText(groupCount)}</span>
													{groupCount.total > 0 && (
														<span className="set-bar" aria-hidden="true">
															<span className="set-fill" style={barFill(groupCount)} />
														</span>
													)}
													<ChevronIcon />
												</summary>
												{listedText(listedNote(groupCount.total, meta?.total))}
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
															onToggle={(event) => {
																if (event.target === event.currentTarget)
																	onFold(key, event.currentTarget.open)
															}}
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
												{/* The list's end: how many it hides, never which (spoiler switch spec §5). */}
												{hidden > 0 && (
													<p className="spoiler-line">
														<span>{plural("spoilers.more", hidden)}</span>{" "}
														<button
															type="button"
															className="spoiler-show"
															aria-controls={`list-${groupId}`}
															onClick={() => onShowSpoilers(groupId)}
														>
															<span aria-hidden="true">{t("spoilers.show")}</span>
															<span className="visually-hidden">
																{t("spoilers.showNamed", {
																	count: hidden,
																	list: seedPlace(t, category, group),
																})}
															</span>
														</button>
													</p>
												)}
											</details>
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
	// "Coupe · Cars", as on the Dex card; the group alone for an item outside any set.
	const type = itemType(t, item)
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
						{type !== undefined && `${type} · `}
						{groupName}
						{ultimate && (
							<>
								{" · "}
								{/* The product name; English on every page (edition spec §6). */}
								<span id={editionId} className="item-edition" lang={itemLang}>
									{t("edition.ultimate")}
								</span>
							</>
						)}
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
