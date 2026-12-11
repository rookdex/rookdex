# Rookdex: Edition spec

Written 01.12.2026 from the edition brainstorm (same day). GTA VI sells a Standard and an Ultimate Edition. Some things in the game exist only on the Ultimate Edition: bonus vehicles, Wyman's car questline, a set of businesses and mod shops, a garage and three signature weapon variants. Today Rookdex shows them like any other item, so a Standard owner can spend an evening hunting for a car their copy never spawns. This spec marks every Ultimate item and lets each profile say which edition its player owns.

It replaces § 8.5 of the category model spec (`2026-11-25-category-model-design.md`), which said edition items never count. That rule gives an Ultimate owner the wrong total: my Ultimate copy counts 130 weapon variants, four of them Ultimate-only, where the Standard count is 126.

## 1. What I agreed to

- **A label and an edition choice.** Every Ultimate item carries an "Ultimate Edition" label. Each profile can say "Standard" or "Ultimate". A Standard profile no longer sees Ultimate items in the tracker; an Ultimate profile sees them and counts them.
- **Per profile.** Profiles let several players share one device, and each may own a different edition. The choice lives on the profile and travels in the backup file.
- **Not chosen yet shows everything.** A profile with no choice (every profile that exists today) sees every item with its label. Totals count Standard. Marked items stop counting for a profile that has not chosen, so its category counts drop by those items. Nothing disappears from anyone's list on the day this ships.
- **Ticks are never lost.** Choosing Standard hides Ultimate items and keeps their ticks. Choosing Ultimate again brings them back, ticked as before.

### Non-goals

- No `plus` UI. The schema keeps `plus` for a later paid tier; the build fails on a `plus` item until that tier has its own spec.
- No per-device edition setting.
- No change to the per-profile Export file (version 1). It does not carry the edition (§ 4).
- No edition filter in the Dex. The Dex is a catalog built ahead of time and has no active profile (§ 7).
- No marking of items that are not in the seed yet. Each content PR marks its own Ultimate items (§ 9).

## 2. Seed rule

`edition: "ultimate"` goes on an item only when the whole item is out of reach without the Ultimate Edition. Two allowed sources must say so, at most one of them Rockstar's own page, or a game screen on a Standard copy must lack it.

