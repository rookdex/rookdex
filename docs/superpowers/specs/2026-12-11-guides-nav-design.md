# Rookdex: Guides tab, Menu and Cheats page spec

Written 11.12.2026 from the Guides + navigation brainstorm. Cheats, Safe codes and later guides need a home outside the Tracker and the Dex, and the tab bar has no room for Story and Multiplayer later. This spec swaps News and Settings in the phone tab bar for Guides and a Menu, puts all seven pages in one row from 768 px, adds a Guides hub page, adds a Cheats page that the Menu opens, and turns chip rows on phones into one row that scrolls sideways.

It is the first of two specs. The second covers guide lists you can tick, starting with Safe codes, and decides how those ticks are stored. This one stores nothing.

## 1. What I agreed to

- **Two specs, nav first.** Tickable guide lists (Safe codes) get their own spec and stress test, because they touch the same progress storage as the spoiler switch.
- **Phone tab bar: Dashboard, Dex, Tracker, Guides, Menu.** Today's order, with News and Settings moved into the Menu.
- **Menu is the fifth tab on phones**, not a header button. The bar sits at the bottom, in thumb reach, and the header stays as short as it is today.
- **From 768 px, no Menu.** All seven pages sit in one text row under the header: Dashboard, Dex, Tracker, Guides, News, Cheats, Settings. The row has room (the round 2 mockup at 768 px left 229 px free in English and 164 px in Norwegian), and a dropdown would only hide three pages behind a click.
- **Chip rows scroll sideways on phones**, on every page that has them (Dex, Tracker, Sources, Cheats). One 44 px row each, where English Dex Vehicles takes 3 rows of group chips (148 px) and 5 of set chips (252 px) at 320 px today. From 768 px they wrap as they do now (§ 5).
- **Tapping Menu opens a panel over the page**, built on the browser's `popover`. It lists News, Cheats and Settings. Story and Multiplayer join the list later.
- **News stays its own page**, reached from the Menu. The Dashboard keeps its Latest news card and link.
- **Cheats is its own page in the Menu**, not a guide. Not tickable: it informs and shows the cheat, with its input and how it unlocks.
- **Every current address stays.** `/news` and `/settings` keep working, so bundle 3's long-press shortcuts (Tracker, Dex, News) need no new bundle.
- **Built after the spoiler switch merges**, in one worktree. Both touch Settings and the shared layout.

### Non-goals

- **No ticks on guide rows.** Safe codes and any tickable list belong to spec 2.
- **No new guide content.** The heat guide rewrite (Criminal Profile) is its own content PR.
- **No Story or Multiplayer pages.** The Menu is ready for them; they are not built here.
- **No platform switch on Cheats.** PlayStation and Xbox inputs differ only in the shoulder buttons, so one line covers both.
- **No cheat in the Tracker or the Dex.** Cheats never count toward 100 % and are never tickable.
- **No glossary in this PR.** The repo has no `docs/glossary.md` yet. Menu, Guides hub and Cheats are offered as its first rows in a separate docs PR.

## 2. Tab bar and Menu

### 2.1 Tabs

- `TABS` in `src/model/tabs.ts` becomes `dashboard`, `dex`, `tracker`, `guides`, `menu`. `guides` links to `/guides`. `menu` is a `button` with `popovertarget`, not a link.
- `TAB_PATHS` covers the four linked tabs only (`Record<Exclude<Tab, "menu">, string>`). `menu` has no path.
- A new list, `MENU_PAGES`, holds `news`, `cheats` and `settings` in that order, each with its path.
- `Base.astro` computes `sub` as `path !== TAB_PATHS[current]` today. For `menu` it never sets `sub`: the button gets the lit class, and the current row in the panel and its tab in the wide row carry `aria-current`.
- `TabIcon` takes a wider name type (tabs plus Menu pages), so the panel rows type-check.
- The comment in `tabs.ts` that says guides belong to no tab goes. `tabs.test.ts` changes with it: `guides/...` maps to `guides`, and the override test stops using `"news"`.
- `currentTab` maps the first path segment:
  - `""`, `dex`, `tracker`, `guides` light their own tab;
  - `news`, `cheats`, `settings` light `menu`;
  - anything else (`privacy`, the 404 page) lights none.
