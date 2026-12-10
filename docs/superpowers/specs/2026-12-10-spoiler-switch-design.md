# Rookdex: Spoiler switch spec

Written 10.12.2026 from the spoiler switch brainstorm (same day). Rookdex holds things the story unlocks: 9 of the 10 contacts, the Story category, and tips that say when something unlocks. Players are at every point of the story, and many don't want a name spoiled before the game shows it. This spec adds one setting with three choices that decides what Rookdex shows, and moves every spoiler item out of the pages so a hidden name never reaches Google, a link preview or the page source.

It replaces the "No spoiler switch" non-goal and § 8.4's "story items are not seeded" rule in the category model spec (`2026-11-25-category-model-design.md`). The `spoiler: story | gate` field it defined stays as it is.

## 1. What I agreed to

- **One setting, three choices:** Show spoilers, Hide spoilers (the default) and Hide completely.
- **Counts never hide.** Every total and every "n of N" shows the game's number in all three modes: Contacts reads "1 of 10" even while 9 contacts are hidden. The game shows these counts anyway. Only the items themselves are spoilers.
- **Hide spoilers** puts one line where hidden items would be: "9 more hidden as spoilers" and a Show button.
- **Show opens that one list** and the device remembers it. Someone in chapter 3 can open Contacts without seeing Story.
- **Changing the setting resets those lists.** Picking Hide spoilers or Hide completely in Settings hides every opened list again.
- **Hide completely** drops the "more hidden" lines and the search count line. Counts still show the game's number.
- **Unlock tips** (`spoiler: gate`) stay behind their own "Show the tip" button in both Hide modes. Show spoilers shows them openly.
- **Search** in Hide spoilers shows "1 match hidden as a spoiler" with a Show button, never the name.
- **Spoiler items live in their own data file**, loaded when something reveals them. No page holds a spoiler item's name.

### Non-goals

- **No Story content.** This spec makes Story items possible. The Story category gets its own content PR, which also decides whether chapter names are spoilers (§ 10).
- **No contacts content.** The 9 contacts are the first content PR after this one (§ 9).
- **No per-profile setting.** Spoilers are a device setting, like Hide found. Two players sharing one phone share the setting.
- **No sync.** The setting stays on the device and is not in the backup file.

## 2. The setting

- **Key:** `rookdex.spoilers` in localStorage, defined in `src/islands/seenFlag.ts` beside the other keys. Values `show` and `hide-all`. Absent or any other value means Hide spoilers, so a blocked storage or a first visit always hides.
- **Opened lists:** `rookdex.spoiler-lists`, a JSON array of group ids (`contacts/contacts`). Unknown ids are dropped on read. A list is a group; a category with one spoiler group opens with that group.
- **Settings page:** a new section "Spoilers" (nb "Spoilere") above Data. A radio group named by the heading:
  - "Show spoilers" (nb "Vis spoilere")
  - "Hide spoilers" (nb "Skjul spoilere"), with the hint "Hidden items leave a Show button in their list." (nb "Skjulte ting får en Vis-knapp i listen sin.")
  - "Hide completely" (nb "Skjul helt"), with the hint "Hidden lists have no Show button. Change it here." (nb "Skjulte lister har ingen Vis-knapp. Endre det her.")
- Each hint is tied to its radio with `aria-describedby`. A change saves at once, clears `rookdex.spoiler-lists` and is announced: "Spoilers shown", "Spoilers hidden", "Spoilers hidden completely" (nb draft "Spoilere vises", "Spoilere er skjult", "Spoilere er skjult helt").
- **Live region:** the Spoilers section ships its own `<p role="status">` from page load. Settings has no page-wide region, and Base's `data-update-status` belongs to the update notice.
- **Pre-paint:** the section has its own inline pre-paint script, placed right after the radio group. It checks the saved radio before first paint, so the default never flashes over a saved choice. The existing Settings script can't do it: it only reaches its own Data section (`script.parentNode`). The new script's hash goes into the CSP the same way, and seo-check rule 10 fails the build if it is missing.
- **Delete all data** (Settings) removes both keys with the others.

## 3. The data file

