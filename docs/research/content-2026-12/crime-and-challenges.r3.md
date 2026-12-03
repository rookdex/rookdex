# Crime and challenges, round 3: second sources (02.12.2026)

**Verdict 1.** Challenges are done: 80 of 80 confirmed. "Carjacking" and "Strength Regime" are the names (PowerPyx plus two independent guides); GamesRadar's "Car Jacking" and "Muscle Regime" are the outliers.
**Verdict 2.** Gang names rise from 4 to 8 of 9 two-source (VGC names M7, La Polilla Negra, San4San, Guardia Brothers); operations from 7 to 9 of 39; robbery locations from 20 to 32 of 171. Every full robbery list on the open web is a copy of the PowerPyx/GTABase data, so the other 139 locations can only be settled in the game.
**Verdict 3.** Stick Ups 91 vs 107 and the ATMs tile total stay open: no independent source explains 91, and no source prints the ATMs tile total. Both need my Progress screen (re-shoot list, § 4).

Researched 02.12.2026 (Wednesday) 11:00 to 11:50. Read-only; nothing in the repo changed. Round 2 tables: `crime-and-challenges.md`. Keys from round 2 (PP-*, GB-*, GR-*, PCG-*, VGC-*, PS-*, RB-*, RI-MY, GAME) keep their meaning. Three new keys carry story mission names in their URLs: `crime-and-challenges.r3.spoilers.md`.

## 1. New sources

### 1.1 Counted (independent of PowerPyx/GTABase)

| Key | URL | Date | Host robots verdict | Independence evidence |
|---|---|---|---|---|
| AT-CH | https://allthings.how/gta-6-challenges-list/ | updated 23.11 | new host; `User-agent: *` allows guide paths, no Claude rule | none of PP-CH's typos ("Tequest Retreat", "Graysn"; AT writes "Tequesta Retreat", "Grayson"); casing "Double Hole in One" differs from PP; cites no site |
| EG-CH | https://etalongame.com/en/gta-6-all-challenges/ | 22.11 | new host; `User-agent: *` allows, no Claude rule | same typo test as AT-CH (writes "Tequesta Retreat", "Grayson"); reworded descriptions; tab order differs from PP; cites no site |
| VGC-RW | https://www.videogameschronicle.com/guide/gta-6-randys-wish-list-car-locations/ | 30.11 | allowed list | press; names stores as landmarks |
| VGC-WY | https://www.videogameschronicle.com/guide/gta-6-find-cars-wyman-mission-walkthrough/ | not read | allowed list | press |
| VGC-PB | https://www.videogameschronicle.com/guide/gta-6-peewees-billboard-locations-rewards/ | not read | allowed list | press |
| VGC-CT, VGC-BU, VGC-SE | spoilers file | 23.11, 26.11, 24.11 | allowed list | press (mission walkthroughs) |
| PCG-KL | https://www.pcgamer.com/games/grand-theft-auto/gta-6-kitty-litter-lab-locations/ | 24.11 | allowed list | press |
| PCG-NF | https://www.pcgamer.com/games/grand-theft-auto/gta-6-truffade-thrax-andrew-node-no-flusher/ | 26.11 | allowed list | press |
| PCG-TW | https://www.pcgamer.com/games/grand-theft-auto/gta-6-transgressor-locations/ | 21.11 | allowed list | press |
| PCG-UW | https://www.pcgamer.com/games/grand-theft-auto/gta-6-unique-weapons/ | 24.11 | allowed list | press |
| GR-TW | https://www.gamesradar.com/games/grand-theft-auto/gta-6-transgressor-locations-wyman/ | 22.11 | allowed list | press |
| GR-C1 | (story mission page, see spoilers file) | 19.11 | allowed list | press |
| PS-RW | https://www.pushsquare.com/guides/gta-6-randys-wish-list-vehicle-locations | 18.11 (first publish) | allowed list | press |
| PS-TG | https://www.pushsquare.com/guides/gta-6-trophy-guide-and-roadmap | 18.11 (first publish) | allowed list | press |
| PS-MB | https://www.pushsquare.com/guides/gta-6-magazines-books-and-comics-locations | "Mon", no full date | allowed list | press |
| RB-EE | https://www.redbull.com/int-en/gta-6-easter-eggs | 23.11 | allowed list | press |

