# Guides tab, Menu and Cheats page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Swap News and Settings in the tab bar for Guides and a Menu, add a Guides hub at `/guides` and a Cheats page at `/cheats`, and keep every current address working.

**Architecture:** The tab model in `src/model/tabs.ts` gains `guides`, `menu` and a separate `MENU_PAGES` list. `TabBar.astro` renders Menu as a `popovertarget` button plus a `popover="auto"` panel of links, and one small script (`src/scripts/menu-panel.ts`) adds the closes and the phone placement the browser lacks. From 768 px the Menu pages render as plain tabs in the row instead, chosen by CSS, and there is no panel. `ChipNav` becomes one row that scrolls sideways on phones. The Guides hub is a static Astro page over the existing guides collection. Cheats live in `src/data/cheats.json`, read through two `file()` collections, and render as static cards with the Dex's search script reused as is.

**Tech Stack:** Astro 7.4 (static, `astro:i18n`, content layer `file()` loader), Zod 4 via `astro/zod`, plain DOM scripts, Vitest (node env + Astro Container for pages, jsdom for scripts), axe-core, Biome.

**Spec:** `docs/superpowers/specs/2026-12-11-guides-nav-design.md` (PR #225). Read it before any task.

## Plan rulings (need my yes before the build starts)

- **P1 Guides icon is a signpost, not a book.** The Dex tab already draws an open book (`TabIcon.astro`, `name === "dex"`). Two book icons side by side would tell the tabs apart by label only.
- **P2 Privacy keeps Settings as its parent.** Today Privacy passes `tab="settings"` and Settings stays lit with `aria-current="true"` (`privacy-page.test.ts`). It now passes `tab="menu"` and `menuPage="settings"`: Menu is lit and the Settings row says `aria-current="true"`. The spec's "privacy lights none" covers the path mapping only.
- **P3 The script is wired from `Base.astro`'s existing `<script>`, not a new one in `TabBar.astro`.** A component script is its own entry file, so a new one would add a request on every page. `TabBar` only renders inside `Base`, so "wired once" still holds.
- **P4 The script places the panel on phones too.** `--tabbar-h` is the body's reserve, not a guaranteed bar height, so CSS alone can miss the "0 px apart" check. The script sets `bottom` from the bar's real top edge; the CSS value stays as the no-JavaScript fallback.
- **P5 Cheat sources are `{ url, title }`,** as in #222 and the seed, so the cards reuse `SourceList` (title first, outlet under it). https only and one page per outlet still hold.
- **P6 Cheat ids drop #222's `cheats/` prefix** (`drunk`): the collection is its own namespace. Two ids would then start with a digit, which `SLUG` (`src/model/limits.ts:23`) rejects, so they become `money-250000` and `vapid-dominator-65`. The ids never shipped, so nothing is retired.
- **P7 The Menu pages render twice, CSS picks one** (round 2). News, Cheats and Settings are panel rows for phones and `tab-wide` links in the row from 768 px. Both carry `aria-current`; one of the two is always `display: none`, so the accessibility tree holds one. No script, no layout shift, and the row works without `popover`.
- **P8 The panel closes on any width change**, not only across 768 px. With the desktop dropdown gone, the remaining case is a phone turned sideways, which moves the bar the panel's bottom edge was set on. A height-only resize (a phone's toolbar) keeps it open.
- **P9 Chip rows: a thin scrollbar with a mouse, and the Dex "More" row scrolls too** (round 2). Touch screens hide the scrollbar; `(hover: hover) and (pointer: fine)` shows a thin one, so a narrow desktop window still reads as scrollable. The "More" row is the same component, so it changes with the rest.

## Global Constraints

- Build only after #226 (spoiler switch) merges, in one worktree from `origin/main`. Both touch Settings, `global.css` and `dex-search.ts`.
- Tab order on phones: `dashboard`, `dex`, `tracker`, `guides`, `menu`. `MENU_PAGES` order: `news`, `cheats`, `settings`. From 768 px the row is `dashboard`, `dex`, `tracker`, `guides`, `news`, `cheats`, `settings`, and the Menu item is hidden (P7).
- `menu` is a `button` with `popovertarget`, never a link, and never carries `aria-current`.
- The panel is a list of links: no `role="menu"`, and no class `.menu` (`ProfileMenu.tsx` owns it). The accessible name sits on the inner `ul` (`aria-label` from `nav.menu`).
- Every panel row is at least 44 px high (`--tap`).
- Chip rows: one row that scrolls sideways below 768 px, today's wrap from 768 px (spec §5, Task 9).
- Panel height cap: `max-height: calc(100dvh - var(--tabbar-h) - env(safe-area-inset-bottom) - 8px)`, `overflow-y: auto`, `overscroll-behavior: contain`.
- Browsers without `popover`: panel and Menu button hidden (`@supports not selector(:popover-open)`).
- Labels: Guides / «Guider», Menu / «Meny», Cheats / «Juksekoder», Not confirmed yet / «Ikke bekreftet ennå», `guides.englishTag` «På engelsk», directions Up, Right, Down, Left / «Opp», «Høyre», «Ned», «Venstre».
- `nav.news` and `nav.settings` stay (manifest shortcut, `Hub.tsx`, panel rows).
- Every current address stays. `/guides` and `/cheats` are new. `public/manifest.webmanifest` and `root-resolver.ts` do not change.
- Search descriptions `guides.description` and `cheats.description`: 120 to 160 characters in both languages, listed in `descriptionKeys` in `src/i18n/copy.test.ts`.
- Dates on the hub: `dottedDate` (`27.11.2026` in both languages).
- Cheat arrows: `<span aria-hidden="true">↑</span>` plus a visually hidden direction name. No `set:html`, no `aria-label` on a `span`.
- Cheats: 61 in all, groups Player 10, Combat 11, Spawn Vehicle 21, Environment 3, Screen Filters 16. `confirmed` is derived (two or more distinct outlets), never stored. No cheat in the Tracker or the Dex. `shipped-ids.txt` does not change.
- Copy: US English, no em dashes, times `13:20`, dates `28.10.2026`, Norwegian «bruker».
- The CSP blocks `style` attributes in markup. Setting `element.style.x` from a script (CSSOM) is allowed and is what `usePanel` does.
- Commits: stage named files only (never `commit -a`), no AI attribution or `Co-Authored-By`.
- `npm run lint` is `biome ci .`. Write `§` as UTF-8, never a lone 0xA7 byte. Bash heredocs halve backslashes: write test files with the editor, not `cat <<EOF`.
- Tests: `src/test/setup.ts` pins `TZ=Europe/Oslo`. A page that calls `getCollection` needs `vi.mock("astro:content")` in its test.

## Review Focus

1. **200 % text on a 320 px phone in Norwegian:** the bar wraps 3 + 2 and the open panel's bottom edge sits on the two-row bar's top edge, 0 px apart. Pinned by the measurement steps in Task 11 (jsdom has no layout).
2. **A keyboard user Tabs past the last panel row:** the panel closes, so it never covers the newly focused control (WCAG 2.4.11). Pinned in Task 4.
3. **Back from News to a page restored from the back/forward cache:** the panel is closed. Pinned in Task 4 (`pagehide`).
4. **A Cheats query with markup or replacement characters (`$&`, `<b>`):** shown as text in the no-match line, never parsed. Pinned in Task 8.
5. **A cheat with no sourced input and no sourced unlock:** the card shows the name and effect only, with no dangling "Input:" label or tag. Pinned in Task 8.
6. **A long chip row at 320 px and 200 % text:** one row, the page never scrolls sideways, and a focused chip scrolls clear of the fade with its focus ring whole. Pinned in Task 9 (rules) and Task 11 (measured).

---

### Task 0: Worktree and baseline

**Files:** none changed.

- [ ] **Step 1: Confirm #226 is merged**

Run: `gh pr view 226 --json state -q .state`
Expected: `MERGED`. If not, stop: this plan builds on its `global.css`, `dex-search.ts` and Settings changes.

- [ ] **Step 2: Create the worktree from origin/main**

```bash
cd C:/Users/Nugget/Documents/Development/GitHub/repos/rookdex
git fetch origin
git worktree add ../../worktrees/rookdex/guides-nav -b feat/guides-nav origin/main
cd ../../worktrees/rookdex/guides-nav
npm install --no-audit --no-fund
```

- [ ] **Step 3: Baseline**

Run: `npm test 2>&1 | tail -5; npm run lint 2>&1 | tail -3; npx astro check 2>&1 | tail -3`
Expected: all tests pass. Note the lint error count (main had 90 on 11.12) so later tasks can show they added none.

- [ ] **Step 4: Re-check the line references**

Run: `grep -n "tabbar" src/styles/global.css | head -60` and `grep -n "SHORTCUT_TABS" -r src`
Use the line numbers you get. The ones quoted below were read on `456b5e4`, before #226.

---

### Task 1: Tab model and shortcuts

**Files:**
- Modify: `src/model/tabs.ts` (whole file)
- Modify: `src/model/tabs.test.ts` (whole file)
- Modify: `src/pages/index.astro:12,22`
- Modify: `src/test/public-files.test.ts:3,213-245`
- Modify: `src/components/Mark.test.ts:3,92`

**Interfaces:**
- Produces: `TABS`, `Tab`, `LinkTab`, `LINK_TABS`, `TAB_PATHS: Record<LinkTab, string>`, `MENU_PAGES`, `MenuPage`, `MENU_PATHS: Record<MenuPage, string>`, `NavIcon = Tab | MenuPage`, `SHORTCUT_PATHS: readonly { id: "tracker" | "dex" | "news"; path: string }[]`, `currentTab(path, tab?): Tab | null`, `menuPageOf(path): MenuPage | null`.

- [ ] **Step 1: Write the failing tests**

Replace `src/model/tabs.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { currentTab, MENU_PAGES, MENU_PATHS, menuPageOf, SHORTCUT_PATHS, TABS } from "./tabs"

describe("currentTab (guides-nav spec §2.1)", () => {
	it.each([
		["", "dashboard"],
		["dex", "dex"],
		["dex/vehicles", "dex"],
		["tracker", "tracker"],
		["tracker/sources", "tracker"],
		["guides", "guides"],
		["guides/before-you-start", "guides"],
		["news", "menu"],
		["cheats", "menu"],
		["settings", "menu"],
		["privacy", null],
		["no-such-page", null],
	])("maps %j to %j", (path, tab) => {
		expect(currentTab(path)).toBe(tab)
	})

	it("marks no tab when tab is null, whatever the path", () => {
		expect(currentTab("", null)).toBeNull()
	})

	it("lets an explicit tab override the path", () => {
		expect(currentTab("privacy", "menu")).toBe("menu")
	})
})

describe("tab and Menu lists (guides-nav spec §2.1)", () => {
	it("keeps the five tabs in order, Menu last", () => {
		expect(TABS).toEqual(["dashboard", "dex", "tracker", "guides", "menu"])
	})

	it("lists News, Cheats and Settings in the Menu, in that order", () => {
		expect(MENU_PAGES).toEqual(["news", "cheats", "settings"])
		expect(MENU_PAGES.map((id) => MENU_PATHS[id])).toEqual(["news", "cheats", "settings"])
	})

	it.each([
		["news", "news"],
		["settings", "settings"],
		["cheats", "cheats"],
		["guides", null],
		["", null],
	])("finds the Menu page of %j", (path, page) => {
		expect(menuPageOf(path)).toBe(page)
	})

	it("keeps the three shortcut targets and their old paths (spec §2.3)", () => {
		expect(SHORTCUT_PATHS).toEqual([
			{ id: "tracker", path: "tracker" },
			{ id: "dex", path: "dex" },
			{ id: "news", path: "news" },
		])
	})
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/model/tabs.test.ts`
Expected: FAIL, `MENU_PAGES` / `menuPageOf` / `SHORTCUT_PATHS` not exported.

- [ ] **Step 3: Rewrite `src/model/tabs.ts`**

```ts
// The tab bar (spec §5; Dex added in November; Guides and Menu in the guides-nav spec §2.1). The
// current tab is worked out at build from the page's path, so lighting it needs no JavaScript.

export const TABS = ["dashboard", "dex", "tracker", "guides", "menu"] as const
export type Tab = (typeof TABS)[number]
/** The tabs that are links. Menu is a button that opens the panel, so it has no path. */
export type LinkTab = Exclude<Tab, "menu">
export const LINK_TABS: readonly LinkTab[] = TABS.filter((id): id is LinkTab => id !== "menu")

/** Route of each linked tab without the locale prefix, the same shape `Base.astro`'s `path` has. */
export const TAB_PATHS: Record<LinkTab, string> = {
	dashboard: "",
	dex: "dex",
	tracker: "tracker",
	guides: "guides",
}

/** The pages the Menu panel lists, in order. Story and Multiplayer join later. */
export const MENU_PAGES = ["news", "cheats", "settings"] as const
export type MenuPage = (typeof MENU_PAGES)[number]
export const MENU_PATHS: Record<MenuPage, string> = {
	news: "news",
	cheats: "cheats",
	settings: "settings",
}

/** Every icon TabIcon draws: the five tabs and the Menu rows. */
export type NavIcon = Tab | MenuPage

/** The pages the manifest's app shortcuts open, in menu order (public/manifest.webmanifest). A
 *  shortcut's URL is `/?tab=<id>`: the root page sends it to that path in the reader's language.
 *  Not a subset of `Tab`, since News moved into the Menu; the paths never change (spec §2.3). */
export const SHORTCUT_PATHS = [
	{ id: "tracker", path: TAB_PATHS.tracker },
	{ id: "dex", path: TAB_PATHS.dex },
	{ id: "news", path: MENU_PATHS.news },
] as const

/** The Menu page the path's first segment names, or null. */
export function menuPageOf(path: string): MenuPage | null {
	const first = path.split("/")[0]
	return MENU_PAGES.find((id) => MENU_PATHS[id] === first) ?? null
}

/** The tab the page belongs to, from the first path segment. A Menu page lights Menu; a page in
 *  neither list (privacy, the 404) lights none unless it passes `tab`. */
export function currentTab(path: string, tab?: Tab | null): Tab | null {
	if (tab !== undefined) return tab
	if (menuPageOf(path) !== null) return "menu"
	const first = path.split("/")[0]
	return LINK_TABS.find((id) => TAB_PATHS[id] === first) ?? null
}
```

- [ ] **Step 4: Move the shortcut users to `SHORTCUT_PATHS`**

In `src/pages/index.astro`, change the import to `import { SHORTCUT_PATHS } from "../model/tabs"` and line 22 to:

```ts
const shortcutPaths = Object.fromEntries(SHORTCUT_PATHS.map(({ id, path }) => [id, path]))
```

In `src/test/public-files.test.ts`, change the import to `import { SHORTCUT_PATHS } from "../model/tabs"` and the two tests:

```ts
	it("has one shortcut per shortcut path, in order, named like the English tab or Menu row", () => {
		expect(shortcuts.map((s) => s.url)).toEqual(SHORTCUT_PATHS.map(({ id }) => `/?tab=${id}`))
		expect(shortcuts.map((s) => s.name)).toEqual(SHORTCUT_PATHS.map(({ id }) => en[`nav.${id}`]))
```

