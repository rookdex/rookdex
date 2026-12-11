// Astro integration. After the static build it checks the SEO rules that span several built files
// (SEO spec §4.8) and fails the build when one breaks. CI runs tests before the build, so a check
// of dist/ has to live here. Regex and substring checks only: Astro emits the head in a known shape.
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"
import { normalize } from "../src/model/normalize.ts"
import { listFiles } from "./precache.mjs"

/** Built pages kept out of the sitemap on purpose (spec D4), as locale-less paths. */
export const NOT_IN_SITEMAP = ["settings"]

const LOCALES = ["en", "nb"]
const PAGE = /^(en|nb)\/(.+\/)?index\.html$/
const ROOT_FILES = ["index.html", "404.html", "sitemap.xml", "robots.txt", "indexnow-key.txt"]
/** The root 404 and one per language but the default (integrations/locale-404.mjs). */
const NOT_FOUND = ["404.html", ...LOCALES.slice(1).map((locale) => `${locale}/404.html`)]
const LD_BLOCK = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi
/** Script types the browser runs; every other type is a data block. "" is no type at all. */
const RUNS = new Set(["", "module", "text/javascript"])

/** The entities Astro writes in text and attributes, decoded so lengths count characters. */
function decode(text) {
	return text
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;|&#x27;/g, "'")
		.replace(/&amp;/g, "&")
}

function tags(html, name) {
	return html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? []
}

function attr(tag, name) {
	return tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
}

function metas(html, key, value) {
	return tags(html, "meta").filter((tag) => attr(tag, key) === value)
}

function head(html) {
	const end = html.indexOf("</head>")
	return end === -1 ? html : html.slice(0, end)
}

/** The `url` of the page's one JSON-LD block, or undefined when it has none, several or bad JSON. */
function jsonLdUrl(html) {
	const blocks = [...html.matchAll(LD_BLOCK)]
	try {
		return blocks.length === 1 ? JSON.parse(blocks[0][1]).url : undefined
	} catch {
		return undefined
	}
}

/**
 * The link-preview problems of a page, tagged with its rule: one og:image at /og.png and one
 * twitter:card.
 */
function previewErrors(rule, file, html, base) {
	const errors = []
	const image = metas(html, "property", "og:image")
	if (image.length !== 1 || attr(image[0], "content") !== `${base}/og.png`) {
		errors.push(`[seo ${rule}] ${file} needs one og:image at ${base}/og.png`)
	}
	if (metas(html, "name", "twitter:card").length !== 1) {
		errors.push(`[seo ${rule}] ${file} needs one twitter:card`)
	}
	return errors
}

/**
 * Every broken rule, as "[seo N] …" messages. `files` maps a dist-relative posix path to its text:
 * every page under en/ and nb/, plus index.html (the root page), 404.html, nb/404.html,
 * sitemap.xml, robots.txt and indexnow-key.txt. A missing entry counts as a missing file.
 */