- **Build split:** `buildChunks` and `buildIndex` in `src/model/seedDelivery.ts` leave out every item with `spoiler: story`, and every item in a group or category marked `spoiler: story`. The index keeps a stub for each one in its group: id, set, retired, uncounted, edition and status, nothing that names it. `uncounted` matters: the build marks edition items uncounted, and without it a profile with no edition would count an Ultimate spoiler item. A new `buildSpoilerFile` writes the rest to `/data/spoilers.<hash>.json`: name, aliases, type, tips and the text the chunks carry. Group and set totals stay in the index, and the stubs let ticks on hidden items count, so counts never need the file.
- **A category with stubs always gets a chunk**, with empty text if every item is hidden. `buildIndex` keeps only categories that have a chunk, so without this an all-spoiler category such as Story would drop out of the index with its groups, totals and stubs.
- **Dex cards in the file:** the build renders each spoiler item's card with `DexCard.astro` itself, through the Astro container API, once per locale. The file carries that HTML per locale, keyed by id. The Dex inserts it as it is, so the card matches by construction: sources, locations, specs, icons, translated labels and scoped style attributes included.
- **Neutral ids:** a spoiler item's id must not name it, since ids show in the index, in `#item-<id>` links and in backups. Contacts use `contacts/story-contact-<n>` in the order the game lists them. The build fails when a spoiler item's id contains a word from its name or aliases. A shipped item that turns out to be a spoiler keeps no named id: I retire the old id and add a neutral one with `replaces`. `retiredItems()` never prints a spoiler item's name (§ 3, leak check).
- **The index names the file** (`spoilers: "/data/spoilers.<hash>.json"`), as it names the chunks. With no spoiler items, the field is absent and nothing is fetched.
- **Precache:** the file joins the precache list, so revealing a list works offline. Downloading it shows nothing.
- **Loading:** one `loadSpoilers()` beside the chunk loader in `src/model/chunks.ts`, same deadline and the same offline and stale outcomes. A success is kept for the page's life. The tracker and hub pages carry the file's URL next to the index URL, so in Show spoilers or with an opened list the file loads in parallel with the chunks, not one round trip after the index.
- **Build rules** (`seedBuild.ts`): the "story spoilers wait for the Hide spoilers switch" errors go. `spoiler: gate` on an item (not a tip) stays an error: a whole item is either a story spoiler or not. `spoiler: story` on a tip stays an error too: a story tip on a shown item would put plot text in the Dex HTML, and the leak check reads only names. The checks that guard ids, totals and sources apply to spoiler items like any other.
- **Sort order:** a group with spoiler items must be `sort: "file"`. In a `sort: "name"` group, the stubs' place between shown items would tell which letter each hidden name starts with.
- **Leak check:** after the build, a check reads every file in `dist/` (HTML, JS, JSON, XML, txt and the web manifest) except `data/spoilers.*.json`, and fails if any spoiler item's name or alias appears in one. That covers the JS bundles, where `ITEM_TERMS` and `SEARCH_TERMS` ship, the Settings page's retired-items block, guides, News, the sitemap and `sw.js`. Search terms count too: `ITEM_TERMS` entries for a spoiler item move to the file with it. `retiredItems()` leaves spoiler items out. It lives in `integrations/seo-check.mjs` beside the other checks of `dist/`.
- **Matching:** names and aliases are matched as whole words, case-insensitive, after the search `normalize`. A common-word name ("Boss") can hit unrelated text, so an allowlist file holds each accepted hit as file, name and reason, and I review every entry.

## 4. Showing and counting

**One seam, like the edition.** The counts and the list read the same `items` array (`countItems`, `perGroup` and `tally` in `stats.ts`), so a hidden item can't simply leave it. Instead:

