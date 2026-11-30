# Sets and Dex extras Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sets fold in the tracker and the Dex, nothing a link points at hides inside a closed set, short lists say "Listed n of N", the Dex card shows tips, locations and specs, the tracker card links to its Dex card, nb pages mark seed text as English, and Settings tells the active profile when items it ticked were removed.

**Architecture:** A pure `src/model/sets.ts` splits a group's items into sets and gives each group and set its "n of N" and listed note. The tracker's `ItemList` reads set and total metadata from the seed index it already holds (`index.groups`), so the tracker model and the chunks stay as they are. The Dex card moves into its own component, with one folding-row component that the sources, tips, locations and specs rows share. Settings gets the retired items as a data block and reads the active profile's ticks only when there is something to report.

**Tech Stack:** Astro 7, React 19 islands, TypeScript 6, Zod 4 via `astro/zod`, Vitest 5 with jsdom, vitest-axe 0.1.0, Biome 2.

**Spec:** `docs/superpowers/specs/2026-11-25-category-model-design.md` (§3, §6 removed items, §8.2 to §8.8, §10). PR split: `docs/superpowers/plans/2026-11-25-seed-pipeline.md` (this is PR 3 of 4).

## Decisions

- **Her rulings (30.11):**
  1. The tracker card's book icon opens the item's Dex card (`/<locale>/dex/<category>/#<id>`), not the Sources page. Tooltip "In the Dex" / «I Dex-en». The Dex card shows the sources and links back to the tracker with `#item-<id>`, so the round trip still lands on the checkbox.
  2. The removed-items message in Settings counts the active profile's ticks only, and its row label names the profile. Ticks belong to a profile, and a profile becomes an account later.