export function seoErrors(files, site) {
	const base = site.replace(/\/$/, "")
	const errors = []
	const pages = new Map(
		Object.keys(files)
			.filter((file) => PAGE.test(file))
			.map((file) => [`${base}/${file.slice(0, -"index.html".length)}`, file])
	)

	// Rules 0 and 1: the sitemap exists, stays on the site, and matches the built pages.
	const listed = [...(files["sitemap.xml"] ?? "").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])
	if (listed.length === 0) errors.push("[seo 0] sitemap.xml is missing or lists no URLs")
	for (const url of listed) {
		if (!url.startsWith(`${base}/`)) errors.push(`[seo 0] ${url} is not on ${base}`)
		else if (!pages.has(url)) errors.push(`[seo 1] ${url} is in the sitemap but has no built page`)
	}
	const excluded = new Set(LOCALES.flatMap((l) => NOT_IN_SITEMAP.map((p) => `${base}/${l}/${p}/`)))
	for (const url of pages.keys()) {
		if (!excluded.has(url) && !listed.includes(url)) {
			errors.push(
				`[seo 0] ${url} is built but not in the sitemap; add it to indexablePaths or NOT_IN_SITEMAP`
			)
		}
	}

	// Rule 2: every locale page has exactly one canonical, pointing at itself.
	for (const [url, file] of pages) {
		const canonical = tags(files[file], "link").filter((tag) => attr(tag, "rel") === "canonical")
		if (canonical.length !== 1 || attr(canonical[0], "href") !== url) {
			errors.push(`[seo 2] ${file} needs exactly one canonical link, to ${url}`)
		}
	}

	// Rule 3: each 404 exists, claims no address and carries no JSON-LD. Its body links each
	// language with hreflang, so only the head is searched; substrings can't be dodged by attribute
	// order.
	for (const file of NOT_FOUND) {
		if (files[file] === undefined) {
			errors.push(`[seo 3] ${file} is missing`)
			continue
		}
		const notFoundHead = head(files[file])
		for (const needle of ['rel="canonical"', "hreflang=", "og:url", "application/ld+json"]) {
			if (notFoundHead.includes(needle)) errors.push(`[seo 3] ${file} head contains ${needle}`)
		}
	}

	// Rule 4: listed pages have a preview image, a card, a description and a title that fits.
	for (const url of listed) {
		const file = pages.get(url)
		if (!file) continue
		const html = files[file]
		errors.push(...previewErrors(4, file, html, base))
		const description = metas(html, "name", "description")[0]
		if (!decode(attr(description ?? "", "content") ?? "").trim()) {
			errors.push(`[seo 4] ${file} has no description`)
		}
		const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "").trim()
		if (!title || [...title].length > 65) {
			errors.push(`[seo 4] ${file} title is empty or over 65 characters: "${title}"`)
		}
	}

	// Rule 5: robots.txt names the sitemap (CRLF tolerated).
	if (!(files["robots.txt"] ?? "").split(/\r?\n/).includes(`Sitemap: ${base}/sitemap.xml`)) {
		errors.push(`[seo 5] robots.txt lacks "Sitemap: ${base}/sitemap.xml"`)
	}

	// Rule 6: the key file is the key and nothing else, untrimmed.
	if (!/^[a-f0-9]{32}$/.test(files["indexnow-key.txt"] ?? "")) {
		errors.push("[seo 6] indexnow-key.txt must be exactly 32 lowercase hex characters")
	}

	// Rule 7: each home page has one WebSite block at the domain root.
	for (const locale of LOCALES) {
		const file = `${locale}/index.html`
		if (jsonLdUrl(files[file] ?? "") !== `${base}/`) {
			errors.push(`[seo 7] ${file} needs one JSON-LD block with url ${base}/`)
		}
	}

	// Rule 8: the root page (locale spec §6.4). It names itself, both languages and x-default,
	// carries the site-name block, and its resolver runs before any stylesheet, with its exact hash
	// in the CSP. A stale hash would leave every JavaScript visitor on the link page.
	const rootHtml = files["index.html"]
	if (rootHtml === undefined) {
		errors.push("[seo 8] index.html (the root page) is missing")
	} else {
		const rootHead = head(rootHtml)
		const links = tags(rootHead, "link")
		const canonical = links.filter((tag) => attr(tag, "rel") === "canonical")
		if (canonical.length !== 1 || attr(canonical[0], "href") !== `${base}/`) {
			errors.push(`[seo 8] index.html needs exactly one canonical link, to ${base}/`)
		}
		const alternates = new Map(
			links
				.filter((tag) => attr(tag, "rel") === "alternate")
				.map((tag) => [attr(tag, "hreflang"), attr(tag, "href")])
		)
		for (const locale of LOCALES) {
			if (alternates.get(locale) !== `${base}/${locale}/`) {
				errors.push(`[seo 8] index.html needs hreflang ${locale} pointing at ${base}/${locale}/`)
			}
		}
		if (alternates.get("x-default") !== `${base}/`) {
			errors.push(`[seo 8] index.html needs hreflang x-default pointing at ${base}/`)
		}
		if (jsonLdUrl(rootHtml) !== `${base}/`) {
			errors.push(`[seo 8] index.html needs one JSON-LD block with url ${base}/`)
		}
		// Unfurlers fetch the bare domain without JavaScript, so the root carries the link preview.
		errors.push(...previewErrors(8, "index.html", rootHead, base))
		const resolver = /<script\s*>([\s\S]*?)<\/script\b[^>]*>/i.exec(rootHead)
		if (!resolver) {
			errors.push("[seo 8] index.html has no inline resolver script")
		} else {
			const hash = `'sha256-${createHash("sha256").update(resolver[1], "utf8").digest("base64")}'`
			const csp = metas(rootHead, "http-equiv", "content-security-policy")[0]
			if (!decode(attr(csp ?? "", "content") ?? "").includes(hash)) {
				errors.push("[seo 8] index.html's CSP lacks the resolver's hash")
			}
			const sheet = rootHead.search(/<link\b[^>]*rel="stylesheet"|<style\b/i)
			if (sheet !== -1 && sheet < resolver.index) {
				errors.push(
					"[seo 8] index.html loads a stylesheet before the resolver, so the link page can flash"
				)
			}
		}
	}
	if (listed.includes(`${base}/`)) {
		errors.push("[seo 8] the root is in the sitemap; Google treats its jump as a redirect")
	}

	// Rule 9: each home page names the root as x-default (locale spec §6.3).
	for (const locale of LOCALES) {
		const file = `${locale}/index.html`
		const xDefault = tags(head(files[file] ?? ""), "link").filter(
			(tag) => attr(tag, "rel") === "alternate" && attr(tag, "hreflang") === "x-default"
		)
		if (xDefault.length !== 1 || attr(xDefault[0], "href") !== `${base}/`) {
			errors.push(`[seo 9] ${file} needs one hreflang x-default pointing at ${base}/`)
		}
	}

	// Rule 10: every inline script that runs has its hash in its page's CSP, so the browser never
	// blocks one in silence (the hub's and Settings' pre-paint scripts). Data blocks never run. The
	// hash counts only under script-src, or default-src where the page has no script-src.
	for (const [file, html] of Object.entries(files)) {
		if (!file.endsWith(".html")) continue
		const csp = metas(html, "http-equiv", "content-security-policy")[0]
		const directives = decode(attr(csp ?? "", "content") ?? "")
			.split(";")
			.map((part) => part.trim().split(/\s+/))
		const sources =
			directives.find(([name]) => name === "script-src") ??
			directives.find(([name]) => name === "default-src") ??
			[]
		for (const [, attrs, body] of html.matchAll(INLINE_SCRIPT)) {
			if (attr(attrs, "src") !== undefined || !RUNS.has(attr(attrs, "type") ?? "")) continue
			const hash = `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`
			if (!sources.includes(hash)) {
				errors.push(`[seo 10] ${file} has an inline script whose hash is not in its CSP`)
			}
		}
	}

	return errors
}