- **Stubs stay in `all`** as `TrackItem`s with `hidden: true` and no name.
- **`forSpoilers(items, spoilerItems, mode, openLists)`** swaps a stub for its full item when its list shows.
- **One composed `view()`** runs `forEdition`, then `forSpoilers`. Both places that rebuild `items` call it: `editionView` (`tracker.ts:524`) and the chunk merge (`tracker.ts:598`). Otherwise a chunk landing after a reveal would drop the revealed items again.
- **Readers, as the edition spec listed them (its line 122).** List readers skip `hidden`: `shown()`, the list's own filter in `ItemList`, search, chips, type filters, the tick announcement, set bars, What's next, recent finds and the hash-link lines. Count readers keep it: `countable()`, `perCategory`, `perGroup`, `perSet`, "Listed n of m", set completeness, `foundToday`, `findsByDay` and `categoryRows`.

| Mode | Spoiler items in the list | Count | "More hidden" line |
|---|---|---|---|
| Show spoilers | all | game total | none |
| Hide spoilers | only opened lists | game total | in each list with hidden items |
| Hide completely | none | game total | none |

- **Totals** come from the group and set `total` in the index, as today, so they never depend on what is hidden.
- **Found counts include hidden items.** A tick made while a list was open stays when the list hides again and still counts in "n of N". Hiding never deletes a tick.
- **"Listed n of N"** counts hidden items as listed: they are in Rookdex, just not shown.
- **Edition:** `forEdition` runs first on the stubs, and `forSpoilers` only swaps in stubs that survived it, so a Standard profile never gets an Ultimate spoiler item back through this seam.

## 5. Surfaces

### Tracker

- **The "more hidden" line** sits at the end of the group's list: "9 more hidden as spoilers" and a Show button (nb "9 til er skjult som spoilere" / "Vis"). Singular: "1 more hidden as a spoiler" (nb "1 til er skjult som spoiler").
- **Show** adds the group to `rookdex.spoiler-lists`, loads the file if needed, puts the items in the list, moves focus to the first revealed item's checkbox and announces "9 items shown" (nb draft "9 ting vises"). While loading, the button reads "Loading…" (nb draft "Laster …") and is `aria-disabled`, and presses are ignored until the load ends, so two presses make one fetch. The write to `rookdex.spoiler-lists` reads storage again first, as `writeChecklistItem` does, so a list opened in another tab is kept.
- **Failures** keep the line and the button, and each one is announced through the page's live region:

| Failure | Line (en) | Line (nb draft) | Button |
|---|---|---|---|
| Offline, no cached file | "Can't load hidden items offline." | "Kan ikke laste skjulte ting uten nett." | Show (tries again) |
| Stale (a deploy replaced the file) | "Can't load hidden items. Reload the page." | "Kan ikke laste skjulte ting. Last inn siden på nytt." | Reload |
| Search offline, in Hide spoilers | "Can't check hidden items offline." | "Kan ikke søke i skjulte ting uten nett." | none |

- **Search:** in Hide spoilers, a query that matches hidden items adds "1 match hidden as a spoiler" / "3 matches hidden as spoilers" and a Show button under the results (nb "1 treff er skjult som spoiler" / draft "3 treff er skjult som spoilere"). Show opens every list that holds a match and moves focus to the first revealed result. Matching needs the file, so the first query in a session with hidden items loads it. In Hide completely, there is no line.
- **A link to a hidden item** (`#item-<id>`): a status line like the edition's: "This item is hidden as a spoiler." and a Show button that opens its list and moves focus to the linked item, not the first one (nb "Denne er skjult som spoiler."). In Hide completely it reads "This item is hidden as a spoiler. Change it in Settings." with a link (nb draft "Denne er skjult som spoiler. Endre det i Innstillinger."). The line never names the item.
- **Spoiler line before edition line:** a Standard profile following a link to an Ultimate spoiler item gets the spoiler line in both Hide modes. The edition's line names the item ("<name> needs the Ultimate Edition", `Tracker.tsx:1014`), so it never shows for a hidden spoiler item. In Show spoilers, the edition line takes the name from the file.

### Dex

