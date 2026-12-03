import { seedLabel, type Translate } from "../../i18n"
import type { CategoryRow } from "../../model/dashboard"
import { barFill } from "../../model/percent"
import { Chev } from "./Chev"

interface Props {
	rows: CategoryRow[]
	phase: "before" | "after"
	/** Gets the Closest tag after launch. The dashboard passes it only once something is found. */
	closest?: string
	trackerHref: string
	/** The Dex index, linked beside the heading (category pages spec §7). */
	dexHref: string
	t: Translate
}

/** A category's group names in tracker order, as one line for its row. The dashboard skeleton holds
 *  the same text, so its rows wrap to the same height. */
export const groupNames = (groups: string[], t: Translate) =>
	groups.map((g) => seedLabel(t, "group", g)).join(" · ")

/**
 * One row-as-bar per category (desktop dashboard spec §4.3). The fill sits behind the text. Before
 * launch every fill is 0 and the row emits no style attribute, because this renders on the server.
 */
export function CategoryBars({ rows, phase, closest, trackerHref, dexHref, t }: Props) {
	return (
		<section className="cat-bars" aria-labelledby="cat-bars-heading">
			<div className="deco">
				<h2 id="cat-bars-heading">{t("hub.categories")}</h2>
				<a className="go-link deco-link" href={dexHref}>
					{t("dex.everyItem")}
				</a>
			</div>
			<ul className="ledger">
				{rows.map((row) => {
					const left = row.total - row.done
					const status =
						phase === "before"
							? t("hub.toFind", { count: row.total })
							: left === 0
								? t("hub.allFound")
								: t("hub.left", { count: left })
					const tagged = phase === "after" && row.id === closest && left > 0
					return (
						<li key={row.id}>
							<a className="ledger-row" href={`${trackerHref}?show=${row.id}`}>
								<span
									className="ledger-fill"
									aria-hidden="true"
									style={row.done > 0 ? barFill(row) : undefined}
								/>
								<h3 className="ledger-name">
									{seedLabel(t, "category", row.id)}
									{tagged && <span className="tag">{t("hub.closestLabel")}</span>}
								</h3>
								<span className="ledger-left">{status}</span>
								<span className="ledger-frac" aria-hidden="true">
									{row.done}
									<em> / {row.total}</em>
								</span>
								<span className="visually-hidden">
									{t("hub.foundCount", { done: row.done, total: row.total })}
								</span>
								{/* After the top line's text, so it reads in the order it shows. */}
								<span className="ledger-groups">{groupNames(row.groups, t)}</span>
								<Chev />
							</a>
						</li>
					)
				})}
			</ul>
		</section>
	)
}
