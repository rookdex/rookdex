# Filters: type chips and Select several

Written 04.12.2026. Two problems from my own testing after the Vehicles PR (#205).

1. **Too much scrolling.** Cars holds 157 vehicles and Standout 280. The only way to reach Supercars is to scroll past Coupes, Muscle, Off-Road and the rest, or to know a name to search for. The same goes for Guns, Variants and Service.
2. **A tap marks instead of shows.** The category tiles are multi-select toggles. Tapping Weapons while Vehicles is shown adds Weapons, so both are marked and both lists show. Looking at one category means first un-tapping the other.

**The rule behind this spec (my call, 04.12):** every category and every section always gets a way to filter. A user can either search or tap through to what they need, without scrolling. A group that gets types later gets the type chips without extra work.

## 1. Decisions

| Topic | Decision |
|---|---|
| A tap on a tile or chip | Shows only that one. A tap on the one already shown goes back one level (tile to All, chip to the whole category) |
| Combining several | A "Select several" button above the tiles. While it is on, every tile and chip toggles, as today |
| Third level | Type chips: one chip per set of the shown group (Cars: Coupes, Muscle ... Supercars) |
| Which groups get type chips | Every group whose seed file has `sets`. Today: Cars 9, Service 6, Standout 25, Guns 8, Variants 8 |
| Dex | A jump row of type links under each group heading that has sets. The Dex keeps showing everything |
| Search | Combines with every filter level. Type chips narrow the list, search narrows it further |

This replaces two locked rules: "There are no set chips" (category model spec, `2026-11-25-category-model-design.md` § Sets fold) and "Filters stay multi-select toggle buttons" (tracker refresh spec, `2026-11-03-tracker-refresh-design.md`, the Filters row and § 14.1). Both specs get a one-line pointer to this one.

## 2. Tracker: tap rules

**Normal mode (the default).**

- A tile tap shows only that category: `selected` becomes `[id]`, and the chips of any other category drop out, as `selectCategories` already does with `keepChips(...chipGroups)`. A tap on the tile already shown alone sets `selected` to `[]` (All).
- All stays a tile of its own and behaves as today.
- A group chip tap shows only that group within its category. A tap on the chip already shown alone clears the category's chips (the whole category).
- A type chip tap works the same way one level down. A tap on the shown type clears the type (the whole group).
- Changing the category clears its groups and types. Unpressing a group drops its own types; types of groups still pressed stay. In normal mode a group tap drops the old group's types, because its row leaves the screen.

**Select several.**

- A button above the tiles, labeled "Select several" (nb: «Velg flere»), with `aria-pressed`. It sits on the row above the tiles at 44 px, next to nothing else that could be mistaken for a filter.
- While it is on, tiles, group chips and type chips all toggle one at a time, exactly as tiles and chips do on main today.
- Every pressed tile shows "✓" in both modes, All included, as chips already do. The tile reserves the check's width as chips do (R19), so a press never reflows the grid. Pressed is never told by color alone.
- Turning it off keeps whatever is shown. The next plain tap goes back to showing one.
- The mode is not a URL param. It is held in `TrackerState.several`, and the model's tap actions take it: the new `pickCategory` (a tile tap), `toggleGroup` and the new `toggleSet` replace in normal mode and toggle in Select several. `selectCategories` keeps setting the tiles as given.
- The mode is kept for the session with the saved view: `SavedView` gains `several: boolean`; a missing or non-boolean field reads as false, so old saved views still parse.
- **Opening.** `openingView` returns `several` as saved (off for a fresh link). The tracker then turns it on when `namesSeveral(selected, groups, sets)` holds: the params name more than one tile, or more than one chip or type in the same row. The screen always matches the link.

**Accessibility.** Tiles and chips stay `button[aria-pressed]` in both modes; only what a tap does changes. The mode button's name never changes ("Select several", pressed or not). Focus stays on the tapped button after every tap. Two status lines go through the existing `role="status"` region, as Hide found does:

- The mode button says "Select several on" / "Select several off".
- In normal mode, a tap that unpresses another tile or chip, or goes back a level, says "Showing {name}" (All, the category, "{category}: {group}" or "{group}: {type}"). Without it a screen reader hears a toggle while another one silently unpresses.

## 3. Tracker: type chips

- **When the row shows.** Under each pressed group whose items have sets, and under a pressed category with exactly one group with items, when that group has sets. Under All, or under a category with no group pressed, there is none. In Select several with Cars and Service both pressed, each gets its own row.
- **What it holds.** One chip per set, in the seed's set order, built from the seed by `chipSets(items, seedGroups, selected, groups): Map<groupKey, SetRow>`, beside `chipGroups` in `src/model/tracker.ts`. Each chip shows the set label (`set.<id>` in the locale files) and done/total from `perSet`, the same count the set's own header shows. Counts follow the profile's edition and ignore search and Hide found, like every other chip count.
- **What a pressed type does.** Only items whose `set` matches are inside. Items in the group without a set are outside while any type is pressed. The set's `details` in the list opens if it was closed.
- **Where it sits.** In the category block right after the group chips, outside `.item-groups`. R17 extends to it: a category with a type row keeps its title and rows when no card is left, past the fill cut too, so a focused type chip never unmounts. `ItemList` `sections` and `Tracker` `showList` count type rows like chip rows.
- **Look.** Type chips sit one level under the group chips: a 1 px `--border` line above the type rows, and their own `.type-chips` class with smaller (13 px), muted chips on no fill, pressed as a pink-tinted pill with a pink edge and the ✓. I draw the pill 34 px tall inside a 44 px button, so the hit area stays 44 px, R19 holds and forced colors use Highlight as the group chips do. Option B from the category model spec is not on main and stays out of this change. The row wraps. Standout's 25 chips wrap to several rows at 320 px. That is still far shorter than 280 cards, and it is measured in § 6.
- **Name.** The row is a `fieldset` labeled "Types: {group}" (nb: «Typer: {group}»), following "Groups: {category}".

## 4. Tracker: state, URL and saved view

- **State.** `TrackerState` gains `sets: string[]`, the pressed types as `setKey`s (`category/group/set`).
- **URL.** A new `?set=` param, read after `show` and `group`: `parseSets(search, chipSets(...))` runs after `parseGroups` and keeps only keys that a shown type row offers, in list order, and drops the rest, so the raw value is never echoed (as `parseGroups` does). `viewParams` writes `show`, `group` and `set`.
- **Opening view.** `openingView` treats a URL with `set` as naming a view, like `show` and `group`, and compares all three with the saved params.
- **Filtering.** `searchView` gets `sets` beside `groups`. A group with a pressed type narrows to those sets, the same way a category with a pressed chip narrows to those groups. `elsewhere` counts matches outside the pressed types, so the "N matches elsewhere" message still works when a type hides a hit.
- **Chunks.** Single select means a tile tap can swap one category's chunk for another. `reveal()` and `loadChunks` already load the pressed categories, so nothing changes there.
- **Units touched**, each as group chips did in tracker refresh spec § 14.1:
  - `useSearch`: `sets` in its source, its snapshot key and `viewFor`, so a type press retakes the Hide found snapshot as a tile or chip press does.
  - `useSetParam`: mirrors `?set=` to the URL beside `useShowParam` and `useGroupParam`.
  - `useRememberView`: takes `sets` and `several`.
  - `createTracker` deps, `editionView` and `selectCategories`: re-keep `sets` as they re-keep `groups`.
  - `ItemList`: a pressed type opens its set. `closed` is private `ItemList` state today, reset on a new query; it also drops the pressed sets' keys when `sets` changes.
- **Folds (added 04.12).** Groups fold too (tracker refresh spec § 4.3), so I moved `closed` from `ItemList` to the tracker (`useFolds`). A newly pressed group or type opens its group and set, and the saved view keeps the closed keys as `closed` (two or three slugs each, capped at 500, left out when empty), so its scroll and card count hold on return; a fresh link or an item hash starts with every fold open.

## 5. Dex

- Under each group heading (`h2#group-<id>`) whose group has sets, a row of jump links, one per set: label and item count, `href="#set-<setKey>"`, labeled "Types: {group}".
- The row uses `ChipNav` with a new `landmark={false}` mode that renders a `ul` with its own `aria-label` ("Types: {group}") instead of a `nav`. Otherwise Vehicles would carry five `nav` landmarks in `main`.
- The target is the set's `details` (`id="set-<setKey>"`, already on the page). Dex sets render `open` and no closed state survives a load, so a jump lands on the set's summary. No script is added; the category page stays zero-JS.
- The Dex keeps showing every item. Jumps cut the scrolling. The Dex search lives on the Dex index page only, so a search on category pages stays out of scope (§ 9).

## 6. Layout checks

Measured, not eyeballed, on the `preview` build at 320, 768, 1024, 1280, 1600 and 1920 px, at 100 % and 200 % text:

- Tracker with Vehicles > Standout shown (25 type chips), Vehicles > Cars, Weapons > Guns, and Select several on with two groups pressed.
- The Select several button: 44 px tall, its label on one line at 320 px and 100 %.
- No chip row overflows, and both rows share computed `border-radius`, `gap` and tap box size (8 px gap, as the group row on main).
- Tile width pressed versus unpressed is equal at 320 px and 200 %, and the ✓ shows in forced colors.
- Dex Vehicles: the type rows under Cars, Service and Standout.

## 7. Copy

| Key | en | nb |
|---|---|---|
| `tracker.selectSeveral` | Select several | Velg flere |
| `tracker.setChips` | Types: {group} | Typer: {group} |
| `dex.setNav` | Types: {group} | Typer: {group} |
| `tracker.severalOn` | Select several on | Velg flere på |
| `tracker.severalOff` | Select several off | Velg flere av |
| `tracker.showing` | Showing {name} | Viser {name} |

## 8. Tests

- **Model:** `chipSets` (groups with and without sets, lone-group category, two pressed groups in one category get two entries, a category with no group pressed gets none, retired items skipped); `parseSets` (unknown keys dropped, list order, only rows on screen; `?set=vehicles/cars/coupes&group=vehicles/cars,vehicles/service&show=vehicles` round-trips); `viewParams` and `openingView` with `set` and `several` (`{several:false, params:"show=vehicles,weapons"}` opens on, missing field and `"yes"` read as off); `searchView` with pressed types, including `elsewhere` and items without a set; unpressing a group drops only its own types, in both modes; an edition change drops a set key whose items are hidden.
- **Announcements:** status text after a mode press and after a normal tap that replaces a pressed tile. Manual NVDA walk: tile to tile, tile to All, mode on and off.
- **Focus:** press a type, type a query with no match there, focus stays on the type chip (mirrors the R17 chip test), with a lone-group fixture.
- **CategoryNav and chips:** a normal tap shows one; a tap on the shown one goes back a level; Select several toggles; turning it off keeps the view; checks shown on every pressed tile and chip.
- **Tracker:** a link with two categories opens in Select several; changing the category clears groups and types; a pressed type opens a closed set; a type press retakes the Hide found snapshot; `?set=` is mirrored to the URL; the saved view keeps `several`.
- **Dex:** each group with sets gets a row with one link per set, not a `nav`; a jump lands the set's summary in the viewport (Playwright); axe landmark check on `/en/dex/vehicles/`.
- The existing multi-select tests change to run with Select several on, and new tests cover the normal mode. Nothing about tick behavior changes.

## 9. Out of scope

- Weapon variants grouped per base weapon (my earlier ask, still later). Once Variants gets sets per base, it gets type chips through this spec without more work.
- Filtering the Dex instead of jumping.
- Sets for groups that have none in the game (Bikes, Melee, Animals). Search covers those.

> Stress-tested 2026-12-04 (skill 963c211): 11 applied, 0 adapted, 0 decided by me.
