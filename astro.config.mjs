// @ts-check
import { satteri } from "@astrojs/markdown-satteri"
import react from "@astrojs/react"
import { defineConfig } from "astro/config"
import { chunkGroups } from "./integrations/chunk-groups.mjs"
import externalLinks from "./integrations/external-links.mjs"
import locale404 from "./integrations/locale-404.mjs"
import pricePlugin from "./integrations/markdown-price.mjs"
import precache from "./integrations/precache.mjs"
import seoCheck from "./integrations/seo-check.mjs"

// One list for routing and the price plugin. src/i18n/locales.ts must match it (bundles.test.ts).
const locales = ["en", "nb"]

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
	site: "https://rookdex.app",
	output: "static",
	// locale404 first: precache and seoCheck read the nb/404.html it moves into place.
	integrations: [react(), locale404(), precache(), seoCheck(), externalLinks()],
	trailingSlash: "always",
	vite: {
		environments: {
			client: {
				build: {
					// Fewer script files per page (integrations/chunk-groups.mjs).
					rolldownOptions: {
						output: { codeSplitting: { groups: chunkGroups } },
					},
				},
			},
		},
	},
	markdown: {
		// Explicit satteri() uses the same features as Astro's implicit default, so guide HTML is unchanged.
		processor: satteri({ mdastPlugins: [pricePlugin({ locales })] }),
	},
	i18n: {
		defaultLocale: "en",
		locales,
		routing: {
			prefixDefaultLocale: true,
			redirectToDefaultLocale: false,
		},
	},
	security: {
		csp: {
			directives: [
				"default-src 'self'",
				"img-src 'self' data:",
				"font-src 'self'",
				"connect-src 'self'",
				"manifest-src 'self'",
				"worker-src 'self'",
				"base-uri 'self'",
				"form-action 'self'",
				"object-src 'none'",
			],
			scriptDirective: { resources: ["'self'"] },
			styleDirective: { resources: ["'self'"] },
		},
	},
})
