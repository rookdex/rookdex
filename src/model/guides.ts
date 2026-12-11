// Guide lookup rules and frontmatter schema. Testable without astro:content (the content layer).
import { z } from "astro/zod"
import { duplicateOutlet } from "./outlet"

/**
 * Guide frontmatter. One page per outlet: two links showing the same domain to different pages fail
 * WCAG 2.4.4, and one best page per outlet is the better citation anyway (spec §9). Astro names the
 * guide when the build fails. Sources are https only, like the seed's, so no other scheme can reach
 * a link (feedback spec §9).
 */
export const guideSchema = z.object({
	title: z.string(),
	summary: z.string(),
	/** The full <title> text for search; the page falls back to "{title} · Rookdex". */
	searchTitle: z.string().max(65).optional(),
	/** The meta description for search; the page falls back to the visible `summary`. */
	searchDescription: z.string().max(160).optional(),
	updated: z.coerce.date(),
	sources: z
		.array(z.url({ protocol: /^https$/ }))
		.default([])
		.superRefine((urls, ctx) => {
			const outlet = duplicateOutlet(urls)
			if (outlet) {
				ctx.addIssue({
					code: "custom",
					message: `two sources from ${outlet}; cite one page per outlet`,
				})
			}
		}),
})

export function splitGuideId(id: string): { locale: string; slug: string } {
	const [locale, ...rest] = id.split("/")
	return { locale, slug: rest.join("/") }
}

export function guideSlugs(entries: { id: string }[]): string[] {
	return [...new Set(entries.map((e) => splitGuideId(e.id).slug))]
}

/** The guide in `locale`, or the `fallback` language's copy flagged with `fellBack`. */
export function resolveGuide<T extends { id: string }>(
	entries: T[],
	locale: string,
	slug: string,
	fallback = "en"
): { entry: T; fellBack: boolean } | undefined {
	const own = entries.find((e) => e.id === `${locale}/${slug}`)
	if (own) return { entry: own, fellBack: false }
	const fb = entries.find((e) => e.id === `${fallback}/${slug}`)
	return fb ? { entry: fb, fellBack: true } : undefined
}

export interface GuideCard {
	slug: string
	title: string
	summary: string
	updated: Date
	/** The reader's language has no copy, so the card shows the English one. */
	fellBack: boolean
}

/** One card per guide for the Guides hub (guides-nav spec §3): the reader's language or the
 *  fallback's, newest `updated` first, then by slug so two guides from one day keep their order. */
export function guideCards<
	T extends { id: string; data: { title: string; summary: string; updated: Date } },
>(entries: T[], locale: string, fallback = "en"): GuideCard[] {
	return guideSlugs(entries)
		.map((slug) => {
			const resolved = resolveGuide(entries, locale, slug, fallback)
			if (!resolved) throw new Error(`No guide for slug: ${slug}`)
			const { title, summary, updated } = resolved.entry.data
			return { slug, title, summary, updated, fellBack: resolved.fellBack }
		})
		.sort(
			(a, b) =>
				b.updated.getTime() - a.updated.getTime() ||
				(a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)
		)
}
