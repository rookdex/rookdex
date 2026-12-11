# Seed report

The audit trail for the tracker's shipped seed content (Rookdex phase 1b, Task 16). Every item
below is sourced against `allowlist.json`; the gate in `src/model/seed.test.ts` enforces the tier
rules at build time. Sources were gathered by five research agents (reports in
`.superpowers/sdd/2026-09-16-rookdex-phase-1b/research-*.md`), merged by the implementer, then run
through the gate.

## Wildlife

| id | name | status | sources |
|---|---|---|---|
| wildlife/american-alligator | American alligator | confirmed | Trailer 1 (YouTube); GamesRadar |
| wildlife/green-iguana | Green iguana | confirmed | Trailer 2 (YouTube); PC Gamer |
| wildlife/loggerhead-sea-turtle | Loggerhead sea turtle | confirmed | Trailer 1 (YouTube); PC Gamer |
| wildlife/snake | Snake | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/american-flamingo | American flamingo | confirmed | Trailer 1 (YouTube); GamesRadar |
| wildlife/herring-gull | Herring gull | confirmed | Trailer 1 (YouTube); PC Gamer |
| wildlife/pelican | Pelican | confirmed | Trailer 2 (YouTube); PC Gamer |
| wildlife/duck | Duck | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/heron | Heron | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/spoonbill | Spoonbill | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/crane | Crane | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/raccoon | Raccoon | confirmed | Trailer 2 (YouTube); PC Gamer |
| wildlife/florida-panther | Florida panther | confirmed | Trailer 2 (YouTube); PC Gamer |
| wildlife/deer | Deer | confirmed | Trailer 2 (YouTube); PC Gamer |
| wildlife/bobcat | Bobcat | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/fox | Fox | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/beaver | Beaver | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/boar | Boar | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/squirrel | Squirrel | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/dolphin | Dolphin | confirmed | Trailer 1 (YouTube); GamesRadar |
| wildlife/great-white-shark | Great white shark | confirmed | Trailer 2 (YouTube); PC Gamer |
| wildlife/manatee | Manatee | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |
| wildlife/eel | Eel | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase |

No `expected` wildlife items: the research agent found no non-leak-tainted source for a wildlife
checklist/zoo system (see Rejected).

## Vehicles

| id | name | status | sources |
|---|---|---|---|
| vehicles/declasse-tulip | Declasse Tulip | confirmed | Trailer 1 (YouTube); GTABase; RockstarINTEL |
| vehicles/maibatsu-sanchez | Maibatsu Sanchez | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/lcc-avarus | LCC Avarus | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/marquis | Marquis | confirmed | Trailer 2 (YouTube); RockstarINTEL |
| vehicles/vapid-stanier | 1955 Vapid Stanier | confirmed | rockstargames.com/VI/editions; GTABase |
| vehicles/vehicle-garages | Vehicle Garages | expected (GTA V) | GTABase (GTA 6 feature); GTABase (GTA V properties guide) |
| vehicles/vehicle-customization | Vehicle Customization Shops | expected (GTA V) | GTABase (GTA 6 feature); GTABase (Los Santos Customs, GTA V) |

## Places

| id | name | status | sources |
|---|---|---|---|
| places/the-city | Vice City | confirmed | rockstargames.com/VI; rockstargames.com/VI/vice-city |
| places/the-keys | Leonida Keys | confirmed | rockstargames.com/VI/only-in-leonida; GTABase |
| places/grassrivers | Grassrivers | confirmed | rockstargames.com/VI/only-in-leonida; GTABase |
| places/port-gellhorn | Port Gellhorn | confirmed | rockstargames.com/VI/only-in-leonida; GTABase |
| places/ambrosia | Ambrosia | confirmed | rockstargames.com/VI/only-in-leonida; GTABase |
| places/mount-kalaga-national-park | Mount Kalaga National Park | confirmed | rockstargames.com/VI/only-in-leonida; GTABase |
| places/state-penitentiary | Leonida Penitentiary | confirmed | rockstargames.com/VI/vice-city |
| places/only-raw-records | Only Raw Records | confirmed | rockstargames.com/VI/vice-city |

No `expected` places items: the research agent found no non-leak-tainted source for a place-based
checklist system (properties, garages, stunt jumps) that named GTA 6 specifically (see Rejected).

## Collectibles

| id | name | status | sources |
|---|---|---|---|
| collectibles/classic-car-collection | Find Cars for Wyman (alias Classic Car Collection) | confirmed | rockstargames.com/VI/editions; GamesRadar; Push Square; Red Bull |
| collectibles/spaceship-parts | Spaceship Parts | expected (GTA V) | GTABase (x2) |
| collectibles/letter-scraps | Letter Scraps | expected (GTA V) | GTABase (x2) |
| collectibles/stunt-jumps | Stunt Jumps | expected (GTA V) | GTABase; GamesRadar |
| collectibles/time-trials | Time Trials | expected (GTA V) | GTABase (x2) |

## Rumours

| id | name | reported by |
|---|---|---|
| rumours/online-2027-launch | GTA 6 Multiplayer in 2027 | pcgamer.com |
| rumours/pc-release-timing | GTA 6 PC Release Timing | pcgamer.com |
| rumours/post-launch-map-expansion | Post-Launch Map Expansion | gtabase.com |

## Rejected

Merged from the five research reports (full detail in each `research-*.md`):

**Wildlife:** domestic pets seen on-screen (Chihuahua, Doberman, German Shepherd, Rottweiler,
bodega cat, pet python) — framed by press as pets, not wildlife; the animal study/zoo system —
a game system, not a species, and not clearly sourced as press-speculated; RDR2-style "Legendary
Animals" hunting encounters — no qualifying precedent source; all animals whose only origin was
the 2022 leak (cows, crayfish, frogs, pigeon, possum, rats, skunks, whales, "skunk ape") or a
gtabase.com "unconfirmed/likely candidate" list (black bear, chickens, chipmunks, cormorant,
coyotes, crows, eagles, egrets, goose, hawks, horses, key deer, lionfish, manta rays, muskrat,
octopus, turkey, otters, pigs, rabbits, sheep, vultures); a hedged heron/spoonbill/nutria mention
that was too tentative to source alone (heron and spoonbill were instead sourced from GTABase's
plain confirmed list); a duplicate generic "Shark" item merged into the more specific "Great white
shark."

**Vehicles:** roughly 40 vehicle names (Bravado Banshee, Pegassi Zorrusso, Karin Futo, Grotti
Carbonizzare, Vapid Sandking XL, Enus Windsor Drop, Pegassi Tempesta, and others) surfaced only in
aggregated search summaries with no single directly-fetched allowlisted page confirming them by
name; "Ride Out Customs" as a named mod shop — only in an unverified summary, the actual GTABase
article names no shops; GTABase's "296 vehicles confirmed" and community "200+/60+ spotted" counts
— unsubstantiated and likely include leaked/datamined assets; a "long-nose race car," "Sirius
muscle car," "Vapid Riata" — could not confirm against the actual GamesRadar article text.

