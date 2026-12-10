import type { Translate } from "../../i18n"
import type { Count } from "../../model/stats"

const none: Count = { done: 0, total: 0 }

export interface Chip {
	/** A `groupKey` or a `setKey`: what onToggle gets and `pressed` holds. */
	key: string
	label: string
}

interface Props {
	/** The row's name: "Groups: {category}" or "Types: {group}". */
	name: string
	chips: Chip[]
	pressed: readonly string[]
	/** Keyed like the chips, over every item, never the filtered view (spec §2 Counts). */
	counts: Record<string, Count>
	onToggle: (key: string) => void
	/** "type" draws the row one level down: smaller, lighter chips in `.type-chips`. */
	kind?: "group" | "type"
	t: Translate
}

/**
 * A row of filter chips: the groups under a pressed category (tracker refresh spec §14.1) or the
 * types under a pressed group (filters spec §3). The name carries the count in words, as a tile's
 * does, so the digits are hidden. A fieldset is the group role Biome accepts (R18).
 */
export function ChipRow({ name, chips, pressed, counts, onToggle, kind = "group", t }: Props) {
	return (
		<fieldset className={kind === "type" ? "type-chips" : "group-chips"} aria-label={name}>
			{chips.map(({ key, label }) => {
				const on = pressed.includes(key)
				const count = counts[key] ?? none
				return (
					<button
						key={key}
						type="button"
						aria-pressed={on}
						aria-label={`${label}, ${t("tracker.count", { done: count.done, total: count.total })}`}
						onClick={() => onToggle(key)}
					>
						{/* Pressed is never told by color alone. */}
						{on && (
							<span className="chip-check" aria-hidden="true">
								✓
							</span>
						)}
						<span className="chip-name">{label}</span>
						<span className="chip-count" aria-hidden="true">
							{count.done}/{count.total}
						</span>
					</button>
				)
			})}
		</fieldset>
	)
}