- **"n of N" stays done of listed.** Nine shipped groups already have a game total above their listed count (cars: 86 listed of 157). Their counts, the tiles and the hub keep counting what is listed, and a gray "Listed 86 of 157" line goes under the count. Sets follow the same rule. A set or group is complete only when it is not short and every listed item is ticked (spec §3).
- **The Dex stays zero JavaScript.** Sets render open on every page load, so a link from another page (Dex search, the tracker's book icon) always lands in an open set. Only a set the reader closed on the same page can hide a target, and current browsers open a closed `details` on fragment navigation and find in page. No script is added for that case.
- **Opening sets in the tracker:** a set's open state lives in `ItemList`. A new search query opens every set again (sets without a match are not rendered, because the filtered list holds no item for them). A hash arrival and a Last found jump open every ancestor `details` before focus.
- **Item-level `spoiler: gate` stays rejected by the build.** Spec §8.2 defines the disclosure for a tip, not for an item. Only tip-level `gate` opens up in this PR. `story` stays rejected everywhere until the spoiler switch.
- **Precedent text inside "Expected, as in GTA V"** keeps the page language. The precedent is interpolated into a translated sentence, so it cannot carry its own `lang` without splitting the copy. Names, descriptions and source titles get `lang="en"`.

## Global Constraints

- **No user data is affected.** No IndexedDB version bump, no export version change, no shipped id changes (spec §1, §6).
- **Settings never creates the database on a visit.** It opens IndexedDB only when the seed has retired items and `indexedDB.databases()` lists `rookdex`, and closes it right after (the rule in `wireBackupRows`'s doc comment).
- **No new dependencies.**
- **Copy:** US spelling, no em dashes, times with a colon, dates with periods. In Norwegian the person is «bruker». Every new key exists in `src/locales/en.json` and `src/locales/nb.json` (`copy.test.ts` checks it). New nb copy is listed in the PR body for her yes.
- **Seed text is English.** On `/nb/` it carries `lang="en"`: names, descriptions, tip text, location areas, source and link titles, spec text values.
- **Sets fold** as a native `details`, open by default, `summary` holding the set name as an `h4` in the tracker (`h3` on the Dex, under the group's `h2`), the count, and in the tracker a bar marked `aria-hidden="true"` (spec §3).
- **Bars on the Dex card** are `aria-hidden` and have a visually hidden text with the same precision: the bar `dd` reads "about 7 of 10" and the `dt` names the spec (spec §8.7).
- **Controls and tap areas:** every summary row is at least `var(--tap)` (44 px) tall.
- **Work in `../rookdex-lf`** on branch `feat/sets-and-extras`, cut from `main` after #159 merges. `npm run lint` is `biome ci .` and must run there.
- **Commits:** stage named paths only, never `git commit -a`. No `Co-Authored-By` or AI lines.
- **Tests:** `src/test/setup.ts` pins `TZ=Europe/Oslo`. Run one file with `npx vitest run <path>`. `.astro` renders run in node-environment tests through `src/test/render.ts`, never under jsdom.
- **Merge:** she merges by hand once every check is done (only `ward / gate` and `shipped-ids` are required).

## Review Focus

1. **A set the reader closed, then a Last found jump into it.** The set opens and the checkbox takes focus. Task 3 pins it.
2. **A search that matches one item in a set of 24.** That set is open with one card; the other sets of the group are gone, not empty. Task 2 pins it.
3. **A group with a game total and no sets, short by 71 (cars).** "86 of 86" would read as complete; the count shows done of listed and the "Listed 86 of 157" line says it is not. Task 2 pins the line for the tracker, Task 4 for the Dex.
4. **A gate tip on the Dex card.** Its text is not in the visible reading order until the reader opens it. Task 5 pins it.
5. **Settings on a device that never opened the tracker.** The page creates no database. Task 7 pins it.

---

### Task 1: Set sections and listed counts (pure model)

**Files:**
- Create: `src/model/sets.ts`
- Test: `src/model/sets.test.ts`
- Modify: `src/i18n/index.ts` (`seedLabel` takes `"set"`)

**Interfaces:**
- Consumes: `Count`, `Records`, `countable` from `src/model/stats.ts`; `TrackItem` from `src/model/trackItems.ts`.
- Produces:
  - `interface SetMeta { id: string; total?: number }`
  - `interface SetSection<T> { set?: SetMeta; items: T[] }`
  - `setSections<T extends { set?: string }>(items: readonly T[], sets: readonly SetMeta[]): SetSection<T>[]`
  - `setKey(category: string, group: string, set: string): string`
  - `perSet(items: TrackItem[], records: Records): Record<string, Count>`
  - `interface Listed { listed: number; total: number }`
  - `listedNote(listed: number, total?: number): Listed | null`
  - `seedLabel(t, kind: "category" | "group" | "set", id)`

- [ ] **Step 1: Write the failing test**

```ts
// src/model/sets.test.ts
import { describe, expect, it } from "vitest"
import { listedNote, perSet, setKey, setSections } from "./sets"
import type { Records } from "./stats"
import type { TrackItem } from "./trackItems"

const item = (id: string, set?: string, extra: Partial<TrackItem> = {}): TrackItem => ({
	id: `collections/${id}`,
	category: "collections",
	group: "collectible-cards",
	name: id,
	status: "confirmed",
	...(set ? { set } : {}),
	...extra,
})
const done = (...ids: string[]): Records =>
	Object.fromEntries(
		ids.map((id) => [
			`collections/${id}`,
			{ item_id: `collections/${id}`, done: true, updated_at: "2026-11-30T08:00:00.000Z", origin: "manual" as const },
		])
	)

describe("setSections (spec §3)", () => {
	const sets = [{ id: "flamingos", total: 3 }, { id: "gators" }]

	it("puts items outside a set first, then each set in header order, keeping item order", () => {
		const items = [item("g1", "gators"), item("loose"), item("f1", "flamingos"), item("f2", "flamingos")]
		expect(setSections(items, sets).map((s) => [s.set?.id, s.items.map((i) => i.name)])).toEqual([
			[undefined, ["loose"]],
			["flamingos", ["f1", "f2"]],
			["gators", ["g1"]],
		])
	})

	it("leaves out a set with no item in the list, so a search hides it", () => {
		expect(setSections([item("f1", "flamingos")], sets).map((s) => s.set?.id)).toEqual(["flamingos"])
	})

	it("gives one loose section for a group without sets", () => {
		expect(setSections([item("a"), item("b")], [])).toEqual([{ items: [item("a"), item("b")] }])
	})
})

describe("perSet", () => {
	it("counts countable items per set, never retired or uncounted ones", () => {
		const items = [
			item("f1", "flamingos"),
			item("f2", "flamingos"),
			item("f3", "flamingos", { retired: true }),
			item("f4", "flamingos", { uncounted: true }),
			item("loose"),
		]
		expect(perSet(items, done("f1", "f3"))).toEqual({
			[setKey("collections", "collectible-cards", "flamingos")]: { done: 1, total: 2 },
		})
	})
})

describe("listedNote (spec §3)", () => {
	it("is null without a game total or when every item is listed", () => {
		expect(listedNote(5)).toBeNull()
		expect(listedNote(24, 24)).toBeNull()
	})

	it("names listed and total when the list is short", () => {
		expect(listedNote(86, 157)).toEqual({ listed: 86, total: 157 })
	})
})
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/model/sets.test.ts`
Expected: FAIL, `Failed to resolve import "./sets"`.

- [ ] **Step 3: Write the module**

```ts
// src/model/sets.ts
// Sets inside a group (spec §3). Pure and Zod-free: the tracker island imports it.
import { type Count, countable, type Records } from "./stats"
import type { TrackItem } from "./trackItems"

export interface SetMeta {
	id: string
	/** The game's count for the set. Absent while unsettled. */
	total?: number
}

export interface SetSection<T> {
	/** Undefined for the run of items outside any set. */
	set?: SetMeta
	items: T[]
}

/** Items outside a set first, then each set in header order. A set with no item in `items` is
 *  left out, so a filtered list (search, hide found) hides it instead of showing it empty. */
export function setSections<T extends { set?: string }>(
	items: readonly T[],
	sets: readonly SetMeta[]
): SetSection<T>[] {
	const loose = items.filter((item) => item.set === undefined)
	const sections: SetSection<T>[] = loose.length > 0 ? [{ items: loose }] : []
	for (const set of sets) {
		const own = items.filter((item) => item.set === set.id)
		if (own.length > 0) sections.push({ set, items: own })
	}
	return sections
}

/** Set ids repeat across groups, so the key holds all three. Also the set's DOM id after "set-". */
export function setKey(category: string, group: string, set: string): string {
	return `${category}/${group}/${set}`
}

/** Per set, keyed by `setKey`, over every countable item (never a filtered view). */
export function perSet(items: TrackItem[], records: Records): Record<string, Count> {
	const counts: Record<string, Count> = {}
	for (const item of countable(items)) {
		if (item.set === undefined) continue
		const key = setKey(item.category, item.group, item.set)
		const count = counts[key] ?? { done: 0, total: 0 }
		count.total += 1
		if (records[item.id]?.done) count.done += 1
		counts[key] = count
	}
	return counts
}

export interface Listed {
	listed: number
	total: number
}

/** "Listed 86 of 157" when fewer items are listed than the game counts; null otherwise. `listed`
 *  is the countable count (stats.ts `countable`). */
export function listedNote(listed: number, total?: number): Listed | null {
	return total !== undefined && listed < total ? { listed, total } : null
}
```

In `src/i18n/index.ts`, widen `seedLabel`'s `kind` to `"category" | "group" | "set"`. Nothing else changes there: the key is `${kind}.${id}` with the id as fallback.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/model/sets.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/model/sets.ts src/model/sets.test.ts src/i18n/index.ts
git commit -m "Split a group's items into sets and name short lists"
```

---

### Task 2: Sets fold in the tracker, with listed notes

**Files:**
- Modify: `src/islands/tracker/ItemList.tsx`
- Modify: `src/islands/Tracker.tsx` (pass `groupMeta`, `setCounts`, `query`)
- Modify: `src/test/tracker-fixtures.tsx` (`installSeed` takes group metadata)
- Modify: `src/styles/global.css` (`.item-set`, `.set-row`, `.set-bar`, `.item-listed`)
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Modify: `src/i18n/copy.test.ts` (every seed set has a label)
- Test: `src/islands/Tracker.sets.test.tsx`

**Interfaces:**
- Consumes: Task 1's `setSections`, `setKey`, `perSet`, `listedNote`, `seedLabel(t, "set", id)`; `IndexGroup` from `src/model/trackItems.ts` (it extends `SeedGroup`, which has `sets` and `total`); `countable` from `stats.ts`.
- Produces:
  - `ItemList` props: `groupMeta: ReadonlyMap<string, Pick<SeedGroup, "sets" | "total">>` keyed by `groupKey`, `setCounts: Record<string, Count>`, `query: string`, `setLabel: (id: string) => string`.
  - `installSeed(items?: SeedItem[], meta?: Record<string, { sets?: SetMeta[]; total?: number }>)`, `meta` keyed by `groupKey`. With no `meta`, a group's sets are its items' `set` values in item order, with no totals.
  - DOM: `details.item-set` with `id="set-<setKey>"`; its `summary` holds `h4#set-head-<setKey>`, `.set-count`, `.set-bar[aria-hidden=true]`. `.item-listed` paragraphs carry "Listed n of N".
  - Copy: `tracker.listed` = "Listed {listed} of {total}" / «Listet {listed} av {total}».

- [ ] **Step 1: Let fixtures carry sets and totals**

In `src/test/tracker-fixtures.tsx`, change `installSeed`'s group building so a test can give sets and totals:

```ts
export function installSeed(
	items: SeedItem[] = fixtures,
	meta: Record<string, { sets?: SetMeta[]; total?: number }> = {}
) {
	const chunks = buildChunks(items)
	const groups = [
		...new Map(
			items.map((i, n) => {
				const key = `${i.category}/${i.group}`
				const own = items.filter((x) => x.category === i.category && x.group === i.group)
				const sets =
					meta[key]?.sets ??
					[...new Set(own.flatMap((x) => (x.set ? [x.set] : [])))].map((id) => ({ id }))
				return [
					key,
					{ category: i.category, id: i.group, order: n + 1, sets, counts: true, total: meta[key]?.total },
				]
			})
		).values(),
	]
	// ...the rest of installSeed stays as it is
```

Import `SetMeta` from `../model/sets`. `Map` keeps the first entry per key, so `order` stays what it was.

- [ ] **Step 2: Write the failing tests**

```tsx
// src/islands/Tracker.sets.test.tsx
// @vitest-environment jsdom
import { fireEvent, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it } from "vitest"
import type { SeedItem } from "../model/schema"
import { installSeed, renderReady, resetBrowser } from "../test/tracker-fixtures"
import { Tracker } from "./Tracker"

const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
const card = (n: number, set?: string): SeedItem => ({
	id: `collections/card-${n}`,
	category: "collections",
	group: "collectible-cards",
	name: `Card ${n}`,
	status: "confirmed",
	sources: [src],
	...(set ? { set } : {}),
})
const items = [card(1, "flamingos"), card(2, "flamingos"), card(3, "gators"), card(4)]
const meta = {
	"collections/collectible-cards": { sets: [{ id: "flamingos", total: 24 }, { id: "gators" }], total: 480 },
}

beforeEach(() => {
	resetBrowser()
	installSeed(items, meta)
})

const set = (id: string) =>
	document.getElementById(`set-collections/collectible-cards/${id}`) as HTMLDetailsElement | null
const type = (value: string) => fireEvent.change(screen.getByRole("searchbox"), { target: { value } })

describe("Sets in the tracker (spec §3)", () => {
	it("folds each set in a details, open by default, after the loose items", async () => {
		await renderReady(<Tracker locale="en" />)
		const flamingos = set("flamingos")
		expect(flamingos?.tagName).toBe("DETAILS")
		expect(flamingos?.open).toBe(true)
		const summary = flamingos?.querySelector("summary") as HTMLElement
		expect(within(summary).getByRole("heading", { level: 4 }).textContent).toBe("flamingos")
		expect(summary.querySelector(".set-count")?.textContent).toBe("0 of 2")
		expect(summary.querySelector(".set-bar")?.getAttribute("aria-hidden")).toBe("true")
		const order = [...document.querySelectorAll(".item-check")].map((box) => box.id)
		expect(order).toEqual([
			"item-collections/card-4",
			"item-collections/card-1",
			"item-collections/card-2",
			"item-collections/card-3",
		])
	})

	it("says how many are listed when a set or group is short", async () => {
		await renderReady(<Tracker locale="en" />)
		expect(set("flamingos")?.querySelector(".item-listed")?.textContent).toBe("Listed 2 of 24")
		expect(set("gators")?.querySelector(".item-listed")).toBeNull()
		const group = document.getElementById("group-collections/collectible-cards")?.closest("section")
		expect(group?.querySelector(":scope > .group-head .item-listed")?.textContent).toBe(
			"Listed 4 of 480"
		)
	})

	it("counts ticks in the set's summary and fills its bar", async () => {
		await renderReady(<Tracker locale="en" />)
		fireEvent.click(document.getElementById("item-collections/card-1") as HTMLInputElement)
		const flamingos = set("flamingos") as HTMLDetailsElement
		expect(flamingos.querySelector(".set-count")?.textContent).toBe("1 of 2")
		expect((flamingos.querySelector(".set-fill") as HTMLElement).style.inlineSize).toBe("50%")
	})

	it("shows only the sets with a match while searching, and opens a set the reader closed", async () => {
		await renderReady(<Tracker locale="en" />)
		const flamingos = set("flamingos") as HTMLDetailsElement
		flamingos.open = false
		fireEvent(flamingos, new Event("toggle"))
		type("card 2")
		expect(set("flamingos")?.open).toBe(true)
		expect(set("gators")).toBeNull()
	})

	it("keeps a set closed across a tick", async () => {
		await renderReady(<Tracker locale="en" />)
		const gators = set("gators") as HTMLDetailsElement
		gators.open = false
		fireEvent(gators, new Event("toggle"))
		fireEvent.click(document.getElementById("item-collections/card-4") as HTMLInputElement)
		expect(set("gators")?.open).toBe(false)
	})
})
```

In `src/i18n/copy.test.ts`, add a case beside the existing per-seed-label checks:

```ts
it("has a label for every seed set in both locales", () => {
	for (const group of seedGroups)
		for (const set of group.sets)
			for (const bundle of [en, nb]) expect(Object.hasOwn(bundle, `set.${set.id}`), `set.${set.id}`).toBe(true)
})
```

Use the names `copy.test.ts` already imports for the two bundles; import `seedGroups` from `../model/seed` if the file does not have it yet. The shipped seed has no sets yet, so the case passes and guards the first content PR.

- [ ] **Step 3: Run them to see them fail**

Run: `npx vitest run src/islands/Tracker.sets.test.tsx`
Expected: FAIL, `set("flamingos")` is null.

- [ ] **Step 4: Render sets in ItemList**

In `src/islands/tracker/ItemList.tsx`:

1. Add the props from **Produces** and import `setKey`, `setSections`, `listedNote` from `../../model/sets`, `countable` from `../../model/stats`, `useState` from React, and `type SeedGroup` from `../../model/seedBuild` (type-only, so no build code reaches the island; `island-imports.test.ts` checks this).
2. Open state, reset by a new query during render (the pattern `useSearch` uses):

```tsx
const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set())
const [closedFor, setClosedFor] = useState(query)
if (closedFor !== query) {
	// A new search opens every set again, so a match never sits in a set the reader closed.
	setClosedFor(query)
	setClosed(new Set())
}
const onSetToggle = (key: string, open: boolean) =>
	setClosed((prev) => {
		if (open === !prev.has(key)) return prev
		const next = new Set(prev)
		if (open) next.delete(key)
		else next.add(key)
		return next
	})
const listedText = (note: { listed: number; total: number } | null) =>
	note && <p className="item-listed">{t("tracker.listed", note)}</p>
```

3. In the group section, after `.group-head`'s count span, add the group's note inside `.group-head`, from the countable items of the whole group (not the filtered list, so it holds still while typing):

```tsx
{listedText(listedNote(groupCounts[groupKey(category, group)]?.total ?? 0, groupMeta.get(groupKey(category, group))?.total))}
```

4. Replace the single `<ul>` with sections:

```tsx
{setSections(groupList, groupMeta.get(groupKey(category, group))?.sets ?? []).map((section) => {
	const rows = (
		<ul>
			{section.items.map((item) => (
				<ItemRow key={item.id} /* props as today */ />
			))}
		</ul>
	)
	if (!section.set) return <div key="loose">{rows}</div>
	const key = setKey(category, group, section.set.id)
	const count = setCounts[key] ?? { done: 0, total: 0 }
	const share = count.total === 0 ? 0 : Math.round((count.done / count.total) * 100)
	return (
		<details
			key={key}
			id={`set-${key}`}
			className="item-set"
			open={!closed.has(key)}
			onToggle={(event) => onSetToggle(key, event.currentTarget.open)}
		>
			<summary>
				<span className="set-row">
					<h4 id={`set-head-${key}`}>{setLabel(section.set.id)}</h4>
					<span className="set-count">{countText(count)}</span>
					<span className="set-bar" aria-hidden="true">
						<span className="set-fill" style={{ inlineSize: `${share}%` }} />
					</span>
					<ChevronIcon />
				</span>
				{listedText(listedNote(count.total, section.set.total))}
			</summary>
			{rows}
		</details>
	)
})}
```

The loose run keeps a plain wrapper so its `ul` styling is unchanged. `countText` is the existing helper. `ChevronIcon` points down when closed and up when open by CSS rotation (step 6).

5. In `src/islands/Tracker.tsx`, build the props once per index and per records:

```tsx
const groupMeta = useMemo(
	() => new Map(index.groups.map((g) => [groupKey(g.category, g.id), { sets: g.sets, total: g.total }])),
	[index]
)
```

and pass `groupMeta={groupMeta}`, `setCounts={perSet(state.items, state.records)}`, `query={search.query}`, `setLabel={(id) => seedLabel(t, "set", id)}` to `ItemList`. Import `perSet` from `../model/sets` and `useMemo` if it is not imported yet.

- [ ] **Step 5: Add the copy**

`src/locales/en.json`: `"tracker.listed": "Listed {listed} of {total}"`.
`src/locales/nb.json`: `"tracker.listed": "Listet {listed} av {total}"` (spec §6 wording).

- [ ] **Step 6: Style it**

In `src/styles/global.css`, beside the `.item-group` rules:

```css
/* A set folds like a Dex sources row (spec §3): the summary keeps its native display and
   disclosure role; the flex row sits on the inner span. */
.item-set {
	margin-block-start: var(--space-3);
}

.item-set > summary {
	list-style: none;
	cursor: pointer;
	border-radius: var(--radius);
}

.item-set > summary::-webkit-details-marker {
	display: none;
}

.set-row {
	display: flex;
	align-items: center;
	gap: var(--space-2);
	min-height: var(--tap);
}

.set-row h4 {
	margin: 0;
	font-size: 0.875rem;
	font-weight: 600;
}

.set-count {
	color: var(--text-muted);
	font-size: 0.8125rem;
	white-space: nowrap;
}

.set-bar {
	flex: 1 1 4rem;
	max-inline-size: 8rem;
	block-size: 4px;
	border-radius: 2px;
	background: var(--border);
	overflow: hidden;
}

.set-fill {
	display: block;
	block-size: 100%;
	background: var(--accent);
}

.set-row .row-chevron {
	flex: none;
	inline-size: 16px;
	block-size: 16px;
	margin-inline-start: auto;
}

@media (prefers-reduced-motion: no-preference) {
	.set-row .row-chevron {
		transition: rotate 150ms;
	}
}

.item-set[open] .set-row .row-chevron {
	rotate: 180deg;
}

/* Gray meta, as under a group head: a fact about the list, not a control. */
.item-listed {
	margin: 0;
	color: var(--text-muted);
	font-size: 0.8125rem;
}

/* Forced colors drop backgrounds; the border keeps the bar. The count text carries the value. */
@media (forced-colors: active) {
	.set-bar {
		border: 1px solid CanvasText;
	}
	.set-fill {
		background: CanvasText;
	}
}
```

Check the token names against the top of `global.css` before committing (`--accent` may be named for the brand pink there; use the one the group chips' pressed state uses) and that `ChevronIcon` renders with class `row-chevron` (if it does not, give the `svg` a class in `icons.tsx` and use that).

- [ ] **Step 7: Run the tests**

Run: `npx vitest run src/islands/Tracker.sets.test.tsx src/i18n/copy.test.ts src/islands/Tracker.groups.test.tsx src/test/island-imports.test.ts`
Expected: PASS. The groups test still passes: fixtures without `set` render one loose run as before.

- [ ] **Step 8: Commit**

```bash
git add src/islands/tracker/ItemList.tsx src/islands/Tracker.tsx src/test/tracker-fixtures.tsx src/styles/global.css src/locales/en.json src/locales/nb.json src/i18n/copy.test.ts src/islands/Tracker.sets.test.tsx
git commit -m "Fold sets in the tracker and say when a list is short"
```

---

### Task 3: Nothing hides inside a closed set

**Files:**
- Modify: `src/islands/tracker/hash.ts` (add `openAncestors`)
- Modify: `src/islands/Tracker.tsx` (arrival effect and `jumpTo`)
- Test: `src/islands/tracker/hash.test.ts`, `src/islands/Tracker.sets.test.tsx`

**Interfaces:**
- Consumes: Task 2's `details.item-set` markup.
- Produces: `openAncestors(el: Element): void`, which sets `open` on every ancestor `details`. Never throws.

- [ ] **Step 1: Write the failing tests**

In `src/islands/tracker/hash.test.ts`:

```ts
describe("openAncestors (spec §3)", () => {
	it("opens every ancestor details and leaves others alone", () => {
		document.body.innerHTML = `
			<details id="outer"><summary>o</summary>
				<details id="inner"><summary>i</summary><input id="item-a/b" type="checkbox"></details>
			</details>
			<details id="other"><summary>x</summary></details>`
		openAncestors(document.getElementById("item-a/b") as Element)
		expect((document.getElementById("outer") as HTMLDetailsElement).open).toBe(true)
		expect((document.getElementById("inner") as HTMLDetailsElement).open).toBe(true)
		expect((document.getElementById("other") as HTMLDetailsElement).open).toBe(false)
	})
})
```

Add `openAncestors` to the file's import from `./hash`. The file must already run under jsdom; if it has no `// @vitest-environment jsdom` line, add one.

In `src/islands/Tracker.sets.test.tsx`, add:

```tsx
it("opens a closed set for a Last found jump and focuses the checkbox", async () => {
	await renderReady(<Tracker locale="en" />)
	fireEvent.click(document.getElementById("item-collections/card-3") as HTMLInputElement)
	const gators = set("gators") as HTMLDetailsElement
	gators.open = false
	fireEvent(gators, new Event("toggle"))
	fireEvent.click(screen.getByRole("button", { name: /Card 3/ }))
	expect(set("gators")?.open).toBe(true)
	expect(document.activeElement?.id).toBe("item-collections/card-3")
})

it("opens the set a #item- hash points into on arrival", async () => {
	window.location.hash = "#item-collections/card-1"
	await renderReady(<Tracker locale="en" />)
	expect(set("flamingos")?.open).toBe(true)
	expect(document.activeElement?.id).toBe("item-collections/card-1")
})
```

The Last found row's button name comes from `LastFound.tsx`; match the pattern its own test uses if `/Card 3/` hits two buttons (the card's own icons carry the name too, so scope it with `within(screen.getByRole("region", { name: ... }))` the way `LastFound.test.tsx` does). The second case passes before the change, because sets start open; it pins that the arrival still focuses inside a set.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/islands/tracker/hash.test.ts src/islands/Tracker.sets.test.tsx`
Expected: FAIL, `openAncestors` is not exported, and the Last found case leaves `gators` closed.

- [ ] **Step 3: Implement**

Append to `src/islands/tracker/hash.ts`:

```ts
/** Opens every `details` around `el`, so a target inside a closed set can take focus and scroll
 *  (spec §3: nothing hides inside a closed set). Each set's toggle event then updates the list's
 *  open state. */
export function openAncestors(el: Element): void {
	for (let node = el.parentElement; node; node = node.parentElement) {
		if (node instanceof HTMLDetailsElement && !node.open) node.open = true
	}
}
```

In `src/islands/Tracker.tsx`, import `openAncestors` with `hashItemId, hashTarget`, and call it first in both places:

```tsx
// arrival effect, inside the try, after `if (!box) return`
openAncestors(box)
markCard(box)

// jumpTo, after the instanceof check
openAncestors(box)
markCard(box)
```

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/islands/tracker/hash.test.ts src/islands/Tracker.sets.test.tsx src/islands/Tracker.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/islands/tracker/hash.ts src/islands/tracker/hash.test.ts src/islands/Tracker.tsx src/islands/Tracker.sets.test.tsx
git commit -m "Open a closed set before focusing an item inside it"
```

---

### Task 4: Dex card component and sets on the Dex

**Files:**
- Create: `src/components/dex/DexCard.astro` (the card markup and styles moved out of the page)
- Create: `src/components/dex/CardRow.astro` (the folding row the sources row uses today)
- Modify: `src/pages/[locale]/dex/[category].astro`
- Modify: `src/model/dex.ts` (`DexGroup` gets `sections` and `total`)
- Modify: `src/locales/en.json`, `src/locales/nb.json` (`dex.listed`)
- Test: `src/model/dex.test.ts`, `src/test/dex-page.test.ts`, `src/test/dex-card.test.ts` (new)

**Interfaces:**
- Consumes: Task 1's `setSections`, `listedNote`, `SetMeta`; `seedGroups` and `SeedGroup`.
- Produces:
  - `DexGroup { id: string; items: SeedItem[]; total?: number; sections: SetSection<SeedItem>[] }`
  - `dexCategory(items: SeedItem[], category: string, groups: readonly SeedGroup[] = seedGroups)`
  - `DexCard.astro` props `{ item: SeedItem; locale: Locale; level: 3 | 4; trackerHref: string }`
  - `CardRow.astro` props `{ label: string; class?: string }`, a `details` with the existing summary row (icon slot `icon`, default slot for the body).
  - Copy: `dex.listed` = "Listed {listed} of {total}" / «Listet {listed} av {total}».

- [ ] **Step 1: Write the failing tests**

In `src/model/dex.test.ts`:

```ts
describe("dexCategory sections (spec §3)", () => {
	const src = { url: "https://www.rockstargames.com/VI", title: "Site", tier: "official" as const }
	const card = (n: number, set?: string): SeedItem => ({
		id: `collections/card-${n}`,
		category: "collections",
		group: "collectible-cards",
		name: `Card ${n}`,
		status: "confirmed",
		sources: [src],
		...(set ? { set } : {}),
	})
	const groups: SeedGroup[] = [
		{
			category: "collections",
			id: "collectible-cards",
			order: 1,
			total: 480,
			counts: true,
			sets: [{ id: "flamingos", total: 24 }],
		},
	]

	it("splits each group into sets and carries the group's game total", () => {
		const dex = dexCategory([card(1, "flamingos"), card(2)], "collections", groups)
		expect(dex.groups[0].total).toBe(480)
		expect(dex.groups[0].sections.map((s) => [s.set?.id, s.items.length])).toEqual([
			[undefined, 1],
			["flamingos", 1],
		])
	})
})
```

Create `src/test/dex-card.test.ts` (node environment):

```ts
import { describe, expect, it } from "vitest"
import DexCard from "../components/dex/DexCard.astro"
import type { SeedItem } from "../model/schema"
import { renderDoc } from "./render"

const src = { url: "https://www.rockstargames.com/VI", title: "Trailer 2", tier: "official" as const }
export const base: SeedItem = {
	id: "vehicles/grotti-cheetah",
	category: "vehicles",
	group: "cars",
	name: "Grotti Cheetah",
	status: "confirmed",
	sources: [src],
}
export const card = (item: SeedItem, locale: "en" | "nb" = "en", level: 3 | 4 = 3) =>
	renderDoc(DexCard, { props: { item, locale, level, trackerHref: `/${locale}/tracker/` } })

describe("DexCard", () => {
	it("keeps today's card: name heading, status, sources row and the tick link", async () => {
		const doc = await card(base)
		const article = doc.querySelector("article.dex-card")
		expect(article?.id).toBe("vehicles/grotti-cheetah")
		expect(article?.querySelector("h3")?.textContent).toBe("Grotti Cheetah")
		expect(article?.querySelector("details.card-sources summary")?.textContent).toContain("Sources (1)")
		expect(article?.querySelector("a.tick")?.getAttribute("href")).toBe(
			"/en/tracker/#item-vehicles/grotti-cheetah"
		)
	})

	it("uses h4 inside a set and marks seed text as English on nb", async () => {
		const doc = await card(base, "nb", 4)
		expect(doc.querySelector("h4")?.getAttribute("lang")).toBe("en")
	})
})
```

In `src/test/dex-page.test.ts`, add a case that the group heading carries the listed note when the shipped group is short (cars is 86 of 157 today; read the numbers from `seedGroups` and `dexCategory` instead of hardcoding them):

```ts
it("says how many are listed under a short group's heading", async () => {
	const doc = await page("en", "vehicles")
	const cars = seedGroups.find((g) => g.category === "vehicles" && g.id === "cars")
	const listed = dexCategory(live, "vehicles").groups.find((g) => g.id === "cars")?.items.length
	const note = doc.getElementById("group-cars")?.closest("section")?.querySelector(".dex-listed")
	expect(text(note)).toBe(`Listed ${listed} of ${cars?.total}`)
})
```

The Dex counts every live item it lists, so `listed` is the card count; `counts: false` groups have no game total today.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/model/dex.test.ts src/test/dex-card.test.ts src/test/dex-page.test.ts`
Expected: FAIL, `sections` is undefined and `DexCard.astro` does not exist.

- [ ] **Step 3: Extend `dexCategory`**

In `src/model/dex.ts`, import `seedGroups` and the type `SeedGroup` from `./seed` and `./seedBuild`, and `setSections`, `SetSection` from `./sets`:

```ts
export interface DexGroup {
	id: string
	items: SeedItem[]
	/** The game's count for the group, when settled. */
	total?: number
	/** Items outside a set, then each set (spec §3). */
	sections: SetSection<SeedItem>[]
}

export function dexCategory(
	items: SeedItem[],
	category: string,
	groups: readonly SeedGroup[] = seedGroups
): DexCategory {
	// ...unchanged down to the return
	return {
		id: category,
		total: own.length,
		confirmed,
		expected: own.length - confirmed,
		groups: [...groupItems(own)].map(([id, list]) => {
			const meta = groups.find((g) => g.category === category && g.id === id)
			return { id, items: list, total: meta?.total, sections: setSections(list, meta?.sets ?? []) }
		}),
	}
}
```

`dexIndex` and `dexSearchRows` call `dexCategory` with two arguments and keep working.

- [ ] **Step 4: Move the card into components**

Create `src/components/dex/CardRow.astro` from today's sources `details`:

```astro
---
import Chevron from "../Chevron.astro"

interface Props {
	/** The summary text, count included ("Sources (2)"). */
	label: string
	class?: string
}
// A folding row on the Dex card (spec §8.8): sources, tips, locations and specs share it. The
// summary keeps its native display and disclosure role; the flex row sits on the inner span.
const { label, class: className } = Astro.props
---

<details class:list={["card-row", className]}>
	<summary>
		<span class="summary-row">
			<slot name="icon" />
			{label}
			<Chevron down />
		</span>
	</summary>
	<slot />
</details>
```

Move the `.card-sources` summary, `.summary-row`, chevron and hover rules from the page's `<style>` into this component, renamed from `.card-sources` to `.card-row` (keep `card-sources` as the extra class on the sources row so the 24.5 em container rule and the tests keep their hook).

Create `src/components/dex/DexCard.astro` with the `article` markup from the page (lines inside `group.items.map`), taking `item`, `locale`, `level` and `trackerHref` as props, and using `<CardRow class="card-sources" label={t("dex.sources", { count: item.sources.length })}>` with `<BookIcon slot="icon" />` around `<SourceList .../>`. The heading is `level === 4 ? <h4 lang={itemLang}>{item.name}</h4> : <h3 lang={itemLang}>{item.name}</h3>`. Move every card rule (`.dex-card`, `.status`, `.dot`, `.desc`, `.card-foot`, `.tick`, the container rule) into its `<style>`, and match `h3, h4` where the page matched `h3`.

- [ ] **Step 5: Render sets on the page**

In `src/pages/[locale]/dex/[category].astro`, replace the group body with:

```astro
<section class="dex-group" aria-labelledby={`group-${group.id}`}>
	<h2 id={`group-${group.id}`}>
		{seedLabel(t, "group", group.id)} <span class="count">{group.items.length}</span>
	</h2>
	{(() => {
		const note = listedNote(group.items.length, group.total)
		return note && <p class="dex-listed">{t("dex.listed", note)}</p>
	})()}
	{group.sections.map((section) =>
		section.set ? (
			<details class="dex-set" id={`set-${dex.id}/${group.id}/${section.set.id}`} open>
				<summary>
					<span class="summary-row">
						<h3>{seedLabel(t, "set", section.set.id)}</h3>
						<span class="count">{section.items.length}</span>
						<Chevron down />
					</span>
					{(() => {
						const note = listedNote(section.items.length, section.set?.total)
						return note && <p class="dex-listed">{t("dex.listed", note)}</p>
					})()}
				</summary>
				<div class="dex-grid">
					{section.items.map((item) => (
						<DexCard item={item} locale={locale as Locale} level={4} trackerHref={tracker} />
					))}
				</div>
			</details>
		) : (
			<div class="dex-grid">
				{section.items.map((item) => (
					<DexCard item={item} locale={locale as Locale} level={3} trackerHref={tracker} />
				))}
			</div>
		)
	)}
</section>
```

Import `listedNote` from `../../../model/sets` and `DexCard`. Style `.dex-set > summary` like the tracker's `.item-set > summary` (no marker, `min-height: var(--tap)` on the row, chevron rotation on `[open]`), `.dex-set h3` at 0.875rem/600, and `.dex-listed` as gray 0.8125rem meta with `margin: 0 0 12px`. The set id uses the same `<category>/<group>/<set>` shape as the tracker.

- [ ] **Step 6: Add the copy**

`dex.listed`: en "Listed {listed} of {total}", nb «Listet {listed} av {total}».

- [ ] **Step 7: Run the tests**

Run: `npx vitest run src/model/dex.test.ts src/test/dex-card.test.ts src/test/dex-page.test.ts src/test/dex-index-page.test.ts src/i18n/copy.test.ts`
Expected: PASS. Existing page tests that read `article.dex-card`, `h3` and `.card-sources` still pass because the markup is the same.

- [ ] **Step 8: Commit**

```bash
git add src/components/dex/DexCard.astro src/components/dex/CardRow.astro "src/pages/[locale]/dex/[category].astro" src/model/dex.ts src/model/dex.test.ts src/test/dex-card.test.ts src/test/dex-page.test.ts src/locales/en.json src/locales/nb.json
git commit -m "Move the Dex card into a component and fold sets on the Dex"
```

---

### Task 5: Tips, locations and specs on the Dex card

**Files:**
- Modify: `src/components/dex/DexCard.astro`
- Create: `src/components/dex/SpecList.astro`
- Modify: `src/model/seedBuild.ts` (tip-level `gate` allowed)
- Modify: `src/model/seedBuild.test.ts`
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Test: `src/test/dex-card.test.ts`

**Interfaces:**
- Consumes: Task 4's `DexCard`, `CardRow`; `SPEC_KEYS` (exported from `seedBuild.ts`); `SourceList.astro`; `ExternalLink.astro`; `Tip`, `ItemLocation` from `schema.ts`.
- Produces: `.card-tips`, `.card-locations`, `.card-specs` rows; `SpecList.astro` props `{ category: string; group: string; specs: Record<string, string | number>; locale: Locale; lang?: string }`.
- Copy (en / nb):
  - `dex.tips` "Tips ({count})" / «Tips ({count})»
  - `dex.gateTip` "Show the tip (it tells how this unlocks)" / «Vis tipset (det forteller hvordan dette låses opp)»
  - `dex.locations` "Locations ({count})" / «Steder ({count})»
  - `dex.specs` "Specs" / «Spesifikasjoner»
  - `dex.specBar` "{label}: about {value} of 10" / «{label}: omtrent {value} av 10»
  - `location.find` "Find" / «Finn», `location.spawn` "Spawns" / «Dukker opp», `location.buy` "Buy" / «Kjøp», `location.unlock` "Unlock" / «Låses opp»
  - `spec.style` "Style" / «Stil», `spec.era` "Era" / «Epoke», `spec.modShop` "Mod shop" / «Verksted», `spec.rating` "Rating" / «Vurdering», `spec.speed` "Speed" / «Fart», `spec.acceleration` "Acceleration" / «Akselerasjon», `spec.asphaltHandling` "Handling on asphalt" / «Kjøreegenskaper på asfalt», `spec.offRoadHandling` "Handling off road" / «Kjøreegenskaper i terreng», `spec.strength` "Strength" / «Styrke», `spec.damage` "Damage" / «Skade», `spec.accuracy` "Accuracy" / «Treffsikkerhet», `spec.handling` "Handling" / «Håndtering», `spec.range` "Range" / «Rekkevidde»

  The English spec labels should match the game's Progress screens. Check each against her game photos (`game-menu-photos.md` in project memory) before the PR and change any that differ; the nb labels need her yes.

- [ ] **Step 1: Write the failing tests**

Append to `src/test/dex-card.test.ts`:

```ts
import { axe } from "vitest-axe"

const press = { url: "https://www.ign.com/articles/gta-6-cheetah", title: "Where to find the Cheetah", tier: "press" as const }
const full: SeedItem = {
	...base,
	tips: [
		{ text: "Parked behind the Vice City marina most mornings.", sources: [press] },
		{ text: "Unlocks after the first heist.", spoiler: "gate", sources: [press] },
	],
	locations: [{ area: "Vice City marina, north lot", kind: "spawn", link: press }],
	specs: { style: "Supercar", era: "Modern", modShop: "Yes" },
}
const standout: SeedItem = {
	...base,
	id: "vehicles/standout-cheetah",
	group: "standout",
	specs: { rating: "S", speed: 7, acceleration: 8 },
}

describe("DexCard extras (spec §8.8)", () => {
	it("folds tips, locations and specs in rows after the description", async () => {
		const doc = await card(full)
		const rows = [...doc.querySelectorAll("article details.card-row")].map((d) => [...d.classList].find((c) => c !== "card-row"))
		expect(rows).toEqual(["card-tips", "card-locations", "card-specs", "card-sources"])
		for (const row of doc.querySelectorAll("details.card-row")) expect((row as HTMLDetailsElement).open).toBe(false)
		expect(doc.querySelector(".card-tips summary")?.textContent).toContain("Tips (2)")
	})

	it("keeps a gate tip behind its own disclosure", async () => {
		const doc = await card(full)
		const gate = doc.querySelector(".card-tips details.tip-gate") as HTMLDetailsElement
		expect(gate.open).toBe(false)
		expect(gate.querySelector("summary")?.textContent?.trim()).toBe("Show the tip (it tells how this unlocks)")
		expect(gate.textContent).toContain("Unlocks after the first heist.")
	})

	it("shows a location as kind and area, with its guide link", async () => {
		const doc = await card(full)
		const li = doc.querySelector(".card-locations li")
		expect(li?.textContent?.replace(/\s+/g, " ")).toContain("Spawns: Vice City marina, north lot")
		expect(li?.querySelector("a")?.getAttribute("href")).toBe(press.url)
	})

	it("shows text specs as text and bars as bars with a hidden equal text", async () => {
		const doc = await card(standout)
		const rating = doc.querySelector('.card-specs [data-spec="rating"]')
		expect(rating?.textContent?.replace(/\s+/g, " ").trim()).toBe("Rating S")
		const speed = doc.querySelector('.card-specs [data-spec="speed"]')
		expect(speed?.querySelector(".spec-bar")?.getAttribute("aria-hidden")).toBe("true")
		expect(speed?.querySelector(".visually-hidden")?.textContent).toBe("Speed: about 7 of 10")
		expect(speed?.textContent).not.toMatch(/\b7\b(?! of 10)/)
	})

	it("shows nothing extra for an item without extras", async () => {
		const doc = await card(base)
		expect(doc.querySelectorAll("details.card-row")).toHaveLength(1)
	})

	it("marks extras text as English on nb", async () => {
		const doc = await card(full, "nb")
		expect(doc.querySelector(".card-tips p")?.getAttribute("lang")).toBe("en")
		expect(doc.querySelector(".card-locations .area")?.getAttribute("lang")).toBe("en")
	})

	it("passes axe with every extra", async () => {
		const doc = await card(full)
		expect(await axe(doc.documentElement.outerHTML)).toHaveNoViolations()
	})
})
```

If `vitest-axe` matchers are registered differently in this repo, copy the setup the existing axe test uses (`grep -rn "vitest-axe" src`).

In `src/model/seedBuild.test.ts`, change the case that expects "gate spoilers wait for their disclosure" on a tip so it now expects no error for a tip, and keep (or add) the case that an item-level `gate` still fails.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/test/dex-card.test.ts src/model/seedBuild.test.ts`
Expected: FAIL, no `.card-tips` row and the tip gate still errors.

- [ ] **Step 3: Allow gate tips at build**

In `src/model/seedBuild.ts`, delete the two lines that push `tip ${index + 1}: gate spoilers wait for their disclosure`. Keep the item-level `gate` error and both `story` errors.

- [ ] **Step 4: Build the rows**

In `DexCard.astro`, between the description and `.card-foot`:

```astro
{item.tips && (
	<CardRow class="card-tips" label={t("dex.tips", { count: item.tips.length })}>
		<ul class="extra-list">
			{item.tips.map((tip) => (
				<li>
					{tip.spoiler === "gate" ? (
						<details class="tip-gate">
							<summary>{t("dex.gateTip")}</summary>
							<p lang={itemLang}>{tip.text}</p>
						</details>
					) : (
						<p lang={itemLang}>{tip.text}</p>
					)}
					<SourceList sources={tip.sources} locale={locale} lang={itemLang} />
				</li>
			))}
		</ul>
	</CardRow>
)}
{item.locations && (
	<CardRow class="card-locations" label={t("dex.locations", { count: item.locations.length })}>
		<ul class="extra-list">
			{item.locations.map((place) => (
				<li>
					<span class="kind">{t(`location.${place.kind}`)}:</span> <span class="area" lang={itemLang}>{place.area}</span>
					{place.link && (
						<ExternalLink href={place.link.url} locale={locale} class="go-link">
							{itemLang ? <span lang={itemLang}>{place.link.title}</span> : place.link.title}
						</ExternalLink>
					)}
				</li>
			))}
		</ul>
	</CardRow>
)}
{item.specs && (
	<CardRow class="card-specs" label={t("dex.specs")}>
		<SpecList category={item.category} group={item.group} specs={item.specs} locale={locale} lang={itemLang} />
	</CardRow>
)}
```

The source rows of a gate tip stay outside its disclosure: a source title alone is not the unlock text. If a source title in seed data ever repeats the unlock, move `SourceList` inside the `details` in that content PR.

`t(\`location.${place.kind}\`)` needs a key type: add the four keys and narrow with the same `hasKey` pattern `dexCopy` uses, or a small map `{ find: "location.find", ... } as const`.

Create `src/components/dex/SpecList.astro`:

```astro
---
import { type Locale, translator } from "../../i18n"
import { SPEC_KEYS } from "../../model/seedBuild"

interface Props {
	category: string
	group: string
	specs: Record<string, string | number>
	locale: Locale
	/** "en" on nb pages: text values come from the game's English screens. */
	lang?: string
}
// Spec §8.7: in SPEC_KEYS order. A bar is never a bare number: it is aria-hidden and carries a
// hidden text with the same precision ("about 7 of 10"). Build-only import: this is a server
// component, so seedBuild never reaches the browser.
const { category, group, specs, locale, lang } = Astro.props
const { t } = translator(locale)
const kinds = SPEC_KEYS[category]?.[group] ?? {}
const rows = Object.keys(kinds).filter((key) => Object.hasOwn(specs, key))
---

<dl class="spec-list">
	{rows.map((key) => {
		const value = specs[key]
		const label = t(`spec.${key}` as never)
		return (
			<div data-spec={key}>
				<dt>{label}</dt>
				{typeof value === "number" ? (
					<dd>
						<span class="spec-bar" aria-hidden="true"><span style={`inline-size: ${value * 10}%`} /></span>
						<span class="visually-hidden">{t("dex.specBar", { label, value })}</span>
					</dd>
				) : (
					<dd lang={lang}>{value}</dd>
				)}
			</div>
		)
	})}
</dl>
```

Replace `as never` with a typed key map, the same way as the location kinds. The `dt` is set apart from its value by weight and color (labels look like labels): `.spec-list dt { color: var(--text-muted); font-weight: 600 }`, `dd { margin: 0 }`, each row a two-column grid (`grid-template-columns: minmax(7rem, auto) 1fr; gap: var(--space-2)`), bars 6 px tall on `var(--border)` with the fill in the accent token from Task 2, and a forced-colors border as in Task 2.

Style `.extra-list` like `.source-list` (no bullets, `padding-bottom: var(--space-2)`), `.kind` in muted ink at weight 600, and `.tip-gate > summary` as a 44 px tall link-colored row.

- [ ] **Step 5: Add the copy** listed under **Produces**, in both locales.

- [ ] **Step 6: Run the tests**

Run: `npx vitest run src/test/dex-card.test.ts src/model/seedBuild.test.ts src/i18n/copy.test.ts src/test/dex-page.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/dex/DexCard.astro src/components/dex/SpecList.astro src/model/seedBuild.ts src/model/seedBuild.test.ts src/locales/en.json src/locales/nb.json src/test/dex-card.test.ts
git commit -m "Show tips, locations and specs on the Dex card"
```

---

### Task 6: Tracker card links to the Dex and marks seed text as English

**Files:**
- Modify: `src/islands/tracker/ItemList.tsx`
- Modify: `src/islands/Tracker.tsx` (`dexHref` replaces `sourcesHref`, `itemLang`)
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Test: `src/islands/Tracker.test.tsx` (update the book link case), `src/islands/Tracker.sets.test.tsx`

**Interfaces:**
- Consumes: Task 2's `ItemList` props.
- Produces: `ItemList` props `dexHref: string` (`/<locale>/dex/`) and `itemLang?: "en"`. The book link is `${dexHref}${item.category}/#${item.id}`.
- Copy: `tracker.inDex` "In the Dex" / «I Dex-en». `tracker.sources` is removed from both bundles if nothing else reads it (`grep -rn '"tracker.sources"\|tracker\.sources' src`).

- [ ] **Step 1: Write the failing tests**

Find the existing test that reads the book link's `href` (`grep -n "tracker/sources" src/islands/*.test.tsx`) and change its expectation to `/en/dex/animals/#wildlife/american-alligator` and the link name to `In the Dex: American alligator`. Add to `src/islands/Tracker.sets.test.tsx`:

```tsx
it("marks seed text as English on nb and links the book to the Dex card", async () => {
	await renderReady(<Tracker locale="nb" />)
	const box = document.getElementById("item-collections/card-1") as HTMLInputElement
	const row = box.closest("li") as HTMLElement
	expect(row.querySelector("label")?.getAttribute("lang")).toBe("en")
	const book = row.querySelector("a.item-book")
	expect(book?.getAttribute("href")).toBe("/nb/dex/collections/#collections/card-1")
	expect(book?.querySelector(".visually-hidden [lang='en']")?.textContent).toBe("Card 1")
})
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/islands/Tracker.sets.test.tsx src/islands/Tracker.test.tsx`
Expected: FAIL on the href and the `lang`.

- [ ] **Step 3: Implement**

In `Tracker.tsx`, replace `const sourcesHref = \`/${locale}/tracker/sources/\`` with `const dexHref = \`/${locale}/dex/\`` and pass `dexHref={dexHref}` and `itemLang={locale === "en" ? undefined : "en"}`.

In `ItemList.tsx` and `ItemRow`, rename the prop, pass `itemLang` down, and set `lang={itemLang}` on the `label`, `.item-desc`, `.item-panel-name`, `.item-panel-desc`, and wrap the name inside each visually hidden label: `<span lang={itemLang}>{item.name}</span>`. For the chevron and flag labels, which are one translated string with the name inside (`tracker.moreLabel`, `tracker.reportLabel`), leave them as they are: splitting them changes copy. The book link becomes:

```tsx
<a className="item-icon item-book has-tip tip-end" href={`${dexHref}${item.category}/#${item.id}`}>
	<BookIcon />
	<span className="visually-hidden">
		{t("tracker.inDex")}: <span lang={itemLang}>{item.name}</span>
	</span>
	<span className="tip" aria-hidden="true">
		{t("tracker.inDex")}
	</span>
</a>
```

Update the comments that call the arrival "a Sources back link" to "a Dex or Sources back link" in `Tracker.tsx` and `useSearch.ts`: both pages link back with `#item-<id>`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/islands src/i18n/copy.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/islands/tracker/ItemList.tsx src/islands/Tracker.tsx src/islands/tracker/useSearch.ts src/islands/Tracker.test.tsx src/islands/Tracker.sets.test.tsx src/locales/en.json src/locales/nb.json
git commit -m "Link the tracker card to its Dex card and mark seed text as English"
```

---

### Task 7: Settings tells the active profile about removed items

**Files:**
- Create: `src/model/removed.ts`
- Test: `src/model/removed.test.ts`
- Modify: `src/pages/[locale]/settings.astro` (data block and the hidden row)
- Modify: `src/scripts/settings.ts` (`wireRemovedRow`)
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Test: `src/scripts/settings.test.ts`, `src/test/settings-page.test.ts`

**Interfaces:**
- Consumes: `seedItems` (retired ones), `listProfiles`, `activeProfiles` from `src/model/profiles.ts`, `listRecords` from `src/model/progress.ts`, `activeProfileStorage` from `src/islands/seenFlag.ts`, `openStore`, `DB_NAME` from `src/model/store.ts`.
- Produces:
  - `interface RemovedItem { id: string; name: string }`
  - `removedTicks(records: ProgressRecord[], retired: RemovedItem[]): RemovedItem[]` (ticked and retired, in `retired` order)
  - `wireRemovedRow(row: HTMLElement, deps: RemovedDeps): Promise<void>` with `RemovedDeps { retired: RemovedItem[]; databases: () => Promise<{ name?: string }[]>; openStore: () => Promise<Store>; activeId: () => string | null; locale: string }`
  - Data block `<script type="application/json" id="retired-items">` holding `RemovedItem[]`.
  - Copy (en / nb): `settings.removedLabel` "Removed items in {profile}" / «Fjernede elementer i {profile}»; `settings.removed.one` "{count} item you ticked was removed from the list. Your tick is kept." / «{count} element du har krysset av, er fjernet fra lista. Avkrysningen din er tatt vare på.»; `settings.removed.other` "{count} items you ticked were removed from the list. Your ticks are kept." / «{count} elementer du har krysset av, er fjernet fra lista. Avkrysningene dine er tatt vare på.» (the `other` forms are spec §6 word for word).

- [ ] **Step 1: Write the failing tests**

```ts
// src/model/removed.test.ts
import { describe, expect, it } from "vitest"
import { removedTicks } from "./removed"

const rec = (item_id: string, done = true) => ({ item_id, done, updated_at: "2026-11-30T08:00:00.000Z", origin: "manual" as const })
const retired = [
	{ id: "vehicles/rideout-customs", name: "Rideout Customs" },
	{ id: "places/ptt-raid", name: "PTT raid" },
]

describe("removedTicks (spec §6)", () => {
	it("lists retired items the profile ticked, in seed order", () => {
		expect(removedTicks([rec("places/ptt-raid"), rec("vehicles/rideout-customs")], retired)).toEqual(retired)
	})

	it("skips unticked records and live items", () => {
		expect(removedTicks([rec("places/ptt-raid", false), rec("vehicles/bike")], retired)).toEqual([])
	})
})
```

In `src/scripts/settings.test.ts`, add a `describe("wireRemovedRow")` using the fake-indexeddb setup the `wireBackupRows` tests already use (same factory, same `openStore(factory)` call), with a row built like the one in step 3:

```ts
it("never opens the database when nothing was retired", async () => {
	const openStore = vi.fn()
	await wireRemovedRow(row(), { retired: [], databases: async () => [{ name: "rookdex" }], openStore, activeId: () => null, locale: "en" })
	expect(openStore).not.toHaveBeenCalled()
})

it("never creates the database on a device without one", async () => {
	const openStore = vi.fn()
	await wireRemovedRow(row(), { retired, databases: async () => [], openStore, activeId: () => null, locale: "en" })
	expect(openStore).not.toHaveBeenCalled()
})

it("shows the active profile's removed ticks, named, and leaves other profiles out", async () => {
	// Seed two profiles, "Main" (active) with a tick on vehicles/rideout-customs and "Second" with
	// a tick on places/ptt-raid, through createProfile and setDone as the backup tests do.
	const el = row()
	await wireRemovedRow(el, { retired, databases: async () => [{ name: "rookdex" }], openStore: () => openStore(factory), activeId: () => mainId, locale: "en" })
	expect(el.hidden).toBe(false)
	expect(el.querySelector("[data-removed-label]")?.textContent).toBe("Removed items in Main")
	expect(el.querySelector("[data-removed-text]")?.textContent).toBe("1 item you ticked was removed from the list. Your tick is kept.")
	expect([...el.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["Rideout Customs"])
})

it("stays hidden when the active profile ticked none of them", async () => {
	// Same seeding as above, active = "Second" with no tick on a retired item.
	expect(el.hidden).toBe(true)
})
```

Write the seeding in the two cases with the helpers that file already uses for profiles and ticks; the comments name what each case seeds.

In `src/test/settings-page.test.ts`, add: the page has `#retired-items` holding `[]` (the shipped seed retires nothing yet) and a `[data-removed-row]` that is `hidden`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/model/removed.test.ts src/scripts/settings.test.ts src/test/settings-page.test.ts`
Expected: FAIL, missing module and export.

- [ ] **Step 3: Implement the model**

```ts
// src/model/removed.ts
// Spec §6: ticks on removed (retired) items are kept, and Settings says so. Pure.
import type { ProgressRecord } from "./schema"

export interface RemovedItem {
	id: string
	name: string
}

/** Retired items this profile ticked, in seed order. */
export function removedTicks(records: ProgressRecord[], retired: RemovedItem[]): RemovedItem[] {
	const ticked = new Set(records.filter((r) => r.done).map((r) => r.item_id))
	return retired.filter((item) => ticked.has(item.id))
}
```

- [ ] **Step 4: Add the row and data block to the page**

In `settings.astro`, compute `const retired = seedItems.filter((i) => i.retired).map(({ id, name }) => ({ id, name }))` in the frontmatter, emit `<script type="application/json" id="retired-items" set:html={jsonLd(retired)} />` (the escaping helper the tracker's data block uses), and add a row inside the "Your data" section after the backup rows:

```astro
<div
	class="row"
	data-removed-row
	data-label={t("settings.removedLabel")}
	data-one={t("settings.removed.one")}
	data-other={t("settings.removed.other")}
	hidden
>
	<dt data-removed-label></dt>
	<dd>
		<p data-removed-text></p>
		<ul lang={locale === "en" ? undefined : "en"}></ul>
	</dd>
</div>
```

Match the surrounding rows' element structure (`dt`/`dd` inside the section's `dl`, or the `div.row` shape the storage row uses) so the label reads as a label beside its value.

- [ ] **Step 5: Implement `wireRemovedRow`**

In `src/scripts/settings.ts`:

```ts
export interface RemovedDeps {
	retired: RemovedItem[]
	/** indexedDB.databases(): checked first, so a visit never creates the database. */
	databases: () => Promise<{ name?: string }[]>
	openStore: () => Promise<Store>
	/** The profile the tracker last used (activeProfileStorage.read). */
	activeId: () => string | null
	locale: string
}

/** Spec §6 and her ruling of 30.11: removed items the active profile ticked, named by profile.
 *  Opens the database only when the seed retired something and the database exists. */
export async function wireRemovedRow(row: HTMLElement, deps: RemovedDeps): Promise<void> {
	if (deps.retired.length === 0) return
	try {
		if (!(await deps.databases()).some((db) => db.name === DB_NAME)) return
		const store = await deps.openStore()
		let profile: Profile | undefined
		let removed: RemovedItem[] = []
		try {
			const profiles = activeProfiles(await listProfiles(store))
			const saved = deps.activeId()
			profile = profiles.find((p) => p.id === saved) ?? profiles[0]
			if (profile) removed = removedTicks(await listRecords(store, profile.id), deps.retired)
		} finally {
			store.close()
		}
		if (!profile || removed.length === 0) return
		const form = new Intl.PluralRules(deps.locale).select(removed.length) === "one" ? "one" : "other"
		const label = row.querySelector<HTMLElement>("[data-removed-label]")
		const text = row.querySelector<HTMLElement>("[data-removed-text]")
		const list = row.querySelector<HTMLUListElement>("ul")
		if (!label || !text || !list) return
		label.textContent = fill(row.dataset.label ?? "", { profile: profile.name })
		text.textContent = fill(row.dataset[form] ?? "", { count: removed.length })
		list.replaceChildren(
			...removed.map((item) => {
				const li = document.createElement("li")
				li.textContent = item.name
				return li
			})
		)
		row.hidden = false
	} catch {
		// Settings must load even when storage is blocked; the row just stays hidden.
	}
}
```

`fill` is the existing template helper in this file. `profiles[0]` is the first active profile by `created_at`, which is what the tracker opens when nothing is remembered. In the page's script entry (where `wireBackupRows` is called), add:

```ts
const removedRow = document.querySelector<HTMLElement>("[data-removed-row]")
const retiredData = document.getElementById("retired-items")?.textContent
if (removedRow && retiredData)
	void wireRemovedRow(removedRow, {
		retired: JSON.parse(retiredData),
		databases: () => indexedDB.databases?.() ?? Promise.resolve([]),
		openStore: () => openStore(indexedDB),
		activeId: () => activeProfileStorage.read(),
		locale,
	})
```

A browser without `indexedDB.databases` resolves to an empty list, so it shows no row rather than risk creating the database.

- [ ] **Step 6: Add the copy** listed under **Produces**.

- [ ] **Step 7: Run the tests**

Run: `npx vitest run src/model/removed.test.ts src/scripts/settings.test.ts src/test/settings-page.test.ts src/i18n/copy.test.ts`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/model/removed.ts src/model/removed.test.ts "src/pages/[locale]/settings.astro" src/scripts/settings.ts src/scripts/settings.test.ts src/test/settings-page.test.ts src/locales/en.json src/locales/nb.json
git commit -m "Tell the active profile in Settings when items it ticked were removed"
```

---

### Task 8: Measure, verify and open the PR

**Files:** none in `src` unless a measurement finds a defect.

- [ ] **Step 1: Full checks**

Run in `../rookdex-lf`: `npm test`, `npm run lint`, `npm run build`.
Expected: all green. Record the test count.

- [ ] **Step 2: Layout**

Build a throwaway fixture page or use the dev server with a local, uncommitted seed edit that gives `animals/birds` two sets and gives `vehicles/cars` one item with tips (one gate), a location and specs. Measure the tracker (a pressed category with sets, a set closed, a search inside a set) and the Dex category page at 320, 768, 1024, 1280, 1600 and 1920 px, in en and nb, and at 200 % text (CDP `Page.setFontSizes`). Check: summary rows at least 44 px, the set count and bar on one line with the heading or wrapping cleanly at 320 px, the Dex `dt` and `dd` columns aligned across rows, no overflow. Revert the seed edit before committing anything (`git status` must show no seed file).

- [ ] **Step 3: Lighthouse**

Run `../rookdex-lf/.superpowers/lh/measure.sh` on `/en/tracker/` and a Dex page against `main`. The tracker sits on the 0.9 floor in CI; the set markup adds no requests, so a drop of more than 0.02 needs a look before the PR.

- [ ] **Step 4: Review gate**

Run `/code-review xhigh` on the branch diff (it touches user data: the Settings row reads IndexedDB). Fix findings, at most three rounds.

- [ ] **Step 5: PR**

Title: "Fold sets and show tips, locations and specs on the Dex card". Body (write it to a unique temp file first): what players see today (the "Listed n of N" line on nine groups, the book icon opening the Dex card, nothing else until content lands), what the content PRs can now use (sets, tips including gate tips, locations, specs, retiring with the Settings message), her two rulings, the decisions above, the new nb copy for her yes, and the steps she runs: the NVDA pass with Brave on a tracker set and a Dex set (spec §10; if the `h4` is not reachable with H inside `summary`, the fallback is `h4 > button[aria-expanded]`), and a phone check of a set. `gh pr create` runs from `../rookdex-lf`.

## Out of scope

- **The 100 % view** (`checklist.json`, `?line=`): its own PR. `openAncestors` is ready for its line filter.
- **Navigation** (folding grid, chips B, Playwright smoke): PR 4.
- **Item-level gate spoilers and story spoilers**: still rejected at build.
- **Set and group labels for real sets**: each content PR adds its `set.<id>` copy (the copy test makes it fail without).

## Self-review

**Spec coverage (this PR's share):**
- §3 sets fold as `details`, open by default, `h4` in `summary`, "n of N", `aria-hidden` bar, no set chips: Task 2. Dex sets: Task 4. Nothing hides inside a closed set (hash, Last found, search): Tasks 2, 3; Dex by default-open (Decisions). "Listed n of N": Tasks 1, 2, 4. "What counts as listed": `countable` in Tasks 1, 2.
- §6 removed-items Settings message, en and nb: Task 7. "Listet n av N": Tasks 2, 4.
- §8 `lang="en"` on seed text on nb: Tasks 4, 5, 6. §8.2 tips with sources and gate disclosure: Task 5. §8.3 locations as area, kind, link: Task 5. §8.7 specs as bars with hidden text, text values, `game` source already rendered by `SourceList`: Task 5. §8.8 folding rows like Sources, tracker row links to the Dex card: Tasks 4, 5, 6.
- §10 hash target inside a closed set (Task 3), search match inside a closed set (Task 2), Dex render folds and gate text hidden until opened plus axe (Task 5), every new locale key in en and nb (Tasks 2, 4, 5, 6, 7 through `copy.test.ts`), layout at six widths in en and nb at 200 % (Task 8), NVDA pass (her step, Task 8).

**Placeholder scan:** the Last found button's name and the Settings test seeding point at existing helpers by role, because those files already define them (Task 3 Step 1, Task 7 Step 1). Two token names are checked against `global.css` in Task 2 Step 6.

**Type consistency:** `SetMeta`, `SetSection`, `setSections`, `setKey`, `perSet`, `listedNote`, `Listed`, `DexGroup.sections`, `DexCard` props, `CardRow` props, `openAncestors`, `RemovedItem`, `removedTicks`, `wireRemovedRow`, `RemovedDeps` are spelled the same in every task.

## Stress test amendments (30.11)

These override the task text above. Each implementer reads the amendments for their task.

**Before Task 2: Task 0, NVDA spike (her, about 15 min).** A static HTML page with two `details` sets (heading as a direct child of `summary`) in Brave with NVDA: does H reach the heading, and is the expanded or collapsed state read? If H fails, the tracker uses the spec's fallback `h4 > button[aria-expanded]`, and the Dex keeps the heading outside `details` with a plain-text summary (zero JS stays). Record the answer here before Task 2 starts.

**Task 1**
- `listedNote` callers pass the countable count (stats.ts `countable`), never `items.length`.

**Task 2**
- `renderReady(ui, name = "American alligator")` gets a name parameter; the sets tests pass `"Card 1"`. Otherwise every test times out on the fixture instead of failing on the feature.
- The heading is a direct child of `summary` (`summary > h4`), displayed inline beside the count, bar and chevron; `min-height: var(--tap)` moves to `summary`. No `<p>` inside `summary`: the listed note is the first line of the set body, so it stays out of the summary's name.
- Ticks are async: after each click, `await waitFor(() => expect(box).toBeChecked())` before asserting counts. The "keeps a set closed across a tick" case waits for the count text to change, so it fails if `closed` state is removed.
- Reflow: `.set-row` / summary gets `flex-wrap: wrap`; the heading gets `min-width: 0; overflow-wrap: anywhere`. `.group-head .item-listed` gets `flex-basis: 100%` so it sits under the count.
- `groupMeta` is built with `useState(() => new Map(...))` beside `tracker` in `TrackerView` (Tracker.tsx about line 131), before any early return. `index` never changes within a TrackerView.
- `.set-fill` is `display: block` (already in the CSS above; keep it).
- The set-label copy check becomes a function (`missingSetLabels(groups, bundles)`) with a fixture case that has a missing `set.<id>` and goes red.

**Task 3**
- The Last found case uses `await screen.findByRole("button", { name: /^Last found Card 3/ })` (the pattern in Tracker.groups.test.tsx:160), stubs `Element.prototype.scrollIntoView` as Tracker.test.tsx:129 does, and asserts `open` (jsdom never blocks focus in a closed `details`, so the focus check alone cannot fail).

**Task 4**
- `DexGroup` gets `listed: number` (countable count) and each set section its own `listed`; the page passes those to `listedNote`. A dex.test.ts fixture with one `uncounted` item proves listed is one below the card count (edition-only items such as Wyman's Cars, spec §8.5).
- The Dex note test picks its group from data: the first group whose listed count is below its total, so it keeps working when cars fills up.
- Dex set markup: `summary > h3` directly, listed note as the first line of the body.
- `CardRow.astro` spreads the rest of its props (`const { label, class: className, ...rest } = Astro.props`, `<details {...rest}>`), so the parent's scoped-style attribute reaches it. CardRow owns the summary's `font-size: 0.8125rem` and muted color, so every row matches Sources. A dex-card test checks `details.card-row` carries the same `data-astro-cid-*` attribute as `article.dex-card`.

**Task 5**
- `dex.specBar` becomes "about {value} of 10" / «omtrent {value} av 10»; the `dt` names the spec, so NVDA does not read the label twice. Test: the bar `dd` text is "about 7 of 10". This is my reading of §8.7: the label and value still read together as "Speed, about 7 of 10".
- Spec list: one grid on the `dl` (`grid-template-columns: max-content 1fr`), rows with `display: contents`, `dt { overflow-wrap: anywhere }`, so labels line up across rows and «Kjøreegenskaper i terreng» wraps at 200 %.
- With more than one gate tip, each summary is numbered: `dex.gateTipNumbered` "Show tip {n} (it tells how this unlocks)" / «Vis tips {n} (det forteller hvordan dette låses opp)».
- Gate tip text sits in `<div data-nosnippet>`, so search result snippets never show it.
- The axe case reuses privacy-page.test.ts's own-JSDOM axe runner, moved to `src/test/axe.ts` (vitest-axe has no document in a node test). Keep its "harness can go red" case.

**Task 6**
- Pass `itemLang` to `LastFound` (`.last-found-name`) and the StatsRail recent list too; the hub's names go under Out of scope. Test: `.last-found-name[lang="en"]` on nb.

**Task 7**
- `wireRemovedRow` takes the raw data-block text and parses it inside its `try`, so a bad block never stops the rest of the Settings wiring. Test: retired text `"{"` throws nothing and the row stays hidden.
- Adapted: Settings opens the database through a read-only open that aborts the upgrade when `oldVersion === 0`, so no database is ever created, even when another tab deletes it between the check and the open. `databases()` stays as a fast path; a browser without it still gets the row. Test with a real fake-indexeddb factory: after a run against an empty factory, `factory.databases()` is still empty.
- The row is `class="row row-long"` (settings.astro about line 438) with `overflow-wrap: anywhere` on its `dt`.
- The `#retired-items` page test gets a fixture case with one retired item, so it can go red.

**Task 8**
- Add Settings (with a seeded removed tick) to the measured pages. Measure spec `dt` edges across rows and `scrollWidth <= clientWidth` at 320 px and 200 % text in nb.

> Stress-tested 2026-11-30 (skill 264e9f0): 14 applied, 1 adapted, 0 decided by me.
