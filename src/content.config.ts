import { defineCollection } from "astro:content"
import { file, glob } from "astro/loaders"
import { cheatGroupSchema, cheatSchema } from "./model/cheats"
import { guideSchema } from "./model/guides"

// Entry ids follow the file path: "en/before-you-start", "nb/before-you-start".
const guides = defineCollection({
	loader: glob({ base: "./src/content/guides", pattern: "**/*.md" }),
	schema: guideSchema,
})

// One file, two collections (guides-nav spec §4.3): the groups with their shared sources, and the
// cheats. Ids come from each entry's `id`.
const cheatGroups = defineCollection({
	loader: file("src/data/cheats.json", { parser: (text) => JSON.parse(text).groups }),
	schema: cheatGroupSchema,
})
const cheats = defineCollection({
	loader: file("src/data/cheats.json", { parser: (text) => JSON.parse(text).cheats }),
	schema: cheatSchema,
})

export const collections = { guides, cheatGroups, cheats }
