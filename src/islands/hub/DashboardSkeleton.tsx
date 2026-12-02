import { seedLabel, type Translate } from "../../i18n"
import type { CategoryRow } from "../../model/dashboard"
import { groupNames } from "./CategoryBars"
import { Chev } from "./Chev"
import { NEXT_LIMIT, RECENT_LIMIT } from "./limits"

/** What a category row's height depends on: its name and its group names. */
export type SkeletonCategory = Pick<CategoryRow, "id" | "groups">

interface Props {
	categories: SkeletonCategory[]
	t: Translate
}

const keys = (prefix: string, count: number) =>
	Array.from({ length: count }, (_, n) => `${prefix}-${n}`)

/**
 * The dashboard's blocks at their fixed and reserved heights, with the real headings, so swapping
 * it for the dashboard shifts nothing (dashboard spec §4, §10). Hidden from screen readers, which
 * hear the loading line instead.
 */
export function DashboardSkeleton({ categories, t }: Props) {
	return (
		<div className="dashboard is-skeleton">
			<p className="visually-hidden">{t("tracker.loading")}</p>
			<div className="tile hero hero-after skeleton" aria-hidden="true">
				{/* The real label, so the top row wraps where the loaded one does. */}
				<div className="hero-top">
					<p className="tile-label">{t("hub.dashboardHeading")}</p>
					<div className="dash-top">
						<span className="dash-day">&nbsp;</span>
						<span className="skeleton skeleton-chip" />
					</div>
				</div>
			</div>
			{/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a dl is not focusable; the rule misreads it. */}
			<dl className="stat-pair" aria-hidden="true">
				{keys("tile", 2).map((key) => (
					<div key={key} className="stat-tile skeleton">
						<dt>&nbsp;</dt>
						<dd>&nbsp;</dd>
					</div>
				))}
			</dl>
			<p className="stat-strip" aria-hidden="true">
				<span className="stat-strip-first">&nbsp;</span>
				<span>&nbsp;</span>
			</p>
			<p className="tracker-alert" />
			<section className="whats-next" aria-hidden="true">
				<h2>{t("hub.whatsNext")}</h2>
				<div className="next-groups">
					<ul className="next-list">
						{keys("row", NEXT_LIMIT).map((key) => (
							<li key={key} className="next-row skeleton" />
						))}
					</ul>
				</div>
			</section>
			<section className="dash-progress" aria-hidden="true">
				<h2>{t("tracker.progress")}</h2>
				{keys("bar", categories.length).map((key) => (
					<div key={key} className="progress">
						<div className="progress-label">
							<span>&nbsp;</span>
						</div>
						<div className="bar" />
					</div>
				))}
			</section>
			<section className="cat-bars" aria-hidden="true">
				<div className="deco">
					<h2>{t("hub.categories")}</h2>
					<span className="go-link deco-link">{t("dex.everyItem")}</span>
				</div>
				{/* Each row holds its real name, group names and chevron, hidden, so a long group line
				    wraps here as it will in the loaded row and the rows below it stay put. */}
				<ul className="ledger">
					{categories.map((row) => (
						<li key={row.id}>
							<div className="ledger-row skeleton">
								<h3 className="ledger-name">{seedLabel(t, "category", row.id)}</h3>
								<span className="ledger-frac">&nbsp;</span>
								<span className="ledger-groups">{groupNames(row.groups, t)}</span>
								<Chev />
							</div>
						</li>
					))}
				</ul>
			</section>
			<section className="dash-recent" aria-hidden="true">
				<h2>{t("tracker.recent")}</h2>
				<ul className="recent">
					{keys("find", RECENT_LIMIT).map((key) => (
						<li key={key}>&nbsp;</li>
					))}
				</ul>
			</section>
		</div>
	)
}