```ts
	it("points every shortcut at a page that exists", () => {
		for (const { id, path } of SHORTCUT_PATHS) {
			const page = `src/pages/[locale]/${path}`
```

(The rest of both test bodies stays.)

In `src/components/Mark.test.ts`, change the import to `SHORTCUT_PATHS` and line 92 to:

```ts
	it.each(SHORTCUT_PATHS.map(({ id }) => id))("draws the %s tab's own icon", (tab) => {
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run src/model/tabs.test.ts src/test/public-files.test.ts src/components/Mark.test.ts src/model/root-resolver.test.ts src/test/root-page.test.ts`
Expected: PASS. `TabBar.astro` and `Base.astro` will not type-check until Task 2; `astro check` is run there.

- [ ] **Step 6: Commit**

```bash
git add src/model/tabs.ts src/model/tabs.test.ts src/pages/index.astro src/test/public-files.test.ts src/components/Mark.test.ts
git commit -m "Add Guides and Menu to the tab model, with the Menu pages and shortcut paths beside it"
```

---

### Task 2: Tab bar markup, icons, layout wiring and copy

**Files:**
- Modify: `src/components/TabBar.astro` (whole file)
- Modify: `src/components/TabIcon.astro` (props type, three new icons)
- Modify: `src/components/TabBar.test.ts` (whole file)
- Modify: `src/layouts/Base.test.ts:54-76` (it asserts the old bar: no tab lit on a guide, five `nav a` hrefs with Settings fifth, five svgs)
- Modify: `src/layouts/Base.astro:16,26-27,47,54-55,135`
- Modify: `src/pages/[locale]/privacy.astro:29`
- Modify: `src/locales/en.json`, `src/locales/nb.json` (nav keys)

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: TabBar props `{ locale, current: Tab | null, sub?: boolean, menuPage?: MenuPage | null, menuSub?: boolean }`. Markup hooks `[data-menu-button]` (the button) and `[data-menu-panel]` (the `div popover`, `id="menu-panel"`). Class `tab` on every tab link and on the button; class `tab-wide` on the `li` of each Menu page in the row (P7); class `tab-menu-item` on the button's `li`; class `lit` on the button on Menu pages; class `nav-panel` on the panel. Base prop `menuPage?: MenuPage`.

- [ ] **Step 1: Add the copy keys**

`src/locales/en.json`, after `"nav.settings"`:

```json
	"nav.guides": "Guides",
	"nav.menu": "Menu",
	"nav.cheats": "Cheats",
```

`src/locales/nb.json`, same place:

```json
	"nav.guides": "Guider",
	"nav.menu": "Meny",
	"nav.cheats": "Juksekoder",
```

- [ ] **Step 2: Write the failing TabBar tests**

Replace `src/components/TabBar.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { renderDoc } from "../test/render"
import TabBar from "./TabBar.astro"

const bar = (props: Record<string, unknown>) =>
	renderDoc(TabBar, { props: { locale: "en", current: "dashboard", ...props } })
const label = (el: Element | null | undefined) => el?.textContent?.trim()

describe("TabBar (guides-nav spec §2)", () => {
	it.each([
		["en", ["Dashboard", "Dex", "Tracker", "Guides", "Menu"]],
		["nb", ["Dashbord", "Dex", "Oversikt", "Guider", "Meny"]],
	])("shows the five phone tabs in order in %s", async (locale, labels) => {
		const doc = await bar({ locale })
		const items = [...doc.querySelectorAll(".tabbar > ul > li:not(.tab-wide)")]
		expect(items.map((li) => label(li))).toEqual(labels)
	})

	it.each([
		["en", ["Dashboard", "Dex", "Tracker", "Guides", "News", "Cheats", "Settings"]],
		// nav.settings carries a soft hyphen in Norwegian.
		["nb", ["Dashbord", "Dex", "Oversikt", "Guider", "Nyheter", "Juksekoder", "Inn\u00adstillinger"]],
	])("lists all seven pages as row links in %s, shown from 768 px (plan P7)", async (locale, labels) => {
		const doc = await bar({ locale })
		const links = [...doc.querySelectorAll(".tabbar > ul > li:not(.tab-menu-item) > a")]
		expect(links.map((a) => label(a))).toEqual(labels)
		expect(doc.querySelectorAll(".tabbar > ul > li.tab-wide")).toHaveLength(3)
		expect(doc.querySelectorAll(".tab-wide svg")).toHaveLength(0)
	})

	it("makes Menu a button that opens the panel, never a link", async () => {
		const doc = await bar({})
		const button = doc.querySelector(".tabbar > ul > li:last-child > *")
		expect(button?.tagName).toBe("BUTTON")
		expect(button?.getAttribute("type")).toBe("button")
		expect(button?.getAttribute("popovertarget")).toBe("menu-panel")
		expect(doc.getElementById("menu-panel")?.getAttribute("popover")).toBe("auto")
	})

	it("gives each tab and each Menu row its own icon", async () => {
		const doc = await bar({})
		const icons = [...doc.querySelectorAll(".tabbar svg")].map((svg) => svg.innerHTML)
		expect(icons).toHaveLength(8)
		expect(new Set(icons).size).toBe(8)
		expect(icons).not.toContain("")
	})

	it("lists News, Cheats and Settings as links in a named list, not a menu widget", async () => {
		const doc = await bar({})
		const panel = doc.querySelector("[data-menu-panel]")
		const list = panel?.querySelector("ul")
		expect(list?.getAttribute("aria-label")).toBe("Menu")
		expect([...(list?.querySelectorAll("a") ?? [])].map((a) => label(a))).toEqual([
			"News",
			"Cheats",
			"Settings",
		])
		expect([...(list?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"))).toEqual([
			"/en/news/",
			"/en/cheats/",
			"/en/settings/",
		])
		expect(doc.querySelector('[role="menu"], [role="menuitem"], .menu')).toBeNull()
		expect(panel?.hasAttribute("aria-label")).toBe(false)
	})

	it.each(["news", "cheats", "settings"] as const)(
		"on %s lights Menu by class and marks the row and the wide tab, never the button",
		async (page) => {
			const doc = await bar({ current: "menu", menuPage: page })
			const button = doc.querySelector("[data-menu-button]")
			expect(button?.classList.contains("lit")).toBe(true)
			expect(button?.hasAttribute("aria-current")).toBe(false)
			// One per width: the wide tab from 768 px, the panel row below it (plan P7).
			const current = [...doc.querySelectorAll("[aria-current]")]
			expect(current.map((a) => a.getAttribute("href"))).toEqual([`/en/${page}/`, `/en/${page}/`])
			expect(current.map((a) => a.getAttribute("aria-current"))).toEqual(["page", "page"])
			expect(current[0].closest(".tab-wide")).not.toBeNull()
			expect(current[1].closest("[data-menu-panel]")).not.toBeNull()
		}
	)

	it("says true on the Settings row for a page under it (Privacy, plan P2)", async () => {
		const doc = await bar({ current: "menu", menuPage: "settings", menuSub: true })
		const current = [...doc.querySelectorAll("[aria-current]")]
		expect(current.map((a) => a.getAttribute("aria-current"))).toEqual(["true", "true"])
	})

	it("lights Guides with true under a guide, like Sources under Tracker", async () => {
		const doc = await bar({ current: "guides", sub: true })
		const lit = doc.querySelector(".tabbar > ul [aria-current]")
		expect(label(lit)).toBe("Guides")
		expect(lit?.getAttribute("aria-current")).toBe("true")
		expect(doc.querySelector("[data-menu-button]")?.classList.contains("lit")).toBe(false)
	})
})
```