/** Spoiler names and aliases, from the built seed index (plan P10). Retired items count too. */
export function spoilerNames(indexText) {
	const index = JSON.parse(indexText)
	const names = []
	for (const group of index.groups ?? [])
		for (const item of group.items ?? [])
			if (item.spoiler === "story") names.push(item.name, ...(item.aliases ?? []))
	return [...new Set(names)]
}

/** Ids of the index's retired spoiler items. Settings ships their hashes, never these (A19). */
export function retiredSpoilerIds(indexText) {
	const index = JSON.parse(indexText)
	const ids = []
	for (const group of index.groups ?? [])
		for (const item of group.items ?? [])
			if (item.spoiler === "story" && item.retired) ids.push(item.id)
	return ids
}

const SNIPPET_ATTRS = ["alt", "title", "aria-label", "placeholder", "value", "data-search"]
const BODY_TEXT = "body text outside data-nosnippet"
const NOSNIPPET = ":is(div, span, section)[data-nosnippet]"
const LD_SELECTOR = 'script[type="application/ld+json"]'
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** The text of an element without its data-nosnippet subtrees and JSON-LD blocks. */
function snippetText(el) {
	let text = ""
	for (const child of el.childNodes) {
		if (child.nodeType === 3) text += child.textContent ?? ""
		else if (child.nodeType === 1 && !child.matches(NOSNIPPET) && !child.matches(LD_SELECTOR))
			text += snippetText(child)
	}
	return text
}

/** `id` as a whole token: `story-contact-1` is not found inside `story-contact-10`, but `#item-<id>` is. */
function hasId(text, id) {
	return new RegExp(`(?<!\\w)${escapeRe(id)}(?![\\w-])`).test(text)
}