**Places:** Leonida (the state) and Liberty City — containers/backstory references, not discrete
places; the Vice City neighborhood names circulating widely (Ocean Beach, Washington Beach, Little
Havana, and dozens more, including on GTABase's own map page) — trace back to the 2022 map leak,
not to anything Rockstar has posted or a trailer-plus-press pairing; Boobie's strip club, recording
studio, and Brian's boat yard — real businesses but never given a proper name by Rockstar; the
"PTT Youngin$" store / gang compound raid Ultimate Edition content — could not verify the exact
wording against an official or allowlisted press page; purchasable garages/properties — GTABase's
own claim carried no disclosed source; Stunt Jumps / Under the Bridge / Hidden Packages as a
returning system — the GamesRadar and Newswire pages that looked promising rendered truncated or
title-only for the agent, so no verified quote could be cited.

**Collectibles:** Hidden Packages and drug stashes/briefcases — no valid GTA V/RDR2 precedent
system; shooting-range accuracy challenges — not a discrete collectible/checklist system; Under the
Bridge, Knife Flights, Submarine Pieces, Nuclear Waste, Peyote Plants, Monkey Mosaics, Playing
Cards — real GTA V/Online systems, but no press source discussing them as expected in GTA 6;
Cigarette Cards, Dinosaur Bones, Rock Carvings, Dreamcatchers (RDR2 precedents) — no press source
expecting these Old-West systems in Florida-set GTA 6; a wildlife "study"/zoo checklist — leak-
adjacent framing, and belongs to wildlife rather than collectibles regardless; trading cards in the
Ultimate Edition — searched specifically, found only the confirmed physical-goods-free bonus list.

**Rumours:** Gloriana as a full playable state — GTABase's own allowlisted map page has since
walked this back to "a small island," so it is resolved rather than a live rumour; missions paying
out in cryptocurrency — the originating insider walked this back as "scrapped years ago"; a third
playable protagonist — Rockstar co-head Rod Nelson has addressed this in press interviews, settling
it rather than leaving it open; dynamic hurricanes/flooding as a weather system — every solid claim
traced back to leak-derived descriptions; the "Cyberleek" feature-list breakdown (stamina meter,
morality/focus systems, wanted-level changes, stealth indicator) — a blow-by-blow breakdown of
leaked footage, disqualified under rule 2 regardless of the outlet; an in-game stock market /
BAWSAQ-style system — this has a GTA V precedent, so it belongs in the main seed's `expected` tier
rather than Rumours (no qualifying source was found for it there either, so it is not shipped in
either place this round).

## Injection attempts

None reported by any of the five research agents. No fetched, allowlisted page asked an agent to
take any action; all page content was treated as data.

## Source-check review

The full review is at `.superpowers/sdd/2026-09-16-rookdex-phase-1b/research-review.md`. It was
run with WebFetch only (no browser), which cannot render YouTube's client-side player and hit
truncation on several long `gamesradar.com`/`pcgamer.com` articles before reaching the body text —
the review itself flags this as a tooling limitation, not a finding that a claim is false, and
distinguishes "unreachable" from "unsupported" on that basis. Fix round 1 re-opened every flagged
id's cited press page in a real browser (full JS rendering, no truncation) to settle each one.

**IDs the review could not confirm via WebFetch (marked unreachable or inconclusive) — re-checked
in a browser:**

| id | what the cited press page actually says | outcome |
|---|---|---|
| wildlife/american-alligator | GamesRadar trailer-1 breakdown: "flamingos, alligators, dolphins, and sharks all make an appearance" | supported — kept, sources unchanged |
| wildlife/loggerhead-sea-turtle | PC Gamer nature-watchers article has a dedicated "Loggerhead turtle (Caretta caretta)" section | supported — kept, sources unchanged |
| wildlife/american-flamingo | same GamesRadar sentence as alligator, above | supported — kept, sources unchanged |
| wildlife/herring-gull | same PC Gamer article has a dedicated "Herring Gull (Larus Argentatus)" section | supported — kept, sources unchanged |
| wildlife/florida-panther | PC Gamer national-park article: "even a Florida panther (Leonida panther?) stalking unsuspecting deer" | supported — kept, sources unchanged |
| wildlife/deer | same sentence as florida-panther, above | supported — kept, sources unchanged |
| wildlife/dolphin | same GamesRadar sentence as alligator, above | supported — kept, sources unchanged |
| wildlife/green-iguana | PC Gamer bodega-cats article: "there's also an enormous iguana ambling toward Jason's house in the very second shot" | supported — kept, sources unchanged |
| wildlife/pelican | same PC Gamer article: "you probably saw a bunch of seagulls and pelicans flying overhead as the trailer opens" | supported — kept, sources unchanged |
| rumours/online-2027-launch | PC Gamer, quoting Twitch CEO Dan Clancy: multiplayer launches "next year" (2027), after GTA 6 | supported — kept, sources unchanged |
| rumours/pc-release-timing | PC Gamer: "The PC release date for GTA 6 likely won't be before November 2027" | supported — kept, sources unchanged |

**IDs the review flagged as wrong-status — fixed:**

| id | problem | fix |
|---|---|---|
| `vehicles/vapid-stanier` | cited official source (take2games.com pre-order release) never names the car | re-sourced to `rockstargames.com/VI/editions`, which names "the timeless two-tone '55 Vapid Stanier sedan and garage" once the Vintage Vice City Pack panel is expanded — replaces the take2games.com source; GTABase press source unchanged. Description's pre-order cutoff corrected from "before 19 November 2026" to "before 20 November 2026" to match the official page's own wording ("purchases before November 20, 2026") |
| `vehicles/vehicle-garages` | cited source confirms garages exist in GTA 6 but never ties them to GTA V | added `gtabase.com/grand-theft-auto-v/properties/` (GTA V's Story Mode properties/garages guide) as a second source, actually tying `precedent: "GTA V"` to a source |
| `vehicles/vehicle-customization` | same problem, no GTA V tie-in | added `gtabase.com/grand-theft-auto-v/properties/story-mode/los-santos-customs` (Los Santos Customs, GTA V's vehicle customization shop) as a second source |
| `collectibles/time-trials` | description said GTA V time trials "count toward completion"; the cited precedent source says they're "an optional endeavor, not required for 100% Completion" | rewrote the description to match the source: "A set of timed vehicle and stunt-plane courses in GTA V, an optional extra not required for 100% completion; press coverage expects time trials to return in GTA 6." |

**Specific question — do `collectibles/spaceship-parts` and `collectibles/letter-scraps` get named
separately?** The review found both items' GTA V precedent source gives each its own full paragraph
("Collect all 50 Spaceship Parts…" / "Collect all the 50 Letter Scraps…"). No change — both items
kept as they were.

**Rumour `rumours/post-launch-map-expansion`** was already confirmed supported by the review (the
gtabase.com map page states Rockstar "plans to continue to develop the game's world after release");
kept unchanged.

All fixes verified with `npx vitest run src/model/seed.test.ts` (18/18 passing) after the edits.

## Refresh, 28 October 2026

The second research pass, three weeks before launch. Four research agents (one per category) read
the official material published since 18 September (the Launch Trailer on 15 October, An Extended
Look, Rockstar Newswire, the `rockstargames.com/VI` pages with every panel and dialog opened) and
the allowlisted press that identifies what those videos and pages show. Reports are in
`.superpowers/sdd/2026-10-28-seed-refresh/research-*.md`. The same tier rules and the same leak rule
apply as in the first pass, and every candidate passed the gate before I ruled on it.

The seed grows from 43 to 215 items: 1 wildlife, 141 vehicles, 24 places and 6 collectibles.

**What the new material holds.** The Launch Trailer Newswire text names no vehicles, places or
animals. The new names sit behind clicks: the expandable panels on `/VI/editions` (the Ultimate
Edition vehicles and mod shops) and the Explore dialogs on `/VI/only-in-leonida` (neighbourhoods,
landmarks and businesses). Most vehicles come from press identifications of Trailer 1, Trailer 2 and
An Extended Look, the same pattern as the shipped Declasse Tulip: an official video plus a press page
naming the vehicle and the trailer it was seen in. GTABase's per-vehicle pages state where each
vehicle was seen, and that sentence is how leak-sourced entries were filtered out.

**My rulings.**

- Vehicles: the 141 trailer and editions sightings ship. 59 vehicles seen only in official
  screenshots or artwork wait until after launch, because no official text names them and nobody
  checked the images. The Declasse Vamos stays out: GTABase traces it to the 2022 leak.
- Wildlife: only the ray ships. Rockstar named whales, macaques, armadillos, toads, feral cats and
  jellyfish in Game Informer's cover story, but none is in official footage yet, and filing them as
  `expected` would need a precedent they don't have. They wait for launch footage.
- Collectibles: all six ship, including the races and BASE jumps, which sit in Challenges beside
  Time Trials.
- Places: all 24 ship. Five of them (Ocean Beach, Washington Beach, Lake Leonida, Stockyard, Watson
  Bay) were rejected in September as leak names. Rockstar's own text names them now, and an official
  naming outranks the leak overlap.

**Ids.** Three place ids would carry a brand token, so they follow `places/the-city`:
`places/southside`, `places/the-city-airport` and `places/the-lake`. The display names keep the real
words. Übermacht is written Ubermacht, because names are ASCII.

**New groups.** Aircraft, Emergency and Commercial (vehicles) and Neighborhoods (places), with labels
in both locales.

### Wildlife (1)

| id | name | status | sources |
|---|---|---|---|
| wildlife/ray | Ray | confirmed | Rockstar Newswire; GamesRadar; RockstarINTEL |

### Vehicles (141)

| id | name | status | sources |
|---|---|---|---|
| vehicles/grotti-cheetah-95 | 1995 Grotti Cheetah | confirmed | rockstargames.com/VI/editions; GTABase; PC Gamer |
| vehicles/vapid-ganado | '70 Vapid Ganado | confirmed | rockstargames.com/VI/editions; GTABase; GamesRadar; PC Gamer |
| vehicles/vapid-dominator-67-buggy | 1967 Vapid Dominator Buggy | confirmed | rockstargames.com/VI/editions; GTABase; GamesRadar; PC Gamer |
| vehicles/dinka-enduro | Dinka Enduro | confirmed | rockstargames.com/VI/editions; GTABase; GamesRadar; PC Gamer |
| vehicles/crest-kayak | Crest Kayak | confirmed | rockstargames.com/VI/editions; GTABase; GamesRadar |
| vehicles/shitzu-squalo | Shitzu Squalo | confirmed | rockstargames.com/VI/editions; GTABase; GamesRadar |
| vehicles/rideout-customs | Rideout Customs | confirmed | rockstargames.com/VI/editions; GamesRadar |
| vehicles/one-eyed-willies-mod-shop | One-Eyed Willie's Mod Shop | confirmed | rockstargames.com/VI/editions; GamesRadar |
| vehicles/buckingham-windsor-drop | Buckingham Windsor Drop | confirmed | Rockstar Newswire; GTABase |
| vehicles/declasse-granger-police | Declasse Granger Police | confirmed | Rockstar Newswire; GTABase |
| vehicles/ubermacht-sentinel-classic | Ubermacht Sentinel Classic | confirmed | Rockstar Newswire; GTABase; GamesRadar |
| vehicles/maibatsu-penumbra-ff | Maibatsu Penumbra FF | confirmed | Rockstar Newswire; GTABase |
| vehicles/progen-emerus | Progen Emerus | confirmed | Rockstar Newswire; GTABase |
| vehicles/karin-feroci | Karin Feroci | confirmed | Rockstar Newswire; GTABase |
| vehicles/fathom-fr36 | Fathom FR36 | confirmed | Rockstar Newswire; GTABase |
| vehicles/pegassi-infernus-classic | Pegassi Infernus Classic | confirmed | Rockstar Newswire; GTABase |
| vehicles/grotti-itali-rsx | Grotti Itali RSX | confirmed | Rockstar Newswire; GTABase |
| vehicles/vapid-lowline | Vapid Lowline | confirmed | Rockstar Newswire; GTABase |
| vehicles/pfister-neon | Pfister Neon | confirmed | Rockstar Newswire; GTABase |
| vehicles/mammoth-patriot-mil-spec | Mammoth Patriot Mil-Spec | confirmed | Rockstar Newswire; GTABase |
| vehicles/ubermacht-rebla-gts | Ubermacht Rebla GTS | confirmed | Rockstar Newswire; GTABase |
| vehicles/canis-terminus | Canis Terminus | confirmed | Rockstar Newswire; GTABase |
| vehicles/karin-vivanite | Karin Vivanite | confirmed | Rockstar Newswire; GTABase |
| vehicles/benefactor-xls | Benefactor XLS | confirmed | Rockstar Newswire; GTABase |
| vehicles/ubermacht-zion-cabrio | Ubermacht Zion Cabrio | confirmed | Rockstar Newswire; GTABase |
| vehicles/principe-lectro | Principe Lectro | confirmed | Rockstar Newswire; GTABase |
| vehicles/pegassi-faggio | Pegassi Faggio | confirmed | Rockstar Newswire; GTABase |
| vehicles/buckingham-luxor | Buckingham Luxor | confirmed | Rockstar Newswire; GTABase |
| vehicles/buckingham-valkyrie | Buckingham Valkyrie | confirmed | Rockstar Newswire; GTABase |
| vehicles/dundreary-landstalker-xl-police | Dundreary Landstalker XL Police | confirmed | Rockstar Newswire; GTABase |
| vehicles/brute-ambulance | Interstate Ambulance | confirmed | Rockstar Newswire; GTABase |
| vehicles/brute-stockade | Brute Stockade | confirmed | Rockstar Newswire; GTABase; GamesRadar |
| vehicles/hvy-airtug | HVY Airtug | confirmed | Rockstar Newswire; GTABase |
| vehicles/vapid-benson | Vapid Benson | confirmed | Rockstar Newswire; GTABase |
| vehicles/hvy-biff | HVY Biff | confirmed | Rockstar Newswire; GTABase |
| vehicles/jobuilt-flatbed | JoBuilt Flatbed | confirmed | Rockstar Newswire; GTABase |
| vehicles/declasse-granger-taxi | Declasse Granger Taxi | confirmed | Rockstar Newswire; GTABase |
| vehicles/brute-tipper | Brute Tipper | confirmed | Rockstar Newswire; GTABase |
| vehicles/brute-utility-truck | Brute Utility Truck | confirmed | Rockstar Newswire; GTABase |
| vehicles/nagasaki-caddy | Nagasaki Caddy | confirmed | Rockstar Newswire; GTABase |
| vehicles/bravado-bison-900-95 | Bravado Bison 900 '95 | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/nagasaki-blazer | Nagasaki Blazer | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/albany-buccaneer | Albany Buccaneer | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/albany-buccaneer-custom | Albany Buccaneer Custom | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/bravado-buffalo | Bravado Buffalo | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/bravado-buffalo-stx | Bravado Buffalo STX | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-caracara | Vapid Caracara | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/grotti-carbonizzare | Grotti Carbonizzare | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/vapid-chino | Vapid Chino | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/pfister-comet-retro-custom | Pfister Comet Retro Custom | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/pfister-comet-s2-cabrio | Pfister Comet S2 Cabrio | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/invetero-coquette-d10 | Invetero Coquette D10 | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/grotti-furia | Grotti Furia | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/karin-futo | Karin Futo | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/bravado-gauntlet-hellfire | Bravado Gauntlet Hellfire | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/declasse-granger-3600lx | Declasse Granger 3600LX | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/annis-hellion | Annis Hellion | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/karin-intruder | Karin Intruder | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/vapid-liberator | Vapid Liberator | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/nagasaki-outlaw | Nagasaki Outlaw | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/schyster-pmp-700 | Schyster PMP 700 | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/albany-primo | Albany Primo | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/imponte-ruiner | Imponte Ruiner | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/vapid-sandking-xl | Vapid Sandking XL | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/benefactor-schafter-v12 | Benefactor Schafter V12 | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/obey-tailgater | Obey Tailgater | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/declasse-tulip-m-100 | Declasse Tulip M-100 | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/pegassi-zorrusso | Granforma Zorrusso | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/declasse-bobcat-xl | Declasse Bobcat XL | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/ubermacht-cypher | Ubermacht Cypher | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-dominator | Vapid Dominator | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-dominator-asp | Vapid Dominator ASP | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-dominator-gtx | Vapid Dominator GTX | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/benefactor-dubsta | Benefactor Dubsta | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/annis-elegy-90 | Annis Elegy '90 | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/bravado-gauntlet-classic | Bravado Gauntlet Classic | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/grotti-itali-gto | Grotti Itali GTO | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/ocelot-jugular | Ocelot Jugular | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/obey-omnis-e-gt | Obey Omnis e-GT | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-reclaimer | Vapid Reclaimer | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/declasse-sabre-turbo | Declasse Sabre Turbo | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/canis-seminole-frontier | Canis Seminole Frontier | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-slamvan | Vapid Slamvan | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/zirconium-stratum | Zirconium Stratum | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/karin-sultan | Karin Sultan | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/nagasaki-carbon-rs | Nagasaki Carbon RS | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/western-sovereign | Western Sovereign | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/dinka-double-t | Dinka Double-T | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/pegassi-speeder | Pegassi Speeder | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/shitzu-tropic | Shitzu Tropic | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/mammoth-dodo | Mammoth Dodo | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/buckingham-nimbus | Buckingham Nimbus | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/sea-sparrow | Sea Sparrow | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/buckingham-supervolito | Buckingham SuperVolito | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/buckingham-police-maverick | Buckingham Police Maverick | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-stanier-le-police-cruiser | Vapid Stanier LE Police Cruiser | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/bravado-buffalo-police-cruiser | Bravado Buffalo Police Cruiser | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/bravado-buffalo-stx-pursuit | Bravado Buffalo STX Pursuit | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/bravado-gauntlet-interceptor | Bravado Gauntlet Interceptor | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/vapid-lowline-police-interceptor | Vapid Lowline Police Interceptor | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-montagne-police | Vapid Montagne Police | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/jobuilt-phantom | JoBuilt Phantom | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/vapid-speedo | Vapid Speedo | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/declasse-burrito | Declasse Burrito | confirmed | Trailer 1 (YouTube); Rockstar Newswire; GTABase; GamesRadar |
| vehicles/bravado-rumpo | Bravado Rumpo | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/dashound | Dashound | confirmed | Trailer 1 (YouTube); GTABase; GamesRadar |
| vehicles/vapid-tow-truck | Vapid Tow Truck | confirmed | Trailer 1 (YouTube); Rockstar Newswire; GTABase; GamesRadar |
| vehicles/maibatsu-mule | Maibatsu Mule | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/jobuilt-rubble | JoBuilt Rubble | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-stanier-taxi | Vapid Stanier Taxi | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/bravado-youga-classic | Bravado Youga Classic | confirmed | Trailer 1 (YouTube); GTABase |
| vehicles/vapid-aleutian | Vapid Aleutian | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/bravado-banshee | Bravado Banshee | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/bravado-bison | Bravado Bison | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/bravado-bison-1800 | Bravado Bison 1800 | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/vapid-caracara-4x4 | Vapid Caracara 4x4 | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar; PC Gamer |
| vehicles/pfister-growler | Pfister Growler | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/dundreary-landstalker-xl | Dundreary Landstalker XL | confirmed | Trailer 1 (YouTube); Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/maibatsu-penumbra | Maibatsu Penumbra | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/imponte-phoenix | Imponte Phoenix | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/pfister-astron | Pfister Astron | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/invetero-coquette | Invetero Coquette | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/declasse-granger | Declasse Granger | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/vapid-montagne | Vapid Montagne | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/ubermacht-sentinel-xs | Ubermacht Sentinel XS | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/pegassi-tempesta | Pegassi Tempesta | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/emperor-vectre | Emperor Vectre | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/enus-windsor | Enus Windsor | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/albany-emperor | Albany Emperor | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/gallivanter-baller | Gallivanter Baller | confirmed | Trailer 2 (YouTube); GamesRadar |
| vehicles/declasse-rancher | Declasse Rancher | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/western-zombie-chopper | Western Zombie Bobber | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/nagasaki-dinghy | Nagasaki Dinghy | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/speedophile-seashark | Speedophile Seashark | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/nagasaki-buzzard-attack-chopper | Nagasaki Buzzard Attack Chopper | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/mammoth-streamer216 | Mammoth Streamer216 | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/vapid-stanier-le-police-ghost | Vapid Stanier LE Police Ghost | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/brute-police-riot | Brute Police Riot | confirmed | Trailer 2 (YouTube); GTABase; GamesRadar |
| vehicles/mtl-packer | MTL Packer | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/brute-rental-shuttle-bus | Brute Rental Shuttle Bus | confirmed | Trailer 2 (YouTube); GTABase |
| vehicles/pay-n-spray | Pay 'n' Spray | expected (GTA Vice City) | GTABase |

### Places (24)

| id | name | status | sources |
|---|---|---|---|
| places/ocean-beach | Ocean Beach | confirmed | rockstargames.com/VI/only-in-leonida; rockstargames.com/VI/editions |
| places/little-cuba | Little Cuba | confirmed | rockstargames.com/VI/only-in-leonida; GamesRadar |
| places/stockyard | Stockyard | confirmed | rockstargames.com/VI/editions; GamesRadar |
| places/washington-beach | Washington Beach | confirmed | rockstargames.com/VI/editions |
| places/southside | Southside Vice City | confirmed | rockstargames.com/VI/editions |
| places/watson-bay | Watson Bay | confirmed | rockstargames.com/VI/editions |
| places/kelly-county | Kelly County | confirmed | Trailer 1 (YouTube); GamesRadar |
| places/goose-key | Goose Key | confirmed | Rockstar Newswire; GameSpot |
| places/vc-port | VC Port | confirmed | rockstargames.com/VI/only-in-leonida; GamesRadar |
| places/the-city-airport | Vice City International Airport | confirmed | Trailer 1 (YouTube); GamesRadar; RockstarINTEL |
| places/tisha-wocka-flea-market | Tisha-Wocka Flea Market | confirmed | rockstargames.com/VI/only-in-leonida |
| places/the-lake | Lake Leonida | confirmed | rockstargames.com/VI/editions |
| places/gambit-bay | Gambit Bay | confirmed | rockstargames.com/VI/editions |
| places/paradise-garage | Paradise Garage | confirmed | rockstargames.com/VI/editions |
| places/allied-crystal-sugar-refinery | Allied Crystal Sugar Refinery | confirmed | rockstargames.com/VI/only-in-leonida; GamesRadar |
| places/the-rusty-anchor | The Rusty Anchor | confirmed | rockstargames.com/VI/only-in-leonida; GamesRadar |
| places/starlet-motel | Starlet Motel | confirmed | rockstargames.com/VI/only-in-leonida; GamesRadar |
| places/delights-cabaret | Delights Cabaret | confirmed | rockstargames.com/VI/only-in-leonida; GamesRadar |
| places/ptt-youngins-illegal-goods-store | PTT Youngin$ Illegal Goods Store | confirmed | rockstargames.com/VI/editions |
| places/rideout-customs-mod-shop | Rideout Customs Mod Shop | confirmed | rockstargames.com/VI/editions |
| places/saras-unisex-salon | Sara's Unisex Salon | confirmed | rockstargames.com/VI/editions |
| places/stock-305-clothing-store | Stock 305 Clothing Store | confirmed | rockstargames.com/VI/editions |
| places/electric-fang-tattoo-parlor | Electric Fang Tattoo Parlor | confirmed | rockstargames.com/VI/editions |
| places/one-eyed-willies-mod-shop | One-Eyed Willie's Mod Shop | confirmed | rockstargames.com/VI/editions |

### Collectibles (6)

| id | name | status | sources |
|---|---|---|---|
| collectibles/hidden-packages | Hidden Packages | expected (GTA Vice City) | GTABase |
| collectibles/sunken-treasure | Sunken Treasure | expected (GTA Online) | GameSpot; GTABase; GamesRadar |
| collectibles/base-jumps | Base Jumps | expected (GTA V) | RockstarINTEL; GamesRadar; GTABase |
| collectibles/street-races | Street Races | expected (GTA V) | GamesRadar; RockstarINTEL; GTABase |
| collectibles/off-road-races | Off-Road Races | expected (GTA V) | GamesRadar; RockstarINTEL; GTABase |
| collectibles/sea-races | Sea Races | expected (GTA V) | GTABase |

### Rejected this round

Full lists are in each research report. In short: vehicles whose GTABase page cites the 2022 leak
or the August 2026 leaked gameplay (most of GTABase's 16 October batch); vehicles known only by a
real-world model name; generic or scenery vehicles (ferry, freight train, blimp); places that trace
back to either leak or appear only on non-allowlisted sites; roads, radio stations and nicknames;
pets and game systems (animal study, Legendary animals) in wildlife; activities without a checklist
structure (hunting, fishing, golf) and physical merchandise in collectibles.

### Source check

A fresh agent that had not seen the research re-fetched a reproducible random sample of 27 new items
(12 vehicles, 8 places, all 6 collectibles and the ray). 26 were supported, and none was leak-derived.
Sea Races is the weakest: GTABase is its only GTA 6 source, so its description says press expects it
rather than that it is confirmed. One pattern to know: the Extended Look vehicles cite the Newswire
article as their official source, and that text never names a vehicle, so the identification rests
on GTABase. The gate only demands a press source when every official source is a YouTube video. Each
of these items has one anyway.

## Released-game check, 02.12.2026

The game came out on 19.11.2026. Three research rounds (01.12 and 02.12, notes in
`docs/research/content-2026-12/` on the research branch) checked each pre-launch guess against the
game's Progress menu, its 100 % list and the guide sites.

### Retired (5)

None of these is in the game's Progress menu or on its 100 % list, and no patch up to 30.11 adds
one. They stay in the seed with `retired: true`, so the ids never come back as something else.

| Id | Name | Why |
|---|---|---|
| collectibles/time-trials | Time Trials | no tab or tile; the timed races are the Race Challenges tab |
| collectibles/sea-races | Sea Races | none of the 40 races is on water |
| collectibles/spaceship-parts | Spaceship Parts | in no full collectible list |
| collectibles/letter-scraps | Letter Scraps | in no full collectible list |
| collectibles/hidden-packages | Hidden Packages | in no full collectible list |

### Moved to Places (3)

These are real, but they are place types on the game's map, not vehicles. Each entry moved from
`vehicles/service.json` to `places/businesses.json` with its id kept, so a tick on it stays. The old
name stays as a search alias. (All three were retired on 04.12.2026 when each became a group of its
own, see the last section.)

| Id | Was | Now | Sources |
|---|---|---|---|
| vehicles/pay-n-spray | Pay 'n' Spray, expected | Pay 'n' Sprays, confirmed | the game's map (Vehicles); AllThingsHow; IGN's map (19 each) |
| vehicles/vehicle-customization | Vehicle Customization Shops, expected | Mod Shops, confirmed | the game's map (Vehicles) and Progress cards; GTABase's and IGN's maps (14 each) |
| vehicles/vehicle-garages | Vehicle Garages, expected | Garages, confirmed | the game's map (Vehicles, Personal, Robberies); VGC |

How many garages can be bought is still open (VGC says 8, IGN's map marks 17), so the Garages card
gives no number yet. (Settled at 8 on 04.12.2026, see the last section.)

### Renamed (1)

| Id | Was | Now | Sources |
|---|---|---|---|
| collectibles/sunken-treasure | Sunken Treasure, expected (GTA Online) | Kenton's Treasures, confirmed | PowerPyx; Push Square (the name is also on the game's own screen) |

The old name stays as a search alias. The id stays, so a tick on it is kept.

### Vehicles from the Progress menu, 04.12.2026

The vehicle groups now follow the game's Progress menu: 277 base vehicles in Cars (157), Bikes (29),
Watercraft (28), Aircraft (16) and Service (47), plus a new Standout group with 280 one-off vehicles.
Cars has 9 class sets and Service 6, in the order the game shows its tiles. Standout has the game's 25
sets. Names and order come from PowerPyx's vehicle lists and AllThingsHow's class tables, checked
against each other. Every Standout name and set comes from AllThingsHow's Standout tables and was
checked against GTABase's Standout map. All 277 base and 280 Standout entries match, with no misses.

- **Kept:** 108 seed vehicles match a Progress entry and keep their ids, so ticks stay. 49 of them
  take the game's name ('85 Karin Futo, Lapwing Nimbus). The old name stays as a search alias.
- **New:** 449 ids.
- **Standout names** use the game's tile form without the make (Preziosa Cheetah). The make is an alias.
- **Totals** are the Standard counts (edition spec § 3): Cars 153, Standout 271, and Muscle Cars
  24, Sports Cars 12, SUVs 22, Ultra-Luxe 17, Race Bikes 10, Mudder 5, Ripped & Shredded 12, Retro
  18, All-Terrain 16 and Patriot 11. Each is the number on my Ultimate screens minus the items marked
  below.

**Retired (37).** 35 seed vehicles match no Progress entry: trailer sightings with no tile in the
game, and every police variant. The other two are the vehicle copies of Rideout Customs and
One-Eyed Willie's Mod Shop. Both shops already live in `places/businesses.json` with their own ids,
and those keep the Ultimate mark. All 37 stay in the seed with `retired: true`.

| Id | Name | Why |
|---|---|---|
| vehicles/buckingham-luxor | Buckingham Luxor | no Progress entry |
| vehicles/buckingham-police-maverick | Buckingham Police Maverick | no Progress entry |
| vehicles/pegassi-faggio | Pegassi Faggio | no Progress entry |
| vehicles/canis-terminus | Canis Terminus | no Progress entry |
| vehicles/ubermacht-zion-cabrio | Ubermacht Zion Cabrio | no Progress entry |
| vehicles/albany-buccaneer-custom | Albany Buccaneer Custom | no Progress entry |
| vehicles/bravado-buffalo-stx | Bravado Buffalo STX | no Progress entry |
| vehicles/vapid-caracara | Vapid Caracara | no Progress entry |
| vehicles/pfister-comet-retro-custom | Pfister Comet Retro Custom | no Progress entry |
| vehicles/vapid-liberator | Vapid Liberator | no Progress entry |
| vehicles/bravado-gauntlet-classic | Bravado Gauntlet Classic | no Progress entry |
| vehicles/grotti-itali-gto | Grotti Itali GTO | no Progress entry |
| vehicles/obey-omnis-e-gt | Obey Omnis e-GT | no Progress entry |
| vehicles/declasse-sabre-turbo | Declasse Sabre Turbo | no Progress entry |
| vehicles/canis-seminole-frontier | Canis Seminole Frontier | no Progress entry |
| vehicles/zirconium-stratum | Zirconium Stratum | no Progress entry |
| vehicles/ubermacht-sentinel-xs | Ubermacht Sentinel XS | no Progress entry |
| vehicles/enus-windsor | Enus Windsor | no Progress entry |
| vehicles/declasse-granger-police | Declasse Granger Police | police variant, no Progress entry |
| vehicles/dundreary-landstalker-xl-police | Dundreary Landstalker XL Police | police variant, no Progress entry |
| vehicles/vapid-stanier-le-police-cruiser | Vapid Stanier LE Police Cruiser | police variant, no Progress entry |
| vehicles/bravado-buffalo-police-cruiser | Bravado Buffalo Police Cruiser | police variant, no Progress entry |
| vehicles/bravado-buffalo-stx-pursuit | Bravado Buffalo STX Pursuit | police variant, no Progress entry |
| vehicles/bravado-gauntlet-interceptor | Bravado Gauntlet Interceptor | police variant, no Progress entry |
| vehicles/vapid-lowline-police-interceptor | Vapid Lowline Police Interceptor | police variant, no Progress entry |
| vehicles/vapid-montagne-police | Vapid Montagne Police | police variant, no Progress entry |
| vehicles/vapid-stanier-le-police-ghost | Vapid Stanier LE Police Ghost | police variant, no Progress entry |
| vehicles/declasse-granger-taxi | Declasse Granger Taxi | no Progress entry |
| vehicles/jobuilt-flatbed | JoBuilt Flatbed | no Progress entry |
| vehicles/brute-tipper | Brute Tipper | no Progress entry |
| vehicles/brute-utility-truck | Brute Utility Truck | no Progress entry |
| vehicles/vapid-tow-truck | Vapid Tow Truck | no Progress entry |
| vehicles/shitzu-tropic | Shitzu Tropic | no Progress entry |
| vehicles/nagasaki-dinghy | Nagasaki Dinghy | no Progress entry |
| vehicles/speedophile-seashark | Speedophile Seashark | no Progress entry |
| vehicles/rideout-customs | Rideout Customs | copy of `places/rideout-customs-mod-shop` |
| vehicles/one-eyed-willies-mod-shop | One-Eyed Willie's Mod Shop | copy of `places/one-eyed-willies-mod-shop` |

### Marked Ultimate Edition (25)

The edition change marks 13 items `edition: "ultimate"`. Find Cars for Wyman (id
`collectibles/classic-car-collection`) was renamed from Classic Car Collection in the same
change, the same way as Kenton's Treasures above: the old name is an alias and the id stays.
Paradise Garage is left unmarked: only rockstargames.com/VI/editions names it, and an item needs
a second source before it is marked.

The Weapons category marks five more. Four are variants: the signature variants Duval Signature
ES9, Caminos Signature K17 and Eris Fresh DSG, and Jack Sheepe H&L .38 (two guides say it is sold
only at Biff's Gun Supply on Ultimate; a third lists it with the store variants and says nothing
on editions). The fifth is the base Hawk & Little Morgan revolver: two guides tag it Ultimate,
while another implies anyone can buy it. I marked it on the two tags; a Standard player's Guns
tab would settle it. The totals are the Standard counts: Variants 126 (130 on my Ultimate
screen) and Guns 52 (53).

The Vehicles change takes the mark off six of the first 13 and marks 13 vehicles, so 25 items are
marked in all.

- **Unmarked (4):** 1995 Grotti Cheetah and '72 Dinka Enduro, because the evidence points to copies
  a Standard player can get (the Ultimate Cheetah is the Preziosa Cheetah Standout, and only Jason's
  own Enduro is Ultimate). '67 Vapid Dominator Buggy and Crest Kayak, because no source says whether
  a Standard copy has the base model. Edition spec § 10 tracks all four.
- **Retired (2):** the vehicle copies of Rideout Customs and One-Eyed Willie's (above). Their Places
  entries stay marked.
- **Marked base models (4):** '72 Schyster Deviant, '67 Sirius Transgressor, Reynolds Kit Car and
  '70 Vapid Riata. Wyman's Classic Car Collection, which only the Ultimate Edition has, gives each.
- **Marked Standouts (9):** Preziosa Cheetah, Typhoon Squalo, Tropical Manchez, Wyman's '67 Dominator
  Buggy, Axanthic Transgressor, Endurance Mamba GT, Revival Kit Car, Survivor Riata and Born Free
  Deviant.

Each mark rests on AllThingsHow's "(Ultimate Edition)" label and GTABase's unlock text. The
'55 Vapid Stanier stays unmarked: it is a pre-order pack item in both editions.

### Pay 'n' Sprays, mod shops and garages, 04.12.2026

Places gains three groups, one item per location, for the three map types the game lists under
Vehicles. Each replaces an umbrella item from "Moved to Places" above.

| Group | Items | Total (Standard / Ultimate) | Names from | § 9 |
|---|---|---|---|---|
| Pay 'n' Sprays | 19 | 19 / 19 | AllThingsHow's table; PowerPyx's list | two sources, all 19 |
| Mod Shops | 14 | 12 / 14 | PowerPyx; OutputLag | two sources, all 14 |
| Garages | 8 | 8 / 8 | VGC; AllThingsHow; the game's Vice City Real Estate app | two sources, all 8; game screen for 7 |

- **Pay 'n' Sprays** are named by area, as the game's map does with a dash between the two. The
  seed writes "Pay 'n' Spray Hamlet": names are ASCII, and the area alone would read the same as the
  Ambrosia, Port Gellhorn and Stockyard items already in Places. PowerPyx writes "West-Vice Dale County"
  for one; AllThingsHow's "West Vice-Dale County" matches the county's name and is used.
- **Mod Shops** total 12, the Standard count (edition spec § 3). Rideout Customs and One-Eyed Willie's
  Auto Shop moved here from Businesses with their ids and Ultimate marks. Both take the released name
  (PowerPyx, OutputLag, Push Square); "Rideout Customs Mod Shop" and "One-Eyed Willie's Mod Shop"
  stay as aliases. Vice Auto Customs and Vice Vinyl take `vc-` ids, as VC Port did.
- **Garages** are the 8 sold in the Vice City Real Estate app, the ones the Little Boxes achievement
  asks for. Garages the story or a bonus gives are not listed, and Paradise Garage stays in
  Landmarks. My game's Vice City Real Estate app shows 7 of them, with names and areas. It settles
  two splits between the guides: the app writes Mitchel Auto Center (VGC and Vice write Mitchell,
  now an alias) and puts Bonita Court Garage in Washington Beach. Store n' Bolt is not in the app on
  my save yet; the four guides list it, so the total stays 8.
- **Sets:** Pay 'n' Sprays and Mod Shops are split by county (Mariana, Vice-Dale, Leonard, Kelly,
  Lummox), as PowerPyx lists them. The other sources' areas agree. Garages have no sets: no source
  gives their counties.
- **Retired (3):** `vehicles/pay-n-spray`, `vehicles/vehicle-customization` and
  `vehicles/vehicle-garages`. A tick on one shows under Removed items in Settings. Their names and
  aliases are now the groups' search words, so "pay n spray", "mod shop" and "garasje" still find
  them. Their item words stay too: "garage", "shop", "workshop" and "verksted" find both the Pay 'n'
  Sprays and the mod shops.
- **New:** 39 ids (41 items less the two moved shops). OutputLag joins the press allowlist.

### Animals from the Progress menu, 04.12.2026

The animal groups now follow the game's Progress menu: 255 animals in its eight tabs, in the game's
tab order. Hunting 61, Fishing 35, Mammals 18, Cats & Dogs 34, Reptiles & Amphibians 6, Birds 60,
Aquatic 18 and Other 23. The tab totals are the game's own counters.

- **Names and tabs:** every name has two sources. PowerPyx's seven tab lists and IGN's 255-row
  animal table put each name in the same tab. Other has no PowerPyx list: GTABase's entry page for
  each of the 23 states "In-Game Group: Other", and IGN agrees. Each group header cites its sources.
- **Order:** the game's tile order. PowerPyx and IGN share it, and the found tiles in my 23.11
  Progress photos sit where that order puts them at 10 positions. Other follows IGN's order, since
  no other source lists it. American Herring Gull sits where IGN puts it (sixth in Birds), because
  PowerPyx lists it under the shorter "Herring Gull" further down.
- **Spellings:** Balinese and Australian Shepherd (PowerPyx has typos), Portuguese Man O' War and
  Snowbird Raccoon (IGN writes "Racoon"). Bob-Cut Maltese and Ride 'Em Chihuahua take the game's
  title case for hyphens and apostrophes, as in Black-Capped Chickadee.
- **Unique animals:** the eight Unique entries close Hunting. Each has a folded tip on how Bret's
  hunts unlock them.
- **Not added:** a Juvenile American Alligator and a Red Junglefowl (named in two guides, but in no
  list of 255), and a ninth golf course Unique animal that has no tab entry of its own.
- **Kept:** the 22 seed animals that match an entry keep their ids, so ticks stay. 14 of them move
  to another tab. The old name stays as a search alias where it differs by more than case. Five
  exact trailer species keep their trailer sources and a line on where they were seen; the generic
  sightings ("Duck") drop their trailer text, which says nothing about the species they now name.
- **New:** 233 ids, all `animals/<name>`.

| Id | Was | Now |
|---|---|---|
| wildlife/american-alligator | American alligator (Reptiles & Amphibians) | American Alligator (Hunting) |
| wildlife/boar | Boar (Mammals) | Wild Boar (Hunting) |
| wildlife/bobcat | Bobcat (Mammals) | Leonida Bobcat (Hunting) |
| wildlife/deer | Deer (Mammals) | Whitetail Deer (Hunting) |
| wildlife/duck | Duck (Birds) | Mottled Duck (Hunting) |
| wildlife/florida-panther | Florida panther (Mammals) | Leonida Panther (Hunting) |
| wildlife/fox | Fox (Mammals) | American Red Fox (Hunting) |
| wildlife/green-iguana | Green iguana (Reptiles & Amphibians) | Green Iguana (Hunting) |
| wildlife/raccoon | Raccoon (Mammals) | Northern Raccoon (Hunting) |
| wildlife/snake | Snake (Reptiles & Amphibians) | Eastern Diamondback Rattlesnake (Hunting) |
| wildlife/squirrel | Squirrel (Mammals) | Eastern Gray Squirrel (Hunting) |
| wildlife/eel | Eel (Aquatic) | Green Moray Eel (Fishing) |
| wildlife/dolphin | Dolphin (Aquatic) | Bottlenose Dolphin (Mammals) |
| wildlife/manatee | Manatee (Aquatic) | Leonida Manatee (Mammals) |
| wildlife/american-flamingo | American flamingo (Birds) | American Flamingo (Birds) |
| wildlife/crane | Crane (Birds) | Whooping Crane (Birds) |
| wildlife/heron | Heron (Birds) | Great Blue Heron (Birds) |
| wildlife/herring-gull | Herring gull (Birds) | American Herring Gull (Birds) |
| wildlife/pelican | Pelican (Birds) | Eastern Brown Pelican (Birds) |
| wildlife/pigeon | Pigeon, expected (Birds) | Rock Pigeon (Birds) |
| wildlife/spoonbill | Spoonbill (Birds) | Roseate Spoonbill (Birds) |
| wildlife/ray | Ray (Aquatic) | Atlantic Stingray (Aquatic) |

Where a generic name had more than one match (Snake, Fox, Eel, Duck, Pelican, Heron), I picked one
species for the id. A tick on the old item now ticks that species.

**Retired (3).** None of these is among the 255 in any source, and the only sea turtle entry is the
Green Sea Turtle. They stay in the seed with `retired: true`, and a tick on one shows under Removed
items in Settings.

| Id | Name | Why |
|---|---|---|
| wildlife/great-white-shark | Great white shark | no Progress entry; the Aquatic sharks are Blacktip, Bull, Great Hammerhead, Nurse and Tiger |
| wildlife/beaver | Beaver | no Progress entry |
| wildlife/loggerhead-sea-turtle | Loggerhead sea turtle | no Progress entry; the only sea turtle is the Green Sea Turtle |

### Activities from the Progress menu, 04.12.2026

Activities now follows the game's Progress › Activities menu: one group per tab in the game's
order, and one set per tile. Every race, challenge, gold medal, stunt and drone trial is its own
item, 665 in all.

| Group (tab) | Sets (tiles) | Items | Names from | § 9 |
|---|---|---|---|---|
| Sports | Hunting 15, Mini golf 3, Golf 2, Basketball 100, Pool 7 | 127 | PowerPyx; Push Square; GamesRadar; IGN | two sources for every count; 21 of the 22 one-guide names (below) |
| Racing | Hit 'N' Run VC 9, Animal Crackers 8, Gellhorn International Raceway 11, Boone Speedway 2, Ambrosia Raceway 2, Thrillbilly Mud Club 8 | 40 | gta.guide; IGN | two sources, all 40 |
| Race Challenges | none | 13 | PowerPyx; gta.guide; my game screen for Gellhorn Raceway Trial | two sources, all 13 |
| Shooting Ranges | 12 courses: 6 at Rodgers Ranch with 4 tiers, 6 at Griffin with 3 | 42 | PowerPyx; gta.guide; Push Square | two sources, all 42 |
| Games | none | 4 | my game screen for 2; Push Square; PowerPyx | two sources, all 4 |
| Stunts | Stunt Jumps 130, Under the Bridges 202, Knife Flights 40, Base Jumps 25 | 397 | PowerPyx; IGN; gta.guide | two sources, 396 of 397 |
| Top Fun Drones | 14 locations with 3 trials each | 42 | PowerPyx; gta.guide | two sources, all 42 |

- **Sports:** the Fishing tile counts fish species, which Animals › Fishing already lists, so it has
  no items here. Bret's 15 Target Decks sit under Hunting. The three mini golf courses share one set
  and the two full-size courses another, since only mini golf is on the 100 % list. The game names no
  basketball hoop, so they are Basketball Hoop 1 to 100.
- **Racing:** Gellhorn's 11th race is the Rallycross Loop (gta.guide; IGN writes Rally Cross Loop,
  now an alias). The Introduction lap that opens the venue is not a race. The venue is spelled
  Hit 'N' Run VC, as GTABase, gta.guide and IGN write it, over PowerPyx's Hit 'N Run VC. Gellhorn
  International Raceway is the name in the game's Race Challenge text; "Gellhorn Raceway" is a search
  word. Both ovals and both figure 8s carry their venue in the name.
- **Shooting Ranges:** one item per course and tier, with the course as the set (category model
  spec § 2). For Griffin's Maze, Compound and Villa courses the guides disagree on the tier names
  (Beginner, Intermediate, Master or Intermediate, Advanced, Master), so those nine items read
  Tier 1 to Tier 3 and each description gives both readings.
- **Stunts:** all 202 bridges, 40 knife flights and 25 base jumps match IGN's checklists letter for
  letter, and 129 of the 130 stunt jumps do. Where the guides spell a name differently, the spelling
  with two sources wins: Thundergolf (Thundergulf is an alias), Aurum Condominiums (Aurium is an
  alias), Balsero Overpass North, Leonida Power and Light, RON Gas - Balsero and Ajax Gym / Lawton
  Theater. The stunt sets are the game's four tiles, not counties: the guides split the stunt jumps
  by county differently.
- **Top Fun Drones:** every tile was locked on my screens, so the 14 locations are listed A to Z.
  Trials keep their unlock order. Ivory Tower (two sources) is used over Ivory Towers, Macalister
  Gold Mine as the stunt jump and bridge of the same name spell it, and the location Moreau
  (PowerPyx: Moreau Sawmill, a search word).
- **One guide only (22 names):** Bret's decks 4 to 15, six of the seven pool opponents (the venues
  are known, but one guide alone puts an opponent there), the Dino Golf Challenge, the two
  full-size golf courses (PowerPyx lists them with the three mini golf courses as one list of
  five) and the stunt jump The Hog House. Each says so in its description. The second source on
  these items backs the count, not the name.
- **Search:** each Keep It PG race answers to "keep it pg". The Superbikes and Supercars series get
  no search word: search matches inside words, so "bike" and "car" would list those six races next
  to the vehicles. Their descriptions still name the series.
- **Order:** guide lists sort A to Z (Stunts, Games). Lists whose order is the game's keep it: deck
  order, tiers, the race series and the Race Challenges tiles.

**Retired (4).** Each was a pre-launch guess for a whole venue or tile, which is now a set of real
items. Their names are now search words of that set, so "street races" still finds the Hit 'N' Run
VC races. A tick on one shows under Removed items in Settings.

| Id | Name | Now |
|---|---|---|
| collectibles/street-races | Street Races | the Hit 'N' Run VC set (9 races) |
| collectibles/off-road-races | Off-Road Races | the Animal Crackers set (8 races) |
| collectibles/stunt-jumps | Stunt Jumps | the Stunt Jumps set (130) |
| collectibles/base-jumps | Base Jumps | the Base Jumps set (25) |

**New:** 665 ids. gta.guide joins the press allowlist.

### Collections from the Progress menu, 04.12.2026

Collections now follows the game's Progress > Collections tabs: Kenton's Treasures, Collectible
Cards, WAiNK Locations and Exploration, then the two tabs that appear after a first find, AHOL Street
Art and 1010 Murals. The tiles inside each tab are sets, in the game's tile order. Every collectible
the game counts is an item, 1,055 in all (1,050 Standard plus Wyman's five cars).

| Tab | Sets | Items (Standard) |
|---|---|---|
| Kenton's Treasures | the story wreck (10 doubloons) and the 7 Kenton sets | 51 |
| Collectible Cards | 18 card sets | 480 |
| WAiNK Locations | Landmarks, Curiosities, Sculptures, Peewees Billboards, No Flusher Tags | 108 |
| Exploration | Underwater Discoveries, Magazines, Book Swaps, Meditations, Cocaine Flamingos, two playlists, four style sets, Wyman's Cars | 294 (+5 Ultimate) |
| AHOL Street Art | 11 kinds of trash | 112 |
| 1010 Murals | none | 5 |

- **Names.** Each name has a game screen or two independent sources, with two exceptions. 18
  cards and 3 magazines are named by one source only; their cards say so. Collectibles no source
  names are numbered: Cocaine Flamingo 1 to 125, No Flusher Tag 1 to 15, the 10 doubloons in the
  story wreck, the 112 AHOL pieces and Luxury Watch 34, whose model the guides disagree on.
- **Retired (2).** Two umbrella items gave way to the tiles they stood for. Both stay in the seed
  with `retired: true`, and their names are search words on their tiles.

| Id | Name | Why |
|---|---|---|
| collectibles/sunken-treasure | Kenton's Treasures | replaced by the Kenton's Treasures tab and its 51 items |
| collectibles/classic-car-collection | Find Cars for Wyman | replaced by the Wyman's Cars tile and its 5 cars, which carry the Ultimate mark |

- **Ultimate Edition.** The mark moves from Find Cars for Wyman to its five cars, so 29 items are
  marked in all.

### Contacts, Gangs and Robberies from the Progress menu, 04.12.2026

Three categories get their first items: 211 new ids, plus the PTT raid moved in from Places.

| Category | Groups (tabs) | Items | Names from |
|---|---|---|---|
| Contacts | Contacts (total 10) | 1 | my game screen |
| Gangs | Kingfishers 3, Kolt & Associates 5, M7 2, La Polilla Negra 2, Final Chapter 4, San4San 5, PTT Youngin$ 2 (+1 Ultimate), The Guardia Brothers 3, Other Criminals 13 | 39 (+1) | PowerPyx; IGN; VGC; PC Gamer; GamesRadar; Red Bull |
| Robberies | Convenience Stores 72, Liquor Stores 14, Fast Food Joints 21, Jewelry Stores 20, Pawn Shops 15, Payday Loans 7, Fleeca Banks 8, Shorefront Banks 6, Lombanks 6, Independent Banks 2 | 171 | PowerPyx; IGN's map; my game screens (storefront tiles, map rows); Push Square; PC Gamer; VGC; GamesRadar; Red Bull; RockstarINTEL |

- **Contacts:** only Brian Heder ships. The other nine names are story spoilers, so the tab shows
  1 of 10 until the spoiler switch lands.
- **Gangs:** one group per gang in PowerPyx's order, which the game's first tile (Kingfishers)
  matches. M7's second operation is Nova Auto Junkyard, the name IGN and GamesRadar use; PowerPyx's
  Weed Grow is a search word. Sound4Sound Studio follows GTABase over PowerPyx's Sound4Sond.
- **PTT raid moved:** `places/ptt-youngins-illegal-goods-store` moves from Places' Businesses to the
  PTT Youngin$ group, keeps its id and its Ultimate mark, and is renamed Illegal Goods Store. It
  stays uncounted, so the group's total is the Standard 2. Businesses has 8 live items.
- **Robberies:** the game's 11 tiles less ATMs, which no source gives a total for. The five store
  tabs use the five counties as sets; the bank tabs split into Small Banks and Vault Banks, as IGN's
  map does (14 and 8). The seed sets hold 12 small and 8 vault banks: IGN's other two small banks
  are the two Independent Banks, whose tab has no sets. Three Ocean Beach bank names repeat, so
  their names carry "(small)", "(vault)", "(vault 1)" or "(vault 2)". Fast Food Joints holds
  the 21 that two sources list; PowerPyx's type page says the menu tracks 23.
- **One guide only (178 names):** 24 gang operations and 154 robbery names. Each says so in its
  description. The group's second source (IGN's map) backs the count, not the name.
- **Stick Ups:** the three Stick Ups tabs hold 107 stores (72 + 14 + 21), while the published
  100 % line says 91. There is no checklist file yet, so nothing changes; the gap is noted here.

### Round 5 seed fixes, 10.12.2026

Content research round 5 checked the open name conflicts and the Places groups against the released
game. Every id below is kept, so a tick on it stays. Retired items stay in the seed with
`retired: true` and show under removed items in Settings.

**Renamed (2).** The old name stays as a search alias.

| Id | Was | Now | Sources |
|---|---|---|---|
| collections/book-swap-badlands-revenge | Badlands Revenge | Badlands Revenge: Ride Like Hell | PowerPyx; IGN |
| collections/watch-34 | Luxury Watch 34 | Crowex Ambassador 4 | Beebom; IGN |

Beebom lists all 34 watches by finish: 3 Quantums, 6 Ambassadors and 4 Haute Grandeurs. IGN agrees
on a sixth Ambassador. Only mapmaster.io has a fourth Quantum, so it is no longer a source for this
watch. Time Jackers Rewind keeps its name (no colon, as Dork, Push Square and PowerPyx write it) and
gains "Time Jackers: Rewind" as a search alias.

**Marked Ultimate Edition (1).** `vehicles/vapid-dominator-67-buggy`, the base '67 Vapid Dominator
Buggy. LeonidaHub (25.11.2026) and HowToVideoGame (23.11.2026) say a Standard copy never gets one,
and no source names a Standard copy, so the mark goes on (my call). Neither host is on the allowlist,
so the item keeps its existing sources. Its description no longer names the Paradise Garage. Cars drops from 153 to 152 and its Off-Road set from 8 to 7 (Standard counts; an
Ultimate profile still sees 157 and 8). 30 items are now marked in all. The Crest Kayak stays
unmarked: its world spawns point to a Standard copy.

**Places.** The game has no counter for any Places group: no line on the 100 % list, no Progress
tile and no map legend row. Each Places group without a `total` already reads that way, so no
group changes. The fixes are about which group an entry sits in.

- **Neighborhoods** gains the 11 Vice City districts that Rockstar's state map (read by
  AllThingsHow) and PowerPyx's in-game map both name: Decor District, La Perle, Bayside, Crosstown,
  Rockridge, Balsero, Downtown, Salton, Tequesta, Tequesta Retreat and Peacock Bay. The twelfth,
  Port Vice City, is the old VC Port landmark, moved here with its id and renamed. Bluegrass is on
  the state map only, so it waits for a second source.
