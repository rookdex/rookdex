# Vehicles: round 3, second sources (research 02.12.2026)

**Verdict.** AllThings.How (new, independent of PowerPyx/GTABase) lists all 277 base models by class and all 281 Standouts by set. Base: 274 of 277 names now `game` or `confirmed` (was 86), 0 unnamed (was 8), 1 single-source, 2 conflicts.
Standout: 280 of 281 names and sets now `confirmed` (was 26 names, 0 sets). GTABase's vehicle database names the 32 Standouts the 23.11 map read missed. 1 spelling conflict (the 1010 Cheetah). The 281st is a GTA+ car my screen doesn't count (Street Racer 16).
Seed: Buckingham Valkyrie now has a released match (Service › Military). The other 35 still have none. Garages, mod shops and Pay 'n' Spray are place types on the game's own map, not vehicles: retire all 5 vehicle copies.

Research only, 02.12.2026 11:29. Nothing edited in any repo. No spoilers file: no new name is a story spoiler (two are story rewards, flagged `gate`). Page text was pulled into a scratch folder by local scripts and compared there (folder and scripts deleted after). Only names, sets, counts and the game's era/style fields were read; descriptions were used only to match text against my photos and to read the base model a Standout is built on.

## 1. New sources

| Key | URL | Page date | Host robots (new hosts) | Independent of PP/GB? |
|---|---|---|---|---|
| **ATH-V** | https://allthings.how/gta-6-how-many-vehicles-cars/ | updated 26.11.2026 | allthings.how: `User-agent: *` disallows only /ghost/, /email/, /members/api/comments/counts/, /r/, /webmentions/receive/, /.ghost/analytics/api/; no Claude or anthropic rule. Allowed. | **Yes.** Evidence below. |
| **ATH-S** | https://allthings.how/gta-6-rare-cars-standout-vehicles-locations/ | updated 26.11.2026 | same host | Yes (same site as ATH-V: ATH-V + ATH-S = one source) |
| **ATH-PNS** | https://allthings.how/gta-6-pay-n-spray-locations/ | updated 27.11.2026 | same host | Yes (count only) |
| ATH-5 | https://allthings.how/gta-6-ultimate-edition-the-5-shops-standard-buyers-can-t-enter/ | updated 24.06.2026 | same host | Pre-launch; not used as release evidence |
| **GB-DB** | GTABase vehicle database, one page per vehicle: `https://www.gtabase.com/gta-6/vehicles/<slug>` (Standouts, Ridgway, Cretacean, Ambulance '90s) and `https://www.gtabase.com/vehicles/gta-6/<slug>` (Clarion, Valkyrie, Interstate Ambulance, Airport Bus, Taxi). List page https://www.gtabase.com/gta-6/vehicles/ ("updated as of December 2026") | Dec 2026 | allowed list | **No: GB family** (counts with PP and GB-S as one). Used as the GB vote where PP leaves a slot blank or misspells it. |
| **VGC-G** | https://www.videogameschronicle.com/guide/can-you-buy-houses-in-gta-6-property-garages-and-safehouses-explained/ | pub 24.11.2026 | allowed list | Yes |
| PS-U (reopened) | https://www.pushsquare.com/guides/gta-6-how-to-get-ultimate-edition-items-and-pre-order-bonuses | byline 20.11.2026 | allowed list | Yes |
| GR-U (reopened) | https://www.gamesradar.com/games/grand-theft-auto/gta-6-ultimate-edition-pre-order-bonuses/ | mod 21.11.2026 | allowed list | Yes |
| AH | https://alcasthq.com/gta-6-standout-vehicles/ | pub and mod 01.12.2026 | alcasthq.com: `*` disallows only /?s=, /page/*/?s=, /search/; no Claude rule. Allowed. | **No: `derived`.** Not counted. Evidence below. |

Hosts checked and not used:
- game8.co: robots.txt disallows `ClaudeBot`, `Claude-User` and `Claude-SearchBot`. Not fetched.
- www.sportskeeda.com: disallows `anthropic-ai` and `ClaudeBot`. Not fetched.
- gameta.gg: robots allows it, but the site calls itself "the GTA 6 wiki". Wikis are banned, so not used.
- game-checklists.com: robots allows it. It is an aggregator that lists GTABase, PowerPyx, AlcastHQ and 40+ others as "supporting sources". Treated as `derived` and not used.
- www.theclick.gg: robots allows it, but the page is behind a Cloudflare challenge. Not read.
- egamersworld.com and progameguides.com: robots allow them. Not opened.
- Fan databases seen in search (gtaside, gta6wiki.eu, gta6gang, gta6autos, eklipse, gtascoop, gta6bible, damnmodz, timesaver, playday): not used. Several are wikis, and none could be shown to be independent.

**ATH independence, evidence.**
- *Base list.* ATH-V sorts each class A to Z by make. PP uses Progress order, sorted by model. ATH-V names the 8 slots PP leaves blank. It differs from PP on 5 names (Clarion/Clario, Dinka Verus/Versus, '20/'29 Declasse Impaler, '97/'95 Interstate Benson, Bombora S23 CCS/CSS). On CCS, ATH-V matches the game (G `131032735`).
- *Detail fields.* Every base row carries ERA, STYLE and MOD SHOP SPECIALIST. Those are the game's detail-panel fields, and PP has none of them. All three match my photos on all 7 base tiles that show them: Akane, Bison, Animus, Coquette D10, Zorrusso, Aleutian and Boxville (G `131151623` to `131343983`). That includes the game's split between "2010s Modern" (Akane) and "2010s Current" (Zorrusso), which a model year cannot produce.
- *Standout list.* ATH-V quotes the in-game description of every Standout. The quote matches my two unlocked tiles word for word: Searing Zombie Bobber (G `131749734`), and Blazing Mallard up to where the photo cuts off (G batch-2, Hot Rods).
- *Grouping and names.* ATH-S groups Standouts by the town named in the Progress entry (Port Gellhorn, Gellhorn, Belville, La Perle, Rialto Islands and so on). GB-S uses county-level headings instead. ATH drops the make, as the game tiles do. There is no credit line to PP or GB.
- *What it shares with GB-S.* The 281 count and identical Standout spellings, odd ones included (Big Shot Baller-STD, Glitterbomb APOC, Finns Reclaimer, Shrimp and Save Shifter). Since ATH quotes game text, I read these as the game's own spellings, not as copying.

**AH `derived`, evidence.**
- AH's area label equals GB-S's county heading for all 249 entries the two share (script: 249 same, 0 differ).
- AH spells all 249 identically to GB-S and sorts A to Z by full name, as GB-S does.
- For the 32 entries GB-S lacked on 23.11, AH switches to other labels ("Story", "Reward", "Mount Kalaga", "Breakwater Quarry"). Its one make-less name, "Avalanche Supervolito", matches ATH's make-less style, so its independence from ATH is not shown either.
- AH agrees with ATH on every name and set. It corroborates them but is counted for nothing.

## 2. Per list

### 2a. Base models (277): totals unchanged, all 18 class totals match G and ATH-V

| Group | Total | two-source before (r2) | two-source now | single-source | unnamed | conflict |
|---|---|---|---|---|---|---|
| Cars › Coupes | 18 | 6 | 18 | 0 | 0 | 0 |
| Cars › Muscle Cars | 26 | 8 | 26 | 0 | 0 | 0 |
| Cars › Off-Road Vehicles | 8 | 3 | 8 | 0 | 0 | 0 |
| Cars › Pickups | 17 | 5 | 17 | 0 | 0 | 0 |
| Cars › Sedans | 29 | 2 | 28 | 0 | 0 | 1 |
| Cars › Sports Cars | 13 | 10 | 13 | 0 | 0 | 0 |
| Cars › Supercars | 9 | 9 | 9 | 0 | 0 | 0 |
| Cars › SUVs | 23 | 9 | 23 | 0 | 0 | 0 |
| Cars › Vans | 14 | 1 | 14 | 0 | 0 | 0 |
| Bikes | 29 | 8 | 29 | 0 | 0 | 0 |
| Watercraft | 28 | 5 | 28 | 0 | 0 | 0 |
| Aircraft | 16 | 7 | 16 | 0 | 0 | 0 |
| Service › Trucks | 11 | 2 | 10 | 0 | 0 | 1 |
| Service › Utility Vehicles | 9 | 2 | 8 | 1 | 0 | 0 |
| Service › Emergency Vehicles | 7 | 2 | 7 | 0 | 0 | 0 |
| Service › Military Vehicles | 8 | 5 | 8 | 0 | 0 | 0 |
| Service › Industrial Vehicles | 6 | 1 | 6 | 0 | 0 | 0 |
| Service › Transport Vehicles | 6 | 1 | 6 | 0 | 0 | 0 |
| **Total** | **277** | **86** | **274** (15 game, 259 confirmed) | **1** | **0** | **2** |

**Status changes.**
- **PP and ATH-V agree.** 264 of PP's 269 names appear in ATH-V in the same class. Every round 2 § 3a row marked `single-source` is now `confirmed`, name and class, except the 4 rows listed under conflicts below. That is 250 names; the other 14 of the 264 were already `game`.
- **Class settled.** The class of those 264 now rests on two sources (was PP alone for 255). This includes '70 Vapid Ganado → Muscle Cars (round 2 point 11).
- **Bombora S23 CCS** (G, ATH-V, GB-DB link `s23-ccs`): settled as CCS; PP's "CSS" is a typo.
- **Bottcher** (PP, ATH-V, GB-S "Bottcher Meteor Duster") is `confirmed` for 015A, 020, Duster and Buzzard. PC Gamer's "Botticher" is the outlier (round 2 point 2 settled).

**The 8 unnamed slots, now named.**

| Class (r2 slot) | Name (ATH-V spelling) | Name status | Class status | Note |
|---|---|---|---|---|
| Sports Cars (13) | Reynolds Kit Car | confirmed (ATH-V; press "Reynolds Kit Car": PS-W, PCG-W4) | single (ATH-V) | ATH marks Ultimate Edition (research note only) |
| SUVs (23) | '70 Vapid Riata | confirmed (ATH-V; press "'70 Riata": PS-W, GR-W2, PCG-W2, VGC-W) | single (ATH-V) | ATH marks Ultimate Edition (note only). **Fixes a round 2 mis-pair:** press "'70 Riata" is this entry, not the Pickups "Vapid Riata" (which PP + ATH-V now confirm on their own) |
| Watercraft (7) | Rugger Cretacean | confirmed (ATH-V, GB-DB) | Watercraft tab confirmed (GB-DB "Boats") | GB-DB model year 1998; ATH era 1990s Classic |
| Utility Vehicles (4) | '32 Vapid Golfer | **single-source** (ATH-V) | single | ATH era "2010s Modern" sits oddly with the '32 prefix. Round 2 point 6: the cheat's "Brimstone Golfer" is the Standout (Hot Rods), not this base model |
| Emergency Vehicles (2) | Interstate Ambulance | confirmed (ATH-V, GB-DB, cheats PS-C/GR-C/RB-C) | confirmed (ATH-V, GB-DB "Emergency") | round 2 point 5 settled: two ambulances, Declasse (G) and Interstate |
| Military Vehicles (7) | Hauners Ridgway | confirmed (ATH-V, GB-DB, cheats, VGC-PB) | confirmed (ATH-V, GB-DB "Military") | round 2 point 7 settled |
| Military Vehicles (8) | Buckingham Valkyrie | confirmed (ATH-V, GB-DB) | single (ATH-V; GB-DB type "Helicopters") | in the seed (see § 3) |
| Transport Vehicles (1) | Whiffler Airport Bus | confirmed (ATH-V, GB-DB) | Service tab confirmed (GB-DB "Service"); class single (ATH-V) |  |

All 8 fit PP's A-to-Z-by-model order in the blank slot, with Ultimate items last as PP does elsewhere.

**Conflicts (name).**

| Class | PP (r2) | ATH-V | Third voice | Status |
|---|---|---|---|---|
| Sedans | '29 Declasse Impaler | '20 Declasse Impaler (era 2020s Modern) | none | **conflict** |
| Trucks | '95 Interstate Benson | '97 Interstate Benson (era 1990s Classic) | none | **conflict** |
| Watercraft | Clario | Clarion | GB-DB "Clarion" (model year 2012) | confirmed **Clarion**; PP typo |
| Bikes | Dinka Versus | Dinka Verus | GB-S 23.11 unset entry "Dinka Verus"; Standout "Donk Verus" (ATH, GB-DB) | confirmed **Dinka Verus**; PP typo |

**Casing differences (same name, both sources; the game UI prints names in capitals, so a screen cannot settle these):**
- Übermacht Apoc (PP) vs APOC (ATH-V; GB-S Standout "Glitterbomb APOC").
- MER-CAN Blast and Mer-CAN Outlaw (PP) vs Mer-Can (ATH-V, RB-V, GB-S).
- Jobuilt (PP) vs JoBuilt (ATH-V, GB-S) for MB2-10, Rubble and '81 Phantom Custom.
- Shift-E Fan-E (PP) vs FAN-E (ATH-V).
- Buckingham Supervolito (PP; ATH's own Standout "Avalanche Supervolito") vs SuperVolito (ATH-V base; seed).
- Hauners P-996 Lazer (PP, cheats) vs LAZER (ATH-V).

**Ultimate or pack marks in ATH-V (research note for the edition session, no change proposed):** '72 Schyster Deviant, '67 Sirius Transgressor, Reynolds Kit Car and '70 Vapid Riata are marked Ultimate Edition; '55 Vapid Stanier is marked Vintage Vice City Pack.

### 2b. Standout (25 sets; game 280, sources 281)

Set totals are unchanged and match G for 24 sets. **Street Racer:** G shows 16 (`131604220`); ATH-S, ATH-V, AH and GB-DB list 17. ATH-S says the 17th, Annis Venturas BLVD Elegy, is a GTA+ reward. My Settings show GTA+ Boosts locked (G `132817176`), which fits a hidden 17th tile. Venturas BLVD Elegy is already in round 2's GB-S Street Racer list.

| Set | Game total | two-source before (r2, names) | two-source now (name and set) | single-source | unnamed | conflict |
|---|---|---|---|---|---|---|
| Ultra-Luxe | 19 | 6 | 18 | 0 | 0 | 1 |
| Street Racer | 16 (+1 GTA+) | 1 | 17 | 0 | 0 | 0 |
| Stock Car | 7 | 1 | 7 | 0 | 0 | 0 |
| Race Bikes | 11 | 2 | 11 | 0 | 0 | 0 |
| Demolition Derby | 6 | 0 | 6 | 0 | 0 | 0 |
| Mudder | 6 | 0 | 6 | 0 | 0 | 0 |
| Donks | 5 | 0 | 5 | 0 | 0 | 0 |
| Lowriders | 5 | 0 | 5 | 0 | 0 | 0 |
| Hot Rods | 10 | 2 | 10 | 0 | 0 | 0 |
| Ripped & Shredded | 13 | 3 | 13 | 0 | 0 | 0 |
| Retro | 20 | 0 | 20 | 0 | 0 | 0 |
| All-Terrain | 17 | 2 | 17 | 0 | 0 | 0 |
| Driveshaft Famous | 8 | 0 | 8 | 0 | 0 | 0 |
| Chopper | 7 | 1 | 7 | 0 | 0 | 0 |
| Topper | 6 | 2 | 6 | 0 | 0 | 0 |
| Blinged Up | 15 | 1 | 15 | 0 | 0 | 0 |
| Girlypop | 16 | 1 | 16 | 0 | 0 | 0 |
| Patriot | 12 | 0 | 12 | 0 | 0 | 0 |
| Swamp Style | 10 | 0 | 10 | 0 | 0 | 0 |
| Leonida Man | 30 | 1 | 30 | 0 | 0 | 0 |
| Fine Art | 17 | 3 | 17 | 0 | 0 | 0 |
| Law & Order | 5 | 0 | 5 | 0 | 0 | 0 |
| Clout Chaser | 8 | 0 | 8 | 0 | 0 | 0 |
| Pedal Power | 6 | 0 | 6 | 0 | 0 | 0 |
| Throwback | 5 | 0 | 5 | 0 | 0 | 0 |
| **Total** | **280** (+1) | **26** | **280** (2 game, 278 confirmed) | **0** | **0** | **1** |

**Status changes.**
- **All 249 round 2 § 3b rows are now `confirmed`, name and set.** GB-S and ATH-S/ATH-V agree on the name (make dropped in ATH, as on the game tiles) and on the set for every one. Round 2 noted 31 unnamed slots and called every set membership GB-S only; both points are closed.
- **Makes.** For 279 of 281, the in-game description quoted by ATH names a base model whose make is the one GB-S and GB-DB put in front of the name. Two descriptions name no make: Endurance Mamba GT and Revival Kit Car.
- **Pegassi Lipgloss Vitello:** `confirmed` (GB-S, ATH-S). GR-VIT's "Lipstick" is the outlier (round 2 point 12 settled).
- **'67 Dominator Buggy:** a base Off-Road model (PP, ATH-V) and a Mudder Standout "Wyman's '67 Dominator Buggy" (GB-S, ATH-S) both exist (round 2 point 10 settled).
- **Paul Walker Penumbra:** in no Standout list (ATH, AH). GB-DB lists it as a "Paul Walker Tribute" Coupe variant. It is not a Progress Standout (round 2 point 16).

**The 32 names round 2 did not have, now `confirmed` (GB-DB page title and "Standout Set" + ATH-S/ATH-V name and set; AH agrees).** Name as ATH (game tile style), make from GB-DB/AH:

| Set | Names |
|---|---|
| Ultra-Luxe | Avalanche Supervolito (Buckingham); **1010 Cheetah: name conflict**, ATH "1010 Cheetah" vs GB-DB "Grotti Cheetah 1010"; set confirmed; reward for the 1010 murals |
| Street Racer | Black Widow Emerus (Progen; also GR-F, PCG-L) · Lagoon Schafter (Benefactor) · Yago's Elegy (Annis) |
| Stock Car | Burning Cypher (Übermacht) |
| Race Bikes | Highwayman Sanchez (Maibatsu; gate: story reward) · KD's SFB 1000 (Nagasaki; gate: Ch. 4 reward; also GR-B) · Royal Sanchez (Maibatsu) · Smokescreen Carbon RS (Nagasaki) |
| Mudder | Sunset Sanchez (Maibatsu) |
| Ripped & Shredded | Bullion Gauntlet (Bravado) |
| Retro | Applesauce Bobcat (Declasse) · Beast Chino (Dundreary) · Dogfight FCR (Übermacht) · Raul's Coquette Classic (Invetero) |
| All-Terrain | Bret's Rebel (Karin; gate: a side reward) · Chrome Street Blazer (Nagasaki) · Flipside Enduro (Dinka) · Muckspreader Bandito (BF) · Sandblasted Cliffhanger (Western) |
| Blinged Up | Ambergris Torlan (Calder) |
| Patriot | Independence Boomazoom (Maibatsu) |
| Leonida Man | AudaCity Sanchez (Maibatsu) · AudaCity Sandking (Vapid) · Cellerica Caddy (Maibatsu) · Donk Verus (Dinka) · Monster Futo (Karin) |
| Fine Art | Ahol Blista (Dinka; reward for a street art series) · Interdimensional Youga (Bravado) |
| Law & Order | Lacewing Maverick (Buckingham) |
| Throwback | Cuban Hermes (Albany) |

Round 2's "Muckspreader Bandito" and "Flipside Enduro" leads are confirmed (All-Terrain). Round 2's "Nagasaki KD's SFB 1000" and "Progen Black Widow Emerus" now have sets.

**Ultimate or GTA+ marks in ATH-S/ATH-V (research note only):** 9 Ultimate Edition Standouts:
- Preziosa Cheetah and Typhoon Squalo (Ultra-Luxe).
- Tropical Manchez (Race Bikes).
- Wyman's '67 Dominator Buggy (Mudder).
- Axanthic Transgressor (Ripped & Shredded).
- Endurance Mamba GT and Revival Kit Car (Retro).
- Survivor Riata (All-Terrain).
- Born Free Deviant (Patriot).

1 GTA+ Standout: Venturas BLVD Elegy (Street Racer). My Ultra-Luxe screen shows 19, so my (Ultimate) save counts the Ultimate ones. Whether a Standard save shows lower set totals is not published.

## 3. Re-check verdicts

### 3a. The 36 seed vehicles with no released match (round 2 § 4)

Test: PP and ATH-V now name all 277 Progress base models, and ATH/GB-S/GB-DB name all 281 Standouts. A seed item in neither list has no Progress entry.

- **buckingham-valkyrie** (aircraft.json): **match found. Move** to Service › Military Vehicles, name unchanged "Buckingham Valkyrie". Name `confirmed` (ATH-V, GB-DB); class single-source (ATH-V).
- **Still no released match (35):**
  - Cars: canis-terminus, ubermacht-zion-cabrio, albany-buccaneer-custom, bravado-buffalo-stx, vapid-caracara (only Caracara 4×4), pfister-comet-retro-custom (Standout "Buttermilk Comet Retro" is Blinged Up), vapid-liberator, bravado-gauntlet-classic, grotti-itali-gto, obey-omnis-e-gt, declasse-sabre-turbo, canis-seminole-frontier, zirconium-stratum, ubermacht-sentinel-xs, enus-windsor.
  - Bikes: pegassi-faggio.
  - Watercraft: shitzu-tropic, nagasaki-dinghy (the blank Watercraft slot is Rugger Cretacean), speedophile-seashark.
  - Aircraft: buckingham-luxor, buckingham-police-maverick.
  - Service: declasse-granger-police, dundreary-landstalker-xl-police, jobuilt-flatbed, declasse-granger-taxi (the one Taxi entry is a Stanier G2), brute-tipper, brute-utility-truck, vapid-stanier-le-police-cruiser, bravado-buffalo-police-cruiser, bravado-buffalo-stx-pursuit, bravado-gauntlet-interceptor, vapid-lowline-police-interceptor, vapid-montagne-police, vapid-tow-truck, vapid-stanier-le-police-ghost.
- **Police variants (10 of the 35).** GB-DB has pages for a few police versions ("Declasse Granger Police", "Vapid Police Ghost (Stanier LE)", "Bottcher Police Buzzard"), each with a placeholder model year of 1900. No police variant is in either 7-slot Emergency list (PP, ATH-V). They are not Progress entries. Fold them into their base model or drop them (§ 5).

**Other seed rows whose round 2 verdict changes:**
- **brute-ambulance** ("Interstate Ambulance"): keep. Class Service › Emergency is now `confirmed` (ATH-V, GB-DB).
- **vapid-stanier-taxi:** rename target changes. The Progress entry is named "Taxi" in both PP and ATH-V (`confirmed`, Service › Transport, era 2000s Modern). "Vapid Stanier G2 Taxi" is the cheat and GB-DB name. The display choice is in § 5.
- **vapid-benson:** rename to "Interstate Benson", year prefix in conflict ('95 PP vs '97 ATH-V).
- **nagasaki-outlaw:** rename to "Mer-Can Outlaw" (ATH-V, RB-V, GB-S), not PP's "Mer-CAN".
- **buckingham-supervolito:** round 2 said rename for casing. The seed's "SuperVolito" matches ATH-V exactly, so **keep** while casing stays open.
- **jobuilt-phantom:** rename to "'81 JoBuilt Phantom Custom" (ATH-V, GB-S casing).
- **jobuilt-rubble:** keep as "JoBuilt Rubble" (ATH-V and GB-S casing).
- **All other rename/keep rows:** verdict unchanged, but the name status rises from `single-source` to `confirmed` wherever round 2 rested on PP alone.

New seed tally: **keep 55 · rename 51 · move 2 (vapid-speedo, buckingham-valkyrie) · no released match 35 · retire 5** (= 148). Round 2's 6 "rename + move" rows stand.

### 3b. Vehicle Garages, Vehicle Customization Shops, Pay 'n' Spray (vehicles/service.json)

None of the three is a vehicle. All three exist in the released game as **map place types**. The game's own map index lists Mod Shops, Pay 'n' Sprays and Garages under VEHICLES (G `130608587`), and Garages also under PERSONAL (G `130630531`). None of them is a Progress list.

| Seed id | Verdict | Released form | Evidence and status |
|---|---|---|---|
| vehicle-garages | **retire** from vehicles | Garages: a map type and a stat. G shows "GARAGES OWNED: 1" (`130927897`). 8 garages are bought in the Vice City Real Estate app, and the story gives others | 8 buyable: `confirmed` (VGC-G; GB-DB list page "12 garages in the base game: 8 you buy ... and 4 the story gives you"). The 8 names (Mitchell Auto Center, Persistence Road Garage, 7th Avenue Garage, Store n' Bolt, Wyatt Motors, Vela Rota Drive Garage, Bonita Court Garage, Atlantic Court Garage) are single-source (VGC-G). Places seed already has Paradise Garage (Ultimate) in landmarks |
| vehicle-customization | **retire** from vehicles | Mod Shops: a map type; 14 named shops, each with a specialty. G shows "MOD SHOP: COASTAL AUTO CARE" (Favorites `131047288`) and a "MOD SHOP SPECIALIST" field on every car | 14 shops: GB mod-shop map title "(14)" and PP mod-shop page (one family, seen via search only) = single-source count. Coastal Auto Care = game |
| pay-n-spray | **retire** from vehicles | Pay 'n' Sprays: a map type; 19 locations named by area ("Pay 'n' Spray – Hamlet" and so on) | 19: `confirmed` (ATH-PNS table of 19; GB map title "All GTA 6 Pay 'n' Spray Locations (19)", search title only) |

Whether places should hold these as tickable items is an owner call (§ 5). The game does not count any of them in Progress.

### 3c. Double count: Rideout Customs and One-Eyed Willie's

Both are **mod shops** (Ultimate Edition), two of the 14. They are not vehicles or vehicle sets. PS-U and GR-U both send the player to Map › Vehicles › Mod Shops to find them. The game's map index puts Mod Shops under VEHICLES as a place type (G `130608587`).

| Seed copy | Verdict | Evidence |
|---|---|---|
| vehicles/rideout-customs | **retire** | a place, not a vehicle; spec § 2 already retires this copy |
| vehicles/one-eyed-willies-mod-shop | **retire** | same |
| places/rideout-customs-mod-shop | **keep** (right home: places/businesses) | Released name: "Rideout Customs" (GR-U). PS-U writes "Rideout Custom Mod Shop". Area: Crosstown, Vice City, Vice-Dale County (PS-U, GR-U). Name research note for the edition session: the seed's "Rideout Customs Mod Shop" adds "Mod Shop" |
| places/one-eyed-willies-mod-shop | **keep** (right home) | Released name: **"One-Eyed Willie's Auto Shop"** (PS-U, GR-U = `confirmed`). "Mod Shop" is the pre-launch edition copy. Area: just off SR-27 in North Leonard County, north of Lake Leonida (PS-U, GR-U). Name and area research note for the edition session: the seed says "Mod Shop" and "in Lake Leonida" |

## 4. Re-shoot list (only tiles I have discovered show a name; select the tile and read the name panel)

**Progress › Vehicles › Cars › Sedans** (29 tiles)
- The Impaler tiles (three Impalers, in PP order around tiles 11 to 13). Read the full name with its year prefix and the ERA line. ATH says '20 Declasse Impaler, era 2020s Modern; PP says '29. Settles 1 conflict.

**Progress › Vehicles › Service › Trucks** (11 tiles)
- Tile 1 (Interstate Benson). Read the year prefix ('95 or '97) and ERA. Settles 1 conflict.

**Progress › Vehicles › Service › Utility Vehicles** (9 tiles)
- Tile 4 (between the two Caddys and Lifta). Read the name ('32 Vapid Golfer?) and ERA. Settles the last single-source base name.

**Progress › Vehicles › Standout › Ultra-Luxe** (19 tiles)
- The 1010 Cheetah tile (a reward for photographing the five 1010 murals). Read the title word order: "1010 CHEETAH" or "CHEETAH 1010". Settles the only Standout conflict.

**Optional, class only (names are already confirmed):**
- Cars › Sports Cars tile 13: Reynolds Kit Car, Ultimate.
- Cars › SUVs tile 23: '70 Vapid Riata, Ultimate.
- Service › Military tiles 7 and 8: Ridgway and Valkyrie.
- Service › Transport tile 1: Whiffler Airport Bus.

Each tile confirms the class that ATH alone gives.

Casing (APOC, Mer-Can, JoBuilt, FAN-E, SuperVolito, LAZER) cannot be settled from any screen I have shown, because names print in capitals.

## 5. Open § 9 calls (owner only)

1. **GTA+ Standout.** Street Racer is 16 on my screen; sources list 17 with Venturas BLVD Elegy as a GTA+ reward. Options: list 16 and drop the Elegy (my recommendation, matches my game), or list 17 with the Elegy marked GTA+.
2. **Standout display name.** The game tile drops the make ("SEARING ZOMBIE BOBBER"); GB-S adds it ("Western Searing Zombie Bobber"). Recommendation: the game's form as the name, with the base model (from the in-game description) as a field.
3. **Casing** for the six make or model spellings in § 2a. Recommendation: Mer-Can, JoBuilt, APOC (two sources each). FAN-E/Fan-E and SuperVolito/Supervolito are coin flips. Use Lazer (PP + 3 cheat pages).
4. **"Taxi" vs "Vapid Stanier G2 Taxi"** for the Transport entry. Recommendation: "Taxi", the Progress name.
5. **Place types.** Should places/businesses gain Pay 'n' Sprays (19), Mod Shops (14) and the 8 buyable garages as items, or none? None is a Progress list.
6. **Police variants** (10 seed items): fold into the base model, or drop.
7. **Edition and pack marks** (for the edition session, not proposed here): 4 base models and 9 Standouts marked Ultimate by ATH, '55 Vapid Stanier marked Vintage Vice City Pack, plus the two Ultimate mod shops and their names (§ 3c).

## IGN check (03.12.2026)

**Source and ruling.** IGN's GTA 6 wiki and interactive map, read from my own browser saves of the pages (02.12.2026). Nothing was fetched: IGN's robots.txt blocks AI crawlers. My ruling (03.12.2026): IGN counts as an independent press source under § 9 ("a game screen, or two independent press sources per item"). Caveat, kept with the ruling: where PowerPyx (PP) and GTABase (GB) differ, IGN sides with GB 6 times in 7, so IGN may draw on GB in places. Names were compared by script, folded for case, punctuation, apostrophes and accents.

| Key | URL | Page date |
|---|---|---|
| IGN-V | https://www.ign.com/wikis/gta-6/Vehicles | updated 30.11.2026 |
| IGN-1010 | https://www.ign.com/wikis/gta-6/1010_Murals | updated 26.11.2026 |
| IGN-WY | https://www.ign.com/wikis/gta-6/Wyman%27s_Cars_(Ultimate_Edition_Exclusive) | updated 24.11.2026 |
| IGN-COL | https://www.ign.com/wikis/gta-6/Collectibles_and_Collections | updated 19.11.2026 |
| IGN-100 | https://www.ign.com/wikis/gta-6/GTA_6_100_Percent_Guide | updated 25.11.2026 |
| IGN-MAP | https://www.ign.com/maps/gta-6/leonida | marker counts per type, no names |

### Base models (277)

- Total 277 and all 18 class totals match the research (PP, ATH-V, G).
- IGN-V's checklist has 193 entries, 192 of them named. Every named entry matches a research base name: 181 directly and 11 by spelling (the make dropped, "Stainer", "Bison 900 (Lifted)", "Ambulance 90s" for the Interstate Ambulance). No IGN name falls outside the research list.
- IGN covers cars and the service classes only. Bikes, Watercraft and Aircraft have 0 entries ("still in progress"); those classes stay two-source on PP and ATH-V, with no IGN vote.
- **Both round 3 conflicts settle on ATH-V's side:** '20 Declasse Impaler (not '29) and '97 Interstate Benson (not '95), two sources each against PP. '32 Vapid Golfer gets IGN as its second source. Base list: 277 of 277 two-source.
- Seed vehicles with no released match: still 35. IGN has none of them. Its near names ('65 Buccaneer, '69 Gauntlet Custom, Windsor Drop, Landstalker XL, Granger, Lowline, Montagne) are other base models already in the list.
- 100 %: 200 base models needed (IGN-100), the game's need.

### Standout (25 sets; game 280, sources 281)

- IGN-V's headline, IGN-COL and IGN-100 say 281 Standouts in 25 categories. IGN-V's own 25 set totals sum to 280 and match the research set by set, including Street Racer 16 (the game's number; the 17th is the GTA+ car).
- **1010 Cheetah settled:** IGN-1010 calls the mural reward "a custom-painted '95 Grotti Cheetah, known as the 1010 Cheetah". With ATH's "1010 Cheetah" that is two sources against GB-DB's "Grotti Cheetah 1010". Standout names: 281 of 281 two-source (280 plus the GTA+ car).
- IGN-WY names Wyman's fifth car "Born Free Deviant" (Patriot, already confirmed) and the first project car "Dominator Buggy". IGN-MAP's 15 "Wyman's Untowables" markers are the 3 + 3 + 4 + 5 wreck scans.
- IGN-MAP's 85 "Standout Vehicle" markers are map pins, not a total.

### Places in § 3b

- **Pay 'n' Spray 19:** IGN-MAP 19, with ATH-PNS. Unchanged, confirmed.
- **Mod Shops 14:** IGN-MAP 14. The count moves from single-source (GB/PP family) to two-source. Shop names: no IGN list.
- **Purchasable garages: 17 (IGN-MAP "Purchasable Garage") vs 8 (VGC-G; GB-DB list page "8 you buy"). Open, waiting on my game screens.** IGN-MAP also shows 4 "Garage" markers (GB-DB: 4 the story gives). Not picked here. The Vice City Real Estate app's list or Map > Vehicles > Garages settles it.

### Counts after the IGN check

| List | Total | Two-source before IGN | Two-source now | One source to two | Single-source | Unnamed | Open conflicts |
|---|---|---|---|---|---|---|---|
| Base models | 277 | 274 | 277 | 1 ('32 Vapid Golfer) | 0 | 0 | 0 (Impaler and Benson settled) |
| Standout | 281 (game 280 + 1 GTA+) | 280 | 281 | 0 | 0 | 0 | 0 (1010 Cheetah settled) |
| Mod Shops (count) | 14 | count single-source | count two-source | the count | names not compared | 0 | 0 |
| Pay 'n' Spray | 19 | 19 (count) | 19 (count) | 0 | 0 | 0 | 0 |
| Purchasable garages | 8 vs 17 | count two-source (8) | count in conflict | 0 | 8 names (VGC-G only) | 0 | 1 (17 vs 8) |

**Re-shoot changes:** the Impaler, Interstate Benson, Utility Vehicles tile 4 and 1010 Cheetah items in § 4 are now optional confirmations. New item: the purchasable garage count (17 vs 8).