Note: `getRelativeLocaleUrl` in this project returns a trailing slash (the existing tests' `href`s end in `/`). If your run shows otherwise, match what `TabBar` printed before this change for News.

- [ ] **Step 3: Run to verify it fails**

Run: `npx vitest run src/components/TabBar.test.ts`
Expected: FAIL (four tabs are links, no panel).

- [ ] **Step 4: Rewrite `src/components/TabBar.astro`**

```astro
---
import { getRelativeLocaleUrl } from "astro:i18n"
import { type Locale, translator } from "../i18n"
import { LINK_TABS, MENU_PAGES, MENU_PATHS, type MenuPage, TAB_PATHS, type Tab } from "../model/tabs"
import TabIcon from "./TabIcon.astro"

interface Props {
	locale: Locale
	/** The tab to light; null lights none. */
	current: Tab | null
	/** The page sits below the current tab (Sources under Tracker, a guide under Guides): the tab
	 *  stays lit but says "true", because it links to a different page (feedback spec §5). */
	sub?: boolean
	/** The Menu page this page is, or sits under (Privacy under Settings). */
	menuPage?: MenuPage | null
	/** The page sits below `menuPage`: its row says "true", not "page". */
	menuSub?: boolean
}

// Bottom bar on phones, a text row under the header from 768 px (spec §5). On phones, Menu is a
// button that opens a popover list of links (guides-nav spec §2.2): the browser opens and closes
// it, and scripts/menu-panel.ts adds the closes and the placement it lacks. From 768 px the Menu
// pages are text tabs in the row (`tab-wide`) and the Menu item is hidden; CSS picks, so the row
// works without popover. The current Menu page's row and wide tab carry aria-current, so a screen
// reader hears it where the link is; the button only looks lit.
const { locale, current, sub = false, menuPage = null, menuSub = false } = Astro.props
const { t } = translator(locale)
const panelId = "menu-panel"
---

<nav class="tabbar" aria-label={t("nav.label")}>
	<ul>
		{
			LINK_TABS.map((id) => (
				<li>
					<a
						class="tab"
						href={getRelativeLocaleUrl(locale, TAB_PATHS[id])}
						aria-current={id === current ? (sub ? "true" : "page") : undefined}
					>
						<TabIcon name={id} />
						<span>{t(`nav.${id}`)}</span>
					</a>
				</li>
			))
		}
		{
			MENU_PAGES.map((id) => (
				<li class="tab-wide">
					<a
						class="tab"
						href={getRelativeLocaleUrl(locale, MENU_PATHS[id])}
						aria-current={id === menuPage ? (menuSub ? "true" : "page") : undefined}
					>
						<span>{t(`nav.${id}`)}</span>
					</a>
				</li>
			))
		}
		<li class="tab-menu-item">
			<button
				type="button"
				class:list={["tab", "tab-menu", { lit: current === "menu" }]}
				popovertarget={panelId}
				data-menu-button
			>
				<TabIcon name="menu" />
				<span>{t("nav.menu")}</span>
			</button>
		</li>
	</ul>
	<div id={panelId} class="nav-panel" popover="auto" data-menu-panel>
		<ul aria-label={t("nav.menu")}>
			{
				MENU_PAGES.map((id) => (
					<li>
						<a
							href={getRelativeLocaleUrl(locale, MENU_PATHS[id])}
							aria-current={id === menuPage ? (menuSub ? "true" : "page") : undefined}
						>
							<TabIcon name={id} />
							<span>{t(`nav.${id}`)}</span>
						</a>
					</li>
				))
			}
		</ul>
	</div>
</nav>
```

- [ ] **Step 5: Add the icons to `src/components/TabIcon.astro`**

Change the import and props to:

```ts
import type { NavIcon } from "../model/tabs"

interface Props {
	name: NavIcon
}

// Hand-drawn icons on a 24 px grid, 2 px stroke (spec §5): the five tabs and the Menu rows.
// Decorative: the label names the tab.
```

Keep every existing `name === "…" && (` block as it is (`Mark.test.ts` reads them by that text). Add after the `settings` block:

```astro
	{
		name === "guides" && (
			<>
				<path d="M12 2.5v3M12 10.5v3M12 18.5v3" />
				<path d="M5 5.5h11.5L19 8l-2.5 2.5H5z" />
				<path d="M19 13.5H7.5L5 16l2.5 2.5H19z" />
			</>
		)
	}
	{
		name === "menu" && (
			<>
				<path d="M4 7h16M4 12h16M4 17h16" />
			</>
		)
	}
	{
		name === "cheats" && (
			<>
				<path d="M7 8h10a4 4 0 0 1 4 4v1.5a3 3 0 0 1-5.4 1.8L14.5 14h-5l-1.1 1.3A3 3 0 0 1 3 13.5V12a4 4 0 0 1 4-4z" />
				<path d="M7.5 10.5v3M6 12h3" />
				<path d="M15.5 11.5h.01M17.5 12.5h.01" />
			</>
		)
	}
```

(Signpost for Guides per P1, three lines for Menu, a controller for Cheats.)

- [ ] **Step 6: Wire `Base.astro`**

Import line 16:

```ts
import { currentTab, MENU_PATHS, type MenuPage, menuPageOf, TAB_PATHS, type Tab } from "../model/tabs"
```

Props, after `tab?: Tab | null`:

```ts
	/** The Menu page this page sits under when its path doesn't say so (Privacy under Settings). */
	menuPage?: MenuPage
```

Destructure `menuPage: menuPageProp` beside `tab`, and replace lines 54-55:

```ts
const current = currentTab(path, tab)
// Menu is a button with no page of its own, so it is never "sub"; its rows say page or true.
const sub = current !== null && current !== "menu" && path !== TAB_PATHS[current]
const menuPage = menuPageProp ?? menuPageOf(path)
const menuSub = menuPage !== null && path !== MENU_PATHS[menuPage]
```

Line 135:

```astro
		<TabBar locale={locale} current={current} sub={sub} menuPage={menuPage} menuSub={menuSub} />
```

- [ ] **Step 7: Privacy keeps its parent (P2)**

`src/pages/[locale]/privacy.astro:29`: replace `tab="settings"` with:

```astro
	tab="menu"
	menuPage="settings"
```

- [ ] **Step 8: Run the tests and the type check**

In `src/layouts/Base.test.ts`, change the old-bar assertions: on `guides/before-you-start` Guides is lit with `"true"`; the seven row hrefs are read from `.tabbar > ul > li > a` (the four tabs, then News, Cheats and Settings); the bar has 8 icons, all `aria-hidden`.

Run: `npx vitest run src/layouts/Base.test.ts src/components src/test/privacy-page.test.ts src/test/news-page.test.ts src/test/settings-page.test.ts src/test/dex-page.test.ts src/test/dex-index-page.test.ts src/test/sources-page.test.ts && npx astro check 2>&1 | tail -3`
Expected: PASS and `0 errors`. The page tests query `nav[aria-label="Main"] [aria-current…]`, which now finds the wide tab first on News, Settings and Privacy: same text, same value. A test that counts `[aria-current]` in the nav now finds two there (the wide tab and the panel row, P7). If a test fails, read it before changing it: it is only allowed to change where it named the old tab list.

- [ ] **Step 9: Commit**

```bash
git add src/components/TabBar.astro src/components/TabIcon.astro src/components/TabBar.test.ts src/layouts/Base.astro "src/pages/[locale]/privacy.astro" src/locales/en.json src/locales/nb.json
git commit -m "Turn the tab bar into Dashboard, Dex, Tracker, Guides and a Menu panel with News, Cheats and Settings"
```

---

### Task 3: Tab bar and panel styles

**Files:**
- Modify: `src/styles/global.css` (tab bar rules near lines 495-790 and the 768 px block near 3715-3760; new panel rules)

**Interfaces:**
- Consumes: classes `tab`, `tab-menu`, `tab-wide`, `tab-menu-item`, `lit`, `nav-panel` from Task 2.
- Produces: `.nav-panel` CSS that `menu-panel.ts` (Task 4) overrides with `style.bottom` and `style.maxHeight`.

- [ ] **Step 1: Scope the tab rules to the tab items**

The panel sits inside `.tabbar`, so `.tabbar a`, `.tabbar ul`, `.tabbar li` and `.tabbar .tab-icon` would style its rows. Run this from the worktree root (Git Bash):

```bash
sed -i \
  -e 's/\.tabbar a\b/.tabbar .tab/g' \
  -e 's/\.tabbar ul\b/.tabbar > ul/g' \
  -e 's/\.tabbar li\b/.tabbar > ul > li/g' \
  -e 's/\.tabbar \.tab-icon/.tabbar .tab .tab-icon/g' \
  -e 's/\.tabbar \.tab\[aria-current\]/.tabbar .tab:is([aria-current], .lit)/g' \
  -e 's/\.tabbar \.tab:not(\[aria-current\])/.tabbar .tab:not([aria-current], .lit)/g' \
  src/styles/global.css
grep -n "\.tabbar" src/styles/global.css
```

Expected: every printed selector starts with `.tabbar {`, `.tabbar > ul`, or `.tabbar .tab`. None reads `.tabbar a` or `.tabbar li`. Read `git diff src/styles/global.css` before going on: only selectors changed.

- [ ] **Step 2: Give the Menu button the links' box**

After the `.tabbar .tab` rule (the old `.tabbar a`, "No white-space: nowrap here"), add:

```css
/* The Menu tab is a button (guides-nav spec §2.1). It takes the links' box from `.tabbar .tab`;
   this only clears what a button brings of its own. */
.tabbar button.tab {
	margin: 0;
	border: 0;
	background: none;
	font-family: inherit;
	cursor: pointer;
}
```

- [ ] **Step 3: Add the panel**

After the tab bar block (before the hover rules), add:

```css
/* The Menu panel (guides-nav spec §2.2): a list of links in the top layer. On phones it spans
   the screen, its bottom edge on the bar's top edge; menu-panel.ts sets that edge from the bar
   itself, and this value is the fallback without JavaScript. From 768 px there is no panel:
   the Menu pages are tabs in the row. The height cap keeps every row reachable at 200 % text on
   a landscape phone and once Story and Multiplayer join. */
.nav-panel {
	position: fixed;
	inset: auto 0 calc(var(--tabbar-h) + env(safe-area-inset-bottom)) 0;
	width: auto;
	max-height: calc(100dvh - var(--tabbar-h) - env(safe-area-inset-bottom) - 8px);
	margin: 0;
	padding: var(--space-1) 0;
	overflow-y: auto;
	overscroll-behavior: contain;
	border: 0;
	border-top: 1px solid var(--border);
	background: var(--bg-raised);
	color: var(--text);
}

.nav-panel ul {
	margin: 0;
	padding: 0;
	list-style: none;
}

.nav-panel a {
	display: flex;
	align-items: center;
	gap: var(--space-3);
	min-height: var(--tap);
	padding: var(--space-2) var(--space-4);
	color: var(--text);
	font-weight: 500;
	text-decoration: none;
}

.nav-panel .tab-icon {
	width: 24px;
	height: 24px;
	flex: none;
	color: var(--text-muted);
}

/* The current page: a pink edge and a pink icon, beside aria-current (never color alone: the
   edge is a shape). */
.nav-panel a[aria-current] {
	box-shadow: inset 3px 0 0 var(--accent);
}

.nav-panel a[aria-current] .tab-icon {
	color: var(--accent);
}

@media (hover: hover) {
	.nav-panel a:hover {
		background: var(--bg-hover);
	}
}

/* No popover, no panel and no Menu button: News and Settings keep their Dashboard and footer
   links, and the Guides hub links Cheats (spec §2.2, §3). */
/* Two rules, no :has(): a browser without popover may lack :has() too, and one bad selector in
   a list drops the whole rule. The Menu item's selector has to outrank `.tabbar > ul > li`. */
@supports not selector(:popover-open) {
	.nav-panel {
		display: none;
	}

	.tabbar > ul > .tab-menu-item {
		display: none;
	}
}

/* Forced colors drop box-shadow and icon colors: the house picker pattern keeps the current row
   visible. */
@media (forced-colors: active) {
	.nav-panel a[aria-current] {
		forced-color-adjust: none;
		background: Highlight;
		color: HighlightText;
	}

	.nav-panel a[aria-current] .tab-icon {
		color: HighlightText;
	}
}
```

Add `.nav-panel a:focus-visible` to the selector list of the existing `.tabbar .tab:focus-visible` rule(s) (formerly `.tabbar a:focus-visible`, two places), so the panel rows share the bar's focus ring.

- [ ] **Step 4: All seven in the row from 768 px (P7)**

After the `.tabbar > ul > li` rule (the old `.tabbar li`), add:

```css
/* News, Cheats and Settings as tabs in the row, only from 768 px, where the Menu item goes
   (guides-nav spec §2.1). The selector has to outrank `.tabbar > ul > li`. */
.tabbar > ul > .tab-wide {
	display: none;
}
```

Inside the existing `@media (min-width: 768px)` block that holds `.tabbar { position: static; … }`, add:

```css
	/* All seven pages in one row and no Menu (spec §2.1, §2.2). */
	.tabbar > ul > .tab-wide {
		display: flex;
	}

	.tabbar > ul > .tab-menu-item {
		display: none;
	}
```

- [ ] **Step 5: Run the CSS tests and lint**

Run: `npx vitest run src/styles && npm run lint 2>&1 | tail -3`
Expected: PASS; lint count no higher than the Task 0 baseline.

- [ ] **Step 6: Re-measure the wrap point (spec §2.4)**

Build and serve: `npm run build && npx astro preview --port 4330`. Open `http://localhost:4330/nb/` in a phone-width window (or the preview tool at 320 px) and run in the console:

```js
const ul = document.querySelector(".tabbar > ul")
const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
const widest = Math.max(...[...ul.children].map((li) => li.firstElementChild.scrollWidth))
;({ needRem: (widest * 5) / rem, widest })
```

Do the same on `/en/`. Expected: `needRem` at most 18 in both (the five new labels are shorter than «Inn-stillinger», which leaves the bar; the hidden `tab-wide` items measure 0). If either is above 18, set `--tabbar-wrap` in `global.css` to that value rounded up to the next 0.5rem and say so in the commit message. Leave `--tabbar-h` alone unless Task 11's measurement shows a gap.

Then the 768 px row (spec §2.4). In a 768 px window on `/nb/`, run:

```js
const ul = document.querySelector(".tabbar > ul")
const shown = [...ul.children].filter((li) => getComputedStyle(li).display !== "none")
;({
	items: shown.length,
	lines: new Set(shown.map((li) => li.getBoundingClientRect().top)).size,
	spare: ul.getBoundingClientRect().right - shown.at(-1).getBoundingClientRect().right,
})
```

Expected: `items: 7`, `lines: 1`, `spare` above 0 (the round 2 mockup measured 164). Same on `/en/`. If either fails, stop and show me the numbers: that is a design question, not a CSS fix.

- [ ] **Step 7: Commit**

```bash
git add src/styles/global.css
git commit -m "Style the Menu button like the tabs, add the Menu panel for phones, and show all seven pages in the row from 768 px"
```

---

### Task 4: The Menu panel script

**Files:**
- Create: `src/model/panel.ts`
- Modify: `src/islands/tracker/usePanel.ts:3-6` (import the two constants, re-export them)
- Create: `src/scripts/menu-panel.ts`
- Create: `src/scripts/menu-panel.test.ts`
- Modify: `src/layouts/Base.astro` (`<script>` near line 162)
- Modify: `integrations/chunk-groups.mjs` (`site` group)

**Interfaces:**
- Consumes: `[data-menu-panel]`, `[data-menu-button]` from Task 2.
- Produces: `wireMenuPanel(panel: HTMLElement, button: HTMLElement, win: MenuPanelWindow): void`, `PANEL_EDGE`, `SCROLL_SLACK` (from `src/model/panel.ts`).

- [ ] **Step 1: Move the two shared constants to a leaf module**

`src/model/panel.ts`:

```ts
// Shared by the tracker's card panels (usePanel) and the Menu panel (menu-panel.ts). Its own leaf
// module, so every page can load the Menu script without the tracker's React code.

/** A panel keeps this far from the screen's edges. */
export const PANEL_EDGE = 8
/** A tap can nudge the page a few pixels; only a scroll past this closes a panel. */
export const SCROLL_SLACK = 8
```

In `src/islands/tracker/usePanel.ts`, replace the two `export const` lines and their comments with:

```ts
import { PANEL_EDGE, SCROLL_SLACK } from "../../model/panel"

export { PANEL_EDGE, SCROLL_SLACK }
```

(`usePanel.test.tsx` imports them from `./usePanel` and keeps passing.)

In `integrations/chunk-groups.mjs`, add `"model/panel"` and `"scripts/menu-panel"` to the end of the `site` group's `modules`, and extend its comment: `…and the Menu panel's script, which every page loads through Base.`

- [ ] **Step 2: Write the failing tests**

`src/scripts/menu-panel.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SCROLL_SLACK } from "../model/panel"
import { wireMenuPanel } from "./menu-panel"

/** jsdom has no popover, so the toggle events are sent by hand, as the browser would. */
const toggle = (panel: HTMLElement, type: "beforetoggle" | "toggle", newState: string) =>
	panel.dispatchEvent(Object.assign(new Event(type), { newState }))

let panel: HTMLElement
let button: HTMLElement
let outside: HTMLElement
let hide: ReturnType<typeof vi.fn>

function mount(width: number) {
	document.body.innerHTML = `
		<nav class="tabbar"><ul><li><button type="button" data-menu-button>Menu</button></li></ul>
			<div data-menu-panel popover="auto"><ul><li><a href="/en/news/">News</a></li>
			<li><a href="/en/settings/">Settings</a></li></ul></div></nav>
		<a href="#x" id="outside">Outside</a>`
	panel = document.querySelector("[data-menu-panel]") as HTMLElement
	button = document.querySelector("[data-menu-button]") as HTMLElement
	outside = document.getElementById("outside") as HTMLElement
	hide = vi.fn()
	panel.hidePopover = hide
	Object.defineProperty(window, "innerWidth", { configurable: true, value: width })
	Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 })
	Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value: 0 })
	const nav = document.querySelector("nav") as HTMLElement
	nav.getBoundingClientRect = () => ({ top: 700, bottom: 760, left: 0, right: width }) as DOMRect
	button.getBoundingClientRect = () => ({ top: 110, bottom: 154, left: 400, right: 480 }) as DOMRect
	wireMenuPanel(panel, button, window)
}

const open = () => {
	toggle(panel, "beforetoggle", "open")
	toggle(panel, "toggle", "open")
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
	toggle(panel, "toggle", "closed")
	vi.useRealTimers()
})