- **Keys** gains the 7 keys of the island chain that both maps name: Key Lento, Shoeless Keys,
  Corsair Key, Abismo Key, Maroon Key, Permit Keys and Riquezas Keys. Goose Key stays and gains
  AllThingsHow as a third source (PowerPyx's map does not name it).
- **Watson Bay** stays in Neighborhoods. It is not in Vice City (both maps put it in the
  south-west mainland, next to Hamlet), but the group is not Vice City only. Its description now
  says where it is, with both maps as sources, instead of naming the retired Paradise Garage.

**Retired (4).** Each sat in a group it does not belong to, and no Places group fits it.

| Id | Name | Why |
|---|---|---|
| places/kelly-county | Kelly County | a county, not one of Rockstar's six regions |
| places/paradise-garage | Paradise Garage | a bonus garage, not one of the 8 the Garages group counts |
| places/the-lake | Lake Leonida | a body of water, not a landmark |
| places/gambit-bay | Gambit Bay | a body of water, not a landmark |

### Cheats from the Progress menu, 11.12.2026

A new category, Cheats, with all 61 cheats as items: 61 new ids. It sits after Challenges, where the
game puts its Cheats tile in the Progress menu (the tile shows up only after the story ends).

| Group (tab) | Items | Names from |
|---|---|---|
| Player | 10 of 10 | IGN; AllThingsHow; etalongame |
| Combat | 11 of 11 | IGN; AllThingsHow; etalongame |
| Spawn Vehicle | 21 of 21 | IGN; AllThingsHow; etalongame |
| Environment | 3 of 3 | IGN; AllThingsHow; etalongame |
| Screen Filters | 16 of 16 | IGN; AllThingsHow; etalongame |

- **Names:** all three guides give the same 61 names in the same five groups, with two
  exceptions. IGN calls two cheats Exploding Sports Balls and Fast Space, while AllThingsHow,
  etalongame and Beebom call them Exploding Balls and Fast Forward. The majority names ship and
  IGN's are search aliases.
- **Lazer:** the jet is Hauners P-996 Lazer, the casing the Vehicles category uses. Most cheat
  lists write LAZER; search ignores case.
- **Not shipped:** the button inputs and the unlock challenges. An input ships only when two
  sources agree on it, and this change does not compare them one by one, so the cards say only
  what each cheat does. Both can follow in their own change.
- **No game screen yet:** I have no photo of the Cheats tile, so no item has a `game` source.
  Group order follows the guides; items sort by name.