An item that only mentions the Ultimate Edition stays unmarked:
- A place named as where an Ultimate item sits (Gambit Bay, Washington Beach, Watson Bay).
- A base item whose Ultimate part is only a version or a livery ('70 Vapid Ganado, whose Ultimate part is a Retro Build; Shitzu Squalo, whose Ultimate version is pink and blue).

The phrase "Ultimate Edition" leaves the description of every marked item, since the label now says it. Descriptions of unmarked items keep it where it explains the place.

### Items marked in this PR

| Group file | Id | Why |
|---|---|---|
| collections/exploration | `collectibles/classic-car-collection` | Wyman's questline, Ultimate only. Retired by the Collections PR (04.12): the mark moved to the five cars in the `wymans-cars` set |
| places/businesses | `places/ptt-youngins-illegal-goods-store` | Ultimate raid |
| places/businesses | `places/rideout-customs-mod-shop` | Ultimate mod shop |
| places/businesses | `places/saras-unisex-salon` | open only on Ultimate |
| places/businesses | `places/stock-305-clothing-store` | open only on Ultimate |
| places/businesses | `places/electric-fang-tattoo-parlor` | open only on Ultimate |
| places/businesses | `places/one-eyed-willies-mod-shop` | open only on Ultimate |
| vehicles/cars | `vehicles/grotti-cheetah-95` | Ultimate bonus vehicle |
| vehicles/cars | `vehicles/vapid-dominator-67-buggy` | Ultimate bonus vehicle |
| vehicles/bikes | `vehicles/dinka-enduro` | Ultimate bonus vehicle |
| vehicles/watercraft | `vehicles/crest-kayak` | Ultimate bonus vehicle |
| vehicles/service | `vehicles/rideout-customs` | Ultimate mod shop |
| vehicles/service | `vehicles/one-eyed-willies-mod-shop` | Ultimate mod shop |

The PR re-checks each row against `docs/research/content-2026-12/vehicles.md` and the Ultimate pages keyed there (PS-U, GR-U, RB-U). A row that fails the two-source test in § 2 stays unmarked and goes to § 10.

### Changed by the Vehicles PR

The Vehicles PR re-ran the two-source test on the six vehicle rows above and on every vehicle in the game's Progress menu.

| Change | Ids | Why |
|---|---|---|
| unmarked | `vehicles/grotti-cheetah-95`, `vehicles/dinka-enduro` | the Ultimate part is a version or Jason's own copy; the base model is in the world (§ 10) |
| unmarked | `vehicles/vapid-dominator-67-buggy`, `vehicles/crest-kayak` | no source says whether a Standard copy has the base model (§ 10) |
| retired | `vehicles/rideout-customs`, `vehicles/one-eyed-willies-mod-shop` | copies of the two Places mod shops, which stay marked |
| marked | `vehicles/schyster-deviant-72`, `vehicles/sirius-transgressor-67`, `vehicles/reynolds-kit-car`, `vehicles/vapid-riata-70` | Wyman's Classic Car Collection, Ultimate only |
| marked | `vehicles/grotti-preziosa-cheetah`, `vehicles/shitzu-typhoon-squalo`, `vehicles/maibatsu-tropical-manchez`, `vehicles/vapid-wymans-67-dominator-buggy`, `vehicles/sirius-axanthic-transgressor`, `vehicles/declasse-endurance-mamba-gt`, `vehicles/reynolds-revival-kit-car`, `vehicles/vapid-survivor-riata`, `vehicles/schyster-born-free-deviant` | Standouts that are one-off Ultimate rewards |

### Changed by the Places PR

| Change | Ids | Why |
|---|---|---|
| moved to `places/mod-shops`, still marked | `places/rideout-customs-mod-shop`, `places/one-eyed-willies-mod-shop` | two of the game's 14 mod shops; renamed Rideout Customs and One-Eyed Willie's Auto Shop, the released names |

The Mod Shops group's total is 12, the Standard count. An Ultimate profile sees 14.

### Changed by the Collections PR

| Change | Ids | Why |
|---|---|---|
| retired | `collectibles/classic-car-collection` | Find Cars for Wyman gave way to the Wyman's Cars tile and its five cars |
| marked | `collections/wyman-transgressor-67`, `collections/wyman-riata-70`, `collections/wyman-mamba-gt-64`, `collections/wyman-reynolds-kit-car`, `collections/wyman-deviant-72` | the five finds of Wyman's Cars, Ultimate only, the tile the retired item stood for |

That leaves 29 marked items. Exploration's total is 294, the Standard count. An Ultimate profile sees 299.

### Changed by the crime PR

| Change | Ids | Why |
|---|---|---|
| moved to `gangs/ptt-youngins`, still marked | `places/ptt-youngins-illegal-goods-store` | PowerPyx and IGN's map list the raid with the PTT Youngin$ operations; renamed Illegal Goods Store, with the old name as a search word |

The PTT Youngin$ group's total is 2, the Standard count. An Ultimate profile sees 3.

### Changed by the round 5 seed fixes (10.12.2026)

| Change | Ids | Why |
|---|---|---|
| marked | `vehicles/vapid-dominator-67-buggy` | LeonidaHub and HowToVideoGame say a Standard copy never gets the Buggy, and no source names one. Neither host is on the allowlist, so they stay out of the item's sources and the mark is my call |
| retired | `places/paradise-garage` | a bonus garage, not one of the 8 in the Garages group; it was never marked |

That leaves 30 marked items, 14 of them vehicles. Cars' total is 152 and its Off-Road set's 7, the Standard counts. An Ultimate profile sees 157 and 8. The Crest Kayak stays unmarked: its world spawns point to a Standard copy.

A Standout that is the Ultimate version of a base model (Typhoon Squalo, Preziosa Cheetah) is marked. Its base model is marked only when it passes the two-source test on its own. The Squalo and the '95 Cheetah fail it: the world has copies. Wyman's four base cars pass it: AllThingsHow labels each base model Ultimate, and GTABase's page for each one ties it to Wyman's restorations, the Classic Car Collection that GTABase marks Ultimate Edition only. That is how § 2's version rule reads for a version with its own Progress tile.

## 3. Totals

- A group's or set's `total` in the seed is the **Standard** count. The build keeps marking edition items `uncounted` (§ 5), so the existing total check (`totalErrors` in `seedBuild.ts`) already compares the Standard items with the Standard total and stays as it is.
- The Ultimate total is the Standard total plus that group's or set's Ultimate items that are not retired. It is computed on the client (§ 5), never stored.
- **A number read off my own screens is an Ultimate number.** Before it goes in the seed, the group's Ultimate items are subtracted. The same holds for a 100 % checklist line's `need` once that view ships. The Weapons PR does this for weapon variants (130 on my screen, 126 in the seed) and guns (53 and 52).
- Of the groups in § 2's table, only cars (157), bikes (29), watercraft (28) and service (47) have a total today; businesses and landmarks have none. Exploration (Collections PR) has 294, the Standard count: Wyman's five cars are its Ultimate items. Mod Shops (Places PR) has 12, the 14 shops less the two marked ones. The PR checks for each of the four whether its total came from an Ultimate screen and subtracts the marked items if it did. Where the origin is unclear, the PR says so in its body and leaves the total.

## 4. Profile and backup

- **Profile:** an optional `edition: "standard" | "ultimate"`. Missing means "not chosen yet". Profiles are read from IndexedDB without validation (`profiles.ts`), so the store needs no version bump and an older build keeps the field when it renames a profile.
- **Backup version 3:** `{ version: 3, exported_at, profiles: [{ name, edition?, records }] }`. `EXPORT_VERSION` becomes 3, and Back up in Settings writes version 3. Version 2 stays strict and unchanged, so an older cached build that meets a version 3 file refuses it as a newer version instead of silently dropping the edition.
- **Every place that reads a backup changes with it:**
  - the version checks in `tracker.ts` and `ImportDialog.tsx` become `version !== 1`, so the Tracker's Import takes a version 3 file the same way it takes version 2;
  - `BackupEntry` and `backupEntries` in `transfer.ts` carry `edition`, so `restoreBackup` can write it;
  - `tooMany` in `transfer.ts` checks every multi-profile version, so an oversized version 3 file gets "too many" and not "not an export".
- **Restore rule:** an entry's edition is written only when the file has one, and it then wins over the device's (restore means "make it like the file"). A missing edition never clears one already set. A version 1 or 2 file therefore leaves every edition as it was, and a new profile made from it starts as not chosen.
- **Per-profile Export** (the Tracker's profile menu) stays version 1. Importing it gives the new profile no edition, and the player picks again. This is the one place the choice does not travel; it is a one-tap fix and not worth a fourth file format. Because the file drops the edition, an Export of a profile that has one does not count as a full backup: the backup reminder keeps counting.
- **What users are told:** nothing changes for existing data, so the category model's rule (§ 1 there: tell users before stored data changes) is met without a notice. The release notes for the next deploy mention the new choice.

## 5. Showing and counting

**The build stays as it is for edition items:** they are still marked `uncounted`, so the Dex, the build's total check and every not-chosen profile see exactly what they see today. What is new is that the delivered item carries the field: `edition` joins the `TrackItem` pick (`trackItems.ts`) and `indexItem` (`seedDelivery.ts`).

**One seam applies the edition.** Where the tracker state takes in the items for the active profile (the place the hub and the tracker both read from), one function, `forEdition(items, groups, edition)`, rewrites the list once:

| Edition | Ultimate items | Group and set totals |
|---|---|---|
| not chosen | kept, `uncounted` (as built) | Standard, as in the seed |
| `standard` | removed | Standard, as in the seed |
| `ultimate` | kept, `uncounted` cleared | seed total plus the live Ultimate items in that group or set |

Every reader downstream stays as it is, because it already reads `retired` and `uncounted` and the group meta: `shown()`, `countable()`, the list's own filter in `ItemList`, search, chips, the tick announcement, set bars and "Listed n of m", set completeness, `perCategory`, `perGroup`, `perSet`, and the hub's `foundToday`, `findsByDay`, `categoryRows` and What's next.

- Clearing `uncounted` is safe because § 8 keeps edition items out of `counts: false` groups, so an edition item's `uncounted` can only come from its edition.
- One seam beats threading an `edition` argument through each reader: several of them filter inline, where the compiler would not catch a missed one.
- A set whose items are all Ultimate is removed for a Standard profile. For a profile with no choice it shows with no count, as today.
- The 100 % view does not exist yet. When it ships, it reads the items after the seam like everything else.
- **Other tabs** pick up an edition change on their next page load, as they do for Rename today.

## 6. UI

### The label

- **Tracker card:** the meta line reads "Confirmed · Ultimate Edition · Cars". Plain text in the meta color, never color alone. The edition span has an id, and the checkbox's `aria-describedby` points at it, so a screen reader user tabbing from checkbox to checkbox hears it.
- **Dex card:** the same text on the status line, after the status.
- **Norwegian:** the label is the product name and stays "Ultimate Edition", with `lang="en"` on the span.

### The edition choice

- **Profile menu:** a new item, "Edition" (nb "Utgave"), between Rename and Export. It opens a dialog built on the existing `Modal`. The hub's profile menu only switches profiles and gets no new item.
- **Dialog:** title "Which edition do you own?" (nb "Hvilken utgave har du?"). A radio group named by the title, with "Standard Edition" and "Ultimate Edition". No option is checked while the profile has not chosen. Save and Cancel buttons, 44 px tall, on one row.
- **Save with nothing checked** keeps the button enabled and shows "Choose an edition." (nb "Velg en utgave.") under the group, tied to it with `aria-describedby` and announced.
- **Save** writes the edition to the active profile and closes. The list updates at once and the live region says "Showing items for the Standard Edition" or "Showing items for the Ultimate Edition".
- **A failed write** (storage blocked, database closed) keeps the dialog open with the existing `tracker.errors.storage` text.
- **Focus on close** returns to the profile menu button, whichever control opened the dialog. The nudge's button (below) disappears on save, so `Modal` gets `returnTo` set to the menu button.
- **New profile:** no edition question in the name dialog. A new profile starts as not chosen.

### The nudge line

- Shows above the item list when the active profile has not chosen and the categories on screen hold at least one Ultimate item.
- Text: "Some items here need the Ultimate Edition." and a button "Choose edition" (nb "Noen ting her krever Ultimate Edition." / "Velg utgave") that opens the same dialog.
- It goes away for good once the profile has chosen. It has no close button: choosing is one tap and makes the totals right.

### A link to a hidden item

A Dex card links to its tracker item (`#item-<id>`). For a Standard profile that item is gone, and today the tracker would open at the top without a word. When the hash names a known item that the edition hides, a status line shows instead: "<name> needs the Ultimate Edition. This profile is set to Standard." (nb "<name> krever Ultimate Edition. Denne profilen er satt til Standard.") with a "Change edition" button that opens the dialog.

All new keys exist in `en.json` and `nb.json`.

## 7. Dex and search

- **Dex:** every item shows, with its label, whatever the profile. Dex pages are static and have no active profile. The Dex's "Listed n of m" note counts Standard, the seed total, since the build still marks edition items `uncounted`.
- **Tracker search** runs over the items after the seam, so a Standard profile gets no Ultimate results. A profile with no choice or Ultimate finds them with their label.
- **Search term:** every Ultimate item gets "ultimate" as a search term in both search indexes, so typing "ultimate" lists them. It is added once from the `edition` field, not per item in `ITEM_TERMS`.

## 8. Build checks

- `edition: "plus"` fails the build (no UI yet).
- An item with `edition` inside a `counts: false` group fails the build. Such an item could never count, and § 5's seam relies on it.
- No check on description text. Words like "Ultimate Edition" in an unmarked place are allowed (§ 2).

## 9. Delivery

1. **This PR:** the build and delivery changes (`edition` in `TrackItem` and `indexItem`, the two checks), the `forEdition` seam, profile and backup version 3 with every reader in § 4, the label, the dialog, the nudge line, the hidden-item line, the search term, the marked items with their descriptions, and the totals left as they are, and tests. It also brings stale text up to date: category spec § 8.5 and its "not edition-only" line in § 3 point here, and the comments at `sets.ts` and `ItemList.tsx` that call edition items uncounted for good say what § 5 says. Players with no choice see the labels and the nudge. Their category counts drop by the marked items (§ 1), and the release notes say so.
2. **Content PRs** mark their own Ultimate items as they land: four weapon variants (the signature Duval Signature ES9, Caminos Signature K17 and Eris Fresh DSG, plus Jack Sheepe H&L .38), the base Hawk & Little Morgan, and the Vehicles PR's 13 (Wyman's four base cars and nine one-off Ultimate Standouts, § 2).

The PR runs `/code-review xhigh`, since it changes the backup format.

## 10. Open points

- **Vehicle totals.** The Vehicles PR takes the class totals from my Ultimate screens and subtracts the marked vehicles (§ 3): Muscle Cars 26 to 24, Sports Cars and SUVs one less each, Ultra-Luxe and Retro two less each, and Race Bikes, Mudder, Ripped & Shredded, All-Terrain and Patriot one less each. No source publishes a Standard copy's screens, so these are computed. A Standard owner's Off-Road, Watercraft and Muscle Cars tiles and the Ultra-Luxe set would confirm them.
- **Dominator Buggy and Kayak.** The press names both as Ultimate bonuses by the base model's name. Closed for the Buggy on 10.12.2026: LeonidaHub and HowToVideoGame say a Standard copy never gets one, so it is marked (§ 2, round 5). The Kayak stays unmarked: its world spawns point to a Standard copy. A Standard owner's Off-Road or Watercraft screen would still confirm both.
- **Deviant and Transgressor sightings.** Two GTABase user comments report a '72 Schyster Deviant and a '67 Sirius Transgressor in the world. Comments are not an allowed source and the edition of those copies is unknown. If a Standard player confirms either, the mark comes off.
- **Base Hawk & Little Morgan.** Two guides tag the base revolver Ultimate (AllThingsHow, GamesRadar), another implies anyone can buy it. The Weapons PR marks it on the two tags (my call, 03.12.2026). No variant list has a Morgan variant, so the guides' "Morgan revolvers for Jason and Lucia" most likely name this one gun in both lockers. A Standard player's Guns tab would settle it.
- **Paradise Garage.** Only Push Square names it, as the garage that holds the Dominator Buggy. Rockstar's Editions page and Red Bull do not, and the GamesRadar page could not be read. Retired on 10.12.2026 (§ 2, round 5): it is not one of the 8 garages the Garages group counts, and it was never marked.
- **Bonus vehicle models on Standard.** Press calls the Cheetah, the Dominator Buggy, the Enduro and the Kayak Ultimate bonuses. The Vehicles PR unmarks all four (§ 2). If a later source shows that a Standard copy cannot get one, the mark goes back on. That happened for the Buggy in round 5 (10.12.2026), so the Cheetah, the Enduro and the Kayak stay unmarked.

## 11. Testing

- **Delivery:** a marked item in the seed index carries `edition: "ultimate"` and `uncounted: true`. A not-chosen profile's `countItems` over the real seed equals today's minus the marked items.
- **Seam:** `forEdition` for each edition over one fixture with retired, `counts: false` and Ultimate items. Ultimate: a group of 156 listed Standard items (total 157) plus 1 Ultimate item reads total 158 and still shows "Listed 157 of 158". Standard: a set of only Ultimate items is gone.
- **Seed build:** fixtures that must fail for a `plus` item and for an edition item in a `counts: false` group. A fixture with 157 Standard items at total 157 plus 1 Ultimate item passes.
- **Profile and backup:** a version 3 round trip keeps each profile's edition. Versions 1 and 2 still restore and leave an existing edition alone. A version 3 entry overwrites a different device edition. A version 3 file with an unknown edition value is refused. An oversized version 3 file returns "too many". The Tracker's Import takes a version 3 file and keeps the edition.
- **Tracker:** a Standard profile hides an Ultimate item from the list, search, chips, the tick announcement, What's next and finds by day. A profile with no choice shows the label and the nudge line. Choosing Ultimate removes the nudge and raises the group's total. Switching to Standard and back keeps a tick. A hash to a hidden item shows the hidden-item line.
- **Dialog:** the radio group has a name; Save with nothing checked shows the error and keeps focus in the dialog; a failed write keeps the dialog open with the storage text; after saving from the nudge, `document.activeElement` is the profile menu button; the live region announces the change. The checkbox of a marked item has the edition span in `aria-describedby`.
- **Dex:** the label renders on a marked item's card in en and nb, with `lang="en"` on nb.
- **Search:** "ultimate" finds a marked item in the tracker (Ultimate profile) and in the Dex.
- **Locales:** every new key exists in en and nb.
- **Layout:** the dialog, the nudge line, the hidden-item line and a card with the label at 320, 768, 1024, 1280, 1600 and 1920 px, in en and nb, at 200 % text. Save and Cancel share one height and one bottom edge.
- **Screen reader:** an NVDA pass with Brave over the dialog, the nudge and a labeled card, checking that Tab to a marked checkbox reads "Ultimate Edition".

> Stress-tested 2026-12-01 (skill 963c211): 9 applied, 1 adapted, 0 decided by me.