How I searched: besides targeted queries, I pulled 393 GTA 6 pages from GamesRadar (Nov and Dec sitemaps), PC Gamer (guide hub) and Push Square (guide index) and matched every round 2 name against them with a local script; VGC blocks plain downloads, so I read its pages one by one. Only real hits are counted (false hits dropped: "Peacock" in Peacock Estates, "All That Glitters" as a phrase, Tucker's Citrus Farms water tower).

### 1.2 Read but `derived` (not counted)

| Key | URL | Date | Robots | Why derived |
|---|---|---|---|---|
| GC-SU | https://game-checklists.com/gta6/stick-ups-checklist/ | 30.11 | `*` allows | PP-RT's exact 107-row order and county grouping; PP's odd "!Superprecious! Market" and generic "Liquor Store"; lists powerpyx.com and gtabase.com among its sources |
| MM-CS, MM-FF, MM-LQ | https://mapmaster.io/games/grand-theft-auto-6/guides/Convenience%20Store (and `Fast%20Food%20Store`, `Liquor%20Store`) | no date | `*` allows; its ClaudeBot and anthropic-ai blocks are commented out | GB-MAP's spellings ("RON Stop'N'Snack", "¡Superprecios! Market") and GB's unnumbered duplicates (two "Balsero", two "Grassrivers"); PP/GB's name-suffix scheme ("247 - West Vice-Dale County") |
| GG-BK | https://games.gg/grand-theft-auto-vi/guides/all-bank-locations-gta-6/ | 19.11 | `*` and ClaudeBot group allow guide paths | PP-BK's exact 22-row order and small-then-vault grouping, one day after PP |
| GN-GA | https://www.gaming.net/gta-gangs-hideouts-guide/ | 29.11 | `*` allows | PP-GO's outlier heading "Kolts & Associates", same order and grouping; byline is an "AI Research Agent" |
| GS-GA | https://gtascoop.com/guides/gta-6-gang-operations/ | 29.11 | `*` allows | credits PowerPyx; copies PP's typo "Sound4Sond Studio" and "Kolts" heading |
| GB-CS | https://www.gtabase.com/gta-6/map/?feature=convenience-store | 02.12 | allowed list | GB group; 73 entries (intro says 72) |
| GB-FF | https://www.gtabase.com/gta-6/map/?feature=fast-food-store | 02.12 | allowed list | GB group; fast food layer 36 (cafes included) |
| GB-ATM | https://www.gtabase.com/gta-6/articles/how-to-break-open-atms-in-gta-6 | 28.11 | allowed list | GB group; 227 ATMs, 127 towable |
| TBM-ATM | https://thebestmods.com/gta-6/atm-locations/ | 23.11 | `*` allows | "156 towable ATMs"; positions marked "not yet verified in-game"; a map count, not a tile total |
| EG-PM | https://etalongame.com/en/gta-6-progress-menu/ | 27.11 | `*` allows | names nothing: 11 robbery types, 9 gangs, 39 operations, 80 challenges (counts only) |

### 1.3 New hosts refused

- **robots.txt blocks a Claude agent:** sportskeeda.com (all four), game8.co, keengamer.com (ClaudeBot), pcgamesn.com, finalboss.io (ClaudeBot), gtasixmap.com (ClaudeBot).
- **robots.txt unreadable (Cloudflare challenge):** twinfinite.net, attackofthefanboy.com, insider-gaming.com. Not used.
- **robots.txt allows, but the page returns 403 to the fetcher:** mobalytics.gg, alcasthq.com, theclick.gg, metaforge.app, tracker.gg, egw.news, destructoid.com. I did not work around the block. Search text suggests mobalytics.gg has its own store grouping and only 7 vault banks, so it might be independent; that stays unverified.

## 2. Per list

### 2.1 Challenges (80)

Total unchanged. Two-source before 78, now 80. Name changes only:

| Tab | # | Name | Sources now | Status before → now |
|---|---|---|---|---|
| Criminal | 3 | **Carjacking** (GR-CH: "Car Jacking") | PP-CH, AT-CH, EG-CH | conflict → confirmed |
| Fitness | 6 | **Strength Regime** (GR-CH: "Muscle Regime") | PP-CH, AT-CH, EG-CH | conflict → confirmed |

Side notes: AT-CH, EG-CH and GR-CH write "Double Hole in One"; PP writes "In One" (3 to 1 for lowercase "in"; game tile would settle it). AT-CH and EG-CH call the 7th tab "Survival", matching the game. The sibling names "Carjacking Spree" and "Carjacking Pro" are one word in every source, which fits "Carjacking".

### 2.2 Gangs (9 names, 39 operations)

Totals unchanged (9 gangs; 39 operations). Gang names, two-source before 4, now 8:

| Gang | Sources now | Status before → now |
|---|---|---|
| M7 | PP-GO, VGC-RW ("an M7 gang front") | single-source → confirmed |
| La Polilla Negra | PP-GO, VGC-SE | single-source → confirmed |
| San4San | PP-GO, VGC-BU | single-source → confirmed |
| The Guardia Brothers (PP) / Guardia Brothers (VGC-CT: "the Guardia Brothers member") | PP-GO, VGC-CT | single-source → confirmed (name); whether "The" is part of it stays open |
| Kolt & Associates | adds VGC-WY ("Kolt & Associates Stash House") | confirmed (unchanged); "Kolts" is PP's typo, copied by GN-GA and GS-GA |
| Other Criminals | PP-GO only (GN-GA, GS-GA derived) | single-source (unchanged) |

Operations, two-source before 7, now 9; conflicts before 1, now 0:

| # | Operation | Sources now | Status before → now |
|---|---|---|---|
| 2 | Sunrise RV Park (Kingfishers) | PP-GO, GR-C1 (names the place; the gang tie is PP only) | single-source → confirmed (name) |
| 8 | Stash House (Kolt & Associates) | PP-GO, VGC-WY ("Kolt & Associates Stash House"), GR-TW ("Port Gellhorn Stash House"), PCG-TW, PCG-UW ("Kolt stash house") | single-source → confirmed |
| 10 | Weed Grow (M7) | PP-GO only | conflict → single-source (see § 3) |

### 2.3 Robberies: tiles and locations

Tile totals unchanged: 11 tiles; Convenience Stores 72 (game). Liquor 14, Jewelry 20, Pawn 15, Payday 7, banks 8/6/6/2 stay as round 2 (single-source per tile, two-source as checklist totals). Fast Food stays 21 listed vs 23 tracked.

Name status changes (all were single-source in round 2, now confirmed):

| Tile | Name (PP spelling) | New source (what it says) |
|---|---|---|
| Convenience Stores | Ron Stop'N'Snack – Southside | VGC-RW ("Ron Stop'N'Snack – Southside", northern Southside) |
| Convenience Stores | Eager Beaver Express | VGC-WY (south Port Gellhorn, behind Bargain World) |
| Convenience Stores | Blessed Food Market | PCG-KL (Rockridge) |
| Fast Food Joints | Taco Bomb – West Kalaga | PS-MB ("Taco Bomb West Kalaga", Moreau), RB-EE |
| Fast Food Joints | Peewees – Belville | VGC-PB (Belville, across from Druthers State Bank) |
| Jewelry Stores | Marshal's | PCG-NF ("Marshal's Jewelry", Ocean Beach list) |
| Pawn Shops | Vice City Pawn | VGC-RW (Crosstown) |
| Pawn Shops | Down Town Pawn | PCG-KL ("Down Town Pawn", by Rideout Customs) |
| Lombanks | Lombank – Downtown (vault bank) | VGC-RW ("Lombank – Downtown") |
| Shorefront Banks | Shorefront – Ocean Beach (both rows: small and vault) | PCG-NF ("Shorefront - Ocean Beach bank"); the name is confirmed, which of the two branches PCG means is not |
| Independent Banks | Druthers State Bank | VGC-PB, PS-RW (Belville) |

Also seen, not counted: VGC-RW "Xero Gas – Grassrivers" and PS Wyman "Xero Gas Station" in Southwind and Ambrosia (gas station name, not the "Xero Food Mart" store name; area fits PP's Grassrivers, Southwind and Ambrosia stores); VGC retro guide "Ron Stop'N'Snack" near Balsero (cannot tell Balsero 1 from 2).

**Fast food 21 vs 23.** MM-FF (GB-derived) lists 23: PP's 21 plus **Lucky Plucker** and **Mason's Shrimp Shack**, both Kelly County (Port Gellhorn per GB-FF search text). These are the likely 2 extra tracked places behind PP-RT's "menu tracks 23". Single source group; candidates, not names.

Counts per list:

| List | Total | Two-source before | Two-source now | Single-source | Unnamed |
|---|---|---|---|---|---|
| Convenience Stores | 72 | 5 | 8 | 64 | 0 |
| Liquor Stores | 14 | 1 | 1 | 13 | 0 |
| Fast Food Joints | 21 listed (23 tracked) | 3 | 5 | 16 | 0 (2 if 23; candidates above) |
| Jewelry Stores | 20 | 2 | 3 | 17 | 0 |
| Pawn Shops | 15 | 4 | 6 | 9 | 0 |
| Payday Loans | 7 | 2 | 2 | 5 | 0 |
| Fleeca Banks | 8 | 2 | 2 | 6 | 0 |
| Shorefront Banks | 6 | 1 | 3 | 3 | 0 |
| Lombanks | 6 | 0 | 1 | 5 | 0 |
| Independent Banks | 2 | 0 | 1 | 1 | 0 |
| **Robbery locations** | **171** | **20** | **32** | **139** | ATMs + 2 fast food |

### 2.4 Stick Ups total (91 vs 107)

No change. 91 rests on PP-CL, GB-CL, RB-CL (round 2) plus derived restatements (GC-SU, MM-CS: "the 91 register robberies"). 107 = 72 (game) + 14 + 21; 109 with 23 fast food. GC-SU itself lists 107 stores while saying the map tracks 91, and explains nothing. No allowed or new source gives a per-type split of 91. I found no evidence for any explanation, so I offer none.

### 2.5 ATMs tile total

Still unknown. Published numbers are map layers, not the tile: GB-ATM 227 ATMs, 127 towable (28.11); TBM-ATM 156 towable, "not yet verified in-game"; search text only: Game8 156 (robots blocks), lostgamer.io 158. EGW and AlcastHQ (search text) list the ATM row with no count. The tile is locked in my Ch. 2 save.

## 3. Re-check verdicts

| Item | Verdict | Evidence | Status |
|---|---|---|---|
| Criminal 3 "Carjacking" vs "Car Jacking" | keep **Carjacking** | PP-CH, AT-CH, EG-CH vs GR-CH | confirmed |
| Fitness 6 "Strength Regime" vs "Muscle Regime" | keep **Strength Regime** | PP-CH, AT-CH, EG-CH vs GR-CH | confirmed |
| M7 operation "Weed Grow" vs "Nova Auto Junkyard" | keep both PP names (**M7 Compound**, **Weed Grow**); Nova Auto Junkyard is the place in Hamlet where an M7 operation sits, not a separate operation | VGC-RW "the Nova Auto Junkyard in Hamlet, an M7 gang front"; GR-SC names a Nova Auto Junkyard safe; derived GN-GA and GS-GA put M7 Compound at the junkyard and Weed Grow near Lake Tallaloko, while round 2's GB-MAP put M7 Compound in Waning Sands | names single-source; which operation sits at the junkyard is open (one Gangs tile check) |
| Kolt vs Kolts | rename PP's "Kolts" to **Kolt & Associates** | VGC-WY adds a 6th independent "Kolt" | confirmed |
| Fast food 23 | no rename; 2 candidates added for the tile check | MM-FF, GB-FF (one source group) | single-source |

## 4. Re-shoot list (by screen)

**A. Progress > Robberies (tile 10).** Select each storefront tile and read the title and the "x / N" next to LOCATIONS FULLY HIT.
- Tile 2 (Three Sheets image): the tile name ("Liquor Stores"?) and N (14?).
- Tile 3 (Taco Bomb image): name and N: **21 or 23**. With tile 2 this settles the 107 vs 109 tile sum.
- Tiles 4, 5, 7 (Rococo Rich, Pawn City, Cash Flow): names and N (20, 15, 7).
- Tile 6 (ATMs) and tiles 8 to 11 (banks): locked at Ch. 2. Once I am in Ch. 3, read tile 6's N: **the only way to get the ATMs total**.

**B. Map > Robberies (money bag) > TARGETS > Stick Ups.** Scroll the list and photo every row: each row is a store name, which settles single-source convenience, liquor and fast food names (64 + 13 + 16) for the stores I have uncovered. If the list or legend shows a count, that settles **91**. Same index, **Smash 'n' Grabs** rows: 17 jewelry and 9 pawn names. **Illegal Operations** rows: the 30 single-source operation names. Look for "Lucky Plucker" and "Mason's Shrimp Shack" in Port Gellhorn.

**C. Map hover card on a store or bank icon.** Read the card title for the names B cannot reach (Payday Loans 5, banks 15 single-source, once unlocked in Ch. 3). For the Ocean Beach duplicates (Lombank x3, Fleeca x2, Shorefront x2) read any street or extra label on the card.

**D. Progress > Gangs (tile 9).** Select tiles 2 to 9 and read each title and "OPERATIONS DISCOVERED x / N". Settles "The Guardia Brothers" vs "Guardia Brothers", "Final Chapter" vs "Final Chapter MC", "Other Criminals", the per-gang operation counts, and whether the game confirms PP's gang order. Locked tiles (3, 4, 7, 8 at Ch. 2) may not show names.

**E. Progress > Challenges (tile 11).** Optional now: Criminal tile 3 and Fitness tile 6 titles; Sports tile 10 for "In One" vs "in One".

## 5. Open § 9 calls

1. **Robbery locations are 139 single-source.** The open web has no independent full list: every list I could read copies PP/GB, and the possibly independent ones (Mobalytics, AlcastHQ) block the fetcher. My call: ship the 139 as `single-source` (labeled), or hold them until screen B/C reads.
2. **Fast food Lucky Plucker and Mason's Shrimp Shack:** add as 2 tracked items only if tile 3 shows 23.
3. **Stick Ups line:** keep "50 of 91" as the published total, or show the tile sum (107/109) once screen A is read. The game shows only the need (50) on the 100 % screen.
4. **Shorefront – Ocean Beach:** PCG-NF confirms the name but not the branch; the app label proposal from round 2 § 3.3 stands.

## IGN check (03.12.2026)

**Source and ruling.** IGN's GTA 6 wiki and interactive map, read from my own browser saves of the pages (02.12.2026). Nothing was fetched: IGN's robots.txt blocks AI crawlers. My ruling (03.12.2026): IGN counts as an independent press source under § 9 ("a game screen, or two independent press sources per item"). Caveat, kept with the ruling: where PowerPyx (PP) and GTABase (GB) differ, IGN sides with GB 6 times in 7, so IGN may draw on GB in places. Names were compared by script, folded for case, punctuation, apostrophes and accents.

| Key | URL | Page date |
|---|---|---|
| IGN-CH | https://www.ign.com/wikis/gta-6/Challenges | updated 19.11.2026 06:10 UTC |
| IGN-IO | https://www.ign.com/wikis/gta-6/Illegal_Operations | updated 19.11.2026 |
| IGN-100 | https://www.ign.com/wikis/gta-6/GTA_6_100_Percent_Guide | updated 25.11.2026 |
| IGN-MAP | https://www.ign.com/maps/gta-6/leonida | marker counts per type, no names |

### Challenges (80)

- IGN-CH lists 80 challenges in 8 tabs of 10. Every research name is there, in the same tab and the same position. 78 match exactly, 1 differs in spelling only ("Car Jacking" for Carjacking) and 1 differs in name ("Muscle Regime" for Strength Regime). IGN has no name the research lacks.
- Tab labels: IGN heads two tabs "High Roller" (the game photo and the research: Shopping) and "Survivalist" (the game: Survival). The game's labels stand.
- **IGN-CH and GR-CH count as one source for this list.** IGN shares all three of GR-CH's outlier forms ("Car Jacking", "Muscle Regime" and the "Survivalist" tab label) and GR-CH's order. The order alone proves nothing, since it is the game's order (round 2 icon check). The shared outliers fail the brief's copy test. IGN-CH is dated 19.11.2026 and GR-CH 22.11.2026; both may also come from one pre-release source.
- Effect: Carjacking and Strength Regime stay confirmed, three independent sources (PP-CH, AT-CH, EG-CH) against one group (GR-CH with IGN-CH). If the two are counted separately, each form has two sources and only the game tiles can decide (§ 4 E: Criminal tile 3, Fitness tile 6).
- "Double Hole in One": IGN also writes a lowercase "in", now four sources against PP's "In".
- IGN's checklist carries three slip rows beside the correct ones ("03. Explosive Combat", "olf Rookie", "Waning Snads Run"). They are typos, not extra challenges.
- Totals: 80 challenges, 70 needed for 100 % (IGN-CH, IGN-100), the same as the research and the game's 100 % screen.

### Gangs and Illegal Operations (counts only; names stay in the spoilers files)

- IGN-IO covers Chapters 1 and 2: 12 operations in its table, 14 with the page's contents list.
- 5 research operations that were single-source gain IGN as a second source. 0 differ in spelling only. 1 IGN operation conflicts with research row 10 (the M7 question in § 3, still open). 2 matches differ in area.
- Operations two-source: 9 of 39 before, 14 now, 25 single-source (row 10 among them).
- Totals: IGN-100 says 39 Illegal Operations, the research's 39. IGN-MAP shows 40 markers: the 39 plus the Ultimate Edition operation.
- Per gang (IGN-MAP): 8 of 9 gang counts agree. PTT Youngin$ shows 3 against the research's 2, which is the 2 counted plus the Ultimate Edition operation.
- Gang names: IGN-MAP's labels match the research names. It writes "The Guardia Brothers" with "The" (PP-GO and IGN now agree on "The"), "Final Chapter" without "MC", and "Criminals" for Other Criminals, so "Other Criminals" stays single-source as a label. Gang names two-source: 8 of 9, unchanged.

### Robberies

- IGN has no page that names robbery locations. The 139 single-source locations stay single-source; two-source locations stay 32 of 171.
- IGN-MAP marker counts agree with the research totals: Convenience Store 72, Liquor Store 14, Pawn Shop 15, Payday Loans 7, jewelry 20 (Low-End 12, High-End 8), banks 22 (Bank 14, Big Bank 8: RB-MO's 14 small and 8 vault split, and the 8 vaults).
- **Fast Food: 21** on IGN-MAP. With PP-FF's 21 the listed count is two-source, so the Stick Ups tile sum is 72 + 14 + 21 = 107. Whether the tile itself tracks 23 (PP-RT) still needs § 4 A; IGN's markers carry no names, so the two candidates in § 2.3 stay single-source.
- ATM (Towable): 127 on IGN-MAP, the same as GB's map layer. Still a map count, not the ATMs tile total.
- Stick Ups 91 vs 107: IGN gives no total ("dozens"), so § 2.4 stays open.
- IGN-100's 100 % lines against the game's 100 % screen: Bank Jobs 22, Payday Loan Jobs 7, Smash 'n' Grabs 34, Vaults 8 and Illegal Operations 39 agree. IGN slips, the game stands: Stick Ups "at least 100" (game need 50), Marked Bills Fenced $100,000 (game $250,000), Vehicles Fenced $200,000 in its table but $100,000 in its text (game $200,000).

### Garages: open conflict

- **Purchasable garages: 17 (IGN-MAP "Purchasable Garage") vs 8 (research: PP-GA, VGC-PR, GR-TR). Open, waiting on my game screens.** IGN-MAP also shows 4 markers labeled "Garage". Not picked here. The Vice City Real Estate app's list or Map > Vehicles > Garages settles it.

### Counts after the IGN check

| List | Total | Two-source before IGN | Two-source now | One source to two | Single-source | Unnamed | Open conflicts |
|---|---|---|---|---|---|---|---|
| Challenges | 80 | 80 | 80 | 0 | 0 | 0 | 0 (2 name splits held 3 to 1 group) |
| Gang names | 9 | 8 | 8 | 0 | 1 (Other Criminals) | 0 | 0 |
| Illegal Operations | 39 (+1 Ultimate) | 9 | 14 | 5 | 25 | 0 | 1 (row 10) |
| Robbery locations | 171 | 32 | 32 | 0 | 139 | ATMs, plus 2 if fast food is 23 | fast food tile 21 vs 23, Stick Ups 91 vs 107 |
| Purchasable garages | 8 vs 17 (open) | count two-source (8) | count in conflict | 0 | 8 names (VGC-G only) | 0 | 1 (17 vs 8) |

**Re-shoot changes:** § 4 D now has "The Guardia Brothers" from two sources. § 4 E stays optional unless IGN-CH and GR-CH are counted apart. New item: the purchasable garage count (17 vs 8).