- Guide pages (`/guides/<slug>`) light Guides with `sub`, the same rule as Sources under Tracker (feedback spec §5). The hub itself is `aria-current="page"`.
- On a Menu page, the Menu button gets the lit style through a class. `aria-current` stays off the button. The current page's row inside the panel carries `aria-current="page"`, so a screen reader hears it where the link is.
- **From 768 px, one row of seven.** `TabBar` renders News, Cheats and Settings a second time, as text-only tab links (class `tab-wide`) after Guides and before the Menu item. CSS shows them from 768 px and hides the Menu item there; below 768 px they are `display: none`. No script decides it.
  - No icon on them: the row hides tab icons from 768 px already.
  - Each carries `aria-current` the way its panel row does: `"page"` on its page, `"true"` on a page under it (Privacy under Settings). The panel row and the wide tab are never both rendered at one width, so a screen reader meets one of them.
  - Without `popover` the wide row still lists all seven (§ 2.2).
- New icons in `TabIcon`: a book for Guides, three lines for Menu, plus icons for the panel rows (News, Cheats, Settings), drawn in the existing icon style.
- Labels: Guides / «Guider» (the existing `guides.heading` term), Menu / «Meny», Cheats / «Juksekoder» (the term #222 settled). The `nav.news` and `nav.settings` keys stay: the manifest shortcut and `Hub.tsx` use them, and the panel rows reuse them.

### 2.2 The panel

- One `div popover="auto"` per page, rendered by `TabBar.astro` after the `ul`, holding a `ul` of links with icon and label. Each row is at least 44 px high.
- **It is a list of links, not a menu widget:** no `role="menu"`, and a class other than `.menu`, which `ProfileMenu.tsx` already uses. The accessible name goes on the inner `ul` (`aria-label` from `nav.menu`), the way `ChipNav` with `landmark={false}` does it. A `div popover` has a generic role, where `aria-label` is not allowed.
- **Phones (below 768 px):** full width, fixed directly above the tab bar, its bottom edge on the bar's top edge. When the bar wraps to 3 + 2 rows (§ 2.4), that's the top edge of the two-row bar.
- **From 768 px:** no panel. The Menu item is hidden, so nothing opens it, and News, Cheats and Settings are tabs in the row (§ 2.1).
- **Height cap:** `max-height: calc(100dvh - var(--tabbar-h) - env(safe-area-inset-bottom) - 8px)`, `overflow-y: auto`, `overscroll-behavior: contain`, as `.item-panel` has. This keeps every row reachable on a landscape phone at 200 % text, and once Story and Multiplayer join.
- **Closing, native:** Esc, a tap outside or the Menu button again (`popover="auto"`). Picking a row navigates away, and the script's `pagehide` close covers it. Android Back closes it too, because Chrome treats an open `auto` popover as a close watcher. Opening Menu also closes an open tracker card panel, and `usePanel` already handles that.
- **Closing, scripted:** a small module, `src/scripts/menu-panel.ts`, wired once from `TabBar.astro`. It closes the panel on four events:
  - `focusout` to a target outside the panel and its button, so a keyboard user who Tabs past the last row never leaves the panel covering the focused control (WCAG 2.4.11);
  - a scroll past the tracker's `SCROLL_SLACK`;
  - any width change: across 768 px the Menu item disappears, and a phone turned sideways moves the bar the panel was placed on;
  - `pagehide`, so Back from News never returns to an open panel from the back/forward cache.

  On `beforetoggle` it sets the panel's bottom edge from the bar's real top edge, the way `usePanel` places the tracker's. Without the script the panel still opens and every link works; it just doesn't close on focus loss.
- **Browsers without `popover`:** the panel and the Menu item stay hidden, as the tracker's panel does (`@supports not selector(:popover-open)`). On phones, News and Settings still have their Dashboard and footer links, and Cheats gets a link on the Guides hub (§ 3). From 768 px the row lists all seven anyway.
- The button's expanded state comes from the browser's mapping of `popovertarget`. No DOM attribute exists to test, so it is checked by ear (§ 6.2).

### 2.3 Shortcuts

- `SHORTCUT_TABS` becomes `SHORTCUT_PATHS`, no longer typed as a subset of `Tab`, because `news` leaves the tab list. It holds `tracker`, `dex` and `news` with their paths. `public/manifest.webmanifest` and the root page's `/?tab=<id>` redirect (`root-resolver.ts`) stay as they are. `public-files.test.ts` reads the shortcut labels and paths from the new list.

### 2.4 Fit

- **The phone bar keeps its 3 + 2 wrap.** Below `--tabbar-wrap` (18rem, `global.css`) it wraps to three items over two, and `--tabbar-h` is built around that. At 200 % text, a 320 px phone already gets the 3 + 2 layout. Labels never shrink below the user's text size (WCAG 1.4.4).
- The 18rem value was measured with the old labels. Re-measure `--tabbar-wrap` and `--tabbar-h` with the five new labels in both languages («Guider», «Meny»), and adjust only if they no longer fit.
- **The 768 px row:** all seven items on one line in both languages at 768 px, nothing past the right edge. *(Amended 01.01.2027: this holds at normal text size. Enlarged text may wrap the row to a second line, because one line at 200 % text made the whole page scroll sideways (#249).)*
- **Story and Multiplayer make nine.** Re-measure the row at 768 px when they join. If nine no longer fit, their spec decides between a tighter row and the Menu coming back from 768 px.
- All items in a row share one height and one label baseline at every width, except a chip whose label wraps (§ 5).

## 3. Guides hub

- **New page `src/pages/[locale]/guides/index.astro`** (`/guides`, `/nb/guides`), heading Guides / «Guider».
- **One card per guide slug:** title, summary, and "Updated {date}" (`guides.updated`). The whole card is one link to the guide, with the title as the link text. The title is set apart from the summary by weight, per the labels rule.
- **Dates:** `dottedDate` (`src/model/days.ts`), so `27.11.2026` in both languages.
- **Order:** newest `updated` first, then by slug, so two guides with the same date keep a stable order. On `nb`, an English-only guide sorts by its English date. No order field.
- **Layout:** one column on phones, more columns as the screen widens, using the Dashboard's card grid. Wide screens get more columns, not wider cards.
- **English-only guides:** `resolveGuide` already falls back to English. On `/nb/guides` such a card shows the English title and summary in an element with `lang="en"`, plus a small tag from a new key, `guides.englishTag` («På engelsk»). The existing `guides.inEnglish` is a full sentence and stays on the guide page.
- **Cheats link:** under the cards, one line links to the Cheats page ("Looking for cheats? They have their own page."). It's a link, not a card, so Cheats stays out of the guide list. Players look for cheats under Guides, and in a browser without `popover` this is the only way to reach the page.
- **Search:** `seo.titles.guides` and a 120 to 160 character `guides.description` in both languages. The description key joins `descriptionKeys` in `src/i18n/copy.test.ts`, which checks a fixed list. `"guides"` joins `indexablePaths` in `src/model/seo.ts` for the sitemap.
- **At launch:** "Before you start" and "Your first hour". Safe codes arrives with spec 2.

## 4. Cheats page

### 4.1 Page

- **New page `src/pages/[locale]/cheats.astro`** (`/cheats`, `/nb/cheats`), heading Cheats / «Juksekoder». Reached from the Menu, and linked from the Guides hub (§ 3).
- **Intro, only what sources confirm:**
  - cheats unlock after the main story, each through its own condition;
  - you enter them on the phone;
  - once a cheat is on, saving and achievements stay off for the rest of the session.
- **Groups:** Player 10, Combat 11, Spawn vehicle 21, Environment 3, Screen filters 16 (61 in all), each an `h2` section, items sorted by name within the group. Each group's shared sources render once under its `h2`.
- **Filters:** a `ChipNav` row of jump links, one per group with its count, the same zero-JS pattern as the Dex (filters spec §5). It meets the rule that every section gets filters.
- **Search, the Dex model** (`src/scripts/dex-search.ts`):
  - While a query is active, the groups and the chip row hide, and one flat result list of cheat cards shows. Hiding cards in place would leave empty groups and chips that jump to hidden sections.
  - It matches the name, the aliases and the group words in both languages, carried over from #222's `searchTerms.ts` ("filter", «skjermfilter», "spawn"). So "money", «penger», "250000" and «250 000» all find $250,000, and "filter" finds all 16 screen filters.
  - The search block renders with `hidden`, and the script unhides it. Without JavaScript the page shows every cheat and no dead field.
- **Search engines:** `seo.titles.cheats` and a 120 to 160 character `cheats.description` in both languages. The description key joins `descriptionKeys` in `src/i18n/copy.test.ts`, and `"cheats"` joins `indexablePaths` in `src/model/seo.ts`.

### 4.2 Card

Each cheat is one card:

- **Name** as an `h3` under its group's `h2`, in English as the game names it, with `lang={seedLang(locale)}` as Dex names have.
- **What it does**, in the page's language.
- **Input:** one line for both platforms, for example "Hold L1 + R1 / LB + RB, then dial ↑ → ↓ ←". A component renders it from structured data (§ 4.3). Each button is a `<kbd>` key. Each arrow is a key with one SVG arrow, turned per direction by a CSS rule on `data-dir` (the site's Inter subset lacks ↑ → ↓ ←, and the CSP drops inline `style`), hidden with `aria-hidden="true"`, plus a visually hidden direction name from copy keys (`cheats.dir.up`: Up / «Opp», and Right, Down, Left / «Høyre», «Ned», «Venstre»). No `set:html`, and no `aria-label` on a `span`.
- **Unlocks:** the condition, for example "Unlocks: finish 50 meditations".
- **Not confirmed yet** / «Ikke bekreftet ennå»: a text tag from copy keys, never color alone, on an input or unlock condition that only one outlet gives (§ 4.4).
- **Sources:** a field's own sources, minus any its group already lists. Group sources sit under the `h2`, so a screen reader doesn't meet the same links 61 times. A card in the search results lists all of its sources, because the search hides the groups and their lists.

Spawn-only vehicles (Airboat 09, Inflatable Flamingo) are named on their cheat card and nowhere else.

### 4.3 Data

- One data file, `src/data/cheats.json`, read through an Astro `file()` content collection with a Zod schema in `src/model/cheats.ts`.
- Groups: `id`, `name` (`{ en, nb }`), shared `sources`.
- Fields per cheat:
  - `id`, `group`, `name`, optional `aliases` (`{ en, nb }` lists);
  - `effect`: `{ en, nb }`, the same shape as a News fact;
  - optional `input`: `{ hold: { ps: ["L1", "R1"], xbox: ["LB", "RB"] }, dial: ["up", "right", "down", "left"], sources }`. `dial` takes only the four direction names;
  - optional `unlock`: `{ en, nb, sources }`.
- Every `sources` list is https only and one page per outlet (`duplicateOutlet`, as guides do).
- **Confirmed is derived, never typed in.** The model calls a field confirmed when its own sources span two or more distinct outlets. No `confirmed` flag exists in the file, so a wrong hand-set `true` can't slip through.
- Group sources from #222 carry over: IGN, AllThingsHow, etalongame. Research adds Push Square to every group (§ 7). GTABase answered 403, so it isn't cited.
- #222 gets closed when this merges. Its 61 names and sources move here. Its ids never shipped, so nothing is retired and `shipped-ids.txt` does not change.

### 4.4 Sourcing, own words and spoilers

- An input or unlock condition with sources from two outlets shows as fact. With one outlet it ships with the tag. The intro says that an unconfirmed input may trigger a different cheat.
- No source, no field: the card leaves out that line instead of guessing.
- **Own words.** Names as the game shows them. `effect` and `unlock` are written fresh, never pasted from a source. Inputs are single facts, cross-checked across outlets. No single site's list is copied wholesale. Before the content PR, every `effect` gets checked against the cited pages for copied sentences, and IGN's terms of use get read.
- **No story spoilers.** Unlock conditions name the activity ("finish 50 meditations"), never a story mission or a character the story introduces late. A condition that can't be written that way leaves out the unlock line.

## 5. What stays, and what changes elsewhere

- **Addresses:** every current page keeps its address. `/guides` and `/cheats` are new.
- **Chip rows (`ChipNav`) on phones.** Every chip row changes, not only Cheats: Dex group and set rows, the Dex "More" row, the Tracker's browse row and Sources. The markup stays a list of links; only `ChipNav`'s styles change.
  - Below 768 px the row never wraps. It scrolls sideways (`overflow-x: auto`), so a long label at 200 % text makes the row longer, never the page wider.
  - A chip is never wider than the row's content box, which matches the snapport (`max-width: 100%` on the item and the link), so its focus ring fits clear of the fade. Only a chip that would be wider wraps its label (`hyphens: auto`, with `overflow-wrap: anywhere` as the fallback), so its focus ring can still scroll clear of the fade. A chip that fits keeps its one line. A wrapped chip is taller than its neighbors, which stay at the top of the row: the one accepted exception to one height per row of controls, since stretching every chip to the tallest would turn a whole row into 92 to 182 px chips at 200 % text. The corner radius is half a one-line chip (`max(calc(var(--tap) / 2), calc(0.75em + 1px))`), a full pill on one line and rounded corners on a wrapped chip. *(Amended 12.12.2026: the first build kept every label on one line, so a chip wider than the row could never show its focus ring whole at 320 px and 200 % text. Amended again the same day: `anywhere` alone split "Motorsykler" with no hyphen, so the label hyphenates first. Chromium doesn't hyphenate a capitalized English word, so an English label that wraps still breaks anywhere.)*
  - The row bleeds to the screen edges: a negative margin equal to `.wrap`'s phone padding (`min(var(--space-3), 5vw)`), with the same padding inside. The first chip lines up with the heading at rest, and chips scroll out at the screen edge.
  - The far edge fades (`mask-image`, `var(--space-5)` wide), so the cut-off chip shows there is more. The near edge fades only inside the padding, so the first chip at rest is never faded. The end padding is the fade plus `--ring-room` (`max(var(--space-1), 4px)`, the 4 px ring at any text size), so the last chip clears it with its focus ring whole at the end of the row.
  - `scroll-snap-type: x proximity`, each chip `scroll-snap-align: start`. `scroll-padding-inline` matches the padding and the fade, so a chip that gets keyboard focus scrolls clear of the fade with its focus ring whole (WCAG 2.4.11).
  - The scrollbar is hidden on touch screens (`scrollbar-width: none`) and thin under `(hover: hover) and (pointer: fine)`, so a mouse user in a narrow window sees the row scrolls.
  - From 768 px: today's wrap, with the same label rules.
- **Offline:** `integrations/precache.mjs` precaches every built page, so both new pages work offline with no change there. The tab bar is on every page, so this deploy makes every installed copy re-download its pages once. It ships as one deploy, batched with any content waiting.
- **No new Play bundle.** The app loads the live site, and the shortcut addresses don't change.
- **Play listing:** after it ships, rerun `node docs/android/screenshots.mjs` and swap the store screenshots, which will still show the old five tabs.

## 6. Tests and checks

### 6.1 Automated

- **Tab model:**
  - `currentTab` for every route in § 2.1, including `privacy`, `tracker/sources` and `guides/<slug>`;
  - `MENU_PAGES` order;
  - `SHORTCUT_PATHS` still matches the manifest (`public-files.test.ts`).
- **TabBar render:**
  - five phone items, and Menu is a `button` with `popovertarget`;
  - seven wide-row links in order (the four tabs, then News, Cheats and Settings with class `tab-wide` and no icon);
  - the panel holds three links in a named `ul`, with no `role="menu"`;
  - `aria-current` sits on the right panel row and the matching wide tab for each Menu page, and never on the button.
- **Menu panel script** (`menu-panel.ts`, in the style of `usePanel.test.tsx`): it closes on focus leaving, on a scroll past the slack, on any width change and on `pagehide`. It stays open on focus moving inside.
- **Cheats schema:**
  - 61 cheats; group totals 10, 11, 21, 3, 16; unique ids;
  - https sources, one per outlet, so two URLs from one outlet fail;
  - `effect` in both languages, and an unknown `dial` direction fails;
  - a field with one outlet renders the tag, and a field with two doesn't.
- **Cheats page:** nb names carry `lang="en"`; names are `h3` under `h2`; the hidden direction names read «Opp» on `/nb/cheats`; the search block ships with `hidden`.
- **Cheats search:** "filter" returns 16, «penger» and "250000" find $250,000, and the groups hide while a query is active.
- **Guides hub:** newest-first order with the slug tie-break, the same in en and nb; dates match `dd.mm.yyyy`; the English-only fallback carries `lang="en"` and the tag on `nb`; the Cheats link is there in both languages.
- **Copy and sitemap:** `guides.description` and `cheats.description` are in `descriptionKeys` (120 to 160 characters). The sitemap lists `/en/cheats` and `/nb/guides`.
- **Chip rows:** `ChipNav`'s styles scroll below 768 px (no row wrap, labels that wrap only past the row width, the fade and the scroll padding) and wrap from 768 px with the 200 % text rules.
- **Accessibility:** axe on `/guides`, `/cheats` and a page with the Menu panel open, in both languages.

### 6.2 By hand

- **Layout:** measured screenshots of the `preview` build at 320, 768, 1024, 1280, 1600 and 1920 px, and 320 px with 200 % text (CDP `Page.setFontSizes`), in en and nb. Check:
  - items in a row share one height and one baseline, except a chip whose label wraps (§ 5);
  - nothing clips;
  - the panel's bottom edge sits on the bar's top edge (0 px apart), in the 3 + 2 layout too;
  - at 768 px in nb, the seven tabs on one line, the last one inside the row.
- **Resize across 768 px:** open Menu at 700 px and widen to 800 px. The panel closes and the row shows all seven.
- **Chip rows at 320 px**, on Dex Vehicles, the Tracker, Sources and Cheats, in en and nb and at 200 % text: one row; one-line chips at least 44 px tall (47 px at 200 % text: a 1.5 line box plus the border); a chip wider than the row wraps its label and no other does; the first chip's left edge on the heading's; the page never scrolls sideways; at the end of a row the last chip clears the fade; Tab into a row and the focused chip scrolls clear of the fade.
- **Landscape phone:** 740 by 360 px at 200 % text. Every row in the panel is reachable by scrolling inside it.
- **Keyboard and NVDA:** open the Menu, move through it, close with Esc, and focus lands back on Menu. Tab past the last row and the panel closes. NVDA says collapsed or expanded on the Menu button, and reads one cheat input aloud in each language. At 1280 px, Tab through the row: News, Cheats and Settings are links, and the current one is announced as the current page.
- **Installed app:** on the phone, Android Back closes the open panel without leaving the page. Pick News, press Back, and the panel is closed. The long-press shortcuts still open Tracker, Dex and News.

### 6.3 Review

`/code-review high` on the branch before the PR. It touches no sign-in, permissions or stored data.

## 7. Research before the cheats content

- Match every input and unlock condition across IGN, AllThingsHow, etalongame, GTABase and Push Square. Record per cheat which sources agree. (GTABase answered 403, so the match ran on the other four.)
- Confirm the intro's three claims (unlock after the story, entered on the phone, saving and achievements off) with two sources each. Leave out any that don't reach two.
- Write `effect` and `unlock` in Norwegian alongside the English.
- Read IGN's terms of use before the content PR, and check every `effect` against the cited pages for copied sentences (§ 4.4).

> Stress-tested 2026-12-11 (skill 963c211): 12 applied, 3 adapted, 0 decided by me.
>
> Amended 11.12.2026 after the round 2 mockup: all seven pages in one row from 768 px (no Menu there), and chip rows that scroll sideways on phones.
>
> Amended again 11.12.2026 after the build: a card leaves off the sources its group lists (except in the search results), Push Square is the only outlet research added, and the saving claim says "for the rest of the session" as the sources do.
>
> Amended 12.12.2026 after the by-hand check: the Cheats page now follows the approved mockup. The intro is one paragraph, each group heading shows its count, sources are one line of outlet links ("Sources: ign.com · allthings.how"), each field label sits on its own line, and buttons and arrows are drawn as keys.
