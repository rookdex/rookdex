// The Cheats page's data (guides-nav spec §4.3), read from src/data/cheats.json through two file()
// collections. Not tracker items: nothing here is tickable or counts toward 100 %. A field is
// confirmed when its own sources span two outlets; no flag in the file says so.
import { z } from "astro/zod"
import { normalize } from "./normalize"
import { duplicateOutlet, outletOf } from "./outlet"
import { slugSchema, sourceInputSchema, TEXT, text } from "./schema"

export const CHEAT_GROUPS = [
	"player",
	"combat",
	"spawn-vehicle",
	"environment",
	"screen-filters",
] as const
export type CheatGroupId = (typeof CHEAT_GROUPS)[number]
export const DIRECTIONS = ["up", "right", "down", "left"] as const
export type Direction = (typeof DIRECTIONS)[number]

/** https only (sourceInputSchema), one page per outlet, as guides cite (spec §4.3). */
const sourcesSchema = z
	.array(sourceInputSchema)
	.min(1)
	.superRefine((sources, ctx) => {
		const outlet = duplicateOutlet(sources.map((source) => source.url))
		if (outlet)
			ctx.addIssue({
				code: "custom",
				message: `two sources from ${outlet}; cite one page per outlet`,
			})
	})

const localized = (max: number) => z.strictObject({ en: text(max), nb: text(max) })
const button = text(4)

export const cheatGroupSchema = z.strictObject({
	id: z.enum(CHEAT_GROUPS),
	name: localized(TEXT.name),
	sources: sourcesSchema,
})

export const cheatSchema = z.strictObject({
	id: slugSchema,
	group: z.enum(CHEAT_GROUPS),
	/** As the game names it, in English on every page. */
	name: text(TEXT.name),
	/** Extra search words, such as the money cheat's plain number. */
	aliases: z.strictObject({ en: z.array(text(40)), nb: z.array(text(40)) }).optional(),
	effect: localized(200),
	input: z
		.strictObject({
			hold: z.strictObject({ ps: z.array(button).min(1), xbox: z.array(button).min(1) }).optional(),
			dial: z.array(z.enum(DIRECTIONS)).min(1),
			sources: sourcesSchema,
		})
		.optional(),
	unlock: z.strictObject({ en: text(160), nb: text(160), sources: sourcesSchema }).optional(),
})

export const cheatFileSchema = z.strictObject({
	groups: z.array(cheatGroupSchema),
	cheats: z.array(cheatSchema),
})

export type CheatGroup = z.infer<typeof cheatGroupSchema>
export type Cheat = z.infer<typeof cheatSchema>
export type CheatInput = NonNullable<Cheat["input"]>
export type CheatSourceInput = { url: string; title: string }

/** Two or more distinct outlets back the field (spec §4.4). */
export function isConfirmed(sources: { url: string }[]): boolean {
	return new Set(sources.map((source) => outletOf(source.url))).size >= 2
}

/** Each group's search words in both languages, from #222's searchTerms.ts. */
export const CHEAT_GROUP_TERMS: Record<CheatGroupId, readonly string[]> = {
	player: ["player", "spiller"],
	combat: ["combat", "kamp"],
	"spawn-vehicle": ["spawn vehicle", "spawn", "skaff kjøretøy", "kjøretøy", "vehicle"],
	environment: ["environment", "weather", "time of day", "miljø", "vær"],
	"screen-filters": [
		"screen filters",
		"screen filter",
		"filter",
		"filters",
		"skjermfiltre",
		"skjermfilter",
		"filtre",
	],
}

/** What the Cheats search matches: name, aliases and group words, both languages, normalized. */
export function cheatSearchText(cheat: Cheat, group: CheatGroup): string {
	return normalize(
		[
			cheat.name,
			...(cheat.aliases?.en ?? []),
			...(cheat.aliases?.nb ?? []),
			group.name.en,
			group.name.nb,
			...CHEAT_GROUP_TERMS[group.id],
		].join(" ")
	)
}

/** The groups in the spec's order (CHEAT_GROUPS), each with its cheats sorted by name. Fails on a cheat in an unknown
 *  group and on a group with no cheats, so a typo can't hide a cheat or leave an empty section. */
export function cheatSections(
	groups: CheatGroup[],
	cheats: Cheat[]
): { group: CheatGroup; cheats: Cheat[] }[] {
	const known = new Set(groups.map((group) => group.id))
	for (const cheat of cheats) {
		if (!known.has(cheat.group))
			throw new Error(`Cheat ${cheat.id} is in unknown group ${cheat.group}`)
	}
	const ordered = [...groups].sort(
		(a, b) => CHEAT_GROUPS.indexOf(a.id) - CHEAT_GROUPS.indexOf(b.id)
	)
	return ordered.map((group) => {
		const own = cheats
			.filter((cheat) => cheat.group === group.id)
			.sort((a, b) => a.name.localeCompare(b.name, "en"))
		if (own.length === 0) throw new Error(`Cheat group ${group.id} has no cheats`)
		return { group, cheats: own }
	})
}
