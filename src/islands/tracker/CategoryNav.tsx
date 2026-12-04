import type { ReactElement } from "react"
import type { Translate } from "../../i18n"
import { barFill } from "../../model/percent"
import type { Count } from "../../model/stats"
import { tileColumns } from "../../model/tileColumns"
import { AllIcon, categoryIcon } from "./icons"

interface Category extends Count {
	id: string
	label: string
}

interface Props {
	categories: Category[]
	/** The whole seed, for the All tile. Counts never follow search or Hide found (spec §2). */
	overall: Count
	selected: string[]
	/** Select several (filters spec §2). */
	several: boolean
	/** A category tile tap. The tracker decides whether it shows one or toggles. */
	onPick: (id: string) => void
	onAll: () => void
	onSeveral: () => void
	allLabel: string
	navLabel: string
	t: Translate
}

interface TileProps {
	label: string
	count: Count
	pressed: boolean
	onClick: () => void
	Icon: () => ReactElement
	t: Translate
}

/**
 * One filter tile (tracker refresh spec §4.1). The name carries the count in words; the digits and
 * the bar repeat it for the eye, so they are hidden. No progressbar role: a button's children are
 * presentational, so the role would be lost anyway.
 */
function Tile({ label, count, pressed, onClick, Icon, t }: TileProps) {
	return (
		<button
			type="button"
			aria-pressed={pressed}
			aria-label={`${label}, ${t("tracker.count", { done: count.done, total: count.total })}`}
			onClick={onClick}
		>
			<span className="tile-icon" aria-hidden="true">
				<Icon />
			</span>
			{/* One line for the label and the count where they fit side by side; the count wraps to
			    a line of its own where they do not, so the label never breaks to make room. */}
			<span className="tile-line">
				<span className="tile-name">{label}</span>
				<span className="tile-count" aria-hidden="true">
					{/* data-total sizes the found digits to the total's, so the wrap is decided once
					    by the total and a tile never changes height as the player ticks. */}
					<span className="tile-num">
						<span className="tile-done" data-total={count.total}>
							{count.done}
						</span>
						<small>/{count.total}</small>
					</span>
					{/* Pressed is never told by color alone (filters spec §2). The slot is always
					    there, so a press never changes the tile's width (R19). */}
					<span className="tile-check" aria-hidden="true">
						{pressed ? "✓" : ""}
					</span>
				</span>
			</span>
			<span className="tile-bar" aria-hidden="true">
				{/* React writes this through the CSSOM, which the CSP allows. */}
				<span className="bar-fill" style={barFill(count)} />
			</span>
		</button>
	)
}

/** Filter tiles with an explicit All, so a screen reader never hears "all, not pressed". A tap
 *  shows one category unless Select several is on (filters spec §2). */
export function CategoryNav({
	categories,
	overall,
	selected,
	several,
	onPick,
	onAll,
	onSeveral,
	allLabel,
	navLabel,
	t,
}: Props) {
	return (
		<nav className="cat-nav" aria-label={navLabel}>
			<div className="cat-nav-head">
				<button
					type="button"
					className="search-toggle several-toggle"
					aria-pressed={several}
					onClick={onSeveral}
				>
					{/* On is never told by the fill alone; the slot is always there, so the pill never
					    changes width. The name stays "Select several". One inline run, so a wrapped
					    label centers line by line with the ✓ in the first line. */}
					<span className="several-label">
						<span className="tile-check" aria-hidden="true">
							{several ? "✓" : ""}
						</span>
						{t("tracker.selectSeveral")}
					</span>
				</button>
			</div>
			<ul className="tiles" data-columns={tileColumns(categories.length)}>
				<li className="tile-all">
					<Tile
						label={allLabel}
						count={overall}
						pressed={selected.length === 0}
						onClick={onAll}
						Icon={AllIcon}
						t={t}
					/>
				</li>
				{categories.map((c) => (
					<li key={c.id}>
						<Tile
							label={c.label}
							count={c}
							pressed={selected.includes(c.id)}
							onClick={() => onPick(c.id)}
							Icon={categoryIcon(c.id)}
							t={t}
						/>
					</li>
				))}
			</ul>
		</nav>
	)
}