- **Category pages** build without spoiler cards. Where a group has hidden items, the page ships the "more hidden" line. Its Show button ships `hidden`, so a visitor without JavaScript sees the line and no dead button.
- **Pre-paint:** an inline ES5 script after the groups in `<main>` reads the setting and sets `data-spoilers` on `<html>`. CSS hides the line in Show spoilers and Hide completely, and for an opened list. Its hash goes into the CSP, and seo-check rule 10 guards it.
- **The page script** unhides the Show buttons. In Show spoilers or for an opened list, it loads the file and inserts each card's pre-rendered HTML (§ 3) for the page's locale into its group or set. Show moves focus to the first revealed card's heading (`h3` or `h4` with `tabindex="-1"`). A fetch can't finish before first paint, so in Show spoilers the cards still push the content below them down once. I accept that shift.
- **Failures** on the Dex use the tracker's offline and stale lines (§ 5, Tracker). The Dex HTML can carry an old file hash from the edge cache after a deploy, so stale is a real case here.
- **Counts:** `dexCategory` counts stubs and cards together, and an all-hidden category builds without throwing. Every count on a category page keeps the game's number in every mode: the tile, the lede, the meta description, the group chips, the h2 count, the set pill and "Listed n of N". Only the card list leaves hidden items out.
- **The front page search** works like the tracker's: a count line in Hide spoilers, nothing in Hide completely, the cards in Show spoilers.
- **Index tiles** keep the game's numbers: "10 items" for Contacts in every mode.

### Sources page

- `/tracker/sources/` lists every item's name today, and it is in the sitemap. Spoiler items leave it. Each group with hidden items gets one line instead: "9 more hidden as spoilers. Their sources show on their Dex cards." (nb draft "9 til er skjult som spoilere. Kildene vises på Dex-kortene deres."). Chip counts keep the full count.

### Hub

- **Recent finds** never names a hidden item. In both Hide modes, a hidden find reads "A hidden item" (nb draft "En skjult ting") in the meta color, with no link. In Show spoilers, or when the item's list is open, the hub loads the file and names it. Category bars count it, as in § 4.
- **What's next** skips hidden items, and so does its pick of the closest category. Otherwise the hub could suggest Contacts with rows of unnamed checkboxes a player could tick blind.

### Unlock tips

- **Hide spoilers and Hide completely:** as today, each `gate` tip sits in its own `details` with "Show the tip (it tells how this unlocks)".
- **Show spoilers:** the page script opens every `.tip-gate` before first paint, so the tip reads like any other. The tracker follows the same rule.
- Gate tip text stays in the Dex HTML as it is today. It names an unlock, not a story item, and the disclosure already keeps it out of sight.

## 6. Accessibility

- The Settings radios follow the edition dialog's pattern: a native radio group, 44 px rows, the hint under each label.
- Every Show is a `button` with `aria-controls` pointing at its list. After a reveal, focus moves to a named target, never to `body`: on the tracker, the first revealed item's checkbox; on the Dex, the first revealed card's heading with `tabindex="-1"`; from a hash link, the linked item; from search, the first revealed result.
- A press while the button is `aria-disabled` does nothing.
- The "more hidden" line is plain text plus the button, never color alone, and reads in full on a screen reader: "9 more hidden as spoilers, Show, button".
- Announcements go through a live region that exists from page load: the existing one on the tracker, Dex and hub, and the Spoilers section's own `role="status"` on Settings (§ 2). Every failure line in § 5 is announced there.

## 7. Copy

All new keys exist in `en.json` and `nb.json`: `settings.spoilers.*`, `spoilers.more.{one,other}`, `spoilers.search.{one,other}`, `spoilers.show`, `spoilers.loading`, `spoilers.offline`, `spoilers.stale`, `spoilers.reload`, `spoilers.searchOffline`, `spoilers.link`, `spoilers.linkSettings`, `spoilers.hiddenFind`, `spoilers.shown`, `spoilers.sources.{one,other}`. US spelling in English. The Norwegian copy above is my draft for review.

**Privacy page.** It lists every value Rookdex stores and what Delete all removes, so two keys change, and `privacy.updated` moves to the merge date:

- `privacy.storedChoices` adds "whether spoilers are shown, and which hidden lists you opened" (nb draft "om spoilere vises, og hvilke skjulte lister du har åpnet").
- `privacy.deleteBody` adds the same two things to what Delete all removes.

## 8. Build checks

