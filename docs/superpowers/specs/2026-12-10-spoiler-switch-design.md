# Rookdex: Spoiler switch spec

Written 10.12.2026 from the spoiler switch brainstorm, and cut to this lean version on 11.12.2026 after research into how other sites do it. Rookdex holds things the story unlocks: 9 of the 10 contacts, the Story category, and tips that say when something unlocks. Players are at every point of the story, and many don't want a name spoiled before the game shows it. This spec adds one switch, Hide spoilers, on by default. Spoiler items ship in the pages like any other item, hidden and kept out of search snippets.

It replaces the "No spoiler switch" non-goal and § 8.4's "story items are not seeded" rule in the category model spec (`2026-11-25-category-model-design.md`), and changes its § 7 so the Story tile shows in every mode. The `spoiler: story | gate` field it defined stays as it is.

## 1. What I agreed to

- **One switch: Hide spoilers, on by default.** Off means Show spoilers.
- **Counts never hide.** Every total and every "n of N" shows the game's number whether the switch is on or off: Contacts reads "1 of 10" while 9 contacts are hidden. The game shows these counts anyway. Only the items themselves are spoilers.
- **A hidden list leaves one line:** "9 more hidden as spoilers" and a Show button, the way Steam shows "N hidden achievements remaining".
- **Show opens that one list** and the device remembers it. Someone in chapter 3 can open Contacts without seeing Story.
- **Turning the switch on hides every opened list again.**
- **Spoiler items ship in the page, hidden.** They are in the HTML with the `hidden` attribute (no blur) inside a `data-nosnippet` element. Google leaves such text out of search snippets ([Google Search Central](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)), and Bing leaves it out of snippets and of its Copilot answers ([Bing Webmaster Blog, October 2025](https://blogs.bing.com/webmaster/October-2025/Bing-Introduces-Support-for-the-data-nosnippet-HTML-Attribute)). A spoiler name can still be found in the page source by someone who goes looking, and by other engines and AI assistants that read the raw HTML (§ 10). I accept that.
- **Unlock tips** (`spoiler: gate`) stay behind their own "Show the tip" button while the switch is on. With it off, they read like any other tip.
- **Search** with the switch on shows how many matches are hidden, per list, never the names.
- **The Story tile shows in every mode** with its count. Its items follow the switch like any other spoiler items.

### Why lean

The 10.12 version kept every spoiler name out of the pages: a separate data file, nameless stubs, a loader with offline and stale failures, Dex cards rendered at build time and inserted later, and a leak check over every built file. Most of the work came from that one goal. gtacity.gg blurs spoiler text in place with the text in the page, and has no `data-nosnippet`. Steam, Xbox and PlayStation keep the count and hide the name. This version keeps their model and adds snippet protection, for about half the build.

### Non-goals

- **No Story content.** This spec makes Story items possible. The Story category gets its own content PR, which also decides whether chapter names are spoilers (§ 10).
- **No contacts content.** The 9 contacts are the first content PR after this one (§ 9).
- **No levels.** No "Hide completely" and no Light/Major tiers. One switch.
- **No per-profile setting.** Spoilers are a device setting, like Hide found. Two players sharing one phone share it.
- **No sync.** The setting stays on the device and is not in the backup file.
- **No blur.** Hidden items are not rendered at all, so there is nothing to read through and nothing for a screen reader to reach.
- **No checklist lines yet.** Checklist lines' `spoiler` field follows the switch when the 100 % view ships.
- **Manual check.** I run an NVDA pass over Settings and the Show buttons before the PR and record it in the PR body.

## 2. The setting

- **Key:** `rookdex.spoilers` in localStorage, defined in `src/islands/seenFlag.ts` beside the other keys. The value `show` means the switch is off. Absent or any other value means Hide spoilers, so a blocked storage or a first visit always hides.
- **Opened lists:** `rookdex.spoiler-lists`, a JSON array of group keys from `groupKey(category, group)` in `stats.ts` (`contacts/contacts`). Group ids repeat across categories, so a bare group id is never used. Unknown keys are dropped on read. A list is a group.
- **Settings page:** a new section "Spoilers" (nb "Spoilere") above Data, with one native checkbox in a 44 px row: "Hide spoilers" (nb "Skjul spoilere"). Its hint, tied with `aria-describedby`: "Story items stay hidden until you show them. Counts always include them." (nb draft "Ting fra historien er skjult til du viser dem. Tellingene tar dem alltid med.")
- A change saves at once and is announced through the section's own `<p role="status">`, shipped from page load: "Spoilers hidden" / "Spoilers shown" (nb draft "Spoilere er skjult" / "Spoilere vises"). Turning it on clears `rookdex.spoiler-lists`.
- **Blocked storage:** when the write throws, the status reads "Couldn't save. Your browser blocks storage, so spoilers stay hidden on the next page." (nb draft "Kunne ikke lagre. Nettleseren blokkerer lagring, så spoilere er skjult igjen på neste side."). A Show press whose write throws still reveals the list for this page and says the same in its own status region.
- **Pre-paint:** the checkbox ships checked. A small inline script right after it unchecks it before first paint when the stored value is `show`. The existing Settings script can't do it: it only reaches its own Data section (`script.parentNode`). The new script's hash goes into the CSP the same way, and seo-check rule 10 fails the build if it is missing.
- **Delete all data** removes both keys with the others.

## 3. The data

- **No split.** Spoiler items go into the seed, the chunks, the index and the Dex pages like every other item. `buildChunks`, `buildIndex` and the precache list don't change.
- **Where `spoiler: story` can sit:** on an item, on a group (all its items are spoilers) or on a category (Story: all its groups and items are spoilers). `spoiler: gate` on an item, a group or a category stays an error: only tips can be gate spoilers. `spoiler: story` on a tip stays an error too: a story tip on a shown item would put plot text in a card nobody hid.
- **Neutral ids:** a spoiler item's id must not name it, since ids show in `#item-<id>` links, in shared URLs and in backups. The same holds for the id of a spoiler group or set, which shows in `?group=`, `?set=`, `#group-…` and `#set-…`. Contacts use `contacts/story-contact-<n>` in the order the game lists them. The build fails when one of these ids contains a word from the item's name or aliases, ignoring the category and group slugs and a short stopword list (`story`, `contact`, `the`, `of`), so `story-contact-1` passes beside a name holding "Contact".
- **Retired spoiler items:** a shipped item that turns out to be a spoiler gets a neutral successor. `replaces` carries no tick today and still doesn't. `retiredItems()` writes a spoiler entry without its name (`{ id, spoiler: true }`), and Settings lists it as "A hidden item" (nb draft "En skjult ting") while the switch is on, so a ticked item never vanishes without a note, as the category model's "Retire, never delete" rule asks.
- **Build rules** (`seedBuild.ts`): the "story spoilers wait for the Hide spoilers switch" errors go.

## 4. Showing and counting

**One seam, like the edition.** The counts and the list read the same `items` array (`countItems`, `perGroup` and `tally` in `stats.ts`), so a hidden item stays in it, marked:

- **`forSpoilers(items, mode, openLists)`** in `src/model/spoilers.ts` returns the items with `spoilerHidden: true` on every spoiler item whose list isn't shown. With the switch off, nothing is marked. The name `spoilerHidden` keeps it apart from search's `hidden`, which means the Hide found snapshot.
- **One composed `view()`** runs `forEdition`, then `forSpoilers`, always from `all`. Four paths call it: `editionView` (`tracker.ts:524`), the chunk merge (`tracker.ts:598`), the boot read of the setting and every Show press. Otherwise a chunk landing after a reveal would undo it.
- **`shown()` stays as it is** (it drops retired items), so every count reader that goes through it keeps counting hidden items: `perCategory(shown(…))` (`Tracker.tsx:844`, `Dashboard.tsx:123`), `countable()`, `perGroup`, `perSet`, set completeness, "Listed n of m", `foundToday`, `findsByDay`, `categoryRows` and `rankCategories`.
- **A new `listed()`** is `shown()` minus `spoilerHidden`. The list readers switch to it: `listCards`, `chipGroups`, `chipSets`, `searchView`, the type filters, the tick announcement and What's next's `openItems`.
- **`recentFinds` keeps hidden finds,** and the hub renders them as "A hidden item" (§ 5 Hub).
- **Totals** come from the group and set `total` in the index, as today.
- **Found counts include hidden items.** A tick made while a list was open stays when the list hides again and still counts in "n of N". Hiding never deletes a tick.
- **Edition:** `forEdition` runs first, so a Standard profile never sees an Ultimate spoiler item, hidden or not.

| Switch | Spoiler items in the list | Count | "More hidden" line |
|---|---|---|---|
| Hide spoilers (on) | only opened lists | game total | in each list with hidden items |
| Show spoilers (off) | all | game total | none |

## 5. Surfaces

### Tracker

The tracker renders in the browser only (`client:only`), so its HTML holds no item names. It reads the setting on load.

- **The "more hidden" line** sits at the end of the group's list: "9 more hidden as spoilers" and a Show button (nb "9 til er skjult som spoilere" / "Vis"). Singular: "1 more hidden as a spoiler" (nb "1 til er skjult som spoiler").
- **Groups with nothing listed still render.** `listCards` builds groups from listed items and `ItemList` drops a category with no cards (`ItemList.tsx:169`). A group with hidden items always renders its header and the line, even with zero listed items, and a category whose items are all hidden still renders. `tracker.empty` never shows while a line is on screen.
- **Show** adds the group to `rookdex.spoiler-lists`, recomputes `view()`, moves focus to the first revealed item's checkbox, then announces "9 items shown" (nb draft "9 ting vises"). Focus moves before the line leaves, and reaches the item through the same `fill.reach` and fold-opening path the hash arrival uses, so a card past the fill limit or in a closed group still gets it. When Hide found leaves nothing to show, focus goes to the group heading. The write reads storage again first, as `writeChecklistItem` does, so a list opened in another tab is kept. The data is already loaded, so there is no loading state.
- **Search:** `SearchView` gets a `spoilerCount` per group, which `elsewhere` and `visible` never include. With the switch on, a query that matches hidden items adds one line per list holding matches, named by its group label: "2 matches hidden in Contacts" and a Show button (nb draft "2 treff er skjult i Kontakter" / "Vis"). Singular: "1 match hidden in Contacts". That Show reveals only the matched items, only while the query stands, and is not remembered, so a short query never opens all of Story. `emptyState` gets a `spoilers` value that replaces `no-match` when the only matches are hidden.
- **A link to a hidden item** (`#item-<id>`): a status line like the edition's, "This item is hidden as a spoiler." and a Show button that opens its list and moves focus to the linked item (nb "Denne er skjult som spoiler."). The line never names the item.
- **Spoiler check before the edition check, in all three places:** the visible edition line (`Tracker.tsx:1014`), the arrival's `live.say(hiddenLine(…))` (`Tracker.tsx:363`) and `arriveAfterSave` (`Tracker.tsx:576`). Each of them names the item ("<name> needs the Ultimate Edition"), so for a hidden spoiler item each shows or announces the spoiler line instead.

### Dex

- **Spoiler cards ship hidden.** Each spoiler item's `DexCard` is wrapped in `<div data-nosnippet hidden data-spoiler-list="<group key>">`. `data-nosnippet` works only on `div`, `span` and `section`, and the card's root is an `article`, so the wrapper is a `div`. A group with spoiler items also ships the "more hidden" line with its Show button `hidden`. A group whose cards are all hidden keeps its `h2`, its count and the line.
- **Pre-paint:** an inline ES5 script after the groups in `<main>` reads the setting and the opened lists before first paint. It removes `hidden` from every spoiler wrapper whose list shows and hides that list's line. With the switch off, it also opens every `.tip-gate`. It fails closed: the reads sit in try/catch, the parsed list must be an array, and the script loops over `[data-spoiler-list]` elements comparing `getAttribute` against a `Set`, never building a selector from stored text. Any throw leaves everything hidden. Its hash goes into the CSP, and seo-check rule 10 guards it.
- **The page script** (the bundled module, not the pre-paint) unhides the Show buttons once their handlers are wired, so a button is never live before it works, and a visitor without JavaScript sees the line and no dead button.
- **Show** opens any closed `details` around the first revealed card, moves focus to that card's heading (`h3` or `h4` with `tabindex="-1"`), then removes `hidden` from the list's wrappers, hides the line and saves the list. It is announced through a `role="status"` region shipped from page load.
- **A link to a hidden card** (`dex/contacts/#<id>`, or a book-icon link from the Sources page): the page script checks `location.hash` against the hidden wrappers and writes "This item is hidden as a spoiler." with a Show button into the status line. Show focuses the card heading.
- **Counts:** nothing changes. `dexCategory` already counts every card, and every count on a category page (tile, lede, meta description, group chips, h2 count, set pill and "Listed n of N") keeps the game's number.
- **The Dex index search** ships every item as a hidden `<li data-search="…">` row with the name in `.row-name`. For a spoiler item, the row's content and its search text sit inside a `<div data-nosnippet>` within the `li`. With the switch on, the search script counts these rows per list and shows the same "2 matches hidden in Contacts · Show" lines as the tracker, never the rows. With the switch off, they show like any other row.
- **Index tiles** keep the game's numbers: "10 items" for Contacts in both modes.

### Sources page

`/tracker/sources/` lists every item's name with its sources, grouped by category in CSS columns, with no group headings. Spoiler rows use the Dex pattern: wrapped in a `data-nosnippet` `div` with `data-spoiler-list`, shipped `hidden`, and the same pre-paint and page scripts. Each category section with hidden rows ends with one line per hidden list ("9 more hidden in Contacts" and its Show), set with `column-span: all`. Chip counts keep the full count.

### Hub

- **Recent finds** never names a hidden item. With the switch on, a hidden find reads "A hidden item" (nb draft "En skjult ting") in the meta color, with no link, unless its list is open. Category bars count it, as in § 4.
- **The hero's closest category** stays on counts (`rankCategories`, hidden items included), so it agrees with the bars.
- **What's next** lists rows from `listed()` only, and moves on to the next category when the closest one has no listed open items. Otherwise the hub could suggest a list of items the player can't see.

### Settings

- **Retired items:** spoiler entries show as "A hidden item" while the switch is on (§ 3).

### Unlock tips

- **Switch on:** as today, each `gate` tip sits in its own `details` inside `<div data-nosnippet>`, with "Show the tip (it tells how this unlocks)".
- **Switch off:** the Dex pre-paint script opens every `.tip-gate`, and the tracker shows the tips open.

## 6. Leak check

Spoiler names are allowed in the page, but only where they are hidden and out of snippets. A check in `integrations/seo-check.mjs` parses every built HTML page with jsdom (already a dev dependency) and fails the build when a spoiler item's name or alias appears:

- in `<title>`, any `<meta>` content (description, `og:*`, `twitter:*`) or JSON-LD;
- in any text node in `<body>` that has no `data-nosnippet` ancestor, whatever `hidden` or CSS says (jsdom has no layout, so "visible" is never the test);
- in an `alt`, `title`, `aria-label`, `placeholder`, `value` or `data-search` attribute with no `data-nosnippet` ancestor;
- in `sitemap.xml` or `manifest.webmanifest`. The hook reads only `PAGE`, `ROOT_FILES` and `NOT_FOUND` today, so the manifest is added to `wanted`, and the jsdom pass runs on every HTML file in `wanted`.

Names and aliases are matched as whole words, case-insensitive, after the search `normalize`. A common-word name ("Boss") can hit unrelated text, so an allowlist file holds each accepted hit as file, name and reason, and I review every entry. Group and set labels I mark as secret are checked the same way (§ 10). The JS bundles and JSON chunks are not checked: they carry names by design, and their text is not used for snippets.

## 7. Accessibility

- The Settings switch is a native checkbox in a 44 px row with its hint under the label.
- Every Show is a `button` with `aria-controls` pointing at its list's wrappers. Each has a unique name through visually hidden text: "Show 9 hidden in Contacts" (nb draft "Vis 9 skjulte i Kontakter"), so a screen reader's button list never reads "Show, Show, Show".
- After a reveal, focus moves to a named target, never to `body`, and it moves before the line that held the button leaves: on the tracker, the first revealed item's checkbox (or the group heading when Hide found leaves nothing); on the Dex and Sources page, the first revealed card's heading with `tabindex="-1"`, after opening any closed `details` around it; from a hash link, the linked item; from search, the first revealed result.
- Hidden cards use the `hidden` attribute, so screen readers skip them like sighted users do.
- The "more hidden" line is plain text plus the button, never color alone.
- Announcements go through a live region that exists from page load: the existing one on the tracker, Dex index and hub, a new `role="status"` on Dex category pages and the Sources page, and the Spoilers section's own region on Settings (§ 2). The blocked-storage line is announced there too.

## 8. Copy

All new keys exist in `en.json` and `nb.json`: `settings.spoilers.*`, `spoilers.more.{one,other}`, `spoilers.search.{one,other}`, `spoilers.show`, `spoilers.showNamed`, `spoilers.shown`, `spoilers.link`, `spoilers.hiddenItem`, `spoilers.blocked`. US spelling in English. The Norwegian copy above is my draft for review.

**Privacy page.** It lists every value Rookdex stores and what Delete all removes, so two keys change, and `privacy.updated` moves to the merge date:

- `privacy.storedChoices` adds "whether spoilers are shown, and which hidden lists you opened" (nb draft "om spoilere vises, og hvilke skjulte lister du har åpnet").
- `privacy.deleteBody` adds the same two things to what Delete all removes.

## 9. Delivery

1. **This PR:** the switch, the seam, the tracker, Dex, Sources and hub surfaces, the leak check and tests, plus the category model § 7 change. It ships with no spoiler items, so production shows no change except the Settings section. One fixture group with spoiler items drives the tests.
2. **The 9 contacts PR:** the first real spoiler items, `spoiler: story` on each. Before merge, measure the hidden line, the search line, the hash-link line and the Settings switch with the switch on and off, at 320, 768, 1024, 1280, 1600 and 1920 px, in en and nb, at 200 % text. Lighthouse on `/en/dex/contacts/` in three states (switch on, switch off, one opened list): CLS under 0.1 and the 0.9 floor in each, plus an NVDA pass over the Show buttons and the hash-link announcement.
3. **Story PR:** later, with its own content brainstorm.

Both PRs land before the Google Play publish.

## 10. Open points

- **Story chapter names:** if the game's chapter titles are spoilers, the Story groups need a neutral label ("Chapter 1"). Group and set labels live in `en.json`/`nb.json` and in `SEARCH_TERMS`, and they render in chips, headings and the search lines on every page, so any spoiler group or set label must be neutral. The leak check also reads any label I mark as secret. The Story PR decides.
- **AI assistants that fetch a page:** `public/robots.txt` welcomes them, and they read the raw HTML, hidden text included, without a documented `data-nosnippet` promise beyond Bing's. Asking one about Rookdex's contacts could return the names. Accepted with page-source discovery (my call, 11.12.2026): robots.txt stays as it is.
- **Other tabs** pick up a setting change on their next page load, as they do for the edition.

## 11. Testing

- **Model:** `forSpoilers` with the switch on and off, with and without opened lists, with Standard, Ultimate and no-choice profiles. Tracker `perCategory`, hub `categoryRows`, `foundToday` and `findsByDay` equal their switch-off values while the switch is on. `recentFinds` returns a hidden find. A tick on a hidden item counts. A chunk landing after a reveal keeps the revealed items shown.
- **Storage:** default on missing, blocked or unknown values; opened lists cleared when the switch turns on; unknown keys dropped; two writers to `rookdex.spoiler-lists` keep both lists; a throwing `setItem` shows the blocked line in en and nb.
- **Build:** the leak check passes on the fixture. It fails when a spoiler name is planted in a title, a meta description, an `og:` tag, JSON-LD, the sitemap, the manifest, a hidden `li` without `data-nosnippet`, an alias in `data-search` or `aria-label` outside it, a secret label, or a retired spoiler item's name on Settings. A common-word name passes only with its allowlist entry. A spoiler item, group or set id holding a word from the name fails, and `story-contact-1` beside a name holding "Contact" passes. A group with `spoiler: story` marks its items. A story tip and a gate spoiler on an item, group or category fail. A category whose items are all spoilers builds, keeps its total and gets a Dex page.
- **Tracker:** the line, Show, focus on the checkbox (past the fill limit, in a closed group, and on the heading when Hide found leaves nothing), the announcement, a group with only spoiler items rendering its header and line with no `tracker.empty`, the hash link, and the spoiler line winning over the edition line in all three places with no item name in the status region.
- **Search:** a query matching only a hidden item in an unpressed category gives `elsewhere: 0`, a `spoilerCount` of 1 and the `spoilers` empty state; matches in two spoiler groups give two lines, and Show on one leaves the other hidden and writes nothing to storage.
- **Dex and Sources:** a spoiler card ships inside a `data-nosnippet` wrapper with `hidden`; the pre-paint script with the switch on, off, an opened list, a throwing `localStorage`, invalid JSON, a non-array and a key holding `"]`, all failing closed; the Show buttons hidden until the page script runs; focus on the card heading inside a folded set; a hash to a hidden card shows the line; two groups sharing a group id in different categories reveal separately; Show names are unique on the page (axe); every count on the fixture page equals the seed count; Dex index search lines.
- **Hub:** a hidden find reads "A hidden item" with the switch on and its name with it off; the hero names the closest category by counts while What's next moves past one with only hidden open items.
- **Settings:** the pre-paint script unchecks the switch for a stored `show`; one announcement per change (NVDA pass); a retired spoiler entry reads "A hidden item".
- **Lighthouse:** `/en/tracker/` stays at or above the 0.9 floor in this PR. The Dex measurements move to the contacts PR (§ 9), where a real spoiler page exists.

> Stress-tested 2026-12-11 (skill 963c211): 16 applied, 2 adapted, 1 decided by me (AI assistant fetchers: accepted, § 10).
