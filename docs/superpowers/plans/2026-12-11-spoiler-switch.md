# Spoiler Switch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One device setting, Hide spoilers (on by default), that hides story items behind a per-list Show while every count keeps the game's number, on the tracker, hub, Dex, Sources and Settings pages.

**Architecture:** The seed build resolves `spoiler: story` from a category or group down to each item, and the index carries it. One pure function, `forSpoilers(items, mode, openLists)` in `src/model/spoilers.ts`, marks hidden items `spoilerHidden: true` inside the tracker model's view, right after `forEdition`. Count readers keep reading every item; list readers skip marked ones. The static pages ship spoiler cards in the HTML inside `<div data-nosnippet hidden>`, and a pre-paint script plus a small page module reveal opened lists. A jsdom check in `integrations/seo-check.mjs` fails the build when a spoiler name shows outside a `data-nosnippet` element.

**Tech Stack:** Astro 7 static pages + React islands, TypeScript, Zod 4 (build only), localStorage, Vitest + Testing Library + jsdom 31, Biome.

**Spec:** `docs/superpowers/specs/2026-12-10-spoiler-switch-design.md` (on `docs/spoiler-switch-spec`, lean version `f052f38`). Read it before each task; section numbers below point into it.

## Global Constraints

- **Worktree:** `C:\Users\Nugget\Documents\Development\GitHub\worktrees\rookdex\spoiler-switch` on `feat/spoiler-switch`. Create it with `git worktree add --no-track -b feat/spoiler-switch <path> origin/main` once the spec and plan PR has merged. If it has not, branch from `origin/docs/spoiler-switch-spec` the same way. Push with `git push -u origin feat/spoiler-switch:feat/spoiler-switch` (a tracked `origin/main` once sent the push to main). Run `npm install --no-audit --no-fund` there once.
- **Checks:** `npm test` (Vitest), `npm run lint` (`biome ci .`; note main's warning count before Task 1 and never raise it), `npm run check` (`astro check`, 0 errors), `npm run build` (runs seo-check, rule 11 included, from Task 10 on). The Stop hook runs `npm test` in the main checkout, not here: run every check yourself.
- **Island imports:** islands never bundle Zod or the seed (`src/test/island-imports.test.ts`). `src/model/spoilers.ts` takes only `import type` from `schema.ts`, `seedBuild.ts` and `trackItems.ts`, plus `shown` from `./stats`.
- **Storage keys, exactly:** `rookdex.spoilers` (value `show` means the switch is off; absent or anything else means Hide spoilers) and `rookdex.spoiler-lists` (JSON array of `groupKey(category, group)` strings). Both are defined in `src/islands/seenFlag.ts`. Spec § 2.
- **Fail closed:** blocked storage, a missing value, invalid JSON or a non-array always reads as Hide spoilers with no opened lists. No storage helper ever throws.
- **Counts never hide.** No count reader (`countItems`, `perCategory`, `perGroup`, `perSet`, `tally`, `countable`, set completeness, "Listed n of m", `foundToday`, `findsByDay`, `categoryRows`, `rankCategories`, `dexCategory`, chip counts) may skip a `spoilerHidden` item. Spec § 4.
- **No item name in any line about a hidden item.** The more-hidden line, the search line, the hash-link line, the Show button's hidden text and the "A hidden item" rows never contain a spoiler name. Labels in those lines are group or category labels only.
- **Controls:** every new button and the Settings checkbox row are at least 44 px tall (`var(--tap)`), and controls side by side share one height and one bottom edge. Spec § 7.
- **Copy:** US spelling, no em dashes, short sentences. Every new key exists in `src/locales/en.json` and `src/locales/nb.json` (`bundles.test.ts` fails otherwise). Norwegian follows my rules: «bruker» for the person, and a game crash is "crashes", not "krasj".
- **Inline scripts:** every new `is:inline` script is ES5, built by a `.ts` function that returns `[...lines].join("\n")`, hashed with `scriptHash()` from `src/model/root-resolver.ts` and passed to `Astro.csp?.insertScriptHash(...)` in the page frontmatter. Seo-check rule 10 fails the build when a hash is missing.
- **Commits:** stage named paths only (never `git commit -a`), author `malinfossum.dev@proton.me` (set in git config), no `Co-Authored-By` or AI attribution lines. Run `git status -sb` after every review or subagent run, before committing: a forked review once left a worktree on a detached HEAD.
- **Tests on Windows:** write test files with Edit or Write, never with a Bash heredoc (heredocs halve backslashes). Python writes need `newline=""`.
- **Spec citations:** describe and test names cite the spec section, e.g. `"(spoiler switch spec §4)"`, as the edition tests do.

## Where this plan departs from the spec

The code differs from what the spec assumed in a few places. Each item below names the reason, and the task text follows it. Items marked **decided** were my product calls, settled on 11.12.2026; the rest are mechanical.

- **P1, chips stay on `shown()` (decided 11.12.2026, Task 3).** § 4 moves `chipGroups` and `chipSets` to `listed()`. But § 5 keeps a group whose items are all hidden on screen with its header and line, and § 10 makes every spoiler group and set label neutral. With `listed()`, that group would lose its chip, and `keepChips` would drop a pressed chip for it whenever the switch turns on. The plan keeps both chip readers on `shown()`, so the chip rows never change with the switch.
- **P2, the tick announcement keeps its count (Task 3).** § 4 lists "the tick announcement" among the list readers. It speaks "Contacts: n of N", which is a count, so it keeps every item. A hidden item has no checkbox and can't be ticked, so the item lookup needs no change either.
- **P3, retired spoiler entries always read "A hidden item" (decided 11.12.2026, Task 7).** § 3 ships a retired spoiler item as `{ id, spoiler: true }` with no name, so Settings has no name to show when the switch is off. The row reads "A hidden item" in both modes.
- **P4, the tracker renders no tips (Task 5).** § 5 "Unlock tips" says the tracker shows the tips open with the switch off. The tracker renders no tips today, so only the Dex part applies.
- **P5, unhide before focus (Tasks 5 and 8).** § 5 and § 7 move focus "before the line leaves" and, on the Dex, "then removes `hidden`". A `hidden` element can't take focus. Each Show unhides the items, moves focus and removes the line in one synchronous handler, so no event reaches assistive technology between the steps.
- **P6, the fallback focus target (Task 5).** When Hide found leaves nothing to show, § 5 focuses the group heading. The `h3` sits inside the group's `summary`, and a focusable heading inside a `summary` is a nested interactive control. Focus goes to the `summary` instead, which is focusable and named by that heading. A group whose revealed items are all found and hidden has no cards left, so it leaves the screen; focus then goes to the Hide found switch, which is what hides them. When the revealed item is an Ultimate item on a Standard profile, the edition line's Change edition button takes focus first.
- **P7, search matches outside the filters (decided 11.12.2026, Task 5).** § 11 counts a hidden match in an unpressed category in the search line, with `elsewhere: 0`. After Show, those items are no longer hidden but still sit outside the filters, so they join "n more outside your filters". Focus then goes to that line's Clear filters button.
- **P8, the Dex and Sources pages get their first script (Task 8).** § 5 refers to "the page script (the bundled module)". Both pages ship zero JavaScript today and have no status region of their own. The plan adds `src/scripts/spoilers.ts` as a bundled module and a `role="status"` paragraph to both pages.
- **P9, Last found and the stats rail are masked too (Task 5).** Tracker `LastFound.tsx` and `StatsRail.tsx` print `recentFinds` names as the hub does. They use the same "A hidden item" rule as the hub (§ 5 Hub).
- **P10, where the leak check gets the names (Task 10).** The integration is plain `.mjs` and can't import the TypeScript seed. It reads the spoiler names and aliases from the built `dist/data/seed-index.<hash>.json`, which carries `spoiler` from Task 1 on. Secret labels and accepted hits live in `integrations/spoiler-check.json`.
- **P11, invalid opened lists don't hide Show mode (Task 8).** The pre-paint script reads the mode and the opened lists in separate `try` blocks. Broken list JSON then leaves every list closed but still honors `show`. A throw while reading the mode leaves everything hidden.
- **P12, retired spoiler entries ship a hash, not the id (decided 11.12.2026, Tasks 1, 7 and 10).** § 3 ships `{ id, spoiler: true }`, and that id can name the item. A19 ships `{ hash, spoiler: true }` instead.

## Review Focus

These five conditions follow from the spec, and none of the spec's own tests (§ 11) would hit them. Each line names the test that pins it and the task that owns it.

1. **The switch changes in Settings while a tracker or hub tab stays open, and the player returns to that tab.** The list follows the new setting on `visibilitychange` and on a bfcache `pageshow`, the same way the edition does. Pinned in Task 3 ("refresh picks up a switch flipped in another tab").
2. **Back from Settings to a Dex or Sources page restored from the bfcache.** The pre-paint script does not run again, so the page module re-applies the stored setting on `pageshow`, and turning the switch on hides opened cards again. Pinned in Task 8 ("a bfcache restore hides cards again after the switch turned on").
3. **Back to Settings after a change.** The browser's form restore must not put back a stale checkbox state. The checkbox has `autocomplete="off"`, and the page module re-reads storage on `pageshow`. Pinned in Task 7 ("a restored page shows the stored mode, not the restored box").
4. **A search Show, then the query is cleared or changed.** The revealed items hide again, nothing was written to storage, and a tick made while they showed still counts. Pinned in Task 5 ("clearing the query hides search-revealed items again and keeps their ticks").
5. **A pressed group chip whose items are all hidden, then the switch turns on in another tab.** The chip stays pressed, and the group shows its header and the more-hidden line. Pinned in Task 3 ("a pressed chip survives when its group's items all hide") and Task 5 ("a category whose items are all hidden renders its header and lines").

## Stress-test amendments

The stress test of 11.12.2026 changed the tasks below. Each amendment names its task and wins over that task's text where they differ. Read it before you start the task.

**A1, Task 1 (shipped ids):** `shippedErrors` reports every seed id missing from `shipped`, and `validInput()` lists only its own ids. `storyItem` appends its id to `i.shipped` in the fixture's format, and the seedDelivery test does the same for `story/story-contact-1`. Without it, every `toEqual([])` in the story block fails on "not in shipped-ids.txt".

**A2, Task 1 (id words):** `idWords` drops all-digit words (`.filter((word) => word !== "" && !/^\p{N}+$/u.test(word))`), since the numbers in `story-contact-3` and `chapter-1` are ordinals. The item check strips the prefix with `item.id.slice(item.id.indexOf("/") + 1)`, so a legacy prefix (`wildlife/` in `animals`) is handled. Test: `story/story-contact-3` named "3 Kings" passes.

**A3, Tasks 2 and 3 (`listed` is used):** `openItems` in Task 3 filters through `listed(countable(items))` instead of its own `!item.spoilerHidden` test, so `listed()` is the one definition of what a list shows.

**A4, Task 3 (What's next keeps the game's count):** `nextGroups` sets `left` from every unfound countable item in the category, hidden ones included. Only `items` (the rows) skips hidden items, so "Contacts · 10 left" agrees with the category bars. Test: one visible open item and two hidden open ones give `left: 3` and `items.length === 1`.

**A5, Task 3 (an unsaved Show survives a refresh):** `createTracker` keeps `const unsaved = new Set<string>()`. `showSpoilers` adds `wanted` to it when `saved` is false, and merges `state.spoilers.lists` only when `!saved`. `readSpoilers()` merges `unsaved` into the read lists while the read mode is `hide`, and clears it when the mode reads `show`. A list Settings just cleared never comes back from a stale tab. Test: a store whose `open` returns false, then Show, then `refresh()`: the list is still open.

**A6, Task 5 (name clash):** `Tracker.tsx:905` already has `const showList`. The handler is `showSpoilerList` everywhere Task 5 calls `showList(...)` as a function: the `onShowSpoilers` prop, the hash-link line and its definition.

**A7, Task 5 (Hide found never hides the lines):** with no query, the list renders whenever `lineIds.size > 0`: `showList` gains `|| (!searching && lineIds.size > 0)`. `emptyMessage` is `undefined` while a line is on screen, so "All found" never replaces a more-hidden line (spec § 5: `tracker.empty` never shows while a line is on screen). Test: Hide found on, Known ticked, expect "2 more hidden as spoilers" and its Show, and no all-found text.

**A8, Task 5 (opened ids derived in render):** drop the `useEffect` reset. Pass `openedIds = opened.query === search.query ? opened.ids : NO_OPENED` as the search source's `opened`, so a new query never paints an old reveal for one frame. Test: after `fireEvent.change` to a new query, the revealed item is gone in the same synchronous read.

**A9, Task 5 (one fallback chain, honest counts):** `showSpoilerList` and `showMatches` share one fallback: the first revealed card, then (only when a `focusId` was given) `.edition-hidden button`, then the group's `summary`, then `.search-elsewhere-btn`, then the Hide found control, then the search field. Each announces only the items that became visible: `plural("spoilers.shown", visibleCount)`. When none did because Hide found hides them, it says `t("tracker.search.allFound")` instead. A hash Show whose item the edition still hides speaks `hiddenLine(name)` in place of the count. Test: query "secret", both secrets found, Hide found on, Show: focus on the Hide found control and no "2 items shown".

**A10, Task 5 (spoken results include hidden matches):** when results are visible and `view.spoilers` is not empty, `resultsText` appends a second sentence from a new key pair `spoilers.searchAlso.{one,other}` ("1 more is hidden as a spoiler." / "{count} more are hidden as spoilers."; nb "1 til er skjult som spoiler." / "{count} til er skjult som spoilere."). The Dex `apply()` in Task 9 does the same.

**A11, Task 5 (helper fix):** `renderReady(ui, undefined)` falls back to the alligator default. The all-hidden category test uses the local `renderSettled()`, which is no longer optional.

**A12, Task 7 (lang):** `wireRemovedRow` sets `li.lang = deps.locale` on a hidden-item row, because the list carries `lang="en"` for seed names (`settings.astro:139`). Test in the `wireRemovedRow` file.

**A13, Task 8 (gate tips after Back, and imports):** the module ships whenever the pre-paint ships (`{prepaint && <script>…wireSpoilers…</script>}`). `wireSpoilers` returns early only when the page has neither a status region nor a `.tip-gate`. `apply()` also sets `gate.open = setting.mode === "show"` on every `details.tip-gate`. Tests: show mode, then a persisted `pageshow` after the key is removed, closes the gate; a gate-only Dex page ships the module script. Write the imports Task 8 needs in `[category].astro` (`groupKey`, `isSpoiler`, `scriptHash`, `spoilersPrepaintScript`, `type SeedItem`, the three components) and destructure `const { t, plural } = tr`. In `sources.astro` the column rule is `.source-section :global(.spoiler-line) { column-span: all }`, because the line renders in another component's scope.

**A14, Task 8 (Dex focus fallback):** when the hash points at an inner id and no card heading is found, `reveal()` focuses the group's `h2` with `tabindex="-1"` before it hides the line. Test: a hash to an inner id focuses the `h2`.

**A15, Task 10 (allowlist and node granularity):** each `accepted` entry also names `where` (the reported location), and only an exact file, name and location match passes. Rule 11 also tests each element's `textContent` outside `data-nosnippet`, so a name split across inline elements (`<b>Cal</b> Hockley`) is caught. Tests: a second "Cal" in `<title>` still fails beside an accepted body hit, and a split name fails. Add the two § 11 cases the plan missed: a retired spoiler name planted in a `#retired-items` JSON block fails, and a `secretLabels` entry planted in an `h2` fails.

**A16, Task 10 (prove it bites, for real):** plant the name outside the wrapper, in the group `h2` of `[category].astro` or in `seo.titles.dex.contacts`, and confirm `[seo 11]`. A title inside `DexCard` is exempt, because the card sits in the wrapper. On the same scratch build, open the preview, press Show once, and confirm the console shows no CSP error. Record both in the PR body.

**A17, Task 11 (index files stay out of search):** add `X-Robots-Tag: noindex` under `/data/*` in `public/_headers`, with a public-files test. The names in the index and chunks are then kept out of search by a header, not by assumption (spec § 6). Check with `curl -I` after deploy.

**A18, Tasks 5, 8 and 11 (spec gaps):** add a non-goal to the spoiler switch spec: "Checklist lines' `spoiler` field follows the switch when the 100 % view ships." Add the § 11 cases that had no task: focus past the fill limit (Task 5, on the `Tracker.fill.test.tsx` pattern with a hash Show), the blocked line in nb (Task 5), and unique Show names on the Dex through `axeViolations` (Task 8). Add a manual NVDA pass over Settings and the Show buttons, done by me before the PR and recorded in its body.

## Pre-flight amendments

Decided or found on 11.12.2026, after the stress test and before Task 1. They win over task text and over A1-A18 where they differ.

**A19, Tasks 1, 7 and 10 (retired spoiler ids, my call of 11.12.2026):** a retired spoiler item ships in `#retired-items` as `{ hash, spoiler: true }`, never with its id or name. `hash` is the first 16 hex characters of the SHA-256 of the id (64 bits: with 10,000 ticked ids and 100 retired spoiler entries, a false match is below 1 in 10^13 per profile). This departs from spec § 3's `{ id, spoiler: true }`, because that id can name the item (P12).
- **Task 1:** `removed.ts` holds `RETIRED_HASH_HEX = 16` and the union `{ id; name } | { hash; spoiler: true }`. `retiredItems(items, hashId)` takes the hasher, so `removed.ts` never imports Node code. `retiredKey(id)` sits beside `chunkHash` in `seedDelivery.ts` (`createHash("sha256")`), and `settings.astro` passes it. `parseRetired` keeps a hashed entry only when `hash` matches `/^[0-9a-f]{16}$/`, and drops `{ id, spoiler: true }`. `removedTicks(records, retired, keys = new Set())` matches a hashed entry by `keys`. `webRetiredKey(id)` in `removed.ts` hashes with `crypto.subtle.digest`. Tests: the removed tests in Step 5 use the new shape, and the JSON holds neither id nor name. `webRetiredKey` equals `retiredKey` for `contacts/story-contact-1` and `places/kafé`. `seed.test.ts` checks that no two seed ids share a key. The `retiredItems(items)` calls in `removed.test.ts` pass `retiredKey`.
- **Task 7:** `RemovedDeps` gains `hashId?: (id: string) => Promise<string>`. `wireRemovedRow` is async already and every caller fires it with `void`, so no caller changes. It closes the store first, so a digest never holds the database open against Delete all. Then it hashes the done record ids, only when a hashed entry exists, in its own `try`: a rejection leaves the named rows listed. The page passes `webRetiredKey` when `crypto.subtle` exists, else nothing. Tests in `settings.test.ts`: a ticked hashed entry lists "A hidden item" with `lang`; with no `hashId`, or one that rejects, only the named row shows. In `settings-page.test.ts`, the doMock case also sets `spoiler: "story"` and expects `{ hash: retiredKey(first.id), spoiler: true }` with no id or name in the block. The id-list test maps only entries with an `id`.
- **Task 10:** `retiredSpoilerIds(indexText)` returns the index's retired spoiler ids, and `spoilerErrors` takes them as a fourth argument. Rule 11 fails a file whose raw text holds one: `[seo 11] <file>: retired spoiler id "<id>"`. Test: a `#retired-items` block with `{"hash":"0123456789abcdef","spoiler":true}` passes, and one with `{"id":"contacts/cal-hockley","spoiler":true}` fails.
- The hash keeps the id out of snippets and casual reading, not from someone who hashes a guessed id. The index file still holds the retired item, and A17 keeps it out of search. I accept both (spec § 10).

**A20, Tasks 4 and 5 (A8's interface):** `useSearch(state, ...)` returns `search`, so its input can't read `search.query`. `SearchSource.opened` becomes `{ query: string; ids: ReadonlySet<string> }`. `useSearch` passes `opened.ids` to `searchView` only when `opened.query` equals its own current query, else an empty set. A8's test stands.

**A21, Tasks 1 and 2 (text fixes):** in Task 1 Step 1, change the three existing error rows in place and add only the new rows; the "add these rows" block does not add them a second time. Add the spec § 11 row that a `spoiler: gate` on a category fails. `src/model/spoilers.ts` may also import `groupKey` (the Global Constraint naming only `shown` is too narrow).

**A22, Task 7 (red step):** after Task 1, the new `wireRemovedRow` test already passes apart from A12's `lang` assertion. Step 3 expects only that failure. The ul's `lang` is at `settings.astro:140`. Rename the headings test to match the group count it asserts.

**A23, Task 7 (Delete all):** `wireDeleteDialog` takes one `onDeleted`. Pass `() => { refreshRemoved?.(); syncSpoilers() }`, since `refreshRemoved` is undefined without IndexedDB. Test: after Delete all, the Spoilers box is checked.

**A24, Tasks 3 and 5 (small fixes):** in A4, `room -=` subtracts the number of rows listed, not `left`. In Task 5, spoiler Show buttons carry the class `spoiler-show` only, never `search-elsewhere-btn`, so A9's fallback can't land on a spoiler Show.

**A25, Task 6 (test 3 and the meta color):** test 3 marks the alligator and the pelican found, defines `next` in its own `describe`, imports `fixtures`, and asserts the hero it names. The hidden find's "A hidden item" text gets a class that sets the meta color token (spec § 5 Hub).

**A26, Task 8 (A13 follow-through):** Step 9 follows A13: a gate-tip page ships the module. `wireSpoilers` handles a page with no status region (`say` does nothing). `sources.astro` gets the imports it needs, as A13 lists for `[category].astro`. Drop the test `expect(spoilersPrepaintScript()).toBe(spoilersPrepaintScript())` and keep the ES5 regex test. On a persisted `pageshow`, `apply()` changes `gate.open` only when the mode changed since the last apply, so a tip the reader opened stays open.

**A27, Task 9 (A10 and a dead variable):** the Dex index root carries `data-spoiler-also-one` and `data-spoiler-also-other`, the `copy` object reads them, and `apply()` appends that sentence to the results text when matches are hidden. Test it. Call `apply()` plainly; drop `const line = apply()` and `void line`.

**A28, Task 10 (A15 follow-through):** the per-element text test skips `[data-nosnippet]` subtrees, or the body's text holds the hidden card and the inside-nosnippet test fails. Errors are deduped by file, name and `where`. The accepted-hit fixture gains `where: "body text outside data-nosnippet"`.

**A29, Task 10 (no copied normalize):** P10's premise is wrong: `integrations/markdown-price.mjs:6` already imports a `.ts` file. Import `normalize` from `../src/model/normalize.ts` instead of copying it, and drop the parity test. If the import fails at config load, go back to the copy and keep the parity test.

**A30, Task 11 (PR body and footer):** the PR body says rule 11 fails with the name in the group `h2` (A16), not in a title attribute. The footer already records A19.

**A31, all tasks:** each task's brief appends the P and A lines that name it. Read them before the task text.

**Considered and rejected:** search as a name oracle (a guessed name shows "1 match hidden"), per spec § 1 and § 5; raw-HTML and AI-fetcher discovery, my call of 11.12.2026 in spec § 10; CLS from the end-of-main pre-paint, which spec § 9 measures on real spoiler pages in the contacts PR.

## File map

| File | Change | Task |
|---|---|---|
| `src/model/seedBuild.ts` | story spoilers allowed, resolved to items, neutral-id check | 1 |
| `src/model/seedDelivery.ts` | `indexItem` carries `spoiler` | 1 |
| `src/model/trackItems.ts` | `TrackItem` picks `spoiler`, adds `spoilerHidden` | 1, 2 |
| `src/model/removed.ts` | spoiler entries without a name | 1 |
| `src/model/spoilers.ts` (new) | `forSpoilers`, `listed`, `hiddenBySpoilers`, parsing, `SpoilerStore` | 2 |
| `src/islands/seenFlag.ts` | keys and storage helpers | 2 |
| `src/scripts/delete-all.ts` | forgets both keys | 2 |
| `src/model/tracker.ts` | `spoilers` state, composed view, `showSpoilers`, refresh | 3 |
| `src/islands/buildTracker.ts` | passes `spoilerStorage` | 3 |
| `src/model/dashboard.ts` | `openItems` skips hidden items, `nextGroups` moves on | 3 |
| `src/model/search.ts` | `spoilers` matches, `opened`, `"spoilers"` empty state | 4 |
| `src/islands/tracker/useSearch.ts` | passes `opened` | 4 |
| `src/islands/tracker/ItemList.tsx` | hidden-only groups, more-hidden line | 5 |
| `src/islands/Tracker.tsx` | Show, focus, search lines, hash line, masked finds | 5 |
| `src/islands/tracker/LastFound.tsx`, `StatsRail.tsx` | masked names | 5 |
| `src/islands/hub/RecentFinds.tsx` | masked names | 6 |
| `src/pages/[locale]/settings.astro`, `src/scripts/spoiler-setting.ts` (new), `src/scripts/spoiler-setting-prepaint.ts` (new), `src/scripts/settings.ts` | Spoilers section, retired rows | 7 |
| `src/pages/[locale]/privacy.astro`, locales | privacy copy | 7 |
| `src/components/dex/SpoilerWrap.astro` (new), `src/pages/[locale]/dex/[category].astro`, `src/pages/[locale]/tracker/sources.astro`, `src/scripts/spoilers.ts` (new), `src/scripts/spoilers-prepaint.ts` (new) | wrappers, lines, pre-paint, page module | 8 |
| `src/pages/[locale]/dex/index.astro`, `src/model/dex.ts`, `src/scripts/dex-search.ts` | spoiler rows and search lines | 9 |
| `integrations/seo-check.mjs`, `integrations/spoiler-check.json` (new) | rule 11, the leak check | 10 |
| `docs/superpowers/specs/2026-11-25-category-model-design.md` | non-goal and § 8.4 | 11 |

---

### Task 1: The seed build allows story spoilers and the index carries them

Spec § 3. Today every `spoiler: story` fails the build. After this task, a story item, a story group and a story category build, their items carry `spoiler: "story"`, the index keeps it, and an id that names its spoiler item fails.

**Files:**
- Modify: `src/model/seedBuild.ts` (`extrasErrors` :221-235, `buildGroup` :266-297, `buildSeed` :391-413 and :442-450)
- Modify: `src/model/seedDelivery.ts` (`indexItem` :48-57)
- Modify: `src/model/trackItems.ts` (`TrackItem` :7-22)
- Modify: `src/model/removed.ts`
- Test: `src/model/seedBuild.test.ts`, `src/model/seedDelivery.test.ts`, `src/model/removed.test.ts`

**Interfaces:**
- Produces: every built `SeedItem` in a story category or a story group has `spoiler: "story"`; `TrackItem` and `IndexItem` have `spoiler?: Spoiler`; `RemovedItem = { id: string; name: string } | { id: string; spoiler: true }`; `retiredItems(items)` writes `{ id, spoiler: true }` for a spoiler item; `parseRetired(text)` keeps both shapes.

- [ ] **Step 1: Write the failing build tests**

In `src/model/seedBuild.test.ts`, delete these rows from the errors table (they assert the old "wait for the switch" rule): "a story spoiler item" (:260-264), "a story spoiler group" (:265-269) and "a group file in a story category" (:301-311). Change the expected messages of "a story spoiler tip" (:270-275), "a gate spoiler item" (:281-285) and "a gate spoiler group" (:286-290) to the new ones below. Then add this helper under the accessors (:10-13):

```ts
/** A story item with a neutral id, built from the pelican so its sources pass. */
const storyItem = (i: FixtureInput, id: string, name: string, extra: Record<string, unknown> = {}) => {
	const { aliases: _aliases, ...pelicanItem } = pelican(i)
	return { ...pelicanItem, id, name, ...extra }
}
const storyFile = (i: FixtureInput, group: string, items: unknown[], extra: Record<string, unknown> = {}) => {
	i.groups[`story/${group}.json`] = { group, order: 1, sort: "file", items, ...extra }
}
```

Add these rows to the errors table:

```ts
[
	"a story spoiler tip",
	(i: FixtureInput) => (pelican(i).tips = [{ text: "Look up.", spoiler: "story", sources: [ign, radar] }]),
	/animals\/pelican tip 1: a tip can't be a story spoiler; mark the item \(spoiler switch spec §3\)/,
],
[
	"a gate spoiler item",
	(i: FixtureInput) => (pelican(i).spoiler = "gate"),
	/animals\/pelican: only tips can be gate spoilers \(spoiler switch spec §3\)/,
],
[
	"a gate spoiler group",
	(i: FixtureInput) => (birds(i).spoiler = "gate"),
	/animals\/birds: only tips can be gate spoilers \(spoiler switch spec §3\)/,
],
[
	"a spoiler item whose id names it",
	(i: FixtureInput) => (pelican(i).spoiler = "story"),
	/animals\/pelican: a spoiler item's id must not name it \(pelican\) \(spoiler switch spec §3\)/,
],
[
	"a spoiler group whose id names one of its items",
	(i: FixtureInput) => storyFile(i, "lucia", [storyItem(i, "story/story-contact-1", "Lucia")]),
	/story\/lucia: a group holding spoilers must not name one \(lucia\) \(spoiler switch spec §3\)/,
],
[
	"a spoiler set whose id names one of its items",
	(i: FixtureInput) =>
		storyFile(i, "chapters", [storyItem(i, "story/story-contact-1", "Lucia", { set: "lucia" })], {
			sets: [{ id: "lucia" }],
		}),
	/story\/chapters\/lucia: a set holding spoilers must not name one \(lucia\) \(spoiler switch spec §3\)/,
],
[
	"an alias named in a spoiler id",
	(i: FixtureInput) =>
		storyFile(i, "chapters", [storyItem(i, "story/story-cal-1", "Contact One", { aliases: ["Cal"] })]),
	/story\/story-cal-1: a spoiler item's id must not name it \(cal\)/,
],
```

If the pelican's id is not `animals/pelican`, read it from `src/test/seed-fixture.ts` and adjust the regexes. If `shippedErrors` rejects a new id that is not in `shipped`, add the new ids to `i.shipped` inside the same change function.

Add a `describe("story spoilers (spoiler switch spec §3)")` block after `buildSeed accepts`:

```ts
describe("story spoilers (spoiler switch spec §3)", () => {
	it("builds a story category and marks every item in it", () => {
		const input = validInput()
		storyFile(input, "chapters", [storyItem(input, "story/story-contact-1", "Contact Lucia")], { total: 1 })
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		expect(built.categories.map((c) => c.id)).toContain("story")
		expect(built.items.find((i) => i.id === "story/story-contact-1")?.spoiler).toBe("story")
		expect(built.groups.find((g) => g.category === "story")).toMatchObject({ total: 1, spoiler: "story" })
	})
	it("lets story-contact-1 pass beside a name holding Contact", () => {
		const input = validInput()
		storyFile(input, "chapters", [storyItem(input, "story/story-contact-1", "The Contact")])
		expect(buildSeed(input).errors).toEqual([])
	})
	it("marks the items of a story group in a normal category", () => {
		const input = validInput()
		input.groups["animals/secrets.json"] = {
			group: "secrets",
			order: 99,
			sort: "file",
			spoiler: "story",
			items: [storyItem(input, "animals/story-animal-1", "Hidden Beast")],
		}
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		expect(built.items.find((i) => i.id === "animals/story-animal-1")?.spoiler).toBe("story")
		expect(built.items.find((i) => i.id.startsWith("animals/pelican"))?.spoiler).toBeUndefined()
	})
	it("accepts a story item with a neutral id in a normal group", () => {
		const input = validInput()
		birds(input).items.push(storyItem(input, "animals/story-animal-2", "Night Heron King", { spoiler: "story" }))
		expect(buildSeed(input).errors).toEqual([])
	})
})
```

If `order: 99` collides with a fixture group, pick a free number. If the name "Night Heron King" collides with the fixture heron's alias rule, rename it to "Night Owl King".

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/model/seedBuild.test.ts`
Expected: FAIL. The new rows fail on the old messages, and the `story spoilers` block fails with "story content waits for the Hide spoilers switch".

- [ ] **Step 3: Implement the build rules**

In `extrasErrors` (:221), replace the two item rules and the tip rule:

```ts
	if (input.spoiler === "gate")
		errors.push(`${id}: only tips can be gate spoilers (spoiler switch spec §3)`)
	if (input.edition === "plus")
		errors.push(`${id}: plus items wait for their tier's spec (edition spec §8)`)
	input.tips?.forEach((tip, index) => {
		if (tip.spoiler === "story")
			errors.push(
				`${id} tip ${index + 1}: a tip can't be a story spoiler; mark the item (spoiler switch spec §3)`
			)
	})
```

In `buildGroup`, add a `story: boolean` parameter after `list`, drop the story rule, reword the gate rule and mark the items:

```ts
function buildGroup(
	category: string,
	file: GroupFile,
	list: Allowlist,
	story: boolean
): { group: SeedGroup; items: SeedItem[]; errors: string[] } {
	const where = `${category}/${file.group}`
	const errors: string[] = []
	const header = tierItemSources(where, file.sources ?? [], list)
	errors.push(...header.errors)
	if (file.spoiler === "gate")
		errors.push(`${where}: only tips can be gate spoilers (spoiler switch spec §3)`)
	// A story category or group makes every item in it a story spoiler (spoiler switch spec §3).
	const spoiled = story || file.spoiler === "story"
	// ...sets, setIds, counts and the build loop stay as they are...
	const sorted = file.sort === "name" ? [...built].sort(byName) : built
	const items = spoiled ? sorted.map((item) => ({ ...item, spoiler: "story" as const })) : sorted
	errors.push(...totalErrors(where, file, items))
	const group: SeedGroup = { category, id: file.group, order: file.order, sets, counts }
	if (file.total !== undefined) group.total = file.total
	if (spoiled) group.spoiler = "story"
	else if (file.spoiler !== undefined) group.spoiler = file.spoiler
	return { group, items, errors }
}
```

In `buildSeed`, delete the `if (story.has(category)) { ...; continue }` block (:410-413), pass `story.has(category.id)` as the new last argument of `buildGroup` (:442), and run the id check after `nameErrors` (:447):

```ts
		errors.push(...nameErrors(category.id, own))
		errors.push(...spoilerIdErrors(category.id, groups.filter((g) => g.category === category.id), own))
```

Add the check beside `nameErrors`:

```ts
/** Ignored in a spoiler id: they say what kind of thing it is, never which one (spoiler switch spec §3). */
const ID_STOPWORDS = ["story", "contact", "the", "of"]

/** The words of a name or an id after the search normalize: "Jason's car" gives jason, s, car. */
function idWords(text: string): string[] {
	return normalize(text)
		.split(/[^\p{L}\p{N}]+/u)
		.filter((word) => word !== "")
}

function nameWords(items: readonly SeedItem[]): Set<string> {
	return new Set(items.flatMap((item) => [item.name, ...(item.aliases ?? [])].flatMap(idWords)))
}

/** The words of `id` that name one of `items`, leaving out the stopwords and the slugs in `skip`. */
function namedIn(id: string, items: readonly SeedItem[], skip: readonly string[]): string[] {
	const ignored = new Set([...ID_STOPWORDS, ...skip.flatMap(idWords)])
	const named = nameWords(items)
	return idWords(id).filter((word) => !ignored.has(word) && named.has(word))
}

/** Spec §3: ids show in links, shared URLs and backups, so a spoiler item's, group's or set's id
 *  never names a spoiler item. Retired items keep the id they shipped with. */
function spoilerIdErrors(category: string, groups: readonly SeedGroup[], items: readonly SeedItem[]): string[] {
	const errors: string[] = []
	const rule = "(spoiler switch spec §3)"
	const spoilers = items.filter((item) => item.spoiler === "story" && !item.retired)
	for (const item of spoilers) {
		const hits = namedIn(item.id.slice(category.length + 1), [item], [category, item.group])
		if (hits.length > 0) errors.push(`${item.id}: a spoiler item's id must not name it (${hits.join(", ")}) ${rule}`)
	}
	for (const group of groups) {
		const own = spoilers.filter((item) => item.group === group.id)
		if (own.length === 0) continue
		const hits = namedIn(group.id, own, [category])
		if (hits.length > 0)
			errors.push(`${category}/${group.id}: a group holding spoilers must not name one (${hits.join(", ")}) ${rule}`)
		for (const set of group.sets) {
			const inSet = own.filter((item) => item.set === set.id)
			if (inSet.length === 0) continue
			const setHits = namedIn(set.id, inSet, [category, group.id])
			if (setHits.length > 0)
				errors.push(
					`${category}/${group.id}/${set.id}: a set holding spoilers must not name one (${setHits.join(", ")}) ${rule}`
				)
		}
	}
	return errors
}
```

`normalize` is already imported in `seedBuild.ts` (`nameErrors` uses it). If it is not, import it from `./normalize`.

- [ ] **Step 4: Run the build tests to verify they pass**

Run: `npx vitest run src/model/seedBuild.test.ts src/model/schema.test.ts src/model/seed.test.ts`
Expected: PASS. `seed.test.ts` builds the real seed, which has no story items, so it must stay green.

- [ ] **Step 5: Write the failing index and retired-items tests**

In `src/model/seedDelivery.test.ts`, beside "carries an item's edition into the index, beside uncounted" (:99):

```ts
	it("carries a story spoiler into the index (spoiler switch spec §3)", () => {
		const input = validInput()
		const { aliases: _a, ...pelicanItem } = input.groups["animals/birds.json"].items[0]
		input.groups["story/chapters.json"] = {
			group: "chapters",
			order: 1,
			sort: "file",
			items: [{ ...pelicanItem, id: "story/story-contact-1", name: "Contact Lucia" }],
		}
		const built = buildSeed(input)
		expect(built.errors).toEqual([])
		const index = buildIndex(built, buildChunks(built.items))
		const group = index.groups.find((g) => g.category === "story")
		expect(group?.spoiler).toBe("story")
		expect(group?.items[0]).toMatchObject({ id: "story/story-contact-1", spoiler: "story" })
		expect(index.categories.find((c) => c.id === "story")?.spoiler).toBe("story")
	})
```

Read the fixture's group shape first. If `items[0]` of `animals/birds.json` is not the pelican, take the item the seedBuild tests call `pelican`.

In `src/model/removed.test.ts` (create it beside `removed.ts` if it does not exist, with the `// @vitest-environment` line left out: it runs in node):

```ts
import { describe, expect, it } from "vitest"
import { parseRetired, removedTicks, retiredItems } from "./removed"
import type { SeedItem } from "./schema"

const seedItem = (id: string, extra: Partial<SeedItem> = {}) =>
	({ id, category: "contacts", group: "contacts", name: `Name of ${id}`, status: "confirmed", sources: [], ...extra }) as SeedItem

describe("retired spoiler items (spoiler switch spec §3)", () => {
	it("writes a retired spoiler item without its name", () => {
		const out = retiredItems([
			seedItem("contacts/old", { retired: true }),
			seedItem("contacts/secret", { retired: true, spoiler: "story" }),
			seedItem("contacts/live"),
		])
		expect(out).toEqual([{ id: "contacts/old", name: "Name of contacts/old" }, { id: "contacts/secret", spoiler: true }])
		expect(JSON.stringify(out)).not.toContain("Name of contacts/secret")
	})
	it("reads both shapes back and drops anything else", () => {
		const text = JSON.stringify([
			{ id: "a", name: "A" },
			{ id: "b", spoiler: true },
			{ id: "c" },
			{ id: "d", spoiler: "yes" },
			"e",
		])
		expect(parseRetired(text)).toEqual([{ id: "a", name: "A" }, { id: "b", spoiler: true }])
	})
	it("finds a ticked spoiler entry like any other", () => {
		const records = [{ item_id: "b", done: true }] as Parameters<typeof removedTicks>[0]
		expect(removedTicks(records, [{ id: "b", spoiler: true }])).toEqual([{ id: "b", spoiler: true }])
	})
})
```

Read `ProgressRecord` in `src/model/store.ts` and `removedTicks` before writing the third test: use the record field names they use (`item_id` above is a guess to check, and fix the literal to match).

- [ ] **Step 6: Run them to verify they fail**

Run: `npx vitest run src/model/seedDelivery.test.ts src/model/removed.test.ts`
Expected: FAIL. The index item has no `spoiler`, and `retiredItems` writes the name.

- [ ] **Step 7: Implement the index field, the type and the retired shape**

`src/model/trackItems.ts`: add `| "spoiler"` to the `Pick` list of `TrackItem`, after `"edition"`.

`src/model/seedDelivery.ts`, in `indexItem` after the edition line:

```ts
	if (item.spoiler === "story") out.spoiler = "story"
```

`src/model/removed.ts`:

```ts
/** A retired item as Settings lists it. A spoiler item ships without its name (spoiler switch spec §3). */
export type RemovedItem = { id: string; name: string } | { id: string; spoiler: true }

export function retiredItems(items: SeedItem[]): RemovedItem[] {
	return items
		.filter((item) => item.retired)
		.map((item): RemovedItem =>
			item.spoiler === "story" ? { id: item.id, spoiler: true } : { id: item.id, name: item.name }
		)
}

export function parseRetired(text: string): RemovedItem[] {
	const value: unknown = JSON.parse(text)
	if (!Array.isArray(value)) throw new Error("Retired items are not a list")
	return value.filter(
		(entry): entry is RemovedItem =>
			typeof entry?.id === "string" && (typeof entry?.name === "string" || entry?.spoiler === true)
	)
}
```

`removedTicks` keeps its body. `wireRemovedRow` in `src/scripts/settings.ts` now gets a union: change its `li.textContent = item.name` to `li.textContent = "name" in item ? item.name : (row.dataset.hiddenItem ?? "")`. Task 7 adds the `data-hidden-item` attribute and its test.

- [ ] **Step 8: Run the model tests and the type check**

Run: `npx vitest run src/model && npm run check`
Expected: PASS, 0 errors.

- [ ] **Step 9: Commit**

```bash
git add src/model/seedBuild.ts src/model/seedBuild.test.ts src/model/seedDelivery.ts src/model/seedDelivery.test.ts src/model/trackItems.ts src/model/removed.ts src/model/removed.test.ts src/scripts/settings.ts
git commit -m "Allow story spoilers in the seed, carry them to the index and keep their ids neutral"
```

### Task 2: The spoiler model and its storage

Spec § 2 and § 4. One pure module marks hidden items, and the storage helpers read and write the two keys without ever throwing.

**Files:**
- Create: `src/model/spoilers.ts`
- Create: `src/model/spoilers.test.ts`
- Modify: `src/model/trackItems.ts` (`TrackItem`)
- Modify: `src/islands/seenFlag.ts`, `src/islands/seenFlag.test.ts`
- Modify: `src/scripts/delete-all.ts`, `src/scripts/delete-all.test.ts`

**Interfaces:**
- Consumes: `TrackItem.spoiler` (Task 1), `groupKey` and `shown` from `src/model/stats.ts`.
- Produces, in `src/model/spoilers.ts`:
  - `type SpoilerMode = "hide" | "show"`
  - `interface SpoilerSetting { mode: SpoilerMode; lists: string[] }`
  - `interface SpoilerStore { read(): SpoilerSetting; open(keys: readonly string[]): boolean }` (`open` returns whether the write was saved)
  - `HIDE_ALL: SpoilerSetting`
  - `parseMode(value: string | null): SpoilerMode`
  - `parseLists(text: string | null): string[]`
  - `isSpoiler(item: Pick<TrackItem, "spoiler">): boolean`
  - `spoilerLists(items: readonly TrackItem[]): Set<string>` (the group keys that hold a live spoiler item)
  - `knownSetting(setting: SpoilerSetting, known: ReadonlySet<string>): SpoilerSetting`
  - `sameSetting(a: SpoilerSetting, b: SpoilerSetting): boolean`
  - `forSpoilers<T extends TrackItem>(items: T[], mode: SpoilerMode, open: ReadonlySet<string>): T[]`
  - `listed(items: TrackItem[]): TrackItem[]`
  - `hiddenBySpoilers(items: readonly TrackItem[], id: string, setting: SpoilerSetting): TrackItem | undefined`
  - `memorySpoilers(initial?: SpoilerSetting): SpoilerStore`
- Produces, in `src/islands/seenFlag.ts`: `SPOILERS_KEY`, `SPOILER_LISTS_KEY`, `readSpoilerSetting(): SpoilerSetting`, `openSpoilerLists(keys: readonly string[]): { lists: string[]; saved: boolean }`, `writeSpoilerMode(mode: SpoilerMode): boolean`, `spoilerStorage: SpoilerStore`.
- Produces, in `TrackItem`: `spoilerHidden?: true`.

- [ ] **Step 1: Write the failing model tests**

Create `src/model/spoilers.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { forEdition } from "./edition"
import {
	forSpoilers,
	HIDE_ALL,
	hiddenBySpoilers,
	knownSetting,
	listed,
	memorySpoilers,
	parseLists,
	parseMode,
	sameSetting,
	spoilerLists,
} from "./spoilers"
import { countItems, perCategory, perGroup, recentFinds, shown } from "./stats"
import { categoryRows, findsByDay, foundToday } from "./dashboard"
import type { TrackItem } from "./trackItems"

const contact = (n: number, extra: Partial<TrackItem> = {}): TrackItem => ({
	id: `contacts/story-contact-${n}`,
	category: "contacts",
	group: "contacts",
	name: `Contact ${n}`,
	status: "confirmed",
	...extra,
})
const items: TrackItem[] = [
	contact(0),
	contact(1, { spoiler: "story" }),
	contact(2, { spoiler: "story" }),
	{ id: "story/story-beat-1", category: "story", group: "chapter-1", name: "Beat", status: "confirmed", spoiler: "story" },
	contact(9, { spoiler: "story", retired: true }),
]
const hiddenIds = (list: TrackItem[]) => list.filter((i) => i.spoilerHidden).map((i) => i.id)
const records = {
	"contacts/story-contact-1": { item_id: "contacts/story-contact-1", done: true, updated_at: "2026-12-11T10:00:00.000Z" },
}

describe("forSpoilers (spoiler switch spec §4)", () => {
	it("marks every spoiler item while the switch is on", () => {
		expect(hiddenIds(forSpoilers(items, "hide", new Set()))).toEqual([
			"contacts/story-contact-1",
			"contacts/story-contact-2",
			"story/story-beat-1",
			"contacts/story-contact-9",
		])
	})
	it("marks nothing and returns the same array with the switch off", () => {
		expect(forSpoilers(items, "show", new Set())).toBe(items)
	})
	it("leaves an opened list unmarked and hides the rest", () => {
		expect(hiddenIds(forSpoilers(items, "hide", new Set(["contacts/contacts"])))).toEqual(["story/story-beat-1"])
	})
	it("returns the same array when nothing is a spoiler", () => {
		const plain = [contact(0), contact(5)]
		expect(forSpoilers(plain, "hide", new Set())).toBe(plain)
	})
	it("runs after forEdition, so Standard never sees an Ultimate spoiler item", () => {
		const withUltimate = [...items, contact(7, { spoiler: "story", edition: "ultimate", uncounted: true })]
		const standard = forEdition(withUltimate, [], "standard").items
		expect(forSpoilers(standard, "hide", new Set()).some((i) => i.id === "contacts/story-contact-7")).toBe(false)
		const ultimate = forEdition(withUltimate, [], "ultimate").items
		expect(hiddenIds(forSpoilers(ultimate, "hide", new Set()))).toContain("contacts/story-contact-7")
		const unchosen = forEdition(withUltimate, [], undefined).items
		expect(hiddenIds(forSpoilers(unchosen, "hide", new Set()))).toContain("contacts/story-contact-7")
	})
})

describe("counts keep hidden items (spoiler switch spec §4)", () => {
	const off = forSpoilers(items, "show", new Set())
	const on = forSpoilers(items, "hide", new Set())
	const today = "2026-12-11"
	it("gives every count reader the same numbers with the switch on and off", () => {
		expect(perCategory(shown(on), records)).toEqual(perCategory(shown(off), records))
		expect(countItems(on, records)).toEqual(countItems(off, records))
		expect(perGroup(on, records)).toEqual(perGroup(off, records))
		expect(categoryRows(on, records)).toEqual(categoryRows(off, records))
		expect(foundToday(on, records, new Date("2026-12-11T12:00:00.000Z"))).toBe(
			foundToday(off, records, new Date("2026-12-11T12:00:00.000Z"))
		)
		expect(findsByDay(on, records, today, 7)).toEqual(findsByDay(off, records, today, 7))
	})
	it("keeps a hidden find in recentFinds, marked", () => {
		const [find] = recentFinds(on, records)
		expect(find?.item.id).toBe("contacts/story-contact-1")
		expect(find?.item.spoilerHidden).toBe(true)
	})
	it("counts a tick on a hidden item", () => {
		expect(countItems(on, records).done).toBe(1)
	})
})

describe("listed (spoiler switch spec §4)", () => {
	it("drops retired and hidden items, keeps opened ones", () => {
		const opened = forSpoilers(items, "hide", new Set(["contacts/contacts"]))
		expect(listed(opened).map((i) => i.id)).toEqual([
			"contacts/story-contact-0",
			"contacts/story-contact-1",
			"contacts/story-contact-2",
		])
	})
})

describe("hiddenBySpoilers (spoiler switch spec §5)", () => {
	it("names a live spoiler item whose list is closed while the switch is on", () => {
		expect(hiddenBySpoilers(items, "contacts/story-contact-1", HIDE_ALL)?.id).toBe("contacts/story-contact-1")
	})
	it("is undefined with the switch off, for an opened list, a plain item, a retired one or an unknown id", () => {
		expect(hiddenBySpoilers(items, "contacts/story-contact-1", { mode: "show", lists: [] })).toBeUndefined()
		expect(hiddenBySpoilers(items, "contacts/story-contact-1", { mode: "hide", lists: ["contacts/contacts"] })).toBeUndefined()
		expect(hiddenBySpoilers(items, "contacts/story-contact-0", HIDE_ALL)).toBeUndefined()
		expect(hiddenBySpoilers(items, "contacts/story-contact-9", HIDE_ALL)).toBeUndefined()
		expect(hiddenBySpoilers(items, "nope/x", HIDE_ALL)).toBeUndefined()
	})
})

describe("the stored setting (spoiler switch spec §2)", () => {
	it("reads show only from the exact value", () => {
		expect(parseMode("show")).toBe("show")
		for (const value of [null, "", "hide", "SHOW", "1", "true"]) expect(parseMode(value)).toBe("hide")
	})
	it("reads opened lists from a JSON array of group keys and drops the rest", () => {
		expect(parseLists('["contacts/contacts","story/chapter-1","contacts/contacts"]')).toEqual([
			"contacts/contacts",
			"story/chapter-1",
		])
		expect(parseLists(null)).toEqual([])
		expect(parseLists("not json")).toEqual([])
		expect(parseLists('{"a":1}')).toEqual([])
		expect(parseLists('[1,null,"Contacts/X","contacts","a/b/c","\\"]","contacts/ok"]')).toEqual(["contacts/ok"])
	})
	it("keeps only the lists that hold a spoiler item", () => {
		const known = spoilerLists(items)
		expect([...known]).toEqual(["contacts/contacts", "story/chapter-1"])
		expect(knownSetting({ mode: "hide", lists: ["contacts/contacts", "vehicles/cars"] }, known)).toEqual({
			mode: "hide",
			lists: ["contacts/contacts"],
		})
	})
	it("compares two settings by value", () => {
		expect(sameSetting({ mode: "hide", lists: ["a/b"] }, { mode: "hide", lists: ["a/b"] })).toBe(true)
		expect(sameSetting({ mode: "hide", lists: [] }, { mode: "show", lists: [] })).toBe(false)
		expect(sameSetting({ mode: "hide", lists: ["a/b"] }, { mode: "hide", lists: [] })).toBe(false)
	})
	it("keeps a memory store's opened lists between reads", () => {
		const store = memorySpoilers()
		expect(store.read()).toEqual(HIDE_ALL)
		expect(store.open(["contacts/contacts"])).toBe(true)
		expect(store.read().lists).toEqual(["contacts/contacts"])
	})
})
```

Read `ProgressRecord` in `src/model/store.ts` first and give `records` the exact fields it needs (`done` and `updated_at` are what `recentFinds` and `foundToday` read).

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/model/spoilers.test.ts`
Expected: FAIL with "Failed to resolve import ./spoilers".

- [ ] **Step 3: Write the module and the mark**

`src/model/trackItems.ts`, change the `TrackItem` declaration to an intersection:

```ts
/** What the tracker and the hub read of an item. A SeedItem is one too, so pages and tests pass theirs. */
export type TrackItem = Pick<
	SeedItem,
	// ...the same list as now, with "spoiler" from Task 1...
> & {
	/** Set by `forSpoilers` while the item's list is hidden. Search's `hidden` is Hide found, not this. */
	spoilerHidden?: true
}
```

Create `src/model/spoilers.ts`:

```ts
// The Hide spoilers seam (spoiler switch spec §4). Pure, Zod-free and seed-free, so islands and the
// Dex page module can import it (src/test/island-imports.test.ts). The setting lives in localStorage
// (src/islands/seenFlag.ts); this file only reads values handed to it.
import { groupKey, shown } from "./stats"
import type { TrackItem } from "./trackItems"

/** `show` means the switch is off. Anything else reads as hide, so a first visit always hides. */
export type SpoilerMode = "hide" | "show"

export interface SpoilerSetting {
	mode: SpoilerMode
	/** Opened lists as `groupKey(category, group)`. Read only while `mode` is hide. */
	lists: string[]
}

/** Where the tracker reads and saves the setting. `open` returns false when the write failed. */
export interface SpoilerStore {
	read(): SpoilerSetting
	open(keys: readonly string[]): boolean
}

export const HIDE_ALL: SpoilerSetting = Object.freeze({ mode: "hide", lists: [] }) as SpoilerSetting

/** A group key: two slugs and one slash. Anything else in the stored list is dropped. */
const LIST_KEY = /^[a-z0-9-]+\/[a-z0-9-]+$/

export function parseMode(value: string | null): SpoilerMode {
	return value === "show" ? "show" : "hide"
}

export function parseLists(text: string | null): string[] {
	if (text === null) return []
	let value: unknown
	try {
		value = JSON.parse(text)
	} catch {
		return []
	}
	if (!Array.isArray(value)) return []
	return [...new Set(value.filter((key): key is string => typeof key === "string" && LIST_KEY.test(key)))]
}

export function isSpoiler(item: Pick<TrackItem, "spoiler">): boolean {
	return item.spoiler === "story"
}

/** The lists Show can open: every group that holds a live spoiler item. */
export function spoilerLists(items: readonly TrackItem[]): Set<string> {
	const keys = new Set<string>()
	for (const item of items) if (!item.retired && isSpoiler(item)) keys.add(groupKey(item.category, item.group))
	return keys
}

/** Drops opened lists this build does not know (spec §2: unknown keys are dropped on read). */
export function knownSetting(setting: SpoilerSetting, known: ReadonlySet<string>): SpoilerSetting {
	return { mode: setting.mode, lists: setting.lists.filter((key) => known.has(key)) }
}

export function sameSetting(a: SpoilerSetting, b: SpoilerSetting): boolean {
	return a.mode === b.mode && a.lists.length === b.lists.length && a.lists.every((key) => b.lists.includes(key))
}

/**
 * Marks `spoilerHidden` on every spoiler item whose list is not open, while the switch is on. Items
 * stay in the array, so every count still reads them (spec §4). Returns the same array when it marks
 * nothing, so memos keyed on it hold.
 */
export function forSpoilers<T extends TrackItem>(items: T[], mode: SpoilerMode, open: ReadonlySet<string>): T[] {
	if (mode === "show") return items
	let marked = false
	const out = items.map((item) => {
		if (!isSpoiler(item) || open.has(groupKey(item.category, item.group))) return item
		marked = true
		return { ...item, spoilerHidden: true as const }
	})
	return marked ? out : items
}

/** What a list shows: `shown()` minus hidden spoiler items. Counts never go through this. */
export function listed(items: TrackItem[]): TrackItem[] {
	return shown(items).filter((item) => !item.spoilerHidden)
}

/** The live spoiler item `id` names while its list is hidden, for the hash-link line (spec §5). */
export function hiddenBySpoilers(
	items: readonly TrackItem[],
	id: string,
	setting: SpoilerSetting
): TrackItem | undefined {
	if (setting.mode === "show") return undefined
	const item = items.find((candidate) => candidate.id === id)
	if (!item || item.retired || !isSpoiler(item)) return undefined
	return setting.lists.includes(groupKey(item.category, item.group)) ? undefined : item
}

/** A store that keeps opened lists in memory: the tracker's default and the tests'. */
export function memorySpoilers(initial: SpoilerSetting = HIDE_ALL): SpoilerStore {
	let setting = { mode: initial.mode, lists: [...initial.lists] }
	return {
		read: () => ({ mode: setting.mode, lists: [...setting.lists] }),
		open(keys) {
			setting = { mode: setting.mode, lists: [...new Set([...setting.lists, ...keys])] }
			return true
		},
	}
}
```

If `shown` is typed `(items: TrackItem[]) => TrackItem[]`, `listed` keeps that signature as written.

- [ ] **Step 4: Run it to verify it passes**

Run: `npx vitest run src/model/spoilers.test.ts src/test/island-imports.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the failing storage tests**

In `src/islands/seenFlag.test.ts`, give the file's `memoryStorage()` stub a `removeItem: (key: string) => map.delete(key)` method. Then add:

```ts
describe("spoiler setting (spoiler switch spec §2)", () => {
	it("names the two keys", () => {
		expect(SPOILERS_KEY).toBe("rookdex.spoilers")
		expect(SPOILER_LISTS_KEY).toBe("rookdex.spoiler-lists")
	})
	it("hides with nothing stored, an unknown value or broken lists", () => {
		const map = memoryStorage()
		expect(readSpoilerSetting()).toEqual({ mode: "hide", lists: [] })
		map.set(SPOILERS_KEY, "yes")
		map.set(SPOILER_LISTS_KEY, "{")
		expect(readSpoilerSetting()).toEqual({ mode: "hide", lists: [] })
	})
	it("reads show and the opened lists", () => {
		const map = memoryStorage()
		map.set(SPOILERS_KEY, "show")
		map.set(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		expect(readSpoilerSetting()).toEqual({ mode: "show", lists: ["contacts/contacts"] })
	})
	it("keeps a list another tab opened when this one opens another", () => {
		const map = memoryStorage()
		map.set(SPOILER_LISTS_KEY, '["story/chapter-1"]')
		expect(openSpoilerLists(["contacts/contacts"])).toEqual({
			lists: ["story/chapter-1", "contacts/contacts"],
			saved: true,
		})
		expect(JSON.parse(map.get(SPOILER_LISTS_KEY) ?? "")).toEqual(["story/chapter-1", "contacts/contacts"])
	})
	it("clears the opened lists when the switch turns on", () => {
		const map = memoryStorage()
		map.set(SPOILERS_KEY, "show")
		map.set(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		expect(writeSpoilerMode("hide")).toBe(true)
		expect(map.has(SPOILERS_KEY)).toBe(false)
		expect(map.has(SPOILER_LISTS_KEY)).toBe(false)
		expect(writeSpoilerMode("show")).toBe(true)
		expect(map.get(SPOILERS_KEY)).toBe("show")
	})
	it("never throws when storage is blocked, and says the write failed", () => {
		const blocked = () => {
			throw new Error("SecurityError")
		}
		vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, removeItem: blocked })
		expect(readSpoilerSetting()).toEqual({ mode: "hide", lists: [] })
		expect(openSpoilerLists(["contacts/contacts"])).toEqual({ lists: ["contacts/contacts"], saved: false })
		expect(writeSpoilerMode("show")).toBe(false)
		expect(writeSpoilerMode("hide")).toBe(false)
		expect(spoilerStorage.open(["contacts/contacts"])).toBe(false)
	})
})
```

In `src/scripts/delete-all.test.ts` (:27-33), extend the expected `removeItem` calls with `[SPOILERS_KEY], [SPOILER_LISTS_KEY]` after `["rookdex.backup"]`, and import both keys from `../islands/seenFlag`.

- [ ] **Step 6: Run them to verify they fail**

Run: `npx vitest run src/islands/seenFlag.test.ts src/scripts/delete-all.test.ts`
Expected: FAIL with missing exports and a shorter `removeItem` call list.

- [ ] **Step 7: Write the storage helpers and Delete all**

In `src/islands/seenFlag.ts`, beside the other keys:

```ts
/** Spoiler switch spec §2: "show" while Hide spoilers is off; absent or anything else hides. */
export const SPOILERS_KEY = "rookdex.spoilers"
/** The lists the player opened while Hide spoilers is on: a JSON array of `groupKey`s. */
export const SPOILER_LISTS_KEY = "rookdex.spoiler-lists"

/** Never throws. A blocked mode read hides everything; broken lists open nothing. */
export function readSpoilerSetting(): SpoilerSetting {
	let mode: SpoilerMode
	try {
		mode = parseMode(localStorage.getItem(SPOILERS_KEY))
	} catch {
		return { mode: "hide", lists: [] }
	}
	let lists: string[] = []
	try {
		lists = parseLists(localStorage.getItem(SPOILER_LISTS_KEY))
	} catch {
		// Blocked between the two reads: no list opens.
	}
	return { mode, lists }
}

/** Reads storage again before writing, as writeChecklistItem does, so a list another tab opened stays. */
export function openSpoilerLists(keys: readonly string[]): { lists: string[]; saved: boolean } {
	const lists = [...new Set([...readSpoilerSetting().lists, ...keys])]
	try {
		localStorage.setItem(SPOILER_LISTS_KEY, JSON.stringify(lists))
		return { lists, saved: true }
	} catch {
		return { lists, saved: false }
	}
}

/** Hide removes both keys, so every opened list hides again (spec §2). False when storage refused. */
export function writeSpoilerMode(mode: SpoilerMode): boolean {
	try {
		if (mode === "show") localStorage.setItem(SPOILERS_KEY, "show")
		else {
			localStorage.removeItem(SPOILERS_KEY)
			localStorage.removeItem(SPOILER_LISTS_KEY)
		}
		return true
	} catch {
		return false
	}
}

export const spoilerStorage: SpoilerStore = {
	read: readSpoilerSetting,
	open: (keys) => openSpoilerLists(keys).saved,
}
```

Import `parseLists`, `parseMode` and the types `SpoilerMode`, `SpoilerSetting` and `SpoilerStore` from `../model/spoilers`.

In `src/scripts/delete-all.ts`, after `forget(BACKUP_KEY)`:

```ts
		forget(SPOILERS_KEY)
		forget(SPOILER_LISTS_KEY)
```

- [ ] **Step 8: Run them to verify they pass**

Run: `npx vitest run src/islands/seenFlag.test.ts src/scripts/delete-all.test.ts src/test/island-imports.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/model/spoilers.ts src/model/spoilers.test.ts src/model/trackItems.ts src/islands/seenFlag.ts src/islands/seenFlag.test.ts src/scripts/delete-all.ts src/scripts/delete-all.test.ts
git commit -m "Add the spoiler seam and its two storage keys"
```

---

### Task 3: The tracker model applies the seam

Spec § 4. The model's view runs `forEdition`, then `forSpoilers`, always from `all`, on the four paths the spec names: `editionView`, the chunk merge, the boot read and every Show. `refresh()` also re-reads the setting (Review Focus 1). What's next skips hidden items.

**Files:**
- Modify: `src/model/tracker.ts` (`TrackerState` :55-85, `TrackerDeps` :87-118, `Tracker` :125-178, `createTracker` :466+, `editionView` :522-533, chunk merge :596-603, `reread` :804+)
- Modify: `src/islands/buildTracker.ts` (:21)
- Modify: `src/model/dashboard.ts` (`openItems` :48-53, `nextGroups` :59-69)
- Test: `src/model/tracker.test.ts`, `src/model/tracker.chunks.test.ts`, `src/model/dashboard.test.ts`

**Interfaces:**
- Consumes: everything Task 2 produces in `src/model/spoilers.ts`; `spoilerStorage` from `src/islands/seenFlag.ts`.
- Produces: `TrackerState.spoilers: SpoilerSetting`; `TrackerDeps.spoilers?: SpoilerStore`; `Tracker.showSpoilers(keys: readonly string[]): { saved: boolean }`. `state.items` holds every item after both seams, hidden ones marked.

- [ ] **Step 1: Write the failing tracker tests**

In `src/model/tracker.test.ts`, after `describe("edition seam (edition spec §5)")`, add (the file's `make` returns `{ tracker }`, and `src` is the file's source fixture):

```ts
describe("spoiler seam (spoiler switch spec §4)", () => {
	const base = { status: "confirmed" as const, sources: [src] }
	const spoilerItems: SeedItem[] = [
		{ ...base, id: "contacts/story-contact-0", category: "contacts", group: "contacts", name: "Known" },
		{ ...base, id: "contacts/story-contact-1", category: "contacts", group: "contacts", name: "Secret one", spoiler: "story" },
		{ ...base, id: "contacts/story-contact-2", category: "contacts", group: "contacts", name: "Secret two", spoiler: "story" },
		{ ...base, id: "story/story-beat-1", category: "story", group: "chapter-1", name: "Beat", spoiler: "story" },
		{ ...base, id: "story/story-beat-2", category: "story", group: "chapter-2", name: "Beat two", spoiler: "story" },
		{ ...base, id: "vehicles/alpha", category: "vehicles", group: "cars", name: "Alpha" },
	]
	const story = ["story/story-beat-1", "story/story-beat-2"]
	const hidden = (t: Tracker) => t.getState().items.filter((i) => i.spoilerHidden).map((i) => i.id)
	const start = async (store: SpoilerStore = memorySpoilers(), overrides: Partial<TrackerDeps> = {}) => {
		const { tracker } = make({ items: spoilerItems, spoilers: store, ...overrides })
		await tracker.init()
		return tracker
	}

	it("hides every spoiler item at boot and keeps the counts", async () => {
		const t = await start()
		expect(hidden(t)).toEqual(["contacts/story-contact-1", "contacts/story-contact-2", ...story])
		expect(countItems(t.getState().items, {}).total).toBe(6)
		expect(perCategory(shown(t.getState().items), {}).map((c) => c.total)).toEqual([3, 2, 1])
	})

	it("hides nothing when the stored setting is show", async () => {
		const t = await start(memorySpoilers({ mode: "show", lists: [] }))
		expect(hidden(t)).toEqual([])
	})

	it("Show opens one list, saves it and leaves the others hidden", async () => {
		const store = memorySpoilers()
		const open = vi.spyOn(store, "open")
		const t = await start(store)
		expect(t.showSpoilers(["contacts/contacts"])).toEqual({ saved: true })
		expect(open).toHaveBeenCalledWith(["contacts/contacts"])
		expect(hidden(t)).toEqual(story)
		expect(t.getState().spoilers).toEqual({ mode: "hide", lists: ["contacts/contacts"] })
	})

	it("drops an unknown list on read and on Show", async () => {
		const store = memorySpoilers({ mode: "hide", lists: ["vehicles/cars", "contacts/contacts"] })
		const open = vi.spyOn(store, "open")
		const t = await start(store)
		expect(t.getState().spoilers.lists).toEqual(["contacts/contacts"])
		t.showSpoilers(["nope/nothing"])
		expect(open).toHaveBeenCalledWith([])
	})

	it("still reveals for this page when the write fails", async () => {
		const store: SpoilerStore = { read: () => ({ mode: "hide", lists: [] }), open: () => false }
		const t = await start(store)
		expect(t.showSpoilers(["contacts/contacts"])).toEqual({ saved: false })
		expect(hidden(t)).toEqual(story)
	})

	it("refresh picks up a switch flipped in another tab", async () => {
		let setting: SpoilerSetting = { mode: "hide", lists: [] }
		const t = await start({ read: () => setting, open: () => true })
		setting = { mode: "show", lists: [] }
		await t.refresh()
		expect(hidden(t)).toEqual([])
		setting = { mode: "hide", lists: [] }
		await t.refresh()
		expect(hidden(t)).toHaveLength(4)
	})

	it("a pressed chip survives when its group's items all hide", async () => {
		// Story has two groups, so chipGroups gives it a chip row.
		let setting: SpoilerSetting = { mode: "show", lists: [] }
		const t = await start({ read: () => setting, open: () => true }, { selected: ["story"], groups: ["story/chapter-1"] })
		expect(t.getState().groups).toEqual(["story/chapter-1"])
		setting = { mode: "hide", lists: [] }
		await t.refresh()
		expect(hidden(t)).toEqual(expect.arrayContaining(story))
		expect(t.getState().groups).toEqual(["story/chapter-1"])
	})

	it("a Standard profile never sees an Ultimate spoiler item, hidden or not", async () => {
		const ultimate: SeedItem = {
			...base,
			id: "contacts/story-contact-7",
			category: "contacts",
			group: "contacts",
			name: "Ultimate secret",
			spoiler: "story",
			edition: "ultimate",
			uncounted: true,
		}
		const t = await start(memorySpoilers(), { items: [...spoilerItems, ultimate] })
		await t.setEdition("standard")
		expect(t.getState().items.some((i) => i.id === ultimate.id)).toBe(false)
		t.showSpoilers(["contacts/contacts"])
		expect(t.getState().items.some((i) => i.id === ultimate.id)).toBe(false)
	})
})
```

Imports to add: `memorySpoilers`, `type SpoilerSetting`, `type SpoilerStore` from `./spoilers`; `perCategory`, `shown` from `./stats` if the file lacks them; `type Tracker` from `./tracker`. If `make`'s `selected`/`groups` overrides go through `TrackerDeps` under other names, use the names `TrackerDeps` has (`selected`, `groups`).

In `src/model/tracker.chunks.test.ts`, add a spoiler item to a local list and test the chunk merge:

```ts
describe("chunks and spoilers (spoiler switch spec §4)", () => {
	it("a chunk landing after a reveal keeps the revealed items shown", async () => {
		const withSpoiler: TrackItem[] = [
			...items,
			{ id: "wildlife/story-animal-1", category: "animals", group: "birds", name: "Secret bird", status: "confirmed", spoiler: "story" },
		]
		const { loadChunk, release } = staged()
		const tracker = make(loadChunk, [], { items: withSpoiler, spoilers: memorySpoilers() })
		const booting = tracker.init()
		release("vehicles")
		await landed(tracker, "vehicles")
		await booting
		const secret = () => tracker.getState().items.find((i) => i.id === "wildlife/story-animal-1")
		expect(secret()?.spoilerHidden).toBe(true)
		tracker.showSpoilers(["animals/birds"])
		expect(secret()?.spoilerHidden).toBeUndefined()
		release("animals")
		await landed(tracker, "animals")
		expect(secret()?.spoilerHidden).toBeUndefined()
		expect(tracker.getState().items.find((i) => i.id === "wildlife/pelican")?.precedent).toBe("GTA V")
	})
})
```

If `await booting` hangs because the boot waits for every chunk under All, release `animals` after `showSpoilers` but before awaiting `booting`, and keep the two `secret()` assertions around the release.

In `src/model/dashboard.test.ts`, add:

```ts
describe("What's next skips hidden items (spoiler switch spec §5 Hub)", () => {
	it("moves past a category whose open items are all hidden", () => {
		const list: TrackItem[] = [
			{ ...item("contacts/story-contact-1", "contacts"), category: "contacts", spoiler: "story", spoilerHidden: true },
			{ ...item("contacts/story-contact-2", "contacts"), category: "contacts", spoiler: "story", spoilerHidden: true },
			{ ...item("vehicles/alpha", "cars"), category: "vehicles" },
			{ ...item("vehicles/beta", "cars"), category: "vehicles" },
		]
		const records = { "contacts/story-contact-1": done("contacts/story-contact-1") }
		expect(closestCategory(list, records)).toBe("contacts")
		const next = nextGroups(list, records, 6)
		expect(next.map((g) => g.category)).toEqual(["vehicles"])
		expect(next[0]?.items.some((i) => i.spoilerHidden)).toBe(false)
	})
})
```

Use the file's own `item(id, group, extra)` helper and its record builder (it may be named differently than `done`; reuse whatever `dashboard.test.ts` uses to build a found record).

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/model/tracker.test.ts src/model/tracker.chunks.test.ts src/model/dashboard.test.ts`
Expected: FAIL. `spoilers` is not a dep, `showSpoilers` is not a function, and What's next still lists contacts.

- [ ] **Step 3: Implement the model seam**

In `src/model/tracker.ts`:

1. Import `forSpoilers`, `knownSetting`, `memorySpoilers`, `sameSetting`, `spoilerLists` and the types `SpoilerSetting`, `SpoilerStore` from `./spoilers`.
2. `TrackerState`: add, after `edition?`:
   ```ts
   	/** Hide spoilers and the opened lists, as read at boot, on refresh and after each Show (spoiler switch spec §4). */
   	spoilers: SpoilerSetting
   ```
3. `TrackerDeps`: add `/** The Hide spoilers setting; in memory and hiding when absent. */ spoilers?: SpoilerStore`.
4. `Tracker`: add
   ```ts
   	/** Opens these lists on this device and shows their items. `saved` is false when storage refused. */
   	showSpoilers(keys: readonly string[]): { saved: boolean }
   ```
5. In `createTracker`, beside `const seedGroups = ...` and `let all = deps.items`:
   ```ts
   	const spoilerStore = deps.spoilers ?? memorySpoilers()
   	// Fixed for the page: Show can only open a list that holds a spoiler item.
   	const knownLists = spoilerLists(deps.items)
   	const readSpoilers = (): SpoilerSetting => knownSetting(spoilerStore.read(), knownLists)
   	/** Both seams, always from `all`: edition first, so Standard never sees an Ultimate spoiler item. */
   	const viewItems = (edition: Edition | undefined, spoilers: SpoilerSetting) => {
   		const view = forEdition(all, seedGroups, edition)
   		return { groups: view.groups, items: forSpoilers(view.items, spoilers.mode, new Set(spoilers.lists)) }
   	}
   ```
   Add `spoilers: readSpoilers()` to the initial state object.
6. Replace `editionView`:
   ```ts
   /** Items, group headers and chips for `edition` and `spoilers`, worked out from every item (edition
    *  spec §5, spoiler switch spec §4). Chips read `shown()`, so the switch never changes a chip row. */
   function editionView(edition: Edition | undefined, spoilers: SpoilerSetting = state.spoilers): Partial<TrackerState> {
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
   ```
   `chipGroups` and `chipSets` keep `shown()` (plan P1). Leave them as they are.
7. In the chunk merge, replace `items: forEdition(all, seedGroups, state.edition).items` with `items: viewItems(state.edition, state.spoilers).items`.
8. In `reread` (:804), as the first statement inside `guard(async () => {`, before the attempt loop:
   ```ts
   			// Another tab may have flipped the switch (spoiler switch spec §10): apply it on return.
   			const spoilers = readSpoilers()
   			if (!sameSetting(spoilers, state.spoilers)) set(editionView(state.edition, spoilers))
   ```
   If `reread` returns before this point when the store is not open, put the two lines before `if (!isOpen()) return` so a refresh before boot does nothing harmful: `state.edition` is undefined then and `editionView` still works on `all`.
9. In the returned object, beside `setEdition`:
   ```ts
   		showSpoilers(keys) {
   			const wanted = keys.filter((key) => knownLists.has(key))
   			const saved = spoilerStore.open(wanted)
   			// A saved write reads storage again, so a list another tab opened shows here too.
   			const stored = saved ? readSpoilers() : state.spoilers
   			const lists = [...new Set([...stored.lists, ...state.spoilers.lists, ...wanted])]
   			set(editionView(state.edition, { mode: stored.mode, lists }))
   			return { saved }
   		},
   ```
   It is synchronous on purpose: Task 5 wraps it in `flushSync` and moves focus right after.

The tick announcement in `setDoneFor` keeps `countItems(state.items.filter(...))` (plan P2).

In `src/islands/buildTracker.ts`, pass `spoilers: spoilerStorage` (import from `./seenFlag`) in the `createTracker` deps. The hub and the tracker both build through it.

In `src/model/dashboard.ts`, `openItems`:

```ts
function openItems(items: TrackItem[], records: Records, category: string): TrackItem[] {
	// A hidden spoiler item is never suggested (spoiler switch spec §5 Hub); counts keep it.
	const open = countable(items).filter(
		(item) => item.category === category && !item.spoilerHidden && !records[item.id]?.done
	)
	return [...groupItems(open).values()].flat()
}
```

and in `nextGroups`, skip a category with nothing to list:

```ts
		const open = openItems(items, records, category)
		if (open.length === 0) continue
```

Keep the rest of both functions as they are.

- [ ] **Step 4: Run them to verify they pass**

Run: `npx vitest run src/model src/islands/hub/Dashboard.test.tsx src/islands/hub/WhatsNext.test.tsx`
Expected: PASS. If an existing hub test expected a "0 left" group, read it: a category with no open items was only pushed when it was done, and `rankCategories` already ranks those last. Report any such test instead of changing its expectation silently.

- [ ] **Step 5: Run the whole suite and the type check**

Run: `npm test && npm run check`
Expected: PASS, 0 errors. Every test that builds a tracker without a `spoilers` dep gets the in-memory store, which hides nothing in a seed with no spoiler items.

- [ ] **Step 6: Commit**

```bash
git add src/model/tracker.ts src/model/tracker.test.ts src/model/tracker.chunks.test.ts src/islands/buildTracker.ts src/model/dashboard.ts src/model/dashboard.test.ts
git commit -m "Run the spoiler seam in the tracker model and keep hidden items out of What's next"
```

### Task 4: Search counts hidden matches per list

Spec § 5 Search. `searchView` never lists a hidden item and never counts one in `elsewhere`. It reports them per list in `spoilers` instead, and a search Show reveals given ids for as long as the query stands.

**Files:**
- Modify: `src/model/search.ts` (`SearchInput` :61-78, `SearchView` :80-87, `EmptyState` :89, `searchView` :128-193, `emptyState` :196-201)
- Modify: `src/islands/tracker/useSearch.ts` (`SearchSource`, `viewOf`, the `view` memo)
- Test: `src/model/search.test.ts`

**Interfaces:**
- Consumes: `TrackItem.spoilerHidden` (Task 2), `groupKey` from `./stats`.
- Produces:
  - `interface SpoilerMatch { key: string; category: string; group: string; ids: string[] }` (`key` is `groupKey`, `ids` in seed order)
  - `SearchView.spoilers: SpoilerMatch[]`, in seed order of each list's first match
  - `SearchInput.opened?: ReadonlySet<string>` (ids a search Show revealed)
  - `EmptyState` gains `"spoilers"`
  - `SearchSource` gains `opened?: ReadonlySet<string>`

- [ ] **Step 1: Write the failing tests**

In `src/model/search.test.ts`, change `const empty = { visible: [], elsewhere: 0, hiddenCount: 0 }` (:275) to add `spoilers: []`, then add:

```ts
describe("hidden spoiler matches (spoiler switch spec §5)", () => {
	const secret = (id: string, group: string, name: string) =>
		({ ...item(id, group, name), spoiler: "story", spoilerHidden: true }) as TrackItem
	const list: TrackItem[] = [
		...items,
		secret("contacts/story-contact-1", "contacts", "Secret Pelican Friend"),
		secret("contacts/story-contact-2", "contacts", "Secret Boss"),
		secret("story/story-beat-1", "chapter-1", "Secret beat"),
	]
	const run = (input: Partial<Parameters<typeof searchView>[0]>) =>
		searchView({
			items: list,
			selected: [],
			groups: [],
			query: "",
			hidden: new Set(),
			terms,
			itemTerms: {},
			...input,
		})

	it("never lists a hidden item and never counts it elsewhere", () => {
		const view = run({ query: "pelican", selected: ["vehicles"] })
		expect(view.visible).toEqual([])
		expect(view.elsewhere).toBe(1)
		expect(view.spoilers).toEqual([
			{ key: "contacts/contacts", category: "contacts", group: "contacts", ids: ["contacts/story-contact-1"] },
		])
	})

	it("gives the spoilers empty state when hidden items are the only matches", () => {
		const view = run({ query: "boss", selected: ["vehicles"] })
		expect(view.elsewhere).toBe(0)
		expect(view.spoilers[0]?.ids).toEqual(["contacts/story-contact-2"])
		expect(emptyState(view, "boss")).toBe("spoilers")
	})

	it("gives one entry per list, in seed order", () => {
		expect(run({ query: "secret" }).spoilers.map((m) => [m.key, m.ids.length])).toEqual([
			["contacts/contacts", 2],
			["story/chapter-1", 1],
		])
	})

	it("lists opened ids like any other match and leaves the rest counted", () => {
		const view = run({ query: "secret", opened: new Set(["contacts/story-contact-1", "contacts/story-contact-2"]) })
		expect(view.visible.map((i) => i.id)).toEqual(["contacts/story-contact-1", "contacts/story-contact-2"])
		expect(view.spoilers.map((m) => m.key)).toEqual(["story/chapter-1"])
	})

	it("with no query, counts hidden items inside the filters only", () => {
		expect(run({ selected: ["story"] }).spoilers.map((m) => m.key)).toEqual(["story/chapter-1"])
		expect(run({}).spoilers.map((m) => m.key)).toEqual(["contacts/contacts", "story/chapter-1"])
	})

	it("skips a category whose text has not landed, as the list does", () => {
		expect(run({ revealed: new Set(["vehicles"]) }).spoilers).toEqual([])
	})

	it("keeps no-match when nothing matches at all", () => {
		const view = run({ query: "zzz" })
		expect(view.spoilers).toEqual([])
		expect(emptyState(view, "zzz")).toBe("no-match")
	})
})
```

If `itemTerms: {}` does not satisfy the `SearchTerms` type, pass `ITEM_TERMS` as the file's other tests do.

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/model/search.test.ts`
Expected: FAIL. `spoilers` is undefined and hidden items show in `visible`.

- [ ] **Step 3: Implement**

In `src/model/search.ts`:

```ts
/** A list (group) with hidden spoiler matches: counted, never listed (spoiler switch spec §5). */
export interface SpoilerMatch {
	/** `groupKey(category, group)` */
	key: string
	category: string
	group: string
	/** The matching hidden ids, in seed order. */
	ids: string[]
}
```

`SearchInput`: add `/** Ids a search Show revealed, while the query stands. */ opened?: ReadonlySet<string>`.
`SearchView`: add `/** Hidden spoiler matches per list. With no query, only those inside the filters. */ spoilers: SpoilerMatch[]`.
`EmptyState`: `"none" | "elsewhere" | "all-found" | "spoilers" | "no-match"`.

In `searchView`, destructure `opened`, and replace the loop (:176-192):

```ts
	const spoilers = new Map<string, SpoilerMatch>()
	for (const item of items) {
		// The list never shows a retired item, so no count may include one.
		if (item.retired) continue
		if (queryWords.length > 0 && !hasAllNormalized(queryWords, [searchText(item, terms, itemTerms)])) continue
		// A category under All is never narrowed by chips.
		const inside = all || isInside(item)
		if (item.spoilerHidden && !opened?.has(item.id)) {
			// Counted per list and never named; never in `elsewhere` either (spoiler switch spec §5).
			if (inside && revealed && !revealed.has(item.category)) continue
			if (!inside && queryWords.length === 0) continue
			const key = groupKey(item.category, item.group)
			const match = spoilers.get(key) ?? { key, category: item.category, group: item.group, ids: [] }
			match.ids.push(item.id)
			spoilers.set(key, match)
			continue
		}
		if (!inside) {
			if (queryWords.length > 0 && !hidden.has(item.id)) elsewhere++
		} else if (revealed && !revealed.has(item.category)) continue
		else if (hidden.has(item.id)) hiddenCount++
		else visible.push(item)
	}
	return { visible, elsewhere, hiddenCount, spoilers: [...spoilers.values()] }
```

Import `groupKey` from `./stats` if `search.ts` does not have it. Keep the code before the loop as it is.

`emptyState`:

```ts
export function emptyState(view: SearchView, query: string): EmptyState {
	if (view.visible.length > 0) return "none"
	if (view.elsewhere > 0) return "elsewhere"
	if (view.hiddenCount > 0) return "all-found"
	if (normalize(query) === "") return "none"
	// Only hidden items match: the search lines say how many, never which (spoiler switch spec §5).
	return view.spoilers.length > 0 ? "spoilers" : "no-match"
}
```

In `src/islands/tracker/useSearch.ts`:

```ts
export type SearchSource = Pick<
	TrackerState,
	"status" | "profileId" | "items" | "records" | "selected" | "groups" | "sets" | "revealed"
> & {
	/** Ids a search Show revealed while the current query stands (spoiler switch spec §5). */
	opened?: ReadonlySet<string>
}
```

Pass `opened: source.opened` into both `searchView` calls (in `viewOf` and in the `view` memo), and add `source.opened` to the memo's dependency list.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/model/search.test.ts src/model/search.cache.test.ts src/islands/Tracker.search.test.tsx && npm run check`
Expected: PASS, 0 errors. Fix any other `SearchView` literal `astro check` names by adding `spoilers: []`.

- [ ] **Step 5: Commit**

```bash
git add src/model/search.ts src/model/search.test.ts src/islands/tracker/useSearch.ts
git commit -m "Count hidden spoiler matches per list in search, never in the list or elsewhere"
```

---

### Task 5: The tracker shows hidden lists, Show, search lines and the hash-link line

Spec § 5 Tracker, § 7, § 8. Plan P5, P6, P7 and P9 apply here.

**Files:**
- Modify: `src/islands/tracker/ItemList.tsx` (`CategoryCards`, `listCards` :27-58, `Props` :80-120, the cut plan :182-197, group JSX :251-336)
- Modify: `src/islands/Tracker.tsx` (state and search wiring near :178-267, arrival effect :343-368, `saveEdition` :570-581, results area :999-1075)
- Modify: `src/islands/tracker/LastFound.tsx` (:42-44), `src/islands/tracker/StatsRail.tsx` (:94-96)
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Modify: `src/styles/global.css` (`.tracker-results > ...` :1421-1423, new `.spoiler-line`)
- Create: `src/islands/Tracker.spoilers.test.tsx`

**Interfaces:**
- Consumes: `Tracker.showSpoilers` and `TrackerState.spoilers` (Task 3), `SearchView.spoilers`, `SpoilerMatch`, `"spoilers"` empty state and `SearchSource.opened` (Task 4), `hiddenBySpoilers` (Task 2).
- Produces: `listCards(items, order, groupMeta, hiddenIds?: ReadonlySet<string>)`, whose groups carry `hidden: number`. Copy keys `spoilers.more.{one,other}`, `spoilers.search.{one,other}`, `spoilers.searchNone.{one,other}`, `spoilers.show`, `spoilers.showNamed`, `spoilers.showLink`, `spoilers.shown.{one,other}`, `spoilers.link`, `spoilers.hiddenItem`, `spoilers.blocked`. Tasks 6 to 9 reuse them.

- [ ] **Step 1: Add the copy**

In `src/locales/en.json` and `src/locales/nb.json`, after the `edition.*` keys, in the same order in both files:

| Key | en | nb |
|---|---|---|
| `spoilers.more.one` | `1 more hidden as a spoiler` | `1 til er skjult som spoiler` |
| `spoilers.more.other` | `{count} more hidden as spoilers` | `{count} til er skjult som spoilere` |
| `spoilers.search.one` | `1 match hidden in {list}` | `1 treff er skjult i {list}` |
| `spoilers.search.other` | `{count} matches hidden in {list}` | `{count} treff er skjult i {list}` |
| `spoilers.searchNone.one` | `No results you can see. 1 is hidden as a spoiler.` | `Ingen treff du kan se. 1 er skjult som spoiler.` |
| `spoilers.searchNone.other` | `No results you can see. {count} are hidden as spoilers.` | `Ingen treff du kan se. {count} er skjult som spoilere.` |
| `spoilers.show` | `Show` | `Vis` |
| `spoilers.showNamed` | `Show {count} hidden in {list}` | `Vis {count} skjulte i {list}` |
| `spoilers.showLink` | `Show the linked item` | `Vis den lenkede tingen` |
| `spoilers.shown.one` | `1 item shown` | `1 ting vises` |
| `spoilers.shown.other` | `{count} items shown` | `{count} ting vises` |
| `spoilers.link` | `This item is hidden as a spoiler.` | `Denne er skjult som spoiler.` |
| `spoilers.hiddenItem` | `A hidden item` | `En skjult ting` |
| `spoilers.blocked` | `Couldn't save. Your browser blocks storage, so spoilers stay hidden on the next page.` | `Kunne ikke lagre. Nettleseren blokkerer lagring, så spoilere er skjult igjen på neste side.` |

The Norwegian lines are drafts for my read (spec § 8).

- [ ] **Step 2: Write the failing UI tests**

Create `src/islands/Tracker.spoilers.test.tsx`. Copy the imports, the `src` source fixture and the `seedProfile` helper from `src/islands/Tracker.edition.test.tsx` (:1-57), and the `stubIntersection` setup from `Tracker.fill.test.tsx` where a test needs the fill limit.

```tsx
// @vitest-environment jsdom
const contact = (n: number, name: string, extra: Partial<SeedItem> = {}): SeedItem => ({
	id: `contacts/story-contact-${n}`,
	category: "contacts",
	group: "contacts",
	name,
	status: "confirmed",
	sources: [src],
	...extra,
})
const spoilerItems: SeedItem[] = [
	contact(0, "Known"),
	contact(1, "Secret one", { spoiler: "story" }),
	contact(2, "Secret two", { spoiler: "story" }),
	{ id: "story/story-beat-1", category: "story", group: "chapter-1", name: "Secret beat", status: "confirmed", sources: [src], spoiler: "story" },
	{ id: "vehicles/alpha", category: "vehicles", group: "cars", name: "Alpha", status: "confirmed", sources: [src] },
]
const status = () => screen.getByRole("status")
const ready = () => renderReady(<Tracker locale="en" />, "Alpha")

beforeEach(() => {
	resetBrowser()
	installSeed(spoilerItems)
	Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
	cleanup()
	window.history.replaceState(null, "", "/")
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe("hidden lists (spoiler switch spec §5)", () => {
	it("ends each list with a more-hidden line and names no hidden item", async () => {
		await ready()
		expect(await screen.findByText("2 more hidden as spoilers")).toBeTruthy()
		expect(screen.getByText("1 more hidden as a spoiler")).toBeTruthy()
		expect(document.body.textContent).not.toMatch(/Secret/)
		expect(document.getElementById("group-story/chapter-1")).not.toBeNull()
		expect(screen.queryByText("Nothing here yet.")).toBeNull()
	})

	it("a category whose items are all hidden renders its header and lines", async () => {
		window.history.replaceState(null, "", "/en/tracker/?show=story")
		await renderReady(<Tracker locale="en" />, undefined)
		expect(await screen.findByText("1 more hidden as a spoiler")).toBeTruthy()
		expect(screen.queryByText("Nothing here yet.")).toBeNull()
	})

	it("Show opens the list, focuses its first item, announces and saves", async () => {
		await ready()
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-1"))
		expect(screen.getByLabelText("Secret two")).toBeTruthy()
		expect(screen.queryByText("2 more hidden as spoilers")).toBeNull()
		expect(screen.getByText("1 more hidden as a spoiler")).toBeTruthy()
		await waitFor(() => expect(status().textContent).toBe("2 items shown"))
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBe('["contacts/contacts"]')
	})

	it("still reveals and says why when storage refuses the write", async () => {
		await ready()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("QuotaExceededError")
		})
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(screen.getByLabelText("Secret one")).toBeTruthy()
		await waitFor(() =>
			expect(status().textContent).toBe(
				"2 items shown Couldn't save. Your browser blocks storage, so spoilers stay hidden on the next page."
			)
		)
	})

	it("gives every Show button its own name", async () => {
		await ready()
		const names = (await screen.findAllByRole("button", { name: /^Show / })).map((b) => b.getAttribute("aria-label") ?? b.textContent)
		expect(new Set(names).size).toBe(names.length)
	})

	it("masks a hidden find in Last found", async () => {
		await seedProfile()
		await markDone("contacts/story-contact-1")
		await ready()
		expect(document.querySelector(".last-found-name")?.textContent).toBe("A hidden item")
		expect(document.body.textContent).not.toMatch(/Secret one/)
	})
})

describe("a link to a hidden item (spoiler switch spec §5)", () => {
	it("says why without the name, and Show focuses the item", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-2")
		await ready()
		const line = await waitFor(() => {
			const found = document.querySelector(".spoiler-hidden")
			expect(found).toBeTruthy()
			return found as HTMLElement
		})
		expect(line.textContent).not.toMatch(/Secret/)
		await waitFor(() => expect(status().textContent).toBe("This item is hidden as a spoiler."))
		fireEvent.click(within(line).getByRole("button", { name: "Show the linked item" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-2"))
		expect(document.querySelector(".spoiler-hidden")).toBeNull()
	})

	it("focuses an item in a closed group", async () => {
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-2")
		await ready()
		const summary = document.getElementById("group-contacts/contacts")?.closest("summary") as HTMLElement
		fireEvent.click(summary)
		await waitFor(() => expect(summary.closest("details")?.open).toBe(false))
		fireEvent.click(await screen.findByRole("button", { name: "Show the linked item" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-2"))
	})

	it("wins over the edition line, then hands focus to it", async () => {
		installSeed([...spoilerItems, contact(7, "Ultimate secret", { spoiler: "story", edition: "ultimate", uncounted: true })])
		window.history.replaceState(null, "", "/en/tracker/#item-contacts/story-contact-7")
		await seedProfile("standard")
		await ready()
		await waitFor(() => expect(document.querySelector(".spoiler-hidden")).toBeTruthy())
		expect(document.querySelector(".edition-hidden")).toBeNull()
		await waitFor(() => expect(status().textContent).toBe("This item is hidden as a spoiler."))
		expect(status().textContent).not.toMatch(/Ultimate secret/)
		fireEvent.click(screen.getByRole("button", { name: "Show the linked item" }))
		const edition = await waitFor(() => {
			const found = document.querySelector(".edition-hidden button")
			expect(found).toBeTruthy()
			return found
		})
		expect(document.activeElement).toBe(edition)
	})
})

describe("search and hidden items (spoiler switch spec §5)", () => {
	it("says how many match per list and never lists them", async () => {
		await ready()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "secret" } })
		expect(await screen.findByText("2 matches hidden in Contacts")).toBeTruthy()
		expect(screen.getByText("1 match hidden in chapter-1")).toBeTruthy()
		expect(screen.queryByLabelText("Secret one")).toBeNull()
		expect(screen.queryByText(/No match for/)).toBeNull()
	})

	it("Show reveals only the matched items, writes nothing, and leaves the other list hidden", async () => {
		await ready()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "secret" } })
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		expect(document.activeElement).toBe(document.getElementById("item-contacts/story-contact-1"))
		expect(screen.getByText("1 match hidden in chapter-1")).toBeTruthy()
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBeNull()
	})

	it("clearing the query hides search-revealed items again and keeps their ticks", async () => {
		await ready()
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "secret" } })
		fireEvent.click(await screen.findByRole("button", { name: "Show 2 hidden in Contacts" }))
		fireEvent.click(screen.getByLabelText("Secret one"))
		await waitFor(() => expect((screen.getByLabelText("Secret one") as HTMLInputElement).checked).toBe(true))
		fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } })
		await waitFor(() => expect(screen.queryByLabelText("Secret one")).toBeNull())
		expect(screen.getByText("2 more hidden as spoilers")).toBeTruthy()
		expect(document.querySelector('[aria-labelledby="cat-contacts"] .cat-count')?.textContent).toMatch(/^1 of 3/)
	})
})
```

Fill in two helpers at the top of the file:
- `markDone(id)`: open the store and write a done record for profile `p1`, the same way `src/islands/hub/Dashboard.test.tsx`'s `seed()` does (it calls `setDone(db, "p1", id, true, date)`; import `setDone` from the module that test imports it from, without its `vi.mock`).
- `renderReady(ui, undefined)`: if `renderReady` needs a checkbox name, add a small local `renderSettled()` that renders and waits for `.tracker[aria-busy="false"]`, as `renderReady` does before its checkbox step.

Read `SearchBar.tsx` for the search field's role: if it is not `searchbox`, use its label. Read the `.cat-count` markup and adjust the selector so the last test reads the Contacts category count. Import `SPOILER_LISTS_KEY` from `./seenFlag`.

- [ ] **Step 3: Run them to verify they fail**

Run: `npx vitest run src/islands/Tracker.spoilers.test.tsx`
Expected: FAIL. No more-hidden line renders, and hidden items are missing from the list with no trace.

- [ ] **Step 4: Give `listCards` and `ItemList` hidden-only groups and the line**

In `ItemList.tsx`:

```ts
export interface CategoryCards {
	category: string
	/** `hidden`: spoiler items in this group that get the more-hidden line (spoiler switch spec §5). */
	groups: { group: string; sections: SetSection<TrackItem>[]; hidden: number }[]
}

const NO_IDS: ReadonlySet<string> = new Set()

/** `items` holds the listed cards plus, in seed order, the hidden items in `hiddenIds`. A hidden item
 *  never becomes a card; it counts toward its group's line, so a group of hidden items still shows. */
export function listCards(
	items: readonly TrackItem[],
	order: readonly string[],
	groupMeta: ReadonlyMap<string, { sets: SetMeta[] }>,
	hiddenIds: ReadonlySet<string> = NO_IDS
): CategoryCards[] {
	// ...byCategory as now...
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
```

If `setSections([], sets)` returns sections with no items, filter them out (`.filter((s) => s.items.length > 0)`) so a hidden-only group renders no empty set.

`Props`: add

```ts
	/** Hidden spoiler items inside `items` that only count toward their group's line (spec §5). */
	hiddenIds: ReadonlySet<string>
	/** The line's Show: opens the group's list (`groupKey`). */
	onShowSpoilers: (key: string) => void
	plural: Translator["plural"]
```

Pass `hiddenIds` to `listCards` at :163. In the cut plan (:184-197), carry `hidden` through:

```tsx
		const shownGroups = (cards.get(category) ?? []).flatMap(({ group, sections: parts, hidden }) => {
			const key = groupKey(category, group)
			if (closed.has(key)) return cut ? [] : [{ group, key, parts: [], hidden }]
			// ...kept as now...
			// A group of hidden items spends none of the limit; it shows while no card before it was cut.
			return kept.length > 0 || (hidden > 0 && !cut) ? [{ group, key, parts: kept, hidden }] : []
		})
```

In the group JSX, give the `section` an id for `aria-controls`, and render the line as the last child of the group's `details`, after `parts.map(...)`:

```tsx
<section key={group} id={`list-${groupId}`} className="item-group" aria-labelledby={`group-${category}/${group}`}>
	{/* ...details, summary and parts as now... */}
		{hidden > 0 && (
			<p className="spoiler-line">
				<span>{plural("spoilers.more", hidden)}</span>
				<button type="button" className="spoiler-show" aria-controls={`list-${groupId}`} onClick={() => onShowSpoilers(groupId)}>
					<span aria-hidden="true">{t("spoilers.show")}</span>
					<span className="visually-hidden">
						{t("spoilers.showNamed", { count: hidden, list: groupLabel(group) })}
					</span>
				</button>
			</p>
		)}
```

`groupId` is the existing `groupKey(category, group)` variable in that block; use whatever name it has there.

- [ ] **Step 5: Wire the tracker**

In `Tracker.tsx`:

1. Search Show state, declared before the `useSearch` call:
   ```tsx
   const NO_OPENED: ReadonlySet<string> = new Set()   // module level
   // Ids a search Show revealed. They hide again when the query changes (spoiler switch spec §5).
   const [opened, setOpened] = useState<{ query: string; ids: ReadonlySet<string> }>({ query: "", ids: NO_OPENED })
   ```
   Pass `{ ...state, opened: opened.ids }` as the search source. After `useSearch`, reset on a new query:
   ```tsx
   useEffect(() => {
   	setOpened((old) => (old.query === search.query || old.ids.size === 0 ? old : { query: search.query, ids: NO_OPENED }))
   }, [search.query])
   ```
2. The list's items. After `shownCards` (:212):
   ```tsx
   const searching = normalize(search.query) !== ""
   // Without a query, each list with hidden items ends in a more-hidden line; with one, the search lines
   // speak instead (spoiler switch spec §5).
   const lineIds = useMemo(
   	() => (searching ? NO_OPENED : new Set(search.view.spoilers.flatMap((match) => match.ids))),
   	[searching, search.view.spoilers]
   )
   const listItems = useMemo(() => {
   	if (lineIds.size === 0) return shownCards
   	const listedIds = new Set(shownCards.map((item) => item.id))
   	return state.items.filter((item) => listedIds.has(item.id) || lineIds.has(item.id))
   }, [lineIds, shownCards, state.items])
   ```
   Pass `items={listItems}`, `hiddenIds={lineIds}`, `onShowSpoilers={showList}` and `plural={plural}` to `ItemList`. `cardsTo` keeps `listCards(shownCards, ...)`.
3. The latest render's helpers for handlers that run right after a `flushSync`:
   ```tsx
   const latestView = useRef({ reveal, shownCards })
   useLayoutEffect(() => {
   	latestView.current = { reveal, shownCards }
   })
   ```
4. The two Show handlers, beside `jumpTo`:
   ```tsx
   /** A list's Show, from its line or from the hash-link line (spoiler switch spec §5, §7). */
   function showList(key: string, focusId?: string) {
   	const revealed = state.items.filter((item) => item.spoilerHidden && groupKey(item.category, item.group) === key)
   	let saved = true
   	flushSync(() => {
   		saved = tracker.showSpoilers([key]).saved
   	})
   	// The line that held the button is gone now; focus moves in this same task (plan P5).
   	const ids = new Set(revealed.map((item) => item.id))
   	const target = focusId ?? latestView.current.shownCards.find((item) => ids.has(item.id))?.id
   	const box = target ? latestView.current.reveal(target) : null
   	if (box) arriveAt(box)
   	else focusFallback(key)
   	const line = plural("spoilers.shown", revealed.length)
   	live.say(saved ? line : `${line} ${t("spoilers.blocked")}`)
   }

   /** A search line's Show: these ids only, while the query stands, never saved. */
   function showMatches(match: SpoilerMatch) {
   	flushSync(() =>
   		setOpened((old) => ({
   			query: search.query,
   			ids: new Set([...(old.query === search.query ? old.ids : []), ...match.ids]),
   		}))
   	)
   	const target = latestView.current.shownCards.find((item) => match.ids.includes(item.id))
   	const box = target ? latestView.current.reveal(target.id) : null
   	if (box) arriveAt(box)
   	// Revealed outside the filters, they join the elsewhere line (plan P7).
   	else document.querySelector<HTMLElement>(".search-elsewhere-btn")?.focus()
   	live.say(plural("spoilers.shown", match.ids.length))
   }

   /** Nothing revealed is on screen: the edition line, else the group's summary, else Hide found (plan P6). */
   function focusFallback(key: string) {
   	const target =
   		document.querySelector<HTMLElement>(".edition-hidden button") ??
   		document.getElementById(`group-${key}`)?.closest("summary") ??
   		document.querySelector<HTMLElement>(HIDE_FOUND_SELECTOR)
   	target?.focus()
   }
   ```
   `HIDE_FOUND_SELECTOR` is the Hide found switch in `SearchBar.tsx`. Read it: if the control has no stable class or id, add `data-hide-found` to it and use `"[data-hide-found]"`. Add a test beside the others: "focuses Hide found when every revealed item is found and hidden" (mark both contacts done with `markDone`, set `localStorage.setItem(HIDE_FOUND_KEY, "1")` before `ready()`, press Show, expect focus on that control).
5. The hash link (:887-888 and the arrival effect :363):
   ```tsx
   // A hidden spoiler item wins over the edition: its line never names it (spoiler switch spec §5).
   const spoilerArrival = dataReady && arrival ? hiddenBySpoilers(allItems, arrival, state.spoilers) : undefined
   const hiddenArrival = !spoilerArrival && dataReady && arrival ? hiddenByEdition(allItems, arrival, state.edition) : undefined
   ```
   In the arrival effect, replace the two lines after `if (box) return arriveAt(box)`:
   ```tsx
   			const current = tracker.getState()
   			if (hiddenBySpoilers(allItems, arrival ?? "", current.spoilers)) live.say(t("spoilers.link"))
   			else {
   				const hidden = hiddenByEdition(allItems, arrival ?? "", current.edition)
   				if (hidden) live.say(hiddenLine(hidden.name))
   			}
   ```
   `saveEdition` (:575) reads `hiddenArrival`, which is now undefined while the spoiler line shows, so it needs no change: that is the third place.
   Render the spoiler line right before the edition line (:1012):
   ```tsx
   {spoilerArrival && (
   	<p className="hint spoiler-hidden">
   		<span>{t("spoilers.link")}</span>{" "}
   		<button type="button" onClick={() => showList(groupKey(spoilerArrival.category, spoilerArrival.group), spoilerArrival.id)}>
   			<span aria-hidden="true">{t("spoilers.show")}</span>
   			<span className="visually-hidden">{t("spoilers.showLink")}</span>
   		</button>
   	</p>
   )}
   ```
6. The search lines, right after the elsewhere line (:1068-1075):
   ```tsx
   {listSettled && searching && search.view.spoilers.map((match) => {
   	const list = seedLabel(t, "group", match.group)
   	return (
   		<p key={match.key} className="search-elsewhere spoiler-search">
   			<span>{plural("spoilers.search", match.ids.length, { list })}</span>{" "}
   			<button type="button" className="search-elsewhere-btn spoiler-show" onClick={() => showMatches(match)}>
   				<span aria-hidden="true">{t("spoilers.show")}</span>
   				<span className="visually-hidden">{t("spoilers.showNamed", { count: match.ids.length, list })}</span>
   			</button>
   		</p>
   	)
   })}
   ```
   Give the spoiler buttons a class other than `search-elsewhere-btn` if `focusFallback`'s elsewhere lookup would pick one of them up: use `className="spoiler-show"` only and keep the elsewhere button the only `.search-elsewhere-btn`.
7. `resultsText` (:624): before the `emptyText` fallback,
   ```tsx
   	if (kind === "spoilers")
   		return plural("spoilers.searchNone", view.spoilers.reduce((sum, match) => sum + match.ids.length, 0))
   ```
   `emptyText` returns `undefined` for `"spoilers"` already (it only handles two kinds).
8. Masked finds (plan P9). `LastFound` and `StatsRail` get a `hiddenLabel: string` prop (`t("spoilers.hiddenItem")`), and print it in place of the name for a hidden find, without `lang`:
   ```tsx
   {find.item.spoilerHidden ? (
   	<span className="last-found-name">{hiddenLabel}</span>
   ) : (
   	<span className="last-found-name" lang={itemLang}>{find.item.name}</span>
   )}
   ```
   (`find-name` in `StatsRail`.) A hidden find is never in `shownCards`, so `jumpable` already keeps Last found from jumping to it.

Imports: `flushSync` from `react-dom`, `useLayoutEffect`, `hiddenBySpoilers` from `../model/spoilers`, `normalize` and `type SpoilerMatch` from `../model/search`, `groupKey` from `../model/stats`.

- [ ] **Step 6: Style the lines**

In `src/styles/global.css`, add `.tracker-results > .spoiler-hidden` to the margin rule at :1421-1423, and mobile-first:

```css
/* The more-hidden line at a list's end (spoiler switch spec §5): text plus Show, never color alone. */
.spoiler-line {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: var(--space-2);
	margin: var(--space-2) 0 0;
	color: var(--text-muted);
	font-size: 0.875rem;
}
.spoiler-line .spoiler-show,
.spoiler-search .spoiler-show {
	min-height: var(--tap);
}
```

Match the button's look to `.search-elsewhere-btn` (read its rules and reuse them through a shared selector instead of copying values).

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx vitest run src/islands`
Expected: PASS, the existing tracker suites included.

- [ ] **Step 8: Measure the new lines**

Run `npm run build && npm run preview`, open `/en/tracker/` with a temporary spoiler item in a scratch seed only if one is needed to see the line, and measure the more-hidden line, the search line and the hash-link line at 320, 768 and 1280 px and at 200 % text (CDP `Page.setFontSizes`): the Show button is 44 px tall, its text sits on the line's baseline, and nothing clips. Revert any scratch seed before committing. The full width and locale sweep is the contacts PR's (spec § 9).

- [ ] **Step 9: Commit**

```bash
git add src/islands/tracker/ItemList.tsx src/islands/Tracker.tsx src/islands/tracker/LastFound.tsx src/islands/tracker/StatsRail.tsx src/islands/tracker/SearchBar.tsx src/locales/en.json src/locales/nb.json src/styles/global.css src/islands/Tracker.spoilers.test.tsx
git commit -m "Show hidden lists, search lines and the hash-link line in the tracker"
```

### Task 6: The hub masks hidden finds

Spec § 5 Hub. What's next already skips hidden items (Task 3), and the counts keep them. Recent finds names a hidden find "A hidden item".

**Files:**
- Modify: `src/islands/hub/RecentFinds.tsx` (:40-55)
- Test: `src/islands/hub/Dashboard.test.tsx`

**Interfaces:**
- Consumes: `spoilers.hiddenItem` (Task 5), `TrackItem.spoilerHidden`, `spoilerStorage` through `buildTracker` (Task 3).

- [ ] **Step 1: Write the failing tests**

In `src/islands/hub/Dashboard.test.tsx`, add a spoiler item to the seed the file installs for these tests only (`installSeed([...fixtures, secret])` after `resetBrowser()`, where `secret` is `{ id: "wildlife/story-animal-1", category: "animals", group: "birds", name: "Secret bird", status: "confirmed", sources: [...], spoiler: "story" }` with the sources copied from `src/test/tracker-fixtures.tsx`), then:

```tsx
describe("hidden finds (spoiler switch spec §5 Hub)", () => {
	beforeEach(() => installSeed([...fixtures, secret]))

	it("reads A hidden item with the switch on", async () => {
		await seed(["Player 1"], { "wildlife/story-animal-1": "2026-11-20T10:00:00Z" })
		await ready()
		const first = document.querySelector(".dash-recent .recent li")
		expect(first?.querySelector(".recent-name")).toHaveTextContent("A hidden item")
		expect(first?.querySelector(".recent-name")?.getAttribute("lang")).toBeNull()
		expect(document.body.textContent).not.toMatch(/Secret bird/)
	})

	it("names it with the switch off", async () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		await seed(["Player 1"], { "wildlife/story-animal-1": "2026-11-20T10:00:00Z" })
		await ready()
		expect(document.querySelector(".dash-recent .recent-name")).toHaveTextContent("Secret bird")
	})

	it("names the closest category by counts while What's next moves past hidden items", async () => {
		await seed(["Player 1"], { "wildlife/pelican": "2026-11-20T10:00:00Z" })
		await ready()
		const titles = within(next()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)
		expect(titles.some((title) => title?.startsWith("Animals"))).toBe(false)
		expect(document.body.textContent).not.toMatch(/Secret bird/)
	})
})
```

The third test assumes the fixture's only open animal is the alligator plus the secret bird. Read `fixtures` in `src/test/tracker-fixtures.tsx`, and mark every other animal found in `seed()` so the only open animal is the hidden one. If `hub.everythingFound` then shows, assert on that instead of the headings. Import `SPOILERS_KEY` from `../seenFlag` and `installSeed`, `fixtures` from the fixtures file.

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/islands/hub/Dashboard.test.tsx`
Expected: FAIL. Recent finds prints "Secret bird".

- [ ] **Step 3: Mask the name**

In `RecentFinds.tsx`:

```tsx
{find.item.spoilerHidden ? (
	<span className="recent-name">{t("spoilers.hiddenItem")}</span>
) : (
	<span className="recent-name" lang={seedLang(locale)}>
		{find.item.name}
	</span>
)}
```

The place line (`recent-meta`) keeps "Animals · Birds": group labels are neutral (spec § 10). Check the hub's other name readers: `nameOf` in `Dashboard.tsx` (:162) names an item for the toast and the announcement after a tick or Undo, and only What's next rows can be ticked there, which are never hidden, so it needs no change. Say so in the commit body.

- [ ] **Step 4: Run them to verify they pass**

Run: `npx vitest run src/islands/hub`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/islands/hub/RecentFinds.tsx src/islands/hub/Dashboard.test.tsx
git commit -m "Name a hidden find A hidden item on the hub"
```

---

### Task 7: The Settings switch, retired spoiler rows and the privacy copy

Spec § 2, § 3, § 5 Settings, § 8. Plan P3 applies.

**Files:**
- Create: `src/scripts/spoiler-setting.ts`, `src/scripts/spoiler-setting.test.ts`
- Create: `src/scripts/spoiler-setting-prepaint.ts`, `src/scripts/spoiler-setting-prepaint.test.ts`
- Modify: `src/pages/[locale]/settings.astro` (frontmatter :28-30, new section between General :36 and Data :56, `[data-removed-row]`, page module :286-366)
- Modify: `src/pages/[locale]/privacy.astro` (`UPDATED` :17)
- Modify: `src/locales/en.json`, `src/locales/nb.json`
- Modify: `src/styles/global.css` (only if the row needs a rule the checklist row lacks)
- Test: `src/test/settings-page.test.ts`, `src/test/privacy-page.test.ts`, the test file that covers `wireRemovedRow` (grep `wireRemovedRow` under `src`)

**Interfaces:**
- Consumes: `readSpoilerSetting`, `writeSpoilerMode`, `SPOILERS_KEY` (Task 2); `spoilers.blocked`, `spoilers.hiddenItem` (Task 5); `RemovedItem` union (Task 1).
- Produces: `wireSpoilerSetting(section: HTMLElement, win: { addEventListener(type: "pageshow", listener: () => void): void }): () => void` (returns a re-sync function); `spoilerSettingPrepaintScript(): string`.

- [ ] **Step 1: Add the copy**

| Key | en | nb |
|---|---|---|
| `settings.spoilers.heading` | `Spoilers` | `Spoilere` |
| `settings.spoilers.label` | `Hide spoilers` | `Skjul spoilere` |
| `settings.spoilers.hint` | `Story items stay hidden until you show them. Counts always include them.` | `Ting fra historien er skjult til du viser dem. Tellingene tar dem alltid med.` |
| `settings.spoilers.hidden` | `Spoilers hidden` | `Spoilere er skjult` |
| `settings.spoilers.shown` | `Spoilers shown` | `Spoilere vises` |

Privacy (spec § 8), changed in place:
- `privacy.storedChoices` en: after "whether Hide found is on in the tracker," insert " whether spoilers are shown, and which hidden lists you opened,". nb: after "om Skjul funnet er på i oversikten," insert " om spoilere vises, og hvilke skjulte lister du har åpnet,".
- `privacy.deleteBody` en: after "whether Hide found is on," insert " whether spoilers are shown and which hidden lists you opened,". nb: after "om Skjul funnet er på," insert " om spoilere vises og hvilke skjulte lister du har åpnet,".
- `src/pages/[locale]/privacy.astro`: set `UPDATED` to the day this task is committed (`date +%Y-%m-%d`), and move it again to the merge date if the PR merges on a later day.

- [ ] **Step 2: Write the failing script tests**

Create `src/scripts/spoiler-setting-prepaint.test.ts` (jsdom), on the pattern of `settings-prepaint.test.ts`:

```ts
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILERS_KEY } from "../islands/seenFlag"
import { spoilerSettingPrepaintScript } from "./spoiler-setting-prepaint"

function run() {
	document.body.innerHTML = `<section><input type="checkbox" checked data-spoiler-switch><script></script></section>`
	const script = document.querySelector("script") as HTMLScriptElement
	vi.spyOn(document, "currentScript", "get").mockReturnValue(script)
	new Function(spoilerSettingPrepaintScript())()
	return document.querySelector("[data-spoiler-switch]") as HTMLInputElement
}

describe("Settings pre-paint (spoiler switch spec §2)", () => {
	beforeEach(() => localStorage.clear())
	afterEach(() => vi.restoreAllMocks())
	it("unchecks the switch for a stored show", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		expect(run().checked).toBe(false)
	})
	it("keeps it checked for anything else, or blocked storage", () => {
		localStorage.setItem(SPOILERS_KEY, "SHOW")
		expect(run().checked).toBe(true)
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		expect(run().checked).toBe(true)
	})
	it("does nothing without a current script", () => {
		vi.spyOn(document, "currentScript", "get").mockReturnValue(null)
		expect(() => new Function(spoilerSettingPrepaintScript())()).not.toThrow()
	})
})
```

Create `src/scripts/spoiler-setting.test.ts` (jsdom):

```ts
// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"
import { wireSpoilerSetting } from "./spoiler-setting"

let pageshow: () => void = () => {}
function mount() {
	document.body.innerHTML = `
		<section data-spoilers data-hidden="Spoilers hidden" data-shown="Spoilers shown" data-blocked="Couldn't save.">
			<input type="checkbox" checked data-spoiler-switch>
			<p role="status" data-spoiler-status></p>
		</section>`
	const section = document.querySelector("section") as HTMLElement
	const sync = wireSpoilerSetting(section, { addEventListener: (_type, listener) => (pageshow = listener) })
	return {
		box: section.querySelector("input") as HTMLInputElement,
		status: section.querySelector("[data-spoiler-status]") as HTMLElement,
		sync,
	}
}
const flip = (box: HTMLInputElement) => {
	box.checked = !box.checked
	box.dispatchEvent(new Event("change"))
}

describe("the Settings switch (spoiler switch spec §2)", () => {
	beforeEach(() => {
		localStorage.clear()
		vi.restoreAllMocks()
	})
	it("saves show at once and says so", () => {
		const { box, status } = mount()
		flip(box)
		expect(localStorage.getItem(SPOILERS_KEY)).toBe("show")
		expect(status.textContent).toBe("Spoilers shown")
	})
	it("turning it on clears the opened lists", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		localStorage.setItem(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		const { box, status } = mount()
		box.checked = false
		flip(box)
		expect(localStorage.getItem(SPOILERS_KEY)).toBeNull()
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBeNull()
		expect(status.textContent).toBe("Spoilers hidden")
	})
	it("says the write failed when storage refuses it", () => {
		const { box, status } = mount()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		flip(box)
		expect(status.textContent).toBe("Couldn't save.")
	})
	it("a restored page shows the stored mode, not the restored box", () => {
		const { box } = mount()
		localStorage.setItem(SPOILERS_KEY, "show")
		box.checked = true
		pageshow()
		expect(box.checked).toBe(false)
	})
	it("the returned sync reads storage again after Delete all", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		const { box, sync } = mount()
		localStorage.clear()
		sync()
		expect(box.checked).toBe(true)
	})
})
```

In the `wireRemovedRow` test file, add a case: a retired spoiler entry `{ id, spoiler: true }` that the profile ticked lists as the row's `data-hidden-item` text ("A hidden item"), next to a named one. Build it the way that file's existing "lists the ticked retired items" case does, and give the row `data-hidden-item="A hidden item"`.

- [ ] **Step 3: Run them to verify they fail**

Run: `npx vitest run src/scripts`
Expected: FAIL with missing modules, and the removed row prints an empty string.

- [ ] **Step 4: Write the scripts**

`src/scripts/spoiler-setting-prepaint.ts`:

```ts
// Unchecks the Hide spoilers switch before first paint when the stored value is "show" (spoiler
// switch spec §2). ES5; its hash goes into the CSP by hand, and seo-check rule 10 guards it.
import { SPOILERS_KEY } from "../islands/seenFlag"

export function spoilerSettingPrepaintScript(): string {
	return [
		"(function () {",
		"  var script = document.currentScript;",
		"  var section = script && script.parentNode;",
		"  if (!section) return;",
		'  var box = section.querySelector("[data-spoiler-switch]");',
		"  if (!box) return;",
		"  try {",
		`    if (localStorage.getItem(${JSON.stringify(SPOILERS_KEY)}) === "show") box.checked = false;`,
		"  } catch (e) {}",
		"})();",
	].join("\n")
}
```

`src/scripts/spoiler-setting.ts`:

```ts
// The Spoilers section on Settings (spoiler switch spec §2). The box is checked while spoilers hide.
import { readSpoilerSetting, writeSpoilerMode } from "../islands/seenFlag"

/** Returns a sync that reads storage again; the page runs it after Delete all. */
export function wireSpoilerSetting(
	section: HTMLElement,
	win: { addEventListener(type: "pageshow", listener: () => void): void }
): () => void {
	const box = section.querySelector<HTMLInputElement>("[data-spoiler-switch]")
	const status = section.querySelector<HTMLElement>("[data-spoiler-status]")
	if (!box || !status) return () => {}
	const sync = () => {
		box.checked = readSpoilerSetting().mode === "hide"
	}
	box.addEventListener("change", () => {
		const mode = box.checked ? "hide" : "show"
		const saved = writeSpoilerMode(mode)
		const said = mode === "hide" ? section.dataset.hidden : section.dataset.shown
		status.textContent = (saved ? said : section.dataset.blocked) ?? ""
	})
	// The browser may restore a stale box on Back; storage is what holds (plan Review Focus 3).
	win.addEventListener("pageshow", sync)
	return sync
}
```

In `src/scripts/settings.ts`, the `wireRemovedRow` line from Task 1 already reads `row.dataset.hiddenItem`.

- [ ] **Step 5: Run them to verify they pass**

Run: `npx vitest run src/scripts`
Expected: PASS.

- [ ] **Step 6: Write the failing page tests**

In `src/test/settings-page.test.ts`:
- The headings test (:20-24) expects `["General", "Spoilers", "Your data", "About"]`.
- Add:

```ts
describe("the Spoilers section (spoiler switch spec §2)", () => {
	it("ships a checked switch with its hint, its status region and its pre-paint", async () => {
		const doc = await settings("en")
		const section = doc.querySelector('section[aria-labelledby="settings-spoilers"]') as HTMLElement
		const box = section.querySelector<HTMLInputElement>("input[type=checkbox][data-spoiler-switch]")
		expect(box?.checked).toBe(true)
		expect(box?.getAttribute("autocomplete")).toBe("off")
		expect(section.querySelector("label")?.textContent?.trim()).toBe("Hide spoilers")
		const hint = doc.getElementById(box?.getAttribute("aria-describedby") ?? "")
		expect(hint?.textContent).toBe("Story items stay hidden until you show them. Counts always include them.")
		expect(section.querySelector('[role="status"][data-spoiler-status]')).not.toBeNull()
		expect(section.querySelector("script")?.textContent).toBe(spoilerSettingPrepaintScript())
		expect(section.dataset.blocked).toBe(
			"Couldn't save. Your browser blocks storage, so spoilers stay hidden on the next page."
		)
	})
	it("speaks Norwegian on nb", async () => {
		const doc = await settings("nb")
		expect(doc.querySelector("#settings-spoilers")?.textContent).toBe("Spoilere")
		expect(doc.querySelector("[data-spoiler-switch]")?.closest("label")?.textContent?.trim()).toBe("Skjul spoilere")
	})
	it("gives the retired row its hidden-item text", async () => {
		const doc = await settings("en")
		expect(doc.querySelector<HTMLElement>("[data-removed-row]")?.dataset.hiddenItem).toBe("A hidden item")
	})
})
```

The axe test (:494-503) already unhides `main`; it now covers the new row too.

In `src/test/privacy-page.test.ts`, add one assertion each that the en and nb stored-choices paragraphs contain "whether spoilers are shown" and "om spoilere vises".

- [ ] **Step 7: Run them to verify they fail**

Run: `npx vitest run src/test/settings-page.test.ts src/test/privacy-page.test.ts`
Expected: FAIL. No Spoilers section.

- [ ] **Step 8: Build the section**

In `settings.astro` frontmatter, beside the Data pre-paint:

```ts
const spoilerPrepaint = spoilerSettingPrepaintScript()
Astro.csp?.insertScriptHash(scriptHash(spoilerPrepaint))
```

Between the General section and the Data section:

```astro
<section
	class="settings-group"
	aria-labelledby="settings-spoilers"
	data-spoilers
	data-hidden={t("settings.spoilers.hidden")}
	data-shown={t("settings.spoilers.shown")}
	data-blocked={t("spoilers.blocked")}
>
	<h2 id="settings-spoilers">{t("settings.spoilers.heading")}</h2>
	<div class="rows">
		<div class="row spoiler-row">
			<label class="check-label">
				<input type="checkbox" checked autocomplete="off" data-spoiler-switch aria-describedby="spoiler-hint" />
				<span class="check-text">{t("settings.spoilers.label")}</span>
			</label>
			<p class="row-note" id="spoiler-hint">{t("settings.spoilers.hint")}</p>
			<p class="row-status" role="status" data-spoiler-status></p>
		</div>
	</div>
	{/* Unchecks the switch before first paint for a stored "show" (scripts/spoiler-setting-prepaint.ts). */}
	<script is:inline set:html={spoilerPrepaint}></script>
</section>
```

Read the Data section's `.rows`, `.row` and `.row-note` rules and the hub's `.check-label` rules (`global.css:3604-3628`) first. Reuse them; add a `.spoiler-row` rule only for what they lack (the row stacks the label, the hint and the status, mobile-first). The label row is at least `var(--tap)` tall.

On `[data-removed-row]`, add `data-hidden-item={t("spoilers.hiddenItem")}`.

In the page module script, import `wireSpoilerSetting` and wire it before the Data rows:

```ts
const spoilerSection = document.querySelector<HTMLElement>("[data-spoilers]")
const syncSpoilers = spoilerSection ? wireSpoilerSetting(spoilerSection, window) : () => {}
```

and call `syncSpoilers()` where Delete all finishes (the callback that runs `refreshRemoved`), so the box shows checked again after both keys are gone.

- [ ] **Step 9: Run the page tests, the suite and the type check**

Run: `npx vitest run src/test && npm test && npm run check`
Expected: PASS, 0 errors.

- [ ] **Step 10: Measure the row**

`npm run build && npm run preview`, open `/en/settings/` and `/nb/settings/` at 320, 768 and 1280 px and at 200 % text. The checkbox label row is 44 px or more, the checkbox and its label share one center line, the hint sits under the label, and the status line shows only after a change. Screenshot to `.superpowers/` for the PR.

- [ ] **Step 11: Commit**

```bash
git add src/scripts/spoiler-setting.ts src/scripts/spoiler-setting.test.ts src/scripts/spoiler-setting-prepaint.ts src/scripts/spoiler-setting-prepaint.test.ts src/scripts/settings.ts src/pages/[locale]/settings.astro src/pages/[locale]/privacy.astro src/locales/en.json src/locales/nb.json src/styles/global.css src/test/settings-page.test.ts src/test/privacy-page.test.ts
git commit -m "Add the Hide spoilers switch to Settings and the two new values to the privacy page"
```

Add the `wireRemovedRow` test file to the `git add` line.

---

### Task 8: Dex category and Sources pages ship spoiler cards hidden

Spec § 5 Dex, Sources page, Unlock tips; § 7. Plan P5, P8 and P11 apply.

**Files:**
- Create: `src/components/dex/SpoilerWrap.astro`, `src/components/dex/SpoilerLine.astro`, `src/components/dex/SpoilerStatus.astro`
- Create: `src/scripts/spoilers-prepaint.ts`, `src/scripts/spoilers-prepaint.test.ts`
- Create: `src/scripts/spoilers.ts`, `src/scripts/spoilers.test.ts`
- Modify: `src/pages/[locale]/dex/[category].astro`, `src/pages/[locale]/tracker/sources.astro`
- Modify: `src/locales/en.json`, `src/locales/nb.json` (`spoilers.moreIn.{one,other}`)
- Test: `src/test/dex-page.test.ts`, the Sources page test (grep `sources.astro` under `src/test`)

**Interfaces:**
- Consumes: `SPOILERS_KEY`, `SPOILER_LISTS_KEY`, `readSpoilerSetting`, `openSpoilerLists` (Task 2); `groupKey`; `isSpoiler` (Task 2); `spoilers.*` copy (Task 5); `openAncestors` from `src/islands/tracker/hash.ts`.
- Produces: `spoilersPrepaintScript(): string`; `wireSpoilers(doc: Document, win: SpoilerWindow): void` with `SpoilerWindow = { location: { hash: string }; addEventListener(type: "pageshow" | "hashchange", listener: (event: { persisted?: boolean }) => void): void }`. The markup contract below; Task 10's leak check relies on the `data-nosnippet` wrapper.

**Markup contract** (both pages):
- A spoiler card or entry: `<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="<groupKey>">` around the `DexCard` or the `article.source-entry`. `data-nosnippet` only works on `div`, `span` and `section`.
- A list's line: `<p class="spoiler-line" data-spoiler-line="<groupKey>">` with the text, then `<button type="button" class="spoiler-show" hidden data-spoiler-show="<groupKey>" aria-controls="<the list's card ids>">` holding `<span aria-hidden="true">Show</span><span class="visually-hidden">Show 9 hidden in Contacts</span>`. The line itself ships visible, so a visitor without JavaScript reads it with no dead button.
- Once per page, after the lede: `<p class="hint spoiler-hidden" hidden data-spoiler-link><span>This item is hidden as a spoiler.</span> <button type="button" data-spoiler-link-show>…</button></p>` and `<p class="visually-hidden" role="status" data-spoiler-status data-one="1 item shown" data-other="{count} items shown" data-blocked="Couldn't save. …"></p>`.

- [ ] **Step 1: Add the copy**

| Key | en | nb |
|---|---|---|
| `spoilers.moreIn.one` | `1 more hidden in {list}` | `1 til er skjult i {list}` |
| `spoilers.moreIn.other` | `{count} more hidden in {list}` | `{count} til er skjult i {list}` |

- [ ] **Step 2: Write the failing pre-paint tests**

Create `src/scripts/spoilers-prepaint.test.ts` (jsdom):

```ts
// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"
import { spoilersPrepaintScript } from "./spoilers-prepaint"

const PAGE = `
	<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="contacts/contacts"><article id="contacts/story-contact-1"><h3>A</h3></article></div>
	<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="story/chapter-1"><article id="story/story-beat-1"><h3>B</h3></article></div>
	<p data-spoiler-line="contacts/contacts">2 more</p>
	<p data-spoiler-line="story/chapter-1">1 more</p>
	<details class="tip-gate"><summary>Show the tip</summary><div data-nosnippet>Tip</div></details>`

function run() {
	document.body.innerHTML = PAGE
	new Function(spoilersPrepaintScript())()
	const wrap = (key: string) => (document.querySelector(`[data-spoiler-list="${key}"]`) as HTMLElement).hidden
	const line = (key: string) => (document.querySelector(`[data-spoiler-line="${key}"]`) as HTMLElement).hidden
	const gate = (document.querySelector(".tip-gate") as HTMLDetailsElement).open
	return { wrap, line, gate }
}

describe("Dex pre-paint (spoiler switch spec §5)", () => {
	beforeEach(() => {
		localStorage.clear()
		vi.restoreAllMocks()
	})
	it("keeps everything hidden with nothing stored", () => {
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(true)
		expect(page.line("contacts/contacts")).toBe(false)
		expect(page.gate).toBe(false)
	})
	it("shows everything and opens unlock tips with the switch off", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(false)
		expect(page.wrap("story/chapter-1")).toBe(false)
		expect(page.line("story/chapter-1")).toBe(true)
		expect(page.gate).toBe(true)
	})
	it("shows only an opened list", () => {
		localStorage.setItem(SPOILER_LISTS_KEY, '["contacts/contacts"]')
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(false)
		expect(page.line("contacts/contacts")).toBe(true)
		expect(page.wrap("story/chapter-1")).toBe(true)
		expect(page.gate).toBe(false)
	})
	it.each([
		["invalid JSON", "{"],
		["a non-array", '{"contacts/contacts":true}'],
		["a key holding a quote and bracket", '["\\"]","contacts/contacts\\"]"]'],
		["a prototype key", '["__proto__","constructor"]'],
	])("opens nothing for %s", (_name, stored) => {
		localStorage.setItem(SPOILER_LISTS_KEY, stored)
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(true)
		expect(page.wrap("story/chapter-1")).toBe(true)
	})
	it("still honors show when the lists are broken (plan P11)", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		localStorage.setItem(SPOILER_LISTS_KEY, "{")
		expect(run().wrap("contacts/contacts")).toBe(false)
	})
	it("leaves everything hidden when storage throws", () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		const page = run()
		expect(page.wrap("contacts/contacts")).toBe(true)
		expect(page.gate).toBe(false)
	})
	it("is the same text in every build, so its hash holds", () => {
		expect(spoilersPrepaintScript()).toBe(spoilersPrepaintScript())
		expect(spoilersPrepaintScript()).not.toMatch(/=>|\bconst\b|\blet\b|`/)
	})
})
```

- [ ] **Step 3: Run it to verify it fails, then write the script**

Run: `npx vitest run src/scripts/spoilers-prepaint.test.ts` (FAIL: missing module).

Create `src/scripts/spoilers-prepaint.ts`:

```ts
// Before first paint on the Dex and Sources pages: shows the spoiler lists the player opened, or
// every list and every unlock tip with the switch off (spoiler switch spec §5). ES5, no selector
// built from stored text, and any throw while reading the mode leaves everything hidden. The lists
// are read in their own try, so broken list JSON still honors "show" (plan P11). Its hash goes into
// the CSP by hand; seo-check rule 10 guards it.
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"

export function spoilersPrepaintScript(): string {
	return [
		"(function () {",
		"  var show = false;",
		"  try {",
		`    show = localStorage.getItem(${JSON.stringify(SPOILERS_KEY)}) === "show";`,
		"  } catch (e) {",
		"    return;",
		"  }",
		"  var open = Object.create(null);",
		"  try {",
		`    var stored = JSON.parse(localStorage.getItem(${JSON.stringify(SPOILER_LISTS_KEY)}) || "[]");`,
		'    if (Object.prototype.toString.call(stored) === "[object Array]") {',
		"      for (var i = 0; i < stored.length; i++) {",
		'        if (typeof stored[i] === "string") open[stored[i]] = true;',
		"      }",
		"    }",
		"  } catch (e) {}",
		"  function shows(key) {",
		"    return show || open[key] === true;",
		"  }",
		'  var wraps = document.querySelectorAll("[data-spoiler-list]");',
		"  for (var j = 0; j < wraps.length; j++) {",
		'    if (shows(wraps[j].getAttribute("data-spoiler-list"))) wraps[j].hidden = false;',
		"  }",
		'  var lines = document.querySelectorAll("[data-spoiler-line]");',
		"  for (var k = 0; k < lines.length; k++) {",
		'    if (shows(lines[k].getAttribute("data-spoiler-line"))) lines[k].hidden = true;',
		"  }",
		"  if (!show) return;",
		'  var gates = document.querySelectorAll("details.tip-gate");',
		"  for (var g = 0; g < gates.length; g++) gates[g].open = true;",
		"})();",
	].join("\n")
}
```

`Object.create(null)` keeps `__proto__` and `constructor` plain keys, so `open[key] === true` holds only for stored strings. Run the test again: PASS.

- [ ] **Step 4: Write the failing page-module tests**

Create `src/scripts/spoilers.test.ts` (jsdom):

```ts
// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../islands/seenFlag"
import { wireSpoilers } from "./spoilers"

const PAGE = `
	<p class="hint spoiler-hidden" hidden data-spoiler-link><span>This item is hidden as a spoiler.</span> <button type="button" data-spoiler-link-show>Show</button></p>
	<p class="visually-hidden" role="status" data-spoiler-status data-one="1 item shown" data-other="{count} items shown" data-blocked="Couldn't save."></p>
	<section><h2>Contacts</h2>
		<details class="item-set" open><summary><h3>Set</h3></summary>
			<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="contacts/contacts"><article id="contacts/story-contact-1"><h4>One</h4></article></div>
			<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="contacts/contacts"><article id="contacts/story-contact-2"><h4>Two</h4></article></div>
		</details>
		<p class="spoiler-line" data-spoiler-line="contacts/contacts">2 more <button type="button" hidden data-spoiler-show="contacts/contacts">Show</button></p>
	</section>
	<section><h2>Other</h2>
		<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list="vehicles/contacts"><article id="vehicles/story-car-1"><h3>Car</h3></article></div>
		<p class="spoiler-line" data-spoiler-line="vehicles/contacts">1 more <button type="button" hidden data-spoiler-show="vehicles/contacts">Show</button></p>
	</section>`

const listeners: Record<string, (event: { persisted?: boolean }) => void> = {}
function mount(hash = "") {
	document.body.innerHTML = PAGE
	wireSpoilers(document, {
		location: { hash },
		addEventListener: (type, listener) => (listeners[type] = listener),
	})
}
const wrap = (id: string) => (document.getElementById(id)?.parentElement as HTMLElement).hidden
const status = () => document.querySelector("[data-spoiler-status]")?.textContent
const show = (key: string) => document.querySelector(`[data-spoiler-show="${key}"]`) as HTMLButtonElement

describe("Dex page module (spoiler switch spec §5)", () => {
	beforeEach(() => {
		localStorage.clear()
		vi.restoreAllMocks()
	})
	it("unhides each Show button once it works", () => {
		mount()
		expect(show("contacts/contacts").hidden).toBe(false)
	})
	it("Show opens the folded set, focuses the first card heading, then hides the line and saves", () => {
		mount()
		;(document.querySelector("details") as HTMLDetailsElement).open = false
		show("contacts/contacts").click()
		expect(wrap("contacts/story-contact-1")).toBe(false)
		expect(wrap("contacts/story-contact-2")).toBe(false)
		expect((document.querySelector("details") as HTMLDetailsElement).open).toBe(true)
		const heading = document.querySelector("#contacts\\/story-contact-1 h4") as HTMLElement
		expect(document.activeElement).toBe(heading)
		expect(heading.tabIndex).toBe(-1)
		expect((document.querySelector('[data-spoiler-line="contacts/contacts"]') as HTMLElement).hidden).toBe(true)
		expect(status()).toBe("2 items shown")
		expect(localStorage.getItem(SPOILER_LISTS_KEY)).toBe('["contacts/contacts"]')
	})
	it("reveals two groups that share a group id in different categories separately", () => {
		mount()
		show("contacts/contacts").click()
		expect(wrap("vehicles/story-car-1")).toBe(true)
	})
	it("says why for a hash to a hidden card, and Show focuses that card", () => {
		mount("#contacts%2Fstory-contact-2")
		const line = document.querySelector("[data-spoiler-link]") as HTMLElement
		expect(line.hidden).toBe(false)
		expect(status()).toBe("This item is hidden as a spoiler.")
		;(line.querySelector("button") as HTMLButtonElement).click()
		expect(document.activeElement).toBe(document.querySelector("#contacts\\/story-contact-2 h4"))
		expect(line.hidden).toBe(true)
	})
	it("ignores a hash to a shown card or a broken hash", () => {
		localStorage.setItem(SPOILERS_KEY, "show")
		document.body.innerHTML = PAGE
		for (const node of document.querySelectorAll<HTMLElement>("[data-spoiler-list]")) node.hidden = false
		wireSpoilers(document, { location: { hash: "#contacts%2Fstory-contact-2" }, addEventListener: () => {} })
		expect((document.querySelector("[data-spoiler-link]") as HTMLElement).hidden).toBe(true)
		mount("#%E0%A4%A")
		expect((document.querySelector("[data-spoiler-link]") as HTMLElement).hidden).toBe(true)
	})
	it("still reveals for this page and says why when storage refuses", () => {
		mount()
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("SecurityError")
		})
		show("contacts/contacts").click()
		expect(wrap("contacts/story-contact-1")).toBe(false)
		expect(status()).toBe("2 items shown Couldn't save.")
	})
	it("a bfcache restore hides cards again after the switch turned on", () => {
		mount()
		show("contacts/contacts").click()
		localStorage.removeItem(SPOILER_LISTS_KEY)
		listeners.pageshow?.({ persisted: true })
		expect(wrap("contacts/story-contact-1")).toBe(true)
		expect((document.querySelector('[data-spoiler-line="contacts/contacts"]') as HTMLElement).hidden).toBe(false)
	})
})
```

Run: `npx vitest run src/scripts/spoilers.test.ts`
Expected: FAIL with a missing module.

- [ ] **Step 5: Write the page module**

Create `src/scripts/spoilers.ts`:

```ts
// The Dex and Sources pages' spoiler lines (spoiler switch spec §5): Show, the hash-link line and the
// bfcache re-apply. The pre-paint script (spoilers-prepaint.ts) did the first pass before paint.
import { openSpoilerLists, readSpoilerSetting } from "../islands/seenFlag"
import { openAncestors } from "../islands/tracker/hash"

export interface SpoilerWindow {
	location: { hash: string }
	addEventListener(type: "pageshow" | "hashchange", listener: (event: { persisted?: boolean }) => void): void
}

export function wireSpoilers(doc: Document, win: SpoilerWindow): void {
	const status = doc.querySelector<HTMLElement>("[data-spoiler-status]")
	if (!status) return
	const linkLine = doc.querySelector<HTMLElement>("[data-spoiler-link]")
	const linkShow = linkLine?.querySelector<HTMLButtonElement>("[data-spoiler-link-show]")
	const wrappers = [...doc.querySelectorAll<HTMLElement>("[data-spoiler-list]")]
	const lines = [...doc.querySelectorAll<HTMLElement>("[data-spoiler-line]")]
	// Compared as strings, never put into a selector (spec §5).
	const inList = (nodes: HTMLElement[], attr: string, key: string) =>
		nodes.filter((node) => node.getAttribute(attr) === key)
	const say = (text: string) => {
		status.textContent = text
	}

	/** The pre-paint's pass again, for a page the browser restored from the bfcache. */
	const apply = () => {
		const setting = readSpoilerSetting()
		const shows = (key: string | null) => setting.mode === "show" || setting.lists.includes(key ?? "")
		for (const node of wrappers) node.hidden = !shows(node.getAttribute("data-spoiler-list"))
		for (const line of lines) line.hidden = shows(line.getAttribute("data-spoiler-line"))
	}

	/** Unhide, focus, then drop the line, in one task (plan P5). */
	const reveal = (key: string, focusId?: string) => {
		const list = inList(wrappers, "data-spoiler-list", key)
		for (const node of list) node.hidden = false
		const card = (focusId ? doc.getElementById(focusId) : null) ?? list[0]?.querySelector<HTMLElement>("[id]")
		if (card) {
			openAncestors(card)
			const heading = card.querySelector<HTMLElement>("h3, h4")
			if (heading) {
				heading.tabIndex = -1
				heading.focus()
			}
		}
		for (const line of inList(lines, "data-spoiler-line", key)) line.hidden = true
		if (linkLine) linkLine.hidden = true
		const { saved } = openSpoilerLists([key])
		const form = new Intl.PluralRules(doc.documentElement.lang || "en").select(list.length) === "one" ? "one" : "other"
		const line = (status.dataset[form] ?? "").replace("{count}", String(list.length))
		say(saved ? line : `${line} ${status.dataset.blocked ?? ""}`)
	}

	for (const button of doc.querySelectorAll<HTMLButtonElement>("[data-spoiler-show]")) {
		const key = button.getAttribute("data-spoiler-show") ?? ""
		button.addEventListener("click", () => reveal(key))
		// Live only once it works (spec §5).
		button.hidden = false
	}

	/** A link to a hidden card (`#<item id>`) says why and offers Show (spec §5). */
	const checkHash = () => {
		if (!linkLine || !linkShow) return
		let id = ""
		try {
			id = decodeURIComponent(win.location.hash.slice(1))
		} catch {
			return
		}
		const wrapper = (id ? doc.getElementById(id) : null)?.closest<HTMLElement>("[data-spoiler-list]")
		if (!wrapper?.hidden) return
		const key = wrapper.getAttribute("data-spoiler-list") ?? ""
		linkShow.onclick = () => reveal(key, id)
		linkLine.hidden = false
		say(linkLine.querySelector("span")?.textContent ?? "")
	}

	win.addEventListener("pageshow", (event) => {
		if (event.persisted) apply()
	})
	win.addEventListener("hashchange", () => checkHash())
	checkHash()
}
```

Run: `npx vitest run src/scripts/spoilers.test.ts src/test/island-imports.test.ts`
Expected: PASS.

- [ ] **Step 6: Write the failing page tests**

In `src/test/dex-page.test.ts`, on the pattern of the "coastal" set test (:162-199: `vi.resetModules()`, `vi.doMock("../model/seed", ...)`, dynamic import, `vi.doUnmock` in `finally`), mock one bird as `spoiler: "story"` and assert:

```ts
		const wrap = doc.querySelector<HTMLElement>('div.spoiler-wrap[data-spoiler-list="animals/birds"]')
		expect(wrap?.hasAttribute("hidden")).toBe(true)
		expect(wrap?.hasAttribute("data-nosnippet")).toBe(true)
		expect(wrap?.querySelector("article.dex-card")?.id).toBe(secretId)
		const line = doc.querySelector<HTMLElement>('[data-spoiler-line="animals/birds"]')
		expect(line?.hasAttribute("hidden")).toBe(false)
		expect(line?.textContent).toMatch(/1 more hidden as a spoiler/)
		const button = line?.querySelector<HTMLButtonElement>("button[data-spoiler-show]")
		expect(button?.hasAttribute("hidden")).toBe(true)
		expect(button?.getAttribute("aria-controls")).toBe(secretId)
		expect(button?.querySelector(".visually-hidden")?.textContent).toBe("Show 1 hidden in Birds")
		expect(doc.querySelector('[role="status"][data-spoiler-status]')).not.toBeNull()
		expect(doc.querySelector("[data-spoiler-link]")?.hasAttribute("hidden")).toBe(true)
		// Counts keep the game's numbers (spec §5 Dex): the h2 count still includes the hidden bird.
		expect(doc.querySelector("#group-birds .count")?.textContent).toBe(String(birdsInSeed))
		expect(doc.body.innerHTML).toContain(spoilersPrepaintScript())
```

Add a second case: a group whose birds are all spoilers keeps its `h2`, its count and its line. And a third: a page with no spoiler items and no gate tips ships no pre-paint script and no `.spoiler-wrap`. Use the mocked seed's real numbers for `birdsInSeed` and `secretId`.

In the Sources page test, the same mock gives: the entry wrapped (`div.spoiler-wrap[data-nosnippet][hidden] > article.source-entry`), one line `1 more hidden in Birds` at the end of the Animals section, and the Animals chip count unchanged.

Run: `npx vitest run src/test/dex-page.test.ts <sources test file>`
Expected: FAIL.

- [ ] **Step 7: Build the components and the pages**

`src/components/dex/SpoilerWrap.astro`:

```astro
---
// A spoiler card or entry ships hidden and out of search snippets (spoiler switch spec §5).
// data-nosnippet works only on div, span and section, and the card's root is an article.
interface Props {
	list?: string
}
const { list } = Astro.props
---

{list ? (
	<div class="spoiler-wrap" data-nosnippet hidden data-spoiler-list={list}><slot /></div>
) : (
	<slot />
)}
```

`src/components/dex/SpoilerLine.astro`:

```astro
---
interface Props {
	list: string
	ids: string[]
	text: string
	name: string
	show: string
}
const { list, ids, text, name, show } = Astro.props
---

<p class="spoiler-line" data-spoiler-line={list}>
	<span>{text}</span>
	<button type="button" class="spoiler-show" hidden data-spoiler-show={list} aria-controls={ids.join(" ")}>
		<span aria-hidden="true">{show}</span><span class="visually-hidden">{name}</span>
	</button>
</p>
```

`src/components/dex/SpoilerStatus.astro` renders the link line and the status paragraph from the markup contract, with copy from `translator(locale)`: `spoilers.link`, `spoilers.show` (visible), `spoilers.showLink` (hidden name), `spoilers.shown.one`, `spoilers.shown.other` and `spoilers.blocked`.

Move the `.spoiler-line` and `.spoiler-show` rules from Task 5 so both the tracker and these pages read them (they already live in `global.css`). Add:

```css
/* A shown spoiler wrapper is not a box of its own: the card inside lays out as before. */
.spoiler-wrap:not([hidden]) {
	display: contents;
}
```

`display: contents` on a `div` with no role keeps the card's own landmarks and headings for assistive technology. Grep `global.css` and `DexCard.astro` for `.dex-grid >` and `.source-section >` child selectors and confirm none of them skip the wrapper.

`[category].astro` frontmatter:

```ts
const listKey = (group: string) => groupKey(dex.id, group)
const hidden = (items: SeedItem[]) => items.filter(isSpoiler)
const hasSpoilers = dex.groups.some((group) => hidden(group.items).length > 0)
const hasGates = dex.groups.some((group) => group.items.some((item) => item.tips?.some((tip) => tip.spoiler === "gate")))
const prepaint = hasSpoilers || hasGates ? spoilersPrepaintScript() : undefined
if (prepaint) Astro.csp?.insertScriptHash(scriptHash(prepaint))
```

Markup:
- `{hasSpoilers && <SpoilerStatus locale={locale} />}` after the lede.
- Each `<DexCard ... />` becomes `<SpoilerWrap list={isSpoiler(item) ? listKey(group.id) : undefined}><DexCard ... /></SpoilerWrap>` in both branches (set and loose).
- After `group.sections.map(...)`, inside the group `section`:
  ```astro
  {hidden(group.items).length > 0 && (
  	<SpoilerLine
  		list={listKey(group.id)}
  		ids={hidden(group.items).map((item) => item.id)}
  		text={plural("spoilers.more", hidden(group.items).length)}
  		name={t("spoilers.showNamed", { count: hidden(group.items).length, list: seedLabel(t, "group", group.id) })}
  		show={t("spoilers.show")}
  	/>
  )}
  ```
- After the last group and before the final `ChipNav`:
  ```astro
  {prepaint && <script is:inline set:html={prepaint}></script>}
  {hasSpoilers && (
  	<script>
  		import { wireSpoilers } from "../../../scripts/spoilers"
  		wireSpoilers(document, window)
  	</script>
  )}
  ```
  Astro 7 renders a `<script>` where it stands, so the condition holds. Confirm it in Step 9's build: a Dex page without spoiler items has no module script.

Every count stays as it is: the chips, the `h2` count, the set counts and "Listed n of N" read `group.items`, which still hold the hidden cards.

`sources.astro`: in the frontmatter, per section, collect the hidden lists in item order:

```ts
const sections = categoryIds(live).map((category) => {
	const items = [...groupItems(live.filter((item) => item.category === category)).values()].flat()
	const lists = new Map<string, { group: string; ids: string[] }>()
	for (const item of items.filter(isSpoiler)) {
		const key = groupKey(category, item.group)
		const list = lists.get(key) ?? { group: item.group, ids: [] }
		list.ids.push(item.id)
		lists.set(key, list)
	}
	return { category, label: seedLabel(t, "category", category), items, lists: [...lists] }
})
const hasSpoilers = sections.some((section) => section.lists.length > 0)
```

Wrap each `article.source-entry` in `SpoilerWrap` with `list={isSpoiler(item) ? groupKey(section.category, item.group) : undefined}`, and end each section with one `SpoilerLine` per entry in `section.lists`, text `plural("spoilers.moreIn", ids.length, { list: seedLabel(t, "group", group) })`. Give those lines `column-span: all` in the page's styles (`.source-section .spoiler-line { column-span: all }`). Add the same status, pre-paint (no gate tips here, so `hasSpoilers` alone) and module script as the Dex page, with the import path `../../../scripts/spoilers`.

- [ ] **Step 8: Run the page tests and the suite**

Run: `npx vitest run src/test src/scripts && npm test && npm run check`
Expected: PASS, 0 errors. The existing `dex-card.test.ts` case that counts one `[data-nosnippet]` in `.card-tips` is unchanged: the wrapper sits outside the card.

- [ ] **Step 9: Build and confirm the shipped pages**

Run: `npm run build`
Expected: the build passes, rule 10 included (every pre-paint hash is in its page's CSP). Then confirm in `dist/en/dex/<a category with a gate tip>/index.html` that the pre-paint script ships and the module script does not, since the real seed has no spoiler items yet.

- [ ] **Step 10: Commit**

```bash
git add src/components/dex/SpoilerWrap.astro src/components/dex/SpoilerLine.astro src/components/dex/SpoilerStatus.astro src/scripts/spoilers-prepaint.ts src/scripts/spoilers-prepaint.test.ts src/scripts/spoilers.ts src/scripts/spoilers.test.ts src/pages/[locale]/dex/[category].astro src/pages/[locale]/tracker/sources.astro src/locales/en.json src/locales/nb.json src/styles/global.css src/test/dex-page.test.ts
git commit -m "Ship spoiler cards hidden on the Dex and Sources pages, with Show and the hash-link line"
```

Add the Sources page test file to the `git add` line.

### Task 9: Dex index search counts hidden matches per list

Spec § 5 Dex ("The Dex index search"). The page ships every row; a spoiler row's link and its search text sit inside `<div data-nosnippet>`, and the search script counts hidden matches per list the way the tracker does.

**Files:**
- Modify: `src/model/dex.ts` (`DexSearchRow`, `dexSearchRows` :101-119)
- Modify: `src/pages/[locale]/dex/index.astro` (root data attributes :55, rows :~100-110)
- Modify: `src/scripts/dex-search.ts`
- Test: `src/model/dex.test.ts`, `src/scripts/dex-search.test.ts` (create it beside `dex-search.ts` if the search has no test file there; grep `wireDexSearch` under `src` first and extend the file that has it)

**Interfaces:**
- Consumes: `isSpoiler`, `readSpoilerSetting` (Task 2); `spoilers.search.*`, `spoilers.searchNone.*`, `spoilers.show`, `spoilers.showNamed`, `spoilers.shown.*` (Task 5).
- Produces: `DexSearchRow.list?: string` (the `groupKey`, set for spoiler items only) and `DexSearchRow.listLabel?: string` (the group label).

- [ ] **Step 1: Write the failing tests**

`src/model/dex.test.ts`: `dexSearchRows` gives a spoiler item `list: "<category>/<group>"` and `listLabel` (its group label), and gives no such keys to a plain item.

The search test (jsdom), with a fixture root built like the page (the copy attributes below plus two plain rows and two spoiler rows in `contacts/contacts`, each spoiler row as `<li hidden data-spoiler-list="contacts/contacts" data-spoiler-label="Contacts"><div data-nosnippet data-search="secret one"><a class="dex-row" href="#x">…</a></div></li>`, and an empty `<div class="dex-spoiler-lines" hidden data-dex-spoilers></div>` after the results list):
- With nothing stored, typing "secret" shows no spoiler row, the line "2 matches hidden in Contacts" with a Show button named "Show 2 hidden in Contacts", and no "No match" box.
- Show unhides those two rows, moves focus to the first row's link, says "2 items shown", and writes nothing to localStorage.
- A new query hides them again.
- With `rookdex.spoilers` set to `show`, the rows show like any other and no line renders.
- With `rookdex.spoiler-lists` holding `["contacts/contacts"]`, the rows show and no line renders.
- The spoken line when only hidden rows match is "No results you can see. 2 are hidden as spoilers."

Run them: FAIL.

- [ ] **Step 2: Implement the rows**

`src/model/dex.ts`:

```ts
		group.items.map((item) => ({
			id: item.id,
			name: item.name,
			href: `${urlFor(category.id)}#${item.id}`,
			place: seedPlace(t, category.id, group.id),
			search: searchText(item, terms, itemTerms),
			// Spoiler switch spec §5: the page wraps these rows in data-nosnippet and the search counts them.
			...(isSpoiler(item) ? { list: groupKey(category.id, group.id), listLabel: seedLabel(t, "group", group.id) } : {}),
		}))
```

Add the two optional fields to `DexSearchRow`.

`index.astro`, the rows:

```astro
{rows.map((row) =>
	row.list ? (
		<li hidden data-spoiler-list={row.list} data-spoiler-label={row.listLabel}>
			<div data-nosnippet data-search={row.search}>
				<a class="dex-row" href={row.href}>
					<span class="row-name" lang={itemLang}>{row.name}</span>
					<span class="row-meta">{row.place}</span>
				</a>
			</div>
		</li>
	) : (
		<li hidden data-search={row.search}>
			{/* ...as now... */}
		</li>
	)
)}
```

After the results `ul`: `<div class="dex-spoiler-lines" hidden data-dex-spoilers></div>`. On the `[data-dex-search]` root, add `data-spoiler-one`, `data-spoiler-other` (`spoilers.search.*` with `{count}` and `{list}` left in), `data-spoiler-none-one`, `data-spoiler-none-other`, `data-spoiler-show`, `data-spoiler-named`, `data-shown-one` and `data-shown-other`. The labels are group labels, which spec § 10 keeps neutral.

- [ ] **Step 3: Implement the search**

In `dex-search.ts`:

```ts
	const rows = [...results.querySelectorAll<HTMLElement>(":scope > li")]
	const searchOf = (row: HTMLElement) =>
		row.dataset.search ?? row.querySelector<HTMLElement>("[data-search]")?.dataset.search ?? ""
	const lines = root.querySelector<HTMLElement>("[data-dex-spoilers]")
	let setting = readSpoilerSetting()
	/** Rows a search Show revealed; a new query hides them again (spoiler switch spec §5). */
	let opened = new Set<HTMLElement>()
	const secret = (row: HTMLElement) => {
		const list = row.dataset.spoilerList
		return list !== undefined && setting.mode === "hide" && !setting.lists.includes(list) && !opened.has(row)
	}
```

In `apply()`, count hidden matches per list instead of showing them:

```ts
		const hiddenHits = new Map<string, { label: string; rows: HTMLElement[] }>()
		for (const row of rows) {
			const hit = active && matchesNormalized(query, [searchOf(row)])
			const hide = hit && secret(row)
			row.hidden = !hit || hide
			if (hide) {
				const list = row.dataset.spoilerList ?? ""
				const entry = hiddenHits.get(list) ?? { label: row.dataset.spoilerLabel ?? "", rows: [] }
				entry.rows.push(row)
				hiddenHits.set(list, entry)
			} else if (hit) shown++
		}
		renderLines(hiddenHits)
```

`empty.hidden` becomes `!active || shown > 0 || hiddenHits.size > 0`. When `shown === 0` and `hiddenHits.size > 0`, the returned line is the `data-spoiler-none-*` text for the total, filled with `fill`.

`renderLines` rebuilds `lines` with one `<p class="search-elsewhere spoiler-search">` per list: a `span` with `fill(one-or-other, { count, list: label })`, a space, and a `button.spoiler-show` holding `<span aria-hidden="true">` (Show) and `<span class="visually-hidden">` (`data-spoiler-named` filled). It sets `lines.hidden = hiddenHits.size === 0`. Build the elements with `createElement` and `textContent`, never `innerHTML`: the labels come from the page, but the same rule keeps the query out of markup. The button's click:

```ts
		button.addEventListener("click", () => {
			for (const row of entry.rows) opened.add(row)
			const line = apply()
			entry.rows[0]?.querySelector<HTMLElement>("a")?.focus()
			say(fill(entry.rows.length === 1 ? copy.shownOne : copy.shownOther, { count: String(entry.rows.length) }))
			void line
		})
```

In the `input` listener, clear `opened` before `apply()` (`opened = new Set()`). In the `pageshow` listener, read the setting again (`setting = readSpoilerSetting()`) before `apply()`, so a switch flipped on Settings holds after Back.

Read `copy` (:30-35) and add `shownOne` and `shownOther` there from the new data attributes, beside the spoiler line templates.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/model/dex.test.ts src/scripts src/test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/model/dex.ts src/model/dex.test.ts src/pages/[locale]/dex/index.astro src/scripts/dex-search.ts <the search test file>
git commit -m "Count hidden matches per list in the Dex index search"
```

---

### Task 10: The leak check

Spec § 6. Plan P10 applies. A new rule 11 in `integrations/seo-check.mjs` parses every built HTML page with jsdom and fails the build when a spoiler name or alias appears outside a `data-nosnippet` element.

**Files:**
- Modify: `integrations/seo-check.mjs`
- Create: `integrations/spoiler-check.json`
- Test: `integrations/seo-check.test.ts`

**Interfaces:**
- Consumes: the built `dist/data/seed-index.<hash>.json`, whose items carry `spoiler: "story"` (Task 1); the `data-nosnippet` markup from Tasks 8 and 9.
- Produces: `spoilerNames(indexText: string): string[]`; `spoilerErrors(files: Record<string, string>, names: string[], accepted: { file: string; name: string; reason: string }[]): string[]`; `normalizeText(text: string): string`.

- [ ] **Step 1: Write the failing tests**

In `integrations/seo-check.test.ts`:

```ts
import { normalize } from "../src/model/normalize"
import { normalizeText, spoilerErrors, spoilerNames } from "./seo-check.mjs"

describe("rule 11: spoiler names stay out of snippets (spoiler switch spec §6)", () => {
	const NAME = "Cal Hockley"
	const body = (inner: string, head = "") =>
		`<!DOCTYPE html><html><head><title>Contacts · Rookdex</title>${head}</head><body>${inner}</body></html>`
	const check = (html: string, extra: Record<string, string> = {}, accepted: { file: string; name: string; reason: string }[] = []) =>
		spoilerErrors({ "en/dex/contacts/index.html": html, ...extra }, [NAME, "Cal"], accepted)

	it("passes a name inside data-nosnippet, hidden or not", () => {
		expect(check(body(`<div data-nosnippet hidden><article><h3>${NAME}</h3><a title="${NAME}">x</a></article></div>`))).toEqual([])
		expect(check(body(`<div data-nosnippet><span>Cal</span></div>`))).toEqual([])
	})
	it.each([
		["the title", body("", "").replace("Contacts · Rookdex", NAME)],
		["a meta description", body("", `<meta name="description" content="Meet ${NAME}.">`)],
		["an og tag", body("", `<meta property="og:title" content="${NAME}">`)],
		["JSON-LD", body(`<script type="application/ld+json">{"name":"${NAME}"}</script>`)],
		["a hidden li without data-nosnippet", body(`<ul><li hidden>${NAME}</li></ul>`)],
		["an alias in data-search", body(`<li hidden data-search="cal hockley"></li>`)],
		["an alias in aria-label", body(`<button aria-label="Show Cal">x</button>`)],
		["a name with other case and accents", body(`<p>CÁL HOCKLEY</p>`)],
	])("fails a name in %s", (_where, html) => {
		expect(check(html).join("\n")).toMatch(/\[seo 11\] en\/dex\/contacts\/index\.html: spoiler name/)
	})
	it("fails a name in the sitemap and the manifest", () => {
		const page = body("")
		expect(check(page, { "sitemap.xml": `<loc>https://rookdex.app/en/cal-hockley/</loc>` })).toHaveLength(1)
		expect(check(page, { "manifest.webmanifest": `{"name":"Cal's app"}` })).toHaveLength(1)
	})
	it("matches whole words only", () => {
		expect(check(body("<p>Calendar and calm</p>"))).toEqual([])
	})
	it("passes an accepted hit and only that one", () => {
		const accepted = [{ file: "en/dex/contacts/index.html", name: "Cal", reason: "Cal is the state's short name here" }]
		expect(check(body("<p>Cal</p>"), {}, accepted)).toEqual([])
		expect(check(body("<p>Cal Hockley</p>"), {}, accepted)).toHaveLength(1)
	})
	it("reads spoiler names and aliases from the index, retired ones included", () => {
		const index = JSON.stringify({
			categories: [],
			groups: [
				{ category: "contacts", id: "contacts", items: [
					{ id: "contacts/story-contact-1", name: NAME, aliases: ["Cal"], status: "confirmed", spoiler: "story" },
					{ id: "contacts/story-contact-9", name: "Old Name", status: "confirmed", spoiler: "story", retired: true },
					{ id: "contacts/plain", name: "Plain", status: "confirmed" },
				] },
			],
		})
		expect(spoilerNames(index)).toEqual([NAME, "Cal", "Old Name"])
	})
	it("normalizes like the search does", () => {
		for (const sample of ["  Übermacht  Sentinel ", "Jason’s car", "CAFÉ"]) expect(normalizeText(sample)).toBe(normalize(sample))
	})
})
```

If importing `../src/model/normalize` from `integrations/` fails under the Vitest config, import it the way other integration tests import `src` modules, or move the parity test to `src/model/normalize.test.ts` importing `../../integrations/seo-check.mjs`.

Run: `npx vitest run integrations/seo-check.test.ts` (FAIL: missing exports).

- [ ] **Step 2: Implement rule 11**

In `integrations/seo-check.mjs`:

```js
import { JSDOM } from "jsdom"

