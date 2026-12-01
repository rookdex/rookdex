# Shared brief: GTA VI item lists for the Rookdex content PRs (01.12.2026)

> Research notes for the content PRs, kept as written on 01.12.2026. Story-spoiler names live in `*.spoilers.md` files that stay local, as do paths under `.superpowers/` (photo transcripts) and the project notes they cite. Names come from the sources keyed in each file; the brief below asks for names only, never descriptions or walkthrough text.

Goal: Rookdex is a GTA VI completion tracker (released 19.11.2026). I want every thing the game counts to be its own tickable item, with exact totals. A player ticks "Great Egret", not "Birds". Your job: for your assigned area, settle every group and set total, and find the published name of every item, with the sources that back each name. This is research only. Write one markdown file (two if spoilers come up, see below). Edit nothing else.

## Read first (do not redo this work)
- `.superpowers\research\checklist\` : the 23.11 research round (`activities.md`, `collections.md`, `discovery.md`, `story-tasks.md`). Start from the URLs and names there. Your job is to extend it with what was published since (guides grew a lot between 23.11 and 01.12) and to find second sources.
- `project notes (local): game-menu-photos.md` : what the in-game Progress menu shows (totals per tab and set, from my 122 photos). Verbatim photo transcripts: `.superpowers\progress-photos\batch-1..4.md`.
- `project notes (local): completion-and-achievements.md` : the 100 % Completion checklist read from a finisher's screenshots (35 lines; the number on screen is the NEED, not the list total).
- `project notes (local): game-content-research.md` § 1 to 4 and § 8.
- The app's current seed for your area: `src\seed\categories\<category>\*.json`. Say which seeded names match a released name, which are misspelled or renamed, and which appear in no released source.
- The design spec (tree, source rule): `docs\superpowers\specs\2026-11-25-category-model-design.md` § 2 and § 9.

NEVER open, view or read any image file (png, jpg, pdf). Use the transcripts only. NEVER read `achievements-spoilers.md` or anything under a `story_recap_spoiler` folder.

## Source rules (hard)
- Fetch only: pushsquare.com, purexbox.com, powerpyx.com, gtabase.com, videogameschronicle.com, kotaku.com, gameinformer.com, rockstarintel.com, gamesradar.com, pcgamer.com, redbull.com, blog.playstation.com, news.xbox.com, support.rockstargames.com.
- Never fetch: www.rockstargames.com, ign.com, eurogamer.net, gamespot.com, polygon.com, vg247.com, psnprofiles.com, thegamer.com, gamerant.com, dexerto.com, screenrant.com, rockpapershotgun.com, gamesindustry.biz, digitaltrends.com, mygta.gg, reddit.com, any fandom or wiki site, gtaboom, gta6explained, gta6data, leonida-intel, redreactions, gtaforums. If a search result points there, skip it. Search engines are fine for finding allowed pages.
- **Status per name and per total:** `game` = an in-game screen (photo transcript) shows it. `confirmed` = two independent allowed sources agree. GTABase + PowerPyx together count as ONE source (GTABase often copies PowerPyx text); so do two pages of the same site. `single-source` = one. `conflict` = sources disagree (give both values with sources).
- Record names exactly as the source spells them; where sources differ in spelling or casing, give both. Do NOT copy descriptions, walkthrough text, tips or solutions. Do NOT record map coordinates or pin positions. A county, town or landmark in plain words is fine ("Vice-Dale, near the marina").
- Never invent. A list with gaps stays a list with gaps: "names published for X of Y". Never fill a gap from memory of earlier GTA games.

## Spoilers (hard)
- Mark each item: `story` (mission names, story characters tied to chapters, plot, endings), `gate` (only an unlock point, like "after a Chapter 3 mission"), or blank.
- Any NAME that is a story spoiler goes ONLY into a second file, `<your-file-stem>.spoilers.md` in the same folder. The main file carries a count in its place ("3 names, story spoiler, see spoilers file"). Your final reply never contains a story-spoiler name.

## Output (main file)
Lead with a 3-line verdict. Then:
1. **Totals:** one row per group and per set in your area: game's name for it, total, source (photo ref or press keys), status. Mark totals still unsettled.
2. **Name coverage:** per group and set: total · names `game` or `confirmed` · `single-source` · unnamed.
3. **Items:** per group and set, a table: name · set or sub-group as the game groups it · gate · spoiler flag · source keys · status. Source keys with full URL and page date once at the top.
4. **Seed check:** each item in today's seed for your area: keep (same thing, give the released name if it differs), rename, or no released match (with the evidence).
5. **Conflicts and open points.** 6. **Changed since 23.11.**
US spelling, no em dashes, terse. Your final reply: the file path, the 3-line verdict and the name coverage table (counts only).
