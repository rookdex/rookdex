# Round 3 brief: a second independent source for every list (02.12.2026)

Goal: Rookdex (a GTA VI completion tracker; the game released 19.11.2026) wants every list in the Dex and the tracker to match the released game, with exact totals. The project's source rule (design spec § 9): no list is taken whole from one site; each item NAME needs an in-game screen (`game`) or two independent sources (`confirmed`). Rockstar's own pages count as one source. Round 2 (01.12) settled most totals, but most big lists rest on PowerPyx or GTABase alone. Your job in round 3: find a second independent source for each list in your area, and settle the open points named in your task. Research only. Edit nothing in any repo.

## Read first (do not redo this work)
- `BRIEF.md` in this folder: the round 2 brief. Its source rules, status words, spoiler rules and "never invent" rule all still apply, with the one change below.
- Your area's round 2 file in this folder (named in your task). Start from its source keys, its name tables and its open points.
- Photo transcripts of my in-game Progress menu: `.superpowers\progress-photos\batch-1..4.md`. NEVER open any image file.

## Change to the host list (round 3)
- The round 2 allowed list stands. The never-fetch list stands too: those sites block AI crawlers in robots.txt (IGN, GameSpot, Eurogamer, Polygon, TheGamer, www.rockstargames.com and the rest). Do not fetch them, and do not quote their content from search snippets.
- NEW: you may add a guide or press site not on either list (for example game8.co, sportskeeda.com, gamesradar.com sub-guides, dotesports.com, gamerevolution.com, destructoid.com, twinfinite.net, progameguides.com, attackofthefanboy.com, gfinity.net, pcgamesn.com, vgchartz is not a guide). Before the first fetch of a new host, fetch its `/robots.txt`. Use the host only when robots.txt does not disallow `ClaudeBot`, `Claude-User`, `Claude-SearchBot`, `anthropic-ai` or `*` for the guide's path. Record each new host and the robots verdict in your file. Wikis, fandom, forums and Reddit stay banned.

## Independence (hard)
- GTABase + PowerPyx = ONE source. Two pages of one site = one source.
- A site that copies another counts with it as one. Signs: identical item order AND identical typos or odd spellings, identical unusual groupings, or a credit line ("via PowerPyx"). When you see these signs, mark the pair `derived` and do not count it as independent. Say what you saw.
- A source must name the item itself. A count alone confirms a total, not names.

## Output
Write `<area>.r3.md` in this folder (`.superpowers\research\content-2026-12\`), plus `<area>.r3.spoilers.md` only if a story-spoiler name comes up. Lead with a 3-line verdict. Then:
1. **New sources:** key, full URL, page date, host robots verdict (for new hosts), and whether it is independent of PowerPyx/GTABase (with the evidence).
2. **Per list:** total (and whether it changed), names `game` or `confirmed` before (round 2) and now, still `single-source`, unnamed, conflicts. Only list item names whose status CHANGED; reference round 2 tables for the rest.
3. **Re-check verdicts** for anything your task names (retire, rename, double count): keep, rename (to what), or retire, with the evidence and its status.
4. **Re-shoot list:** for every name still single-source, which in-game screen would settle it: menu path, tab, and what to read off it (be concrete: "Progress > Collectibles > Animals > Birds tab, scroll the found tiles"). Group by screen.
5. **Open § 9 calls:** anything only I can decide.
US spelling, no em dashes, terse.

Your final reply to me: the file path, the 3-line verdict, a counts-only table (list · total · two-source before · two-source now · single-source · unnamed), the re-check verdicts, and the re-shoot list grouped by screen. Your final reply NEVER contains a story-spoiler name.