/** The search normalize (src/model/normalize.ts), copied: this file can't import TypeScript. A test keeps them equal. */
export function normalizeText(text) {
	// Copy the body of src/model/normalize.ts here, line for line.
}

/** Spoiler names and aliases, from the built seed index (plan P10). Retired items count too. */
export function spoilerNames(indexText) {
	const index = JSON.parse(indexText)
	const names = []
	for (const group of index.groups ?? [])
		for (const item of group.items ?? [])
			if (item.spoiler === "story") names.push(item.name, ...(item.aliases ?? []))
	return [...new Set(names)]
}

const SNIPPET_ATTRS = ["alt", "title", "aria-label", "placeholder", "value", "data-search"]
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Rule 11 (spoiler switch spec §6). jsdom has no layout, so `hidden` and CSS never count as hidden. */
export function spoilerErrors(files, names, accepted) {
	const patterns = names
		.filter((name) => normalizeText(name) !== "")
		.map((name) => ({ name, re: new RegExp(`(?<![\\p{L}\\p{N}])${escape(normalizeText(name))}(?![\\p{L}\\p{N}])`, "u") }))
	const errors = []
	const report = (file, text, where) => {
		const plain = normalizeText(text)
		for (const { name, re } of patterns) {
			if (!re.test(plain)) continue
			if (accepted.some((entry) => entry.file === file && entry.name === name)) continue
			errors.push(`[seo 11] ${file}: spoiler name "${name}" in ${where}`)
		}
	}
	if (patterns.length === 0) return errors
	for (const [file, text] of Object.entries(files)) {
		if (!file.endsWith(".html")) {
			report(file, text, "the file")
			continue
		}
		const doc = new JSDOM(text).window.document
		report(file, doc.title, "<title>")
		for (const meta of doc.querySelectorAll("meta[content]")) report(file, meta.getAttribute("content") ?? "", "a <meta>")
		for (const ld of doc.querySelectorAll('script[type="application/ld+json"]')) report(file, ld.textContent ?? "", "JSON-LD")
		const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */)
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			if (node.parentElement?.closest("[data-nosnippet]")) continue
			if (node.parentElement?.closest('script[type="application/ld+json"]')) continue
			report(file, node.textContent ?? "", "body text outside data-nosnippet")
		}
		for (const el of doc.body.querySelectorAll("*")) {
			if (el.closest("[data-nosnippet]")) continue
			for (const attr of SNIPPET_ATTRS) {
				const value = el.getAttribute(attr)
				if (value) report(file, value, `a ${attr} attribute outside data-nosnippet`)
			}
		}
	}
	return errors
}
```

Write `normalizeText`'s body by copying `src/model/normalize.ts` exactly; the parity test fails on any drift.

In the `astro:build:done` hook:

```js
		const listed = await listFiles(root)
		const wanted = listed.filter(
			(file) => PAGE.test(file) || ROOT_FILES.includes(file) || NOT_FOUND.includes(file) || file === "manifest.webmanifest"
		)
		// ...read files as now, run seoErrors as now...
		const indexFile = listed.find((file) => /^data\/seed-index\.[^/]+\.json$/.test(file))
		if (!indexFile) throw new Error("seo check: no seed index in dist/data")
		const config = JSON.parse(await readFile(new URL("./spoiler-check.json", import.meta.url), "utf8"))
		const names = [...spoilerNames(await readFile(join(root, indexFile), "utf8")), ...config.secretLabels]
		errors.push(...spoilerErrors(files, names, config.accepted))