/**
 * Rule 11 (spoiler switch spec §6). Fails a spoiler name or alias anywhere a search engine could
 * quote it: titles, metas, JSON-LD, body text and snippet attributes outside data-nosnippet, and
 * every non-HTML file. jsdom has no layout, so `hidden` and CSS never count as hidden. `accepted`
 * entries pass one exact file, name and location (A15). `retiredIds` may not appear in any file.
 */
export function spoilerErrors(files, names, accepted, retiredIds = []) {
	const patterns = names
		.filter((name) => normalize(name) !== "")
		.map((name) => ({
			name,
			re: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(normalize(name))}(?![\\p{L}\\p{N}])`, "u"),
		}))
	const errors = new Set()
	for (const [file, text] of Object.entries(files))
		for (const id of retiredIds)
			if (hasId(text, id)) errors.add(`[seo 11] ${file}: retired spoiler id "${id}"`)
	if (patterns.length === 0) return [...errors]
	const report = (file, text, where) => {
		const plain = normalize(text)
		for (const { name, re } of patterns) {
			if (!re.test(plain)) continue
			if (accepted.some((hit) => hit.file === file && hit.name === name && hit.where === where))
				continue
			errors.add(`[seo 11] ${file}: spoiler name "${name}" in ${where}`)
		}
	}
	for (const [file, text] of Object.entries(files)) {
		if (!file.endsWith(".html")) {
			report(file, text, "the file")
			continue
		}
		const doc = new JSDOM(text).window.document
		report(file, doc.title, "<title>")
		for (const meta of doc.querySelectorAll("meta[content]"))
			report(file, meta.getAttribute("content") ?? "", "a <meta>")
		for (const ld of doc.querySelectorAll(LD_SELECTOR))
			report(file, ld.textContent ?? "", "JSON-LD")
		for (const el of doc.body.querySelectorAll("*")) {
			if (el.closest(NOSNIPPET)) continue
			report(file, snippetText(el), BODY_TEXT)
			for (const attr of SNIPPET_ATTRS) {
				const value = el.getAttribute(attr)
				if (value) report(file, value, `a ${attr} attribute outside data-nosnippet`)
			}
		}
		report(file, snippetText(doc.body), BODY_TEXT)
		// Each text node alone too: joined text merges a name with a neighbor ("Cal<span>New</span>").
		const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */)
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const parent = node.parentElement
			if (parent?.closest(NOSNIPPET) || parent?.closest(LD_SELECTOR)) continue
			report(file, node.textContent ?? "", BODY_TEXT)
		}
	}
	return [...errors]
}

export default function seoCheck() {
	let site = ""
	return {
		name: "rookdex-seo-check",
		hooks: {
			"astro:config:done": ({ config }) => {
				site = String(config.site ?? "")
			},
			"astro:build:done": async ({ dir, logger }) => {
				if (!site) throw new Error("seo check: astro.config.mjs has no site")
				const root = fileURLToPath(dir)
				const listed = await listFiles(root)
				const wanted = listed.filter(
					(file) =>
						PAGE.test(file) ||
						ROOT_FILES.includes(file) ||
						NOT_FOUND.includes(file) ||
						file === "manifest.webmanifest"
				)
				const files = {}
				for (const file of wanted) files[file] = await readFile(join(root, file), "utf8")
				const errors = seoErrors(files, site)
				const indexFile = listed.find((file) => /^data\/seed-index\.[^/]+\.json$/.test(file))
				if (!indexFile) throw new Error("seo check: no seed index in dist/data")
				const indexText = await readFile(join(root, indexFile), "utf8")
				const config = JSON.parse(
					await readFile(new URL("./spoiler-check.json", import.meta.url), "utf8")
				)
				const names = [...spoilerNames(indexText), ...config.secretLabels]
				errors.push(...spoilerErrors(files, names, config.accepted, retiredSpoilerIds(indexText)))
				if (errors.length > 0) throw new Error(`SEO check failed:\n${errors.join("\n")}`)
				logger.info(`seo check passed: ${wanted.length} files`)
			},
		},
	}
}