- The leak check in § 3, over every file in `dist/` but the spoiler file.
- `spoiler: story` on a tip, and spoiler items in a `sort: "name"` group, fail the build (§ 3).
- Every spoiler item still needs sources, an id in `shipped-ids.txt` once shipped, and a place in its group's total.
- A category marked `spoiler: story` (Story) has all its groups and items treated as spoilers without marking each one.

## 9. Delivery

1. **This PR:** the setting, the data file, the seam, the tracker, Dex and hub surfaces, the leak check and tests. It ships with no spoiler items, so production shows no change except the Settings section. One fixture group with spoiler items drives the tests.
2. **The 9 contacts PR:** the first real spoiler items, `spoiler: story` on each. Before merge, measure every surface in all three modes at 320, 768, 1024, 1280, 1600 and 1920 px, in en and nb, at 200 % text: the hidden line, the search line, the hash-link line, the Sources line and the Settings radios. Also take one Lighthouse CLS reading of the Contacts Dex page with `rookdex.spoilers` set to `show`.
3. **Story PR:** later, with its own content brainstorm.

Both PRs land before the Google Play publish.

## 10. Open points

- **Story chapter names:** if the game's chapter titles are spoilers, the Story groups need a neutral label ("Chapter 1") in the index and the real one in the spoiler file. The Story PR decides.
- **Spoiler group and set labels in general:** labels live in `en.json`/`nb.json` and in `SEARCH_TERMS`, and they render in chips and headings on every page. So the chapter rule covers every spoiler group and set: its label and search terms are neutral, or they move into the spoiler file. The leak check also reads any label I mark as secret.
- **Other tabs** pick up a setting change on their next page load, as they do for the edition.
- **Owner's call: the Story tile in both Hide modes.** Category model spec § 7 (lines 129-130) says "Story shows only when Hide spoilers is off", and this spec doesn't replace that line. Recommended: show the Story tile with its count in every mode, and update category model § 7. Alternative: hide the Story tile and its Dex chip in both Hide modes.
- **Owner's call: revealed sources on the Sources page.** Recommended: no. The Sources page shows only the hidden count, and the sources appear on the revealed Dex card. Alternative: the Sources page gets the same Show line and page script as the Dex.

## 11. Testing

- **Model:** `forSpoilers` in all three modes, with and without opened lists, with Standard, Ultimate and no-choice profiles. Counts equal the seed totals in every case. A tick on a hidden item counts. An Ultimate spoiler item counts like its non-spoiler twin for every profile. A chunk landing after a reveal keeps the revealed items.
- **Storage:** default on missing, blocked or unknown values; opened lists cleared on every setting change; unknown group ids dropped; two writers to `rookdex.spoiler-lists` keep both lists.
- **Build:** the leak check passes on the fixture. It fails when a spoiler name is planted in a page, a chunk, an `ITEM_TERMS` entry, a guide, a retired spoiler item or a shown item's gate tip. A common-word name passes only with its allowlist entry. A category whose items are all spoilers builds, keeps its total in the index and gets a Dex page. A story tip and a spoiler item in a `sort: "name"` group fail.
- **Tracker:** the line, Show, focus on the checkbox, one fetch after two presses, announcement, each failure row with its text, button and announcement, search count line, hash link in both Hide modes, and the spoiler line winning over the edition line for a Standard profile.
- **Dex:** a card inserted by the script equals the server-rendered card byte for byte; every count on the fixture page equals the seed count in Hide spoilers; the pre-paint script in all three modes; the Show button hidden without JavaScript; focus on the card heading; front page search.
- **Sources page:** spoiler items are left out, the hidden line shows, chip counts stay full.
- **Hub:** a hidden find reads "A hidden item" in both Hide modes and its name in Show spoilers; What's next never offers a hidden item.
- **Settings:** the pre-paint script checks the saved radio for each stored value; one announcement per change (NVDA pass).
- **Lighthouse:** `/en/tracker/` stays at or above the 0.9 floor in the default mode. The service worker precaches the file after load, and only Show spoilers or an opened list fetches it on page load, so a default first load should not change.

> Stress-tested 2026-12-10 (skill 963c211): 9 applied, 1 adapted, 0 decided by me (2 open in § 10).