describe("Menu panel closes (guides-nav spec §2.2)", () => {
	it("when focus leaves the panel for a control outside it", () => {
		mount(400)
		open()
		panel.querySelector("a")?.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }))
		vi.runAllTimers()
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("stays open while focus moves between its rows or back to the Menu button", () => {
		mount(400)
		open()
		const [first, second] = panel.querySelectorAll("a")
		first.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: second }))
		second.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: button }))
		vi.runAllTimers()
		expect(hide).not.toHaveBeenCalled()
	})

	it("when focus leaves the Menu button for a control outside the panel", () => {
		mount(400)
		open()
		button.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outside }))
		vi.runAllTimers()
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("on a scroll past the slack, not within it", () => {
		mount(400)
		open()
		window.scrollY = SCROLL_SLACK
		window.dispatchEvent(new Event("scroll"))
		expect(hide).not.toHaveBeenCalled()
		window.scrollY = SCROLL_SLACK + 1
		window.dispatchEvent(new Event("scroll"))
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("on any width change: a turned phone moves the bar, and from 768 px the Menu goes (P8)", () => {
		mount(400)
		open()
		Object.defineProperty(window, "innerWidth", { configurable: true, value: 740 })
		window.dispatchEvent(new Event("resize"))
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("not on a resize that keeps the width (a phone's toolbar showing or hiding)", () => {
		mount(400)
		open()
		Object.defineProperty(window, "innerHeight", { configurable: true, value: 700 })
		window.dispatchEvent(new Event("resize"))
		expect(hide).not.toHaveBeenCalled()
	})

	it("on pagehide, so Back never returns to an open panel", () => {
		mount(400)
		open()
		window.dispatchEvent(new Event("pagehide"))
		expect(hide).toHaveBeenCalledTimes(1)
	})

	it("stops listening once it is closed", () => {
		mount(400)
		open()
		toggle(panel, "toggle", "closed")
		window.scrollY = 500
		window.dispatchEvent(new Event("scroll"))
		window.dispatchEvent(new Event("pagehide"))
		expect(hide).not.toHaveBeenCalled()
	})
})

describe("Menu panel placement (spec §2.2, plan P4)", () => {
	it("sits on the bar's top edge on phones", () => {
		mount(400)
		open()
		expect(panel.style.bottom).toBe("100px")
		expect(panel.style.maxHeight).toBe("692px")
		expect(panel.style.top).toBe("")
	})

	it("does nothing on a close", () => {
		mount(400)
		toggle(panel, "beforetoggle", "closed")
		expect(panel.style.top).toBe("")
	})
})
```

(The phone numbers: the bar's top at 700 in an 800 px viewport gives `bottom` 100 px, and `maxHeight` 700 minus the 8 px edge, 692 px.)

- [ ] **Step 3: Run to verify it fails**

Run: `npx vitest run src/scripts/menu-panel.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 4: Write `src/scripts/menu-panel.ts`**

```ts
// The Menu panel's placement and the closes `popover="auto"` lacks (guides-nav spec §2.2). The
// browser already opens and closes it on the Menu button, Esc, a tap outside and Android Back. A
// picked row navigates away, and pagehide closes it. This adds: focus leaving the panel and its
// button (WCAG 2.4.11), a scroll past the slack, any width change, and pagehide (the
// back/forward cache). The panel only exists below 768 px; from there the Menu pages are tabs in
// the row. Without this script the panel still opens and every link works.
import { PANEL_EDGE, SCROLL_SLACK } from "../model/panel"

/** The slice of `window` the panel reads. `window` satisfies it. */
export type MenuPanelWindow = Pick<
	Window,
	"innerWidth" | "innerHeight" | "scrollY" | "addEventListener" | "removeEventListener" | "setTimeout"
>

type Toggle = Event & { newState?: string }

export function wireMenuPanel(panel: HTMLElement, button: HTMLElement, win: MenuPanelWindow): void {
	const nav = button.closest("nav")
	let unwatch = () => {}

	// Set before the panel shows, so it never paints in the CSS fallback spot first. The real bar,
	// not --tabbar-h, so the bottom edge sits on it and the top row stays reachable however tall
	// the bar is (plan P4).
	const place = (event: Toggle) => {
		if (event.newState !== "open" || !nav) return
		const bar = nav.getBoundingClientRect()
		panel.style.maxHeight = `${bar.top - PANEL_EDGE}px`
		panel.style.bottom = `${win.innerHeight - bar.top}px`
	}

	const watch = (event: Toggle) => {
		unwatch()
		if (event.newState !== "open") return
		const startY = win.scrollY
		const startWidth = win.innerWidth
		const close = () => panel.hidePopover?.()
		const onScroll = () => {
			if (Math.abs(win.scrollY - startY) > SCROLL_SLACK) close()
		}
		// Width only (P8): a turned phone moves the bar, and from 768 px the Menu item is gone. A
		// phone's toolbar showing or hiding changes the height alone and keeps the panel open.
		const onResize = () => {
			if (win.innerWidth !== startWidth) close()
		}
		// Only when focus lands on a control outside the panel and its button. Deferred, so focus
		// has landed and hiding never pulls it back to the button.
		const onFocusOut = (out: FocusEvent) => {
			const next = out.relatedTarget as Node | null
			if (next && !panel.contains(next) && next !== button) win.setTimeout(close, 0)
		}
		win.addEventListener("scroll", onScroll, { passive: true })
		win.addEventListener("resize", onResize)
		win.addEventListener("pagehide", close)
		panel.addEventListener("focusout", onFocusOut)
		button.addEventListener("focusout", onFocusOut)
		unwatch = () => {
			win.removeEventListener("scroll", onScroll)
			win.removeEventListener("resize", onResize)
			win.removeEventListener("pagehide", close)
			panel.removeEventListener("focusout", onFocusOut)
			button.removeEventListener("focusout", onFocusOut)
			unwatch = () => {}
		}
	}

	panel.addEventListener("beforetoggle", place)
	panel.addEventListener("toggle", watch)
}
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run src/scripts/menu-panel.test.ts src/islands/tracker/usePanel.test.tsx`
Expected: PASS.

- [ ] **Step 6: Wire it from Base (P3)**

In `src/layouts/Base.astro`'s `<script>` (near line 162), add with the other imports:

```ts
			import { wireMenuPanel } from "../scripts/menu-panel"
```

and at the end of that script:

```ts
			const menuPanel = document.querySelector<HTMLElement>("[data-menu-panel]")
			const menuButton = document.querySelector<HTMLElement>("[data-menu-button]")
			if (menuPanel && menuButton) wireMenuPanel(menuPanel, menuButton, window)
```

- [ ] **Step 7: Check the chunks and the build**

Before Step 1, on the Task 3 commit, run `npm run build` and record `grep -o '<script[^>]*src=\|modulepreload' dist/en/tracker/index.html | sort | uniq -c`. Now:

Run: `npx vitest run integrations && npm run build 2>&1 | tail -5` and the same `grep` again.
Expected: PASS, the build passes the seo check, and the tracker's `<script src>` and `modulepreload` counts are unchanged (no repo test counts requests). A new count means the module landed in its own chunk: check the `site` group entries from Step 1. Put both counts in the task report.

- [ ] **Step 8: Commit**

```bash
git add src/model/panel.ts src/islands/tracker/usePanel.ts src/scripts/menu-panel.ts src/scripts/menu-panel.test.ts src/layouts/Base.astro integrations/chunk-groups.mjs
git commit -m "Close the Menu panel when focus leaves, on scroll, on a width change and on pagehide, and set it on the bar"
```

---

### Task 5: Guides hub

**Files:**
- Modify: `src/model/guides.ts` (add `GuideCard`, `guideCards`)
- Create: `src/model/guides.test.ts` cases (append if the file exists; create it if not)
- Create: `src/pages/[locale]/guides/index.astro`
- Create: `src/test/guides-hub-page.test.ts`
- Modify: `src/model/seo.ts:25-37`, `src/model/seo.test.ts:25-40`
- Modify: `src/i18n/copy.test.ts:16-23`
- Modify: `src/locales/en.json`, `src/locales/nb.json`

**Interfaces:**
- Consumes: `guideSlugs`, `resolveGuide` (existing), `dottedDate` (`src/model/days.ts`).
- Produces: `guideCards(entries, locale, fallback?): GuideCard[]` with `GuideCard = { slug, title, summary, updated: Date, fellBack: boolean }`.

- [ ] **Step 1: Write the failing model tests**

Append to `src/model/guides.test.ts` (check `ls src/model/guides.test.ts` first; if it exists, add only the `describe` block and merge the imports):

```ts
import { describe, expect, it } from "vitest"
import { guideCards } from "./guides"

const entry = (id: string, title: string, updated: string) => ({
	id,
	data: { title, summary: `${title}.`, updated: new Date(updated) },
})

describe("guideCards (guides-nav spec §3)", () => {
	const entries = [
		entry("en/b-guide", "B", "2026-11-27"),
		entry("en/a-guide", "A", "2026-11-27"),
		entry("en/newest", "Newest", "2026-12-01"),
		entry("nb/b-guide", "B nb", "2026-11-27"),
		entry("nb/a-guide", "A nb", "2026-11-27"),
	]

	it("puts the newest first, then sorts by slug, the same in both languages", () => {
		expect(guideCards(entries, "en").map((c) => c.slug)).toEqual(["newest", "a-guide", "b-guide"])
		expect(guideCards(entries, "nb").map((c) => c.slug)).toEqual(["newest", "a-guide", "b-guide"])
	})

	it("falls back to English on nb, flagged, with the English date", () => {
		const newest = guideCards(entries, "nb")[0]
		expect(newest).toMatchObject({ title: "Newest", fellBack: true })
		expect(newest.updated.toISOString().slice(0, 10)).toBe("2026-12-01")
		expect(guideCards(entries, "nb")[1]).toMatchObject({ title: "A nb", fellBack: false })
	})

	it("fails loudly on a slug with no English copy to fall back to", () => {
		expect(() => guideCards([entry("nb/only-nb", "X", "2026-12-01")], "en")).toThrow("only-nb")
	})
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/model/guides.test.ts`
Expected: FAIL, `guideCards` not exported.

- [ ] **Step 3: Add `guideCards` to `src/model/guides.ts`**

```ts
export interface GuideCard {
	slug: string
	title: string
	summary: string
	updated: Date
	/** The reader's language has no copy, so the card shows the English one. */
	fellBack: boolean
}

/** One card per guide for the Guides hub (guides-nav spec §3): the reader's language or the
 *  fallback's, newest `updated` first, then by slug so two guides from one day keep their order. */
export function guideCards<
	T extends { id: string; data: { title: string; summary: string; updated: Date } },
>(entries: T[], locale: string, fallback = "en"): GuideCard[] {
	return guideSlugs(entries)
		.map((slug) => {
			const resolved = resolveGuide(entries, locale, slug, fallback)
			if (!resolved) throw new Error(`No guide for slug: ${slug}`)
			const { title, summary, updated } = resolved.entry.data
			return { slug, title, summary, updated, fellBack: resolved.fellBack }
		})
		.sort(
			(a, b) =>
				b.updated.getTime() - a.updated.getTime() || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)
		)
}
```

- [ ] **Step 4: Run the model tests**

Run: `npx vitest run src/model/guides.test.ts`
Expected: PASS.

- [ ] **Step 5: Copy keys**

`en.json`, beside the other `guides.*` keys:

```json
	"guides.description": "Short GTA 6 guides for new and returning players, from what to know before you start to your first hour, each with its sources.",
	"guides.englishTag": "In English",
	"guides.cheatsLink": "Looking for cheats? They have their own page.",
```

`nb.json`:

```json
	"guides.description": "Korte GTA 6-guider for nye og gamle spillere, fra det du bør vite før du begynner til den første timen, hver med kildene sine.",
	"guides.englishTag": "På engelsk",
	"guides.cheatsLink": "Ser du etter juksekoder? De har sin egen side.",
```

Beside `seo.titles.news` in each file:

```json
	"seo.titles.guides": "GTA 6 guides: before you start and your first hour · Rookdex",
```

```json
	"seo.titles.guides": "GTA 6-guider: før du begynner og den første timen · Rookdex",
```

Count both descriptions: `node -e "for (const f of ['en','nb']) console.log(f, [...require('./src/locales/'+f+'.json')['guides.description']].length)"`. Expected: 120 to 160 each; reword if not.

Add `"guides.description",` to `descriptionKeys` in `src/i18n/copy.test.ts`.

- [ ] **Step 6: Sitemap**

`src/model/seo.ts` `indexablePaths`: add `"guides",` after `"privacy",` (before the guide slugs). In `src/model/seo.test.ts`, the expected list gains `"guides",` in the same place, and rename the test to `"lists home, the tracker pages, the Dex, news, privacy, the Guides hub, then each guide once"`.

- [ ] **Step 7: Write the failing page test**

`src/test/guides-hub-page.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest"
import GuidesHub from "../pages/[locale]/guides/index.astro"
import { axeViolations } from "./axe"
import { renderDoc } from "./render"

vi.mock("astro:content", () => {
	const guide = (id: string, title: string, updated: string) => ({
		id,
		data: { title, summary: `${title} summary.`, updated: new Date(updated), sources: [] },
	})
	return {
		getCollection: async () => [
			guide("en/first-hour", "Your first hour", "2026-11-27"),
			guide("en/before-you-start", "Before you start", "2026-11-27"),
			guide("nb/before-you-start", "Før du begynner", "2026-11-27"),
		],
	}
})

const page = (locale: "en" | "nb") => renderDoc(GuidesHub, { params: { locale } })
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()

describe("Guides hub (guides-nav spec §3)", () => {
	it("lights the Guides tab as the page itself", async () => {
		const doc = await page("en")
		const lit = doc.querySelector('nav[aria-label="Main"] [aria-current]')
		expect(text(lit)).toBe("Guides")
		expect(lit?.getAttribute("aria-current")).toBe("page")
	})

	it.each([
		["en", ["Before you start", "Your first hour"]],
		["nb", ["Før du begynner", "Your first hour"]],
	] as const)("orders the cards by date, then slug, in %s", async (locale, titles) => {
		const doc = await page(locale)
		expect([...doc.querySelectorAll(".guide-card h2")].map((h) => text(h))).toEqual(titles)
	})

	it("makes the title the one link on each card, to the guide", async () => {
		const doc = await page("en")
		const card = doc.querySelector(".guide-card")
		expect(card?.querySelectorAll("a")).toHaveLength(1)
		expect(card?.querySelector("h2 a")?.getAttribute("href")).toBe("/en/guides/before-you-start/")
	})

	it("dates every card dd.mm.yyyy", async () => {
		const doc = await page("nb")
		for (const meta of doc.querySelectorAll(".guide-meta")) {
			expect(text(meta)).toMatch(/\d{2}\.\d{2}\.\d{4}/)
		}
	})

	it("marks the English fallback on nb with lang and the tag", async () => {
		const doc = await page("nb")
		const card = [...doc.querySelectorAll(".guide-card")].find((c) => text(c)?.includes("Your first hour"))
		expect(card?.querySelector("h2")?.getAttribute("lang")).toBe("en")
		expect(card?.querySelector(".guide-summary")?.getAttribute("lang")).toBe("en")
		expect(text(card?.querySelector(".tag"))).toBe("På engelsk")
		const own = doc.querySelector(".guide-card")
		expect(own?.querySelector("h2")?.hasAttribute("lang")).toBe(false)
		expect(own?.querySelector(".tag")).toBeNull()
	})

	it.each([
		["en", "/en/cheats/"],
		["nb", "/nb/cheats/"],
	] as const)("links the Cheats page under the cards in %s", async (locale, href) => {
		const doc = await page(locale)
		expect(doc.querySelector(`main a[href="${href}"]`)).not.toBeNull()
	})

	it.each(["en", "nb"] as const)("has no axe violations in %s", async (locale) => {
		const doc = await page(locale)
		expect(await axeViolations(`<!doctype html>${doc.documentElement.outerHTML}`)).toEqual([])
	})
})
```

- [ ] **Step 8: Run to verify it fails**

Run: `npx vitest run src/test/guides-hub-page.test.ts`
Expected: FAIL, page not found.

- [ ] **Step 9: Write `src/pages/[locale]/guides/index.astro`**

```astro
---
import { getRelativeLocaleUrl } from "astro:i18n"
import { getCollection } from "astro:content"
import { isLocale, type Locale, locales, translator } from "../../../i18n"
import Base from "../../../layouts/Base.astro"
import { dottedDate } from "../../../model/days"
import { guideCards } from "../../../model/guides"

export function getStaticPaths() {
	return locales.map((locale) => ({ params: { locale } }))
}

// The Guides hub (guides-nav spec §3): one card per guide, newest first. The title is the card's
// link, stretched over the card. Cheats get a link line under the cards, not a card: they are not
// a guide, and without popover this is the way to their page.
const { locale } = Astro.params
if (!isLocale(locale)) throw new Error(`Unknown locale: ${locale}`)
const { t } = translator(locale as Locale)
const cards = guideCards(await getCollection("guides"), locale)
---

<Base locale={locale} title={t("seo.titles.guides")} description={t("guides.description")} path="guides">
	<h1>{t("guides.heading")}</h1>
	<ul class="guide-cards">
		{
			cards.map((card) => (
				<li class="guide-card">
					<h2 lang={card.fellBack ? "en" : undefined}>
						<a href={getRelativeLocaleUrl(locale as Locale, `guides/${card.slug}`)}>{card.title}</a>
					</h2>
					<p class="guide-summary" lang={card.fellBack ? "en" : undefined}>
						{card.summary}
					</p>
					<p class="guide-meta">
						{t("guides.updated", { date: dottedDate(card.updated) })}
						{card.fellBack && <span class="tag">{t("guides.englishTag")}</span>}
					</p>
				</li>
			))
		}
	</ul>
	<p>
		<a class="go-link" href={getRelativeLocaleUrl(locale as Locale, "cheats")}>{t("guides.cheatsLink")}</a>
	</p>
</Base>

<style>
	/* One column on phones; each 20rem of width adds one, so wide screens get more cards across,
	   never wider ones. */
	.guide-cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
		gap: 12px;
		margin: var(--space-3) 0 var(--space-4);
		padding: 0;
		list-style: none;
	}

	.guide-card {
		position: relative;
		display: grid;
		gap: var(--space-1);
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--bg-raised);
	}

	.guide-card h2 {
		margin: 0;
		font-size: 1.125rem;
		font-weight: 700;
	}

	.guide-card h2 a {
		color: var(--text);
		text-decoration: none;
	}

	/* The whole card is the title's link target. */
	.guide-card h2 a::after {
		content: "";
		position: absolute;
		inset: 0;
		border-radius: var(--radius);
	}

	.guide-card:has(a:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.guide-summary {
		margin: 0;
		color: var(--text);
	}

	.guide-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		margin: 0;
		color: var(--text-muted);
		font-size: 0.875rem;
	}

	.tag {
		padding: 0 var(--space-2);
		border: 1px solid var(--border);
		border-radius: 999px;
		font-size: 0.75rem;
	}

	@media (hover: hover) {
		.guide-card:hover {
			background: var(--bg-hover);
		}
	}
</style>
```

- [ ] **Step 10: Run the tests**

Run: `npx vitest run src/test/guides-hub-page.test.ts src/model src/i18n src/components/TabBar.test.ts`
Expected: PASS.

- [ ] **Step 11: Commit**

```bash
git add src/model/guides.ts src/model/guides.test.ts "src/pages/[locale]/guides/index.astro" src/test/guides-hub-page.test.ts src/model/seo.ts src/model/seo.test.ts src/i18n/copy.test.ts src/locales/en.json src/locales/nb.json
git commit -m "Add the Guides hub: one card per guide, newest first, with a link line to Cheats"
```

---

### Task 6: Cheats model and schema

**Files:**
- Create: `src/model/cheats.ts`
- Create: `src/model/cheats.test.ts`
- Modify: `src/content.config.ts`

**Interfaces:**
- Produces:
  - `CHEAT_GROUPS = ["player", "combat", "spawn-vehicle", "environment", "screen-filters"] as const`, `CheatGroupId`
  - `DIRECTIONS = ["up", "right", "down", "left"] as const`, `Direction`
  - `cheatGroupSchema`, `cheatSchema`, `cheatFileSchema` (Zod)
  - types `CheatGroup`, `Cheat`, `CheatInput`, `CheatSourceInput = { url: string; title: string }`
  - `isConfirmed(sources: { url: string }[]): boolean`
  - `CHEAT_GROUP_TERMS: Record<CheatGroupId, readonly string[]>`
  - `cheatSearchText(cheat: Cheat, group: CheatGroup): string` (normalized)
  - `cheatSections(groups: CheatGroup[], cheats: Cheat[]): { group: CheatGroup; cheats: Cheat[] }[]` (group order as given, cheats by name, throws on an unknown group or an empty group)

- [ ] **Step 1: Write the failing tests**

`src/model/cheats.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { normalize } from "./normalize"
import {
	type Cheat,
	type CheatGroup,
	cheatGroupSchema,
	cheatSchema,
	cheatSearchText,
	cheatSections,
	isConfirmed,
} from "./cheats"

const src = (url: string) => ({ url, title: "A page" })
const group: CheatGroup = cheatGroupSchema.parse({
	id: "screen-filters",
	name: { en: "Screen Filters", nb: "Skjermfiltre" },
	sources: [src("https://www.ign.com/wikis/gta-6/Cheats")],
})
const base = {
	id: "noir",
	group: "screen-filters",
	name: "Noir",
	effect: { en: "Turns the screen black and white.", nb: "Gjør skjermen svart-hvit." },
}

describe("cheat schema (guides-nav spec §4.3)", () => {
	it("takes a cheat with effect only", () => {
		expect(cheatSchema.parse(base).name).toBe("Noir")
	})

	it("takes an input with hold buttons, a dial and its sources", () => {
		const cheat = cheatSchema.parse({
			...base,
			input: {
				hold: { ps: ["L1", "R1"], xbox: ["LB", "RB"] },
				dial: ["up", "right", "down", "left"],
				sources: [src("https://allthings.how/gta-6-cheats/")],
			},
		})
		expect(cheat.input?.dial).toEqual(["up", "right", "down", "left"])
	})

	it("rejects an unknown dial direction", () => {
		const input = { dial: ["up", "sideways"], sources: [src("https://allthings.how/a")] }
		expect(() => cheatSchema.parse({ ...base, input })).toThrow()
	})

	it("needs the effect in both languages", () => {
		expect(() => cheatSchema.parse({ ...base, effect: { en: "Only English." } })).toThrow()
	})

	it("rejects a plain http source", () => {
		const unlock = { en: "Finish 50 meditations.", nb: "Fullfør 50 meditasjoner.", sources: [src("http://allthings.how/a")] }
		expect(() => cheatSchema.parse({ ...base, unlock })).toThrow()
	})

	it("rejects two pages from one outlet in one list", () => {
		const unlock = {
			en: "Finish 50 meditations.",
			nb: "Fullfør 50 meditasjoner.",
			sources: [src("https://allthings.how/a"), src("https://www.allthings.how/b")],
		}
		expect(() => cheatSchema.parse({ ...base, unlock })).toThrow("allthings.how")
	})

	it("has no confirmed flag to set by hand", () => {
		expect(() => cheatSchema.parse({ ...base, confirmed: true })).toThrow()
	})
})

describe("isConfirmed (spec §4.3)", () => {
	it("needs two distinct outlets", () => {
		expect(isConfirmed([src("https://allthings.how/a")])).toBe(false)
		expect(isConfirmed([src("https://allthings.how/a"), src("https://www.ign.com/b")])).toBe(true)
	})
})

describe("cheatSearchText and cheatSections (spec §4.1)", () => {
	const money: Cheat = cheatSchema.parse({
		...base,
		id: "money-250000",
		group: "player",
		name: "$250,000",
		aliases: { en: ["money", "cash", "250000"], nb: ["penger", "kontanter"] },
	})
	const player: CheatGroup = cheatGroupSchema.parse({
		id: "player",
		name: { en: "Player", nb: "Spiller" },
		sources: [src("https://www.ign.com/wikis/gta-6/Cheats")],
	})

	it("holds the name, both languages' aliases and group words, normalized", () => {
		const text = cheatSearchText(money, player)
		for (const word of ["money", "penger", "250000", "spiller", "player"]) {
			expect(text).toContain(normalize(word))
		}
		expect(cheatSearchText(cheatSchema.parse(base), group)).toContain("filter")
	})

	it("keeps the group order and sorts each group's cheats by name", () => {
		const b = cheatSchema.parse({ ...base, id: "b", name: "Blur" })
		const a = cheatSchema.parse({ ...base, id: "a", name: "Aged" })
		const sections = cheatSections([player, group], [b, money, a])
		expect(sections.map((s) => s.group.id)).toEqual(["player", "screen-filters"])
		expect(sections[1].cheats.map((c) => c.name)).toEqual(["Aged", "Blur"])
	})

	it("fails on a cheat whose group is missing, and on an empty group", () => {
		expect(() => cheatSections([group], [money])).toThrow("player")
		expect(() => cheatSections([player, group], [money])).toThrow("screen-filters")
	})
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/model/cheats.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Write `src/model/cheats.ts`**

```ts
// The Cheats page's data (guides-nav spec §4.3), read from src/data/cheats.json through two file()
// collections. Not tracker items: nothing here is tickable or counts toward 100 %. A field is
// confirmed when its own sources span two outlets; no flag in the file says so.
import { z } from "astro/zod"
import { normalize } from "./normalize"
import { duplicateOutlet, outletOf } from "./outlet"
import { slugSchema, sourceInputSchema, TEXT, text } from "./schema"

export const CHEAT_GROUPS = ["player", "combat", "spawn-vehicle", "environment", "screen-filters"] as const
export type CheatGroupId = (typeof CHEAT_GROUPS)[number]
export const DIRECTIONS = ["up", "right", "down", "left"] as const
export type Direction = (typeof DIRECTIONS)[number]

/** https only (sourceInputSchema), one page per outlet, as guides cite (spec §4.3). */
const sourcesSchema = z
	.array(sourceInputSchema)
	.min(1)
	.superRefine((sources, ctx) => {
		const outlet = duplicateOutlet(sources.map((source) => source.url))
		if (outlet) ctx.addIssue({ code: "custom", message: `two sources from ${outlet}; cite one page per outlet` })
	})

const localized = (max: number) => z.strictObject({ en: text(max), nb: text(max) })
const button = text(4)

export const cheatGroupSchema = z.strictObject({
	id: z.enum(CHEAT_GROUPS),
	name: localized(TEXT.name),
	sources: sourcesSchema,
})

export const cheatSchema = z.strictObject({
	id: slugSchema,
	group: z.enum(CHEAT_GROUPS),
	/** As the game names it, in English on every page. */
	name: text(TEXT.name),
	/** Extra search words, such as the money cheat's plain number. */
	aliases: z.strictObject({ en: z.array(text(40)), nb: z.array(text(40)) }).optional(),
	effect: localized(200),
	input: z
		.strictObject({
			hold: z.strictObject({ ps: z.array(button).min(1), xbox: z.array(button).min(1) }).optional(),
			dial: z.array(z.enum(DIRECTIONS)).min(1),
			sources: sourcesSchema,
		})
		.optional(),
	unlock: z.strictObject({ en: text(160), nb: text(160), sources: sourcesSchema }).optional(),
})

export const cheatFileSchema = z.strictObject({
	groups: z.array(cheatGroupSchema),
	cheats: z.array(cheatSchema),
})

export type CheatGroup = z.infer<typeof cheatGroupSchema>
export type Cheat = z.infer<typeof cheatSchema>
export type CheatInput = NonNullable<Cheat["input"]>

/** Two or more distinct outlets back the field (spec §4.4). */
export function isConfirmed(sources: { url: string }[]): boolean {
	return new Set(sources.map((source) => outletOf(source.url))).size >= 2
}

/** Each group's search words in both languages, from #222's searchTerms.ts. */
export const CHEAT_GROUP_TERMS: Record<CheatGroupId, readonly string[]> = {
	player: ["player", "spiller"],
	combat: ["combat", "kamp"],
	"spawn-vehicle": ["spawn vehicle", "spawn", "skaff kjøretøy", "kjøretøy", "vehicle"],
	environment: ["environment", "weather", "time of day", "miljø", "vær"],
	"screen-filters": [
		"screen filters",
		"screen filter",
		"filter",
		"filters",
		"skjermfiltre",
		"skjermfilter",
		"filtre",
	],
}

/** What the Cheats search matches: name, aliases and group words, both languages, normalized. */
export function cheatSearchText(cheat: Cheat, group: CheatGroup): string {
	return normalize(
		[
			cheat.name,
			...(cheat.aliases?.en ?? []),
			...(cheat.aliases?.nb ?? []),
			group.name.en,
			group.name.nb,
			...CHEAT_GROUP_TERMS[group.id],
		].join(" ")
	)
}

/** The groups in file order, each with its cheats sorted by name. Fails on a cheat in an unknown
 *  group and on a group with no cheats, so a typo can't hide a cheat or leave an empty section. */
export function cheatSections(groups: CheatGroup[], cheats: Cheat[]): { group: CheatGroup; cheats: Cheat[] }[] {
	const known = new Set(groups.map((group) => group.id))
	for (const cheat of cheats) {
		if (!known.has(cheat.group)) throw new Error(`Cheat ${cheat.id} is in unknown group ${cheat.group}`)
	}
	return groups.map((group) => {
		const own = cheats
			.filter((cheat) => cheat.group === group.id)
			.sort((a, b) => a.name.localeCompare(b.name, "en"))
		if (own.length === 0) throw new Error(`Cheat group ${group.id} has no cheats`)
		return { group, cheats: own }
	})
}
```

If `TEXT.name` does not exist in `src/model/limits.ts`, use the cap the seed uses for item names (`grep -n "name" src/model/limits.ts`).

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/model/cheats.test.ts`
Expected: PASS.

- [ ] **Step 5: Register the collections**

`src/content.config.ts`:

```ts
import { defineCollection } from "astro:content"
import { file, glob } from "astro/loaders"
import { cheatGroupSchema, cheatSchema } from "./model/cheats"
import { guideSchema } from "./model/guides"

// Entry ids follow the file path: "en/before-you-start", "nb/before-you-start".
const guides = defineCollection({
	loader: glob({ base: "./src/content/guides", pattern: "**/*.md" }),
	schema: guideSchema,
})

// One file, two collections (guides-nav spec §4.3): the groups with their shared sources, and the
// cheats. Ids come from each entry's `id`.
const cheatGroups = defineCollection({
	loader: file("src/data/cheats.json", { parser: (text) => JSON.parse(text).groups }),
	schema: cheatGroupSchema,
})
const cheats = defineCollection({
	loader: file("src/data/cheats.json", { parser: (text) => JSON.parse(text).cheats }),
	schema: cheatSchema,
})

export const collections = { guides, cheatGroups, cheats }
```

The data file arrives in Task 7; `astro check` and the build run there.

- [ ] **Step 6: Commit**

```bash
git add src/model/cheats.ts src/model/cheats.test.ts src/content.config.ts
git commit -m "Add the cheats schema: groups, effect, input and unlock, with confirmed worked out from the sources"
```

---

### Task 7: Cheats data from #222

**Files:**
- Create: `src/data/cheats.json`
- Create: `src/data/cheats.test.ts`

**Interfaces:**
- Consumes: `cheatFileSchema`, `cheatSections` (Task 6).
- Produces: the data file the page reads. Effect text in both languages; no `input` or `unlock` yet (Task 10 adds them).

- [ ] **Step 1: Write the failing data test**

`src/data/cheats.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { cheatFileSchema, cheatSections } from "../model/cheats"
import { allowlist } from "../model/seed"
import { resolveTier } from "../model/tiers"
import raw from "./cheats.json"

const data = cheatFileSchema.parse(raw)

describe("cheats.json (guides-nav spec §4.3, §6.1)", () => {
	it("holds 61 cheats in the five groups, 10, 11, 21, 3 and 16", () => {
		expect(data.cheats).toHaveLength(61)
		const sections = cheatSections(data.groups, data.cheats)
		expect(sections.map((s) => [s.group.id, s.cheats.length])).toEqual([
			["player", 10],
			["combat", 11],
			["spawn-vehicle", 21],
			["environment", 3],
			["screen-filters", 16],
		])
	})

	it("gives every cheat a unique id", () => {
		const ids = data.cheats.map((cheat) => cheat.id)
		expect(new Set(ids).size).toBe(ids.length)
	})

	it("cites only allowlisted outlets", () => {
		const urls = [
			...data.groups.flatMap((g) => g.sources),
			...data.cheats.flatMap((c) => [...(c.input?.sources ?? []), ...(c.unlock?.sources ?? [])]),
		].map((s) => s.url)
		for (const url of urls) expect(["official", "press"], url).toContain(resolveTier(url, allowlist))
	})

	it("keeps the spawn-only vehicles on their cheat cards (spec §4.2)", () => {
		const names = data.cheats.filter((c) => c.group === "spawn-vehicle").map((c) => c.name)
		expect(names).toEqual(expect.arrayContaining(["Airboat 09", "Inflatable Flamingo"]))
	})
})
```

(If #222 spells either vehicle differently, use #222's spelling here and in the data.)

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/data/cheats.test.ts`
Expected: FAIL, `./cheats.json` not found.

- [ ] **Step 3: Generate the file from #222 with a scratch script**

Write `.superpowers/scratch/cheats-from-222.mjs` (git-ignored; delete it after this task and say so in the report):

```js
// One-off: turns #222's five seed files into src/data/cheats.json. Run from the worktree root.
import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"

const groups = [
	["player", { en: "Player", nb: "Spiller" }],
	["combat", { en: "Combat", nb: "Kamp" }],
	["spawn-vehicle", { en: "Spawn Vehicle", nb: "Skaff kjøretøy" }],
	["environment", { en: "Environment", nb: "Miljø" }],
	["screen-filters", { en: "Screen Filters", nb: "Skjermfiltre" }],
]
const read = (id) =>
	JSON.parse(
		execFileSync("git", ["show", `origin/content/cheats:src/seed/categories/cheats/${id}.json`], {
			encoding: "utf8",
		})
	)
// SLUG needs a leading letter (src/model/limits.ts), so two ids are renamed (plan P6).
const RENAME = { "250000": "money-250000", "65-vapid-dominator": "vapid-dominator-65" } // gitleaks:allow (cheat ids, not a key)
const out = { groups: [], cheats: [] }
let missing = 0
for (const [id, name] of groups) {
	const file = read(id)
	out.groups.push({ id, name, sources: file.sources.map(({ url, title }) => ({ url, title })) })
	for (const item of file.items) {
		if (!item.description) missing++
		out.cheats.push({
			id: RENAME[item.id.replace(/^cheats\//, "")] ?? item.id.replace(/^cheats\//, ""),
			group: id,
			name: item.name,
			effect: { en: item.description ?? "", nb: "" },
		})
	}
}
writeFileSync("src/data/cheats.json", `${JSON.stringify(out, null, "\t")}\n`)
console.log(`groups ${out.groups.length}, cheats ${out.cheats.length}, empty descriptions ${missing}`)
```

Run: `git fetch origin content/cheats && node .superpowers/scratch/cheats-from-222.mjs`
Expected: `groups 5, cheats 61, empty descriptions 0`. Any other count: stop and compare with #222 before going on.

- [ ] **Step 4: Fill in the Norwegian effects and the aliases by hand**

For each of the 61 cheats, write `effect.nb` in Norwegian: the same fact as `effect.en`, in plain words, «du» for the player, never «innbygger». Game names stay English inside the sentence. Example:

```json
{
	"id": "money-250000",
	"group": "player",
	"name": "$250,000",
	"aliases": { "en": ["money", "cash", "250000", "250k"], "nb": ["penger", "kontanter"] },
	"effect": {
		"en": "Adds $250,000 to your money right away.",
		"nb": "Gir deg 250 000 dollar med en gang."
	}
}
```

The money cheat is the only one with aliases from #222 (`BY_TYPE` in its `searchTerms.ts`). Run `git show origin/content/cheats:src/model/searchTerms.ts | grep -n "cheats/"` to confirm no other cheat had its own words.

Then, per spec §4.4, read each `effect.en` against the group's cited pages: a sentence that matches a source word for word gets rewritten. Note in the task report how many you rewrote.

- [ ] **Step 5: Run the tests and the type check**

Run: `npx vitest run src/data/cheats.test.ts src/model/cheats.test.ts && npx astro sync && npx astro check 2>&1 | tail -3`
Expected: PASS, `0 errors`.

- [ ] **Step 6: Delete the scratch script and commit**

```bash
rm .superpowers/scratch/cheats-from-222.mjs
git add src/data/cheats.json src/data/cheats.test.ts
git commit -m "Move the 61 cheats from #222 into their own data file, with Norwegian effects and the money aliases"
```

---

### Task 8: Cheats page, cards and search

**Files:**
- Create: `src/components/cheats/CheatInput.astro`
- Create: `src/components/cheats/CheatCard.astro`
- Create: `src/components/cheats/CheatCard.test.ts`
- Create: `src/pages/[locale]/cheats.astro`
- Create: `src/test/cheats-page.test.ts`
- Modify: `src/pages/[locale]/dex/index.astro` (`<style>`: move the search block rules out)
- Modify: `src/styles/global.css` (receive them)
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Modify: `src/i18n/copy.test.ts`, `src/model/seo.ts`, `src/model/seo.test.ts`
- Modify: `src/components/TabBar.test.ts` (a page exists behind every Menu row)

**Interfaces:**
- Consumes: Task 6 model, Task 7 data, `wireDexSearch(root, win)` from `src/scripts/dex-search.ts` unchanged (its markup contract: `[data-dex-search]` root with copy in `data-*`, `[data-dex-input]`, `[data-dex-clear]`, `[data-dex-count]`, `[data-dex-status]`, `[data-dex-tiles]`, `[data-dex-results]` with `li[data-search]` rows, `[data-dex-empty]`, `[data-dex-empty-text]`).
- Produces: `CheatCard` props `{ cheat: Cheat; locale: Locale; heading: boolean }`; `CheatInput` props `{ input: CheatInput; locale: Locale }`.

- [ ] **Step 1: Copy keys**

`en.json`:

```json
	"cheats.heading": "Cheats",
	"cheats.description": "Every GTA 6 cheat in one place: what each one does, the buttons and dial pattern to enter it on the phone, and how it unlocks, with sources.",
	"cheats.intro.unlock": "Cheats unlock after the main story, each through its own condition.",
	"cheats.intro.phone": "You enter them on the in-game phone.",
	"cheats.intro.saving": "While a cheat is on, you can't save and achievements stay locked.",
	"cheats.intro.unconfirmed": "An input marked Not confirmed yet comes from one site only and may trigger a different cheat.",
	"cheats.filters": "Groups",
	"cheats.search.label": "Search cheats",
	"cheats.search.placeholder": "Name or group",
	"cheats.inputLabel": "Input:",
	"cheats.holdThenDial": "Hold {buttons}, then dial",
	"cheats.dial": "Dial",
	"cheats.unlockLabel": "Unlocks:",
	"cheats.unconfirmed": "Not confirmed yet",
	"cheats.groupSources": "Sources for this group",
	"cheats.dir.up": "Up",
	"cheats.dir.right": "Right",
	"cheats.dir.down": "Down",
	"cheats.dir.left": "Left",
	"seo.titles.cheats": "GTA 6 cheats: every code, its input and unlock · Rookdex",
```

`nb.json`:

```json
	"cheats.heading": "Juksekoder",
	"cheats.description": "Alle juksekodene i GTA 6 på ett sted: hva hver kode gjør, knappene og mønsteret du taster på telefonen, og hvordan den låses opp, med kilder.",
	"cheats.intro.unlock": "Juksekodene låses opp etter hovedhistorien, hver på sin egen måte.",
	"cheats.intro.phone": "Du taster dem inn på telefonen i spillet.",
	"cheats.intro.saving": "Mens en juksekode er på, kan du ikke lagre, og prestasjoner blir ikke låst opp.",
	"cheats.intro.unconfirmed": "En kode merket Ikke bekreftet ennå kommer fra bare én side og kan utløse en annen juksekode.",
	"cheats.filters": "Grupper",
	"cheats.search.label": "Søk i juksekoder",
	"cheats.search.placeholder": "Navn eller gruppe",
	"cheats.inputLabel": "Kode:",
	"cheats.holdThenDial": "Hold inne {buttons}, og tast",
	"cheats.dial": "Tast",
	"cheats.unlockLabel": "Låses opp:",
	"cheats.unconfirmed": "Ikke bekreftet ennå",
	"cheats.groupSources": "Kilder for denne gruppen",
	"cheats.dir.up": "Opp",
	"cheats.dir.right": "Høyre",
	"cheats.dir.down": "Ned",
	"cheats.dir.left": "Venstre",
	"seo.titles.cheats": "GTA 6-juksekoder: alle kodene, inntasting og opplåsing · Rookdex",
```

Count both descriptions (120 to 160) with the node one-liner from Task 5 Step 5, and add `"cheats.description",` to `descriptionKeys`. Add `"cheats",` after `"guides",` in `indexablePaths` and in `seo.test.ts`'s expected list. The intro lines are provisional: Task 10 removes any claim that doesn't reach two sources.

- [ ] **Step 2: Write the failing card tests**

`src/components/cheats/CheatCard.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { cheatSchema } from "../../model/cheats"
import { renderDoc } from "../../test/render"
import CheatCard from "./CheatCard.astro"

const one = [{ url: "https://allthings.how/gta-6-cheats/", title: "Cheats" }]
const two = [...one, { url: "https://www.ign.com/wikis/gta-6/Cheats", title: "Cheats" }]
const cheat = (extra: object) =>
	cheatSchema.parse({
		id: "noir",
		group: "screen-filters",
		name: "Noir",
		effect: { en: "Turns the screen black and white.", nb: "Gjør skjermen svart-hvit." },
		...extra,
	})
const input = (sources: object[]) => ({
	input: { hold: { ps: ["L1", "R1"], xbox: ["LB", "RB"] }, dial: ["up", "right", "down", "left"], sources },
})
const card = (props: object, locale = "en") =>
	renderDoc(CheatCard, { props: { locale, heading: true, ...props } })
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()

describe("CheatCard (guides-nav spec §4.2)", () => {
	it("names the cheat in an h3, in English on nb", async () => {
		const doc = await card({ cheat: cheat({}) }, "nb")
		const name = doc.querySelector("h3")
		expect(text(name)).toBe("Noir")
		expect(name?.getAttribute("lang")).toBe("en")
		expect(text(doc.querySelector(".cheat-effect"))).toBe("Gjør skjermen svart-hvit.")
	})

	it("names it in a plain line in the search results, with no id", async () => {
		const doc = await card({ cheat: cheat({}), heading: false })
		expect(doc.querySelector("h3")).toBeNull()
		expect(text(doc.querySelector(".cheat-name"))).toBe("Noir")
		expect(doc.querySelector("[id]")).toBeNull()
	})

	it("shows only name and effect when no field has a source (Review Focus 5)", async () => {
		const doc = await card({ cheat: cheat({}) })
		expect(doc.querySelector(".cheat-line")).toBeNull()
		expect(doc.querySelector(".tag")).toBeNull()
		expect(doc.querySelector(".source-list")).toBeNull()
	})

	it("reads the input as one line, arrows hidden and directions named", async () => {
		const doc = await card({ cheat: cheat(input(two)) })
		const line = doc.querySelector(".cheat-input")
		expect(text(line)).toContain("Hold L1 + R1 / LB + RB, then dial")
		const arrows = [...(line?.querySelectorAll('[aria-hidden="true"]') ?? [])].map((a) => text(a))
		expect(arrows).toEqual(["↑", "→", "↓", "←"])
		const hidden = [...(line?.querySelectorAll(".visually-hidden") ?? [])].map((s) => text(s))
		expect(hidden.join(" ")).toMatch(/Up.*Right.*Down.*Left/)
		expect(line?.querySelector("span[aria-label]")).toBeNull()
	})

	it("names the directions in Norwegian on nb", async () => {
		const doc = await card({ cheat: cheat(input(two)) }, "nb")
		expect(text(doc.querySelector(".cheat-input .visually-hidden"))).toContain("Opp")
	})

	it("tags a field from one outlet, and not one from two", async () => {
		expect(text((await card({ cheat: cheat(input(one)) })).querySelector(".tag"))).toBe(
			"Not confirmed yet"
		)
		expect((await card({ cheat: cheat(input(two)) })).querySelector(".tag")).toBeNull()
	})

	it("lists the field's own sources on the card", async () => {
		const doc = await card({ cheat: cheat(input(two)) })
		expect(doc.querySelectorAll(".source-list a")).toHaveLength(2)
	})
})
```

- [ ] **Step 3: Run to verify it fails**

Run: `npx vitest run src/components/cheats/CheatCard.test.ts`
Expected: FAIL, component not found.

- [ ] **Step 4: Write `src/components/cheats/CheatInput.astro`**

```astro
---
import { type Locale, translator } from "../../i18n"
import type { CheatInput, Direction } from "../../model/cheats"

interface Props {
	input: CheatInput
	locale: Locale
}

// One line for both platforms (guides-nav spec §4.2): "Hold L1 + R1 / LB + RB, then dial ↑ → ↓ ←".
// Each arrow is hidden from screen readers and followed by its direction's name, visually hidden.
const ARROWS: Record<Direction, string> = { up: "↑", right: "→", down: "↓", left: "←" }
const { input, locale } = Astro.props
const { t } = translator(locale)
const buttons = input.hold ? `${input.hold.ps.join(" + ")} / ${input.hold.xbox.join(" + ")}` : undefined
---

<span class="cheat-input">
	{buttons ? t("cheats.holdThenDial", { buttons }) : t("cheats.dial")}
	{
		input.dial.map((direction, index) => (
			<>
				{" "}
				<span class="arrow" aria-hidden="true">{ARROWS[direction]}</span>
				<span class="visually-hidden">{`${index === 0 ? "" : ","} ${t(`cheats.dir.${direction}`)}`}</span>
			</>
		))
	}
</span>
```

- [ ] **Step 5: Write `src/components/cheats/CheatCard.astro`**

```astro
---
import { type Locale, seedLang, translator } from "../../i18n"
import { type Cheat, isConfirmed } from "../../model/cheats"
import { allowlist } from "../../model/seed"
import { attachTiers } from "../../model/tiers"
import SourceList from "../SourceList.astro"
import CheatInput from "./CheatInput.astro"

interface Props {
	cheat: Cheat
	locale: Locale
	/** An h3 under its group's h2 on the page; a plain line in the flat search results. */
	heading: boolean
}

// One cheat (guides-nav spec §4.2): name, effect, input and unlock, each field with its own sources.
// No source, no line. A field from one outlet carries the text tag, never color alone.
const { cheat, locale, heading } = Astro.props
const { t } = translator(locale)
const lang = seedLang(locale)
const own = [...(cheat.input?.sources ?? []), ...(cheat.unlock?.sources ?? [])]
const unique = own.filter((source, index) => own.findIndex((s) => s.url === source.url) === index)
const tiered = attachTiers(cheat.id, unique, allowlist)
if (tiered.errors.length > 0) throw new Error(tiered.errors.join("; "))
---

<div class="cheat" id={heading ? `cheat-${cheat.id}` : undefined}>
	{
		heading ? (
			<h3 class="cheat-name" lang={lang}>{cheat.name}</h3>
		) : (
			<p class="cheat-name" lang={lang}>{cheat.name}</p>
		)
	}
	<p class="cheat-effect">{cheat.effect[locale]}</p>
	{
		cheat.input && (
			<p class="cheat-line">
				<span class="cheat-label">{t("cheats.inputLabel")}</span>{" "}
				<CheatInput input={cheat.input} locale={locale} />
				{!isConfirmed(cheat.input.sources) && (
					<>
						<span class="visually-hidden">, </span>
						<span class="tag">{t("cheats.unconfirmed")}</span>
					</>
				)}
			</p>
		)
	}
	{
		cheat.unlock && (
			<p class="cheat-line">
				<span class="cheat-label">{t("cheats.unlockLabel")}</span> {cheat.unlock[locale]}
				{!isConfirmed(cheat.unlock.sources) && (
					<>
						<span class="visually-hidden">, </span>
						<span class="tag">{t("cheats.unconfirmed")}</span>
					</>
				)}
			</p>
		)
	}
	{tiered.sources.length > 0 && <SourceList sources={tiered.sources} locale={locale} lang={lang} />}
</div>

<style>
	.cheat {
		display: grid;
		gap: var(--space-1);
		height: 100%;
		padding: var(--space-3);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--bg-raised);
	}

	.cheat-name {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
	}

	.cheat-effect,
	.cheat-line {
		margin: 0;
	}

	/* The labels rule: the field name stands apart from its value by color and weight. */
	.cheat-label {
		color: var(--text-muted);
		font-weight: 500;
	}

	.cheat-input .arrow {
		font-weight: 700;
	}

	.tag {
		display: inline-block;
		margin-inline-start: var(--space-2);
		padding: 0 var(--space-2);
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--text-muted);
		font-size: 0.75rem;
	}
</style>
```

`SourceList`'s list class is `source-list` (see `src/components/SourceList.astro`); if it differs, change the test selector, not the component.

- [ ] **Step 6: Run the card tests**

Run: `npx vitest run src/components/cheats/CheatCard.test.ts`
Expected: PASS.

- [ ] **Step 7: Share the Dex search styles**

The Dex front page keeps its search block rules in its scoped `<style>`. Move these rules, unchanged, from `src/pages/[locale]/dex/index.astro` to `src/styles/global.css` under a new comment `/* Page search: the Dex front page and Cheats (Dex search spec §4, guides-nav spec §4.1). */`: every rule whose selector starts with `.dex-search`, `.dex-search-count`, `.dex-results` or `.dex-no-match`. Find them with `grep -n "^\s*\.dex-\(search\|results\|no-match\)" "src/pages/[locale]/dex/index.astro"`. The `.dex-spoiler-lines` rules stay in the Dex page: they use `:global()`, which only works in a scoped style, and Cheats has no spoiler lines. Leave `.dex-index`, `.dex-tile` and `.dex-row` where they are. Rules already in `global.css` (`.search-field`, `.search-clear`) stay put.

Run: `npx vitest run src/test/dex-index-page.test.ts src/styles`
Expected: PASS.

- [ ] **Step 8: Write the failing page tests**

`src/test/cheats-page.test.ts`:

```ts
// @vitest-environment node
import { JSDOM } from "jsdom"
import { describe, expect, it, vi } from "vitest"
import raw from "../data/cheats.json"
import { cheatFileSchema } from "../model/cheats"
import Cheats from "../pages/[locale]/cheats.astro"
import { wireDexSearch } from "../scripts/dex-search"
import { axeViolations } from "./axe"
import { renderDoc } from "./render"

vi.mock("astro:content", async () => {
	const { cheatFileSchema: schema } = await import("../model/cheats")
	const data = schema.parse((await import("../data/cheats.json")).default)
	return {
		getCollection: async (name: string) =>
			(name === "cheatGroups" ? data.groups : data.cheats).map((entry) => ({ id: entry.id, data: entry })),
	}
})

const data = cheatFileSchema.parse(raw)
const page = (locale: "en" | "nb") => renderDoc(Cheats, { params: { locale } })
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim()

/** The page in a live DOM with the search wired, as the browser runs it. */
async function live(locale: "en" | "nb") {
	const html = `<!doctype html>${(await page(locale)).documentElement.outerHTML}`
	const { window } = new JSDOM(html)
	const root = window.document.querySelector<HTMLElement>("[data-dex-search]")
	if (!root) throw new Error("no search root")
	vi.stubGlobal("document", window.document)
	wireDexSearch(root, { innerHeight: 800, addEventListener: () => {} })
	const input = root.querySelector<HTMLInputElement>("[data-dex-input]") as HTMLInputElement
	const query = (value: string) => {
		input.value = value
		input.dispatchEvent(new window.Event("input"))
	}
	const shown = () =>
		[...root.querySelectorAll<HTMLElement>("[data-dex-results] > li")].filter((li) => !li.hidden)
	return { root, query, shown, window }
}

describe("Cheats page (guides-nav spec §4.1)", () => {
	it("lights Menu and marks the Cheats row", async () => {
		const doc = await page("en")
		expect(doc.querySelector("[data-menu-button]")?.classList.contains("lit")).toBe(true)
		expect(text(doc.querySelector('[data-menu-panel] [aria-current="page"]'))).toBe("Cheats")
	})

	it("puts each cheat's name in an h3 under its group's h2", async () => {
		const doc = await page("en")
		const sections = [...doc.querySelectorAll("section.cheat-group")]
		expect(sections).toHaveLength(5)
		expect(sections.reduce((n, s) => n + s.querySelectorAll("h3").length, 0)).toBe(61)
		for (const section of sections) expect(section.querySelector("h2")).not.toBeNull()
	})

	it("renders each group's shared sources once, under its h2", async () => {
		const doc = await page("en")
		const first = doc.querySelector("section.cheat-group")
		expect(first?.querySelectorAll(".group-sources a")).toHaveLength(data.groups[0].sources.length)
	})

	it("names the cheats in English on nb", async () => {
		const doc = await page("nb")
		for (const h3 of doc.querySelectorAll("section.cheat-group h3")) {
			expect(h3.getAttribute("lang")).toBe("en")
		}
	})

	it("gives every group a jump chip with its count", async () => {
		const doc = await page("en")
		const chips = [...doc.querySelectorAll(".chip-list a")]
		expect(chips.map((a) => a.getAttribute("href"))).toEqual(data.groups.map((g) => `#group-${g.id}`))
		expect(chips.map((a) => text(a.querySelector(".count")))).toEqual(["10", "11", "21", "3", "16"])
	})

	it("ships the search field hidden, for the script to show", async () => {
		const doc = await page("en")
		expect(doc.querySelector("[data-cheat-search]")?.hasAttribute("hidden")).toBe(true)
	})

	it.each(["en", "nb"] as const)("has no axe violations in %s", async (locale) => {
		const doc = await page(locale)
		expect(await axeViolations(`<!doctype html>${doc.documentElement.outerHTML}`)).toEqual([])
	})

	it("has no axe violations with the Menu panel open", async () => {
		const doc = await page("en")
		doc.querySelector("[data-menu-panel]")?.removeAttribute("popover")
		expect(await axeViolations(`<!doctype html>${doc.documentElement.outerHTML}`)).toEqual([])
	})
})

describe("Cheats search (spec §4.1)", () => {
	it("finds all 16 screen filters with 'filter'", async () => {
		const { query, shown } = await live("en")
		query("filter")
		expect(shown()).toHaveLength(16)
	})

	it.each(["penger", "250000", "250 000", "money"])("finds $250,000 with %j", async (word) => {
		const { query, shown } = await live("nb")
		query(word)
		expect(shown().map((li) => text(li.querySelector(".cheat-name")))).toContain("$250,000")
	})

	it("hides the groups and the chips while a query is active", async () => {
		const { root, query } = await live("en")
		const tiles = root.querySelector<HTMLElement>("[data-dex-tiles]")
		query("filter")
		expect(tiles?.hidden).toBe(true)
		query("")
		expect(tiles?.hidden).toBe(false)
	})

	it("shows a query with markup or $& as text (Review Focus 4)", async () => {
		const { root, query } = await live("en")
		query("<b>$&")
		const empty = root.querySelector("[data-dex-empty-text]")
		expect(empty?.textContent).toContain("<b>$&")
		expect(empty?.querySelector("b")).toBeNull()
	})
})
```

If `wireDexSearch` reads `localStorage` or `document` through a different global than the two stubbed here, mirror what `src/scripts/dex-search.test.ts` does to run it; that test is the reference.

Add to `src/components/TabBar.test.ts`:

```ts
	it("has a page behind every Menu row", async () => {
		const { existsSync } = await import("node:fs")
		for (const id of ["news", "cheats", "settings"]) {
			const page = `../pages/[locale]/${id}`
			const found = [`${page}.astro`, `${page}/index.astro`].some((file) =>
				existsSync(new URL(file, import.meta.url))
			)
			expect(found, id).toBe(true)
		}
	})
```

- [ ] **Step 9: Run to verify they fail**

Run: `npx vitest run src/test/cheats-page.test.ts src/components/TabBar.test.ts`
Expected: FAIL, page not found.

- [ ] **Step 10: Write `src/pages/[locale]/cheats.astro`**

```astro
---
import { getCollection } from "astro:content"
import ChipNav from "../../components/ChipNav.astro"
import CheatCard from "../../components/cheats/CheatCard.astro"
import SourceList from "../../components/SourceList.astro"
import { isLocale, type Locale, locales, seedLang, translator } from "../../i18n"
import { CloseIcon } from "../../islands/tracker/icons"
import Base from "../../layouts/Base.astro"
import { cheatSearchText, cheatSections } from "../../model/cheats"
import { allowlist } from "../../model/seed"
import { attachTiers } from "../../model/tiers"

export function getStaticPaths() {
	return locales.map((locale) => ({ params: { locale } }))
}

// Cheats (guides-nav spec §4): not a guide and not tickable. One h2 section per group with its
// shared sources once, a chip row of jumps, and the Dex's search: while a query is active the
// groups hide and one flat list of the same cards shows. The search ships hidden, so a page
// without JavaScript shows every cheat and no dead field.
const { locale } = Astro.params
if (!isLocale(locale)) throw new Error(`Unknown locale: ${locale}`)
const loc = locale as Locale
const { t } = translator(loc)
const groups = (await getCollection("cheatGroups")).map((entry) => entry.data)
const cheats = (await getCollection("cheats")).map((entry) => entry.data)
const sections = cheatSections(groups, cheats)
const lang = seedLang(loc)
const groupSources = (id: string, sources: (typeof groups)[number]["sources"]) => {
	const tiered = attachTiers(id, sources, allowlist)
	if (tiered.errors.length > 0) throw new Error(tiered.errors.join("; "))
	return tiered.sources
}
const intro = ["cheats.intro.unlock", "cheats.intro.phone", "cheats.intro.saving", "cheats.intro.unconfirmed"] as const
---

<Base locale={loc} title={t("seo.titles.cheats")} description={t("cheats.description")} path="cheats" cardsWide>
	<h1>{t("cheats.heading")}</h1>
	{intro.map((key) => <p class="lede">{t(key)}</p>)}
	<div
		data-dex-search
		data-one={t("tracker.search.results.one")}
		data-other={t("tracker.search.results.other")}
		data-no-match={t("tracker.search.noMatch")}
		data-cleared={t("tracker.search.cleared")}
	>
		{/* A div with the role, not <search>: Testing Library cannot find <search> (tracker SearchBar). */}
		<div class="dex-search" role="search" hidden data-cheat-search>
			<label for="cheat-search" class="visually-hidden">{t("cheats.search.label")}</label>
			<div class="search-field">
				<input
					id="cheat-search"
					type="search"
					autocomplete="off"
					enterkeyhint="search"
					placeholder={t("cheats.search.placeholder")}
					aria-controls="cheat-results"
					data-dex-input
				/>
				<button type="button" class="search-clear" hidden data-dex-clear>
					<CloseIcon />
					<span class="visually-hidden">{t("tracker.search.clear")}</span>
				</button>
			</div>
			<p class="dex-search-count" hidden aria-hidden="true" data-dex-count></p>
			<p class="visually-hidden" role="status" data-dex-status></p>
		</div>
		<div data-dex-tiles>
			<ChipNav
				label={t("cheats.filters")}
				chips={sections.map(({ group, cheats }) => ({
					href: `#group-${group.id}`,
					label: group.name[loc],
					count: cheats.length,
				}))}
			/>
			{
				sections.map(({ group, cheats }) => (
					<section class="cheat-group" aria-labelledby={`group-${group.id}`}>
						<h2 id={`group-${group.id}`}>{group.name[loc]}</h2>
						<div class="group-sources">
							<p class="group-sources-label">{t("cheats.groupSources")}</p>
							<SourceList sources={groupSources(group.id, group.sources)} locale={loc} lang={lang} />
						</div>
						<ul class="cheat-cards">
							{cheats.map((cheat) => (
								<li>
									<CheatCard cheat={cheat} locale={loc} heading />
								</li>
							))}
						</ul>
					</section>
				))
			}
		</div>
		<ul id="cheat-results" class="cheat-cards dex-results" hidden tabindex="-1" aria-label={t("dex.search.resultsLabel")} data-dex-results>
			{
				sections.flatMap(({ group, cheats }) =>
					cheats.map((cheat) => (
						<li hidden data-search={cheatSearchText(cheat, group)}>
							<CheatCard cheat={cheat} locale={loc} heading={false} />
						</li>
					))
				)
			}
		</ul>
		<div class="dex-no-match" hidden data-dex-empty>
			<p data-dex-empty-text></p>
			<button type="button" data-dex-clear>{t("tracker.search.clear")}</button>
		</div>
	</div>
</Base>

<script>
	import { wireDexSearch } from "../../scripts/dex-search"

	const root = document.querySelector<HTMLElement>("[data-dex-search]")
	const field = root?.querySelector<HTMLElement>("[data-cheat-search]")
	if (root && field) {
		field.hidden = false
		wireDexSearch(root, window)
	}
</script>

<style>
	h1 {
		font-size: 1.75rem;
		font-weight: 700;
		margin-bottom: var(--space-1);
	}

	.lede {
		margin: 0 0 var(--space-1);
		color: var(--text-muted);
		font-size: 0.875rem;
	}

	.cheat-group {
		margin-top: var(--space-5);
	}

	.cheat-group h2 {
		margin: 0 0 var(--space-1);
		font-size: 1.25rem;
	}

	.group-sources-label {
		margin: 0;
		color: var(--text-muted);
		font-size: 0.875rem;
	}

	/* One column on phones; each 20rem adds one, so wide screens get more cards across. */
	.cheat-cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
		gap: 12px;
		margin: var(--space-3) 0 0;
		padding: 0;
		list-style: none;
	}
</style>
```

Check the Dex front page's search `<input>` attributes (`src/pages/[locale]/dex/index.astro` near line 77) and copy any this one lacks (for example `spellcheck`, `aria-describedby`); the two fields must behave the same.

- [ ] **Step 11: Run the tests**

Run: `npx vitest run src/test/cheats-page.test.ts src/components src/i18n src/model`
Expected: PASS.

- [ ] **Step 12: Build**

Run: `npm run build 2>&1 | tail -8`
Expected: build passes, seo check passes, `dist/en/cheats/index.html` and `dist/nb/guides/index.html` exist, and `grep -c "<loc>" dist/sitemap*.xml` grew by four (two pages, two languages).

- [ ] **Step 13: Commit**

```bash
git add src/components/cheats "src/pages/[locale]/cheats.astro" src/test/cheats-page.test.ts "src/pages/[locale]/dex/index.astro" src/styles/global.css src/locales/en.json src/locales/nb.json src/i18n/copy.test.ts src/model/seo.ts src/model/seo.test.ts src/components/TabBar.test.ts
git commit -m "Add the Cheats page: five groups with jump chips, one card per cheat, and the Dex search"
```

---

### Task 9: Chip rows scroll sideways on phones (spec §5, P9)

**Files:**
- Modify: `src/components/ChipNav.astro` (`<style>` only)
- Modify: `src/components/ChipNav.test.ts` (whole file)

**Interfaces:**
- Consumes: nothing new. Props and markup stay, so every page with a chip row changes with it: Dex category (group, set and "More" rows), the Tracker's browse row, Sources and Cheats.

- [ ] **Step 1: Write the failing tests**

Replace `src/components/ChipNav.test.ts`:

```ts
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const source = readFileSync(new URL("./ChipNav.astro", import.meta.url), "utf8")
const style = source.slice(source.indexOf("<style>"))
// Mobile-first: the phone rules come first, the 768 px block last.
const wideAt = style.indexOf("@media (min-width: 768px)")
const phone = style.slice(0, wideAt)
const wide = style.slice(wideAt)

/** The body of the first rule in `text` whose selector is exactly `selector`. */
function rule(text: string, selector: string): string {
	const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
	return text.match(new RegExp(`(?:^|[\\s}])${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? ""
}

describe("ChipNav on phones: one row that scrolls sideways (guides-nav spec §5)", () => {
	it("has a 768 px block to wrap in", () => {
		expect(wideAt).toBeGreaterThan(0)
	})

	it("never wraps below 768 px and scrolls instead, snapping chips to the start", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/flex-wrap:\s*nowrap/)
		expect(row).toMatch(/overflow-x:\s*auto/)
		expect(row).toMatch(/scroll-snap-type:\s*x proximity/)
		expect(rule(phone, ".chip-list li")).toMatch(/flex:\s*none/)
		expect(rule(phone, ".chip-list li")).toMatch(/scroll-snap-align:\s*start/)
	})

	it("keeps a label on one line, so 200 % text lengthens the row, never the page", () => {
		// "Tjenestekjøretøy" and "Neighborhoods" each pushed a Dex page past 320 px when chips wrapped.
		expect(rule(phone, ".chip-list a")).toMatch(/white-space:\s*nowrap/)
		expect(rule(phone, ".chip-list a")).not.toMatch(/overflow-wrap/)
	})

	it("bleeds to the screen edges by exactly .wrap's phone padding", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/--chip-gutter:\s*min\(var\(--space-3\),\s*5vw\)/)
		expect(row).toMatch(/margin-inline:\s*calc\(-1 \* var\(--chip-gutter\)\)/)
		expect(row).toMatch(/padding-inline:\s*var\(--chip-gutter\) var\(--space-5\)/)
	})

	it("leaves room above and below for the focus ring, which the scroll box would clip", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/padding-block:\s*var\(--space-1\)/)
		expect(row).toMatch(/margin-block:\s*calc\(-1 \* var\(--space-1\)\) calc\(var\(--space-4\) - var\(--space-1\)\)/)
	})

	it("fades the far edge and scrolls a focused chip clear of the fade", () => {
		const row = rule(phone, ".chip-list")
		expect(row).toMatch(/mask-image:\s*linear-gradient\(/)
		expect(row).toMatch(
			/scroll-padding-inline:\s*var\(--chip-gutter\) calc\(var\(--space-5\) \+ var\(--space-1\)\)/
		)
	})

	it("hides the scrollbar on touch and shows a thin one with a mouse (plan P9)", () => {
		expect(rule(phone, ".chip-list")).toMatch(/scrollbar-width:\s*none/)
		expect(phone).toMatch(
			/@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*\.chip-list\s*\{\s*scrollbar-width:\s*thin;?\s*\}/
		)
	})
})

describe("ChipNav from 768 px: today's wrap", () => {
	it("wraps and drops the scroll row", () => {
		const row = rule(wide, ".chip-list")
		expect(row).toMatch(/flex-wrap:\s*wrap/)
		expect(row).toMatch(/overflow-x:\s*visible/)
		expect(row).toMatch(/mask-image:\s*none/)
		expect(row).toMatch(/margin:\s*0 0 var\(--space-4\)/)
		expect(row).toMatch(/padding:\s*0;/)
	})

	it("lets a long chip label break instead of widening the page at 200 % text", () => {
		expect(rule(wide, ".chip-list li")).toMatch(/max-width:\s*100%/)
		expect(rule(wide, ".chip-list a")).toMatch(/max-width:\s*100%/)
		expect(rule(wide, ".chip-list a")).toMatch(/overflow-wrap:\s*anywhere/)
		expect(rule(wide, ".chip-list a")).toMatch(/white-space:\s*normal/)
	})
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run src/components/ChipNav.test.ts`
Expected: FAIL (no 768 px block, the row wraps).

- [ ] **Step 3: Rewrite the row rules in `ChipNav.astro`**

Replace the `.chip-list`, `.chip-list li` and `.chip-list a` rules (and the "A long label breaks inside the chip" comment) with the block below. Keep the hover, active, `:focus-visible` and `.count` rules as they are, and put the 768 px block last in the `<style>`.

```css
	/* Phones: one row that scrolls sideways (guides-nav spec §5). It bleeds to the screen edges
	   by .wrap's phone padding, so chips scroll out at the edge and the first one lines up with
	   the heading. The far edge fades to show there is more. The end padding and the scroll
	   padding clear the fade, so the last chip and a focused chip are never under it. The block
	   padding gives the focus ring (2 px + 2 px offset) room the scroll box would clip; the
	   negative block margin keeps the chips where they sat before. */
	.chip-list {
		--chip-gutter: min(var(--space-3), 5vw);
		display: flex;
		flex-wrap: nowrap;
		gap: var(--space-2);
		margin-block: calc(-1 * var(--space-1)) calc(var(--space-4) - var(--space-1));
		margin-inline: calc(-1 * var(--chip-gutter));
		padding-block: var(--space-1);
		padding-inline: var(--chip-gutter) var(--space-5);
		list-style: none;
		overflow-x: auto;
		overscroll-behavior-x: contain;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--chip-gutter) calc(var(--space-5) + var(--space-1));
		scrollbar-width: none;
		mask-image: linear-gradient(
			to right,
			transparent,
			#000 calc(var(--chip-gutter) - var(--space-1)),
			#000 calc(100% - var(--space-5)),
			transparent
		);
	}

	/* With a mouse, a thin scrollbar tells a narrow window the row scrolls (plan P9). */
	@media (hover: hover) and (pointer: fine) {
		.chip-list {
			scrollbar-width: thin;
		}
	}

	.chip-list li {
		flex: none;
		scroll-snap-align: start;
	}

	.chip-list a {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		min-height: var(--tap);
		padding: 0 var(--space-3);
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--bg-raised);
		color: var(--text);
		font-size: 0.9375rem;
		white-space: nowrap;
		text-decoration: none;
		transition: background-color 120ms, border-color 120ms;
	}
```

And at the end of the `<style>`:

```css
	/* From 768 px chips wrap, as before. A long label breaks inside the chip instead of widening
	   the page at 200 % text ("Tjenestekjøretøy", "Neighborhoods"). */
	@media (min-width: 768px) {
		.chip-list {
			flex-wrap: wrap;
			margin: 0 0 var(--space-4);
			padding: 0;
			overflow-x: visible;
			mask-image: none;
		}

		.chip-list li {
			max-width: 100%;
		}

		.chip-list a {
			max-width: 100%;
			overflow-wrap: anywhere;
			white-space: normal;
		}
	}
```

Update the comment above the props in the frontmatter: "A row of 44 px chip links (category pages spec §5.1, the Sources page's chips): one row that scrolls sideways on phones, wrapping from 768 px (guides-nav spec §5). Used for in-page jumps and for links between pages."

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/components/ChipNav.test.ts src/test/sources-page.test.ts src/test/dex-page.test.ts src/test/cheats-page.test.ts && npm run lint 2>&1 | tail -3`
Expected: PASS; lint no higher than the Task 0 baseline. If Biome reformats the `mask-image` gradient onto one line, the tests still match.

- [ ] **Step 5: Look at it before committing**

Build and serve (`npm run build && npx astro preview --port 4330`). At 320 px, open `/nb/dex/vehicles/` and `/en/cheats/`: each chip row is one row with a faded right edge, the first chip lines up with the `h1`, and the page does not scroll sideways. Swipe a row to its end: the last chip is not faded. Tab into a row: the focused chip's ring is whole. Task 11 measures this properly; this step only catches a broken row early.

- [ ] **Step 6: Commit**

```bash
git add src/components/ChipNav.astro src/components/ChipNav.test.ts
git commit -m "Make chip rows one row that scrolls sideways on phones, wrapping from 768 px as before"
```

---

### Task 10: Inputs, unlocks and the intro, researched (spec §4.4, §7)

**Files:**
- Modify: `src/data/cheats.json`
- Modify: `src/locales/en.json`, `src/locales/nb.json` (`cheats.intro.*`), `src/pages/[locale]/cheats.astro` (`intro` list) only if a claim drops
- Research ledger: `.superpowers/research/cheats-sources.md` (git-ignored, local)

**Interfaces:**
- Consumes: the schema from Task 6. Adds `input` and `unlock` to cheats where sources support them.

This is content work, done by the main session (it needs judgment and web reading), not a code subagent.

- [ ] **Step 1: Read IGN's terms of use**

Open IGN's terms of use page and note in the ledger what they say about reusing facts from their guides. Facts (button inputs) are not copyrightable text, but if the terms say something that changes how I cite, stop and raise it with me before going on.

- [ ] **Step 2: Gather each outlet's list**

For each of IGN (my saved copy first; the path is in #222's body: `gh pr view 222 --json body -q .body`), AllThingsHow, etalongame, GTABase and Push Square: record per cheat the input (hold buttons, dial sequence) and the unlock condition, with the page URL. One table per outlet in the ledger. Never fetch mygta.gg.

- [ ] **Step 3: Cross-check and fill the data**

Per cheat, per field:
- Two or more outlets agree exactly: add the field, `sources` = the agreeing outlets (one page each).
- Exactly one outlet gives it, or outlets disagree and only one gives a given value: add that value with that one source (it renders "Not confirmed yet"). When outlets disagree, note both values in the ledger.
- No outlet gives it: leave the field out.
- An unlock that needs a story mission or a late story character to describe it: leave `unlock` out (spec §4.4).

Write `unlock.en` and `unlock.nb` in my own words ("Finish 50 meditations." / «Fullfør 50 meditasjoner.»). Never paste a source's sentence.

- [ ] **Step 4: The intro's three claims**

Find two sources each for: cheats unlock after the main story; you enter them on the phone; saving and achievements are off while a cheat is on. A claim with fewer than two: remove its key from both locale files and from `intro` in `cheats.astro`. Keep `cheats.intro.unconfirmed` while any field ships with one outlet; remove it if none does.

- [ ] **Step 5: Run the data tests and count**

Run: `npx vitest run src/data/cheats.test.ts src/test/cheats-page.test.ts && node -e "const d=require('./src/data/cheats.json').cheats;const o=(s)=>new Set((s||[]).map(x=>new URL(x.url).hostname.replace(/^www\./,''))).size;console.log('input',d.filter(c=>c.input).length,'confirmed',d.filter(c=>c.input&&o(c.input.sources)>1).length,'unlock',d.filter(c=>c.unlock).length,'confirmed',d.filter(c=>c.unlock&&o(c.unlock.sources)>1).length)"`
Expected: PASS. Put the four counts in the PR body.

Also count the single-source fields per outlet. If one outlet is the only source for more than a third of the shipped fields, stop and raise it with me before committing: the page would reproduce a large part of that outlet's list (spec §4.4, database right).

- [ ] **Step 6: Commit**

```bash
git add src/data/cheats.json src/locales/en.json src/locales/nb.json "src/pages/[locale]/cheats.astro"
git commit -m "Add each cheat's input and unlock condition, cross-checked across five outlets"
```

---

### Task 11: Checks, by-hand pass and PR

**Files:** none new, unless a check finds a defect.

- [ ] **Step 1: Full automated run**

Run: `npm test 2>&1 | tail -5; npm run lint 2>&1 | tail -3; npx astro check 2>&1 | tail -3; npm run build 2>&1 | tail -5`
Expected: all pass; lint no higher than Task 0; `0 errors`; build and seo check pass.

- [ ] **Step 2: Measured layout (Review Focus 1, spec §6.2)**

Build, then serve `dist` (`npx astro preview --port 4330`). With the preview tools or Brave + CDP, take screenshots of `/en/` and `/nb/` at 320, 768, 1024, 1280, 1600 and 1920 px (Menu open below 768 px), and at 320 px with 200 % text (CDP `Page.setFontSizes`). Write screenshots to `.superpowers/`, not `%TEMP%`. Unregister the service worker before each rebuild check. Per screenshot, read off:
- the shown tab items' heights and label baselines (five on phones, seven from 768 px; must be equal);
- at 768 px: the seven on one line, the last one's right edge inside the `ul`'s;
- `panel.getBoundingClientRect().bottom` against `nav.getBoundingClientRect().top` on phones: 0 px apart, including the 3 + 2 layout;
- `document.documentElement.scrollWidth <= clientWidth` (nothing pushes sideways).

Open Menu at 700 px and widen to 800 px: the panel closes and the row shows seven. At 740 × 360 with 200 % text, scroll inside the panel: every row reachable.

Chip rows (Review Focus 6): at 320 px, and at 320 px with 200 % text, on `/en/dex/vehicles/`, `/nb/dex/vehicles/`, `/en/tracker/`, `/en/tracker/sources/` and `/nb/cheats/`, read off each `.chip-list`: one row (one distinct `li` top); the first chip's left edge equal to the `h1`'s (or the row's heading's); `document.documentElement.scrollWidth <= clientWidth`. Scroll one row to its end: the last chip's right edge is at least `--space-5` (32 px) inside the row's right edge. Tab into a row until a chip that started off-screen has focus: its focus ring is whole, top, bottom and right. At 1024 px, the same rows wrap. Also screenshot `/en/guides/` and `/nb/cheats/` at 320 and 1920 px.

Two rounds at most (one batch, fix, one confirm). Anything left after that goes to me with the screenshots.

- [ ] **Step 3: Lighthouse**

Run Lighthouse CI on `/en/cheats/` and `/en/tracker/` (3 runs each). Expected: performance at least 0.9, accessibility, best practices and SEO 1. Compare `/en/tracker/` with main's 0.91.

- [ ] **Step 4: For me, by hand**

Hand me the served build URL and this list:
- NVDA: open Menu, move through it, Esc returns focus to Menu; Tab past the last row closes it; the button says collapsed and expanded; one cheat input read aloud in each language. At 1280 px, Tab through the row: News, Cheats and Settings are links, and the current one is the current page.
- Phone: swipe a Dex chip row; it snaps and the faded edge reads as "more".
- Phone (installed app): Android Back closes the open panel without leaving the page; pick News, press Back, the panel is closed; the long-press shortcuts still open Tracker, Dex and News.
- The Norwegian copy: nav labels, Guides hub, Cheats intro, card labels, every `effect.nb` and `unlock.nb`.

- [ ] **Step 5: Code review gate**

Run `/code-review high` on the branch diff against `origin/main`. Fix every bug finding or show it is a false positive; up to three rounds (`~/.claude/loadout/standards/pr-review.md`).

- [ ] **Step 6: PR**

Push `feat/guides-nav` and open the PR. Body (first person), with:
- what changed (tab bar, Menu panel, the seven-tab row from 768 px, Guides hub, Cheats page, chip rows that scroll on phones) and the rulings P1 to P9;
- the Task 10 counts (inputs and unlocks shipped, how many confirmed);
- the measurement results from Step 2 and the Lighthouse numbers;
- "Closes #222" (its names and sources moved here; its ids never shipped);
- follow-ups: rerun `node docs/android/screenshots.mjs` and swap the Play screenshots after deploy (spec §5); offer the glossary rows (Menu, Guides hub, Cheats) as a separate docs PR (spec §1 non-goals).

The deploy makes every installed copy re-download its pages once (the tab bar is on every page), so batch any waiting content into the same deploy (spec §5).

> Stress-tested 2026-12-11 (skill 963c211): 11 applied, 1 adapted, 0 decided by me.
>
> Amended 11.12.2026 after the round 2 mockup: seven tabs from 768 px (P7), the panel closes on any width change (P8), and a new Task 9 for chip rows that scroll on phones (P9). Research is now Task 10, checks Task 11.