```

Check that `seoErrors`' own rules skip `manifest.webmanifest` (they read only `.html`, the sitemap and the root files by name). If one of them iterates every key, filter the manifest out of the map passed to `seoErrors`.

Create `integrations/spoiler-check.json`:

```json
{
	"secretLabels": [],
	"accepted": []
}
```

Each `accepted` entry is `{ "file": "<dist path>", "name": "<name or alias>", "reason": "<why this hit is not the spoiler>" }`, and I review every one (spec § 6). A secret label is a group or set label I mark as a spoiler (spec § 10); the Story PR fills it.

- [ ] **Step 3: Run the tests and the build**

Run: `npx vitest run integrations && npm run build`
Expected: PASS. The real seed has no spoiler items, so rule 11 has no names and passes; the log still says "seo check passed".

- [ ] **Step 4: Prove the check bites on a real build**

On a scratch commit you will drop: add one contact to `src/seed/categories/contacts/*.json` with `"spoiler": "story"` and a neutral id, run `npm run build`, and confirm it passes (the name sits only in `data-nosnippet` wrappers and the index file). Then put the same name into that group's `description` text that the Dex lede prints, or into a `title` attribute in `DexCard.astro`, run `npm run build` again and confirm it fails with `[seo 11]`. Drop the scratch commit (`git reset --hard HEAD~1` only after `git status` shows nothing else changed) and note both results in the PR body.

- [ ] **Step 5: Commit**

```bash
git add integrations/seo-check.mjs integrations/spoiler-check.json integrations/seo-check.test.ts
git commit -m "Fail the build when a spoiler name shows outside data-nosnippet"
```

---

### Task 11: Docs, the full check and the PR

Spec § 9 item 1. The category model spec still holds the two rules this switch replaces.

**Files:**
- Modify: `docs/superpowers/specs/2026-11-25-category-model-design.md` (lines 21, 22 and 162)

- [ ] **Step 1: Update the category model spec**

- Line 21, the non-goal "No spoiler switch...": replace with "Spoilers: the Hide spoilers switch is its own spec (`2026-12-10-spoiler-switch-design.md`). This spec defines the field it reads (§8.4)."
- Line 22, "Story items are not seeded until the spoiler switch ships (§2).": replace with "No Story category content. Story items get their own content PR (§2)."
- Line 162, the § 8.4 sentence "Until the spoiler switch ships, `story` items are not seeded and every `gate` text sits behind a disclosure.": replace with "`story` items, groups and categories are hidden by the Hide spoilers switch (`2026-12-10-spoiler-switch-design.md`), and every `gate` text sits behind a disclosure while it is on."

Leave line 43 ("not seeded yet") and line 84 (the Story checklist line) as they are: both stay true until the Story PR.

- [ ] **Step 2: Run every check**

Run: `npm test && npm run lint && npm run check && npm run build`
Expected: all PASS, the lint warning count equal to main's (noted before Task 1), 0 `astro check` errors, and the build log ending with "seo check passed".

- [ ] **Step 3: Lighthouse on the tracker**

Run Lighthouse on `/en/tracker/` of the `preview` build (the recipe in `~/.claude/memory/domain/astro.md`). Expected: performance at or above the 0.9 floor. The Dex measurements belong to the contacts PR (spec § 9).

- [ ] **Step 4: Review the branch, then open the PR**

Run `/code-review xhigh` on the branch diff: the change touches stored user data (localStorage, Delete all) and CI (seo-check). Fix every bug or security finding, or show it is a false positive, then `git status -sb` before committing the fixes. Open the PR with this body, filled in:

```markdown
Adds the Hide spoilers switch (spec `docs/superpowers/specs/2026-12-10-spoiler-switch-design.md`, plan `docs/superpowers/plans/2026-12-11-spoiler-switch.md`).

## What changes for a player
- Settings has a Spoilers section with one switch, Hide spoilers, on by default.
- Production shows no other change: the seed has no spoiler items yet. The 9 contacts PR is the first to use it.

## How it works
- The seed build marks every item in a story category or group `spoiler: "story"`, and the index carries it.
- The tracker model marks hidden items after the edition step. Counts read every item; lists skip hidden ones.
- Dex and Sources pages ship spoiler cards inside `<div data-nosnippet hidden>`, with a pre-paint script and a small page module.
- Build rule 11 fails when a spoiler name shows outside `data-nosnippet`.

## Checks
- `npm test`, `npm run lint` (warnings: <n>, main: <n>), `npm run check`, `npm run build`.
- Rule 11 on a scratch build: passes with a hidden contact, fails with its name in a title attribute.
- Lighthouse `/en/tracker/`: <score>.

## Review
<the /code-review xhigh result>
```

> Stress-tested 2026-12-11 (skill 963c211): 17 applied, 1 adapted, 1 decided by me (retired spoiler ids, A19). Pre-flight scan 2026-12-11: A20-A31.
