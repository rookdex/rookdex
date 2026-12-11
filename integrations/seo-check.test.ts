import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import { retiredSpoilerIds, seoErrors, spoilerErrors, spoilerNames } from "./seo-check.mjs"

const SITE = "https://rookdex.app"
const LD = `<script type="application/ld+json">{"@type":"WebSite","url":"https://rookdex.app/"}</script>`

function page(url: string, head = "", title = "GTA 6 news and rumours · Rookdex") {
	return `<!DOCTYPE html><html><head><title>${title}</title><meta name="description" content="D"><link rel="canonical" href="${url}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">${head}</head><body></body></html>`
}

const RESOLVER = 'location.replace("/en/")'
const RESOLVER_HASH = `sha256-${createHash("sha256").update(RESOLVER).digest("base64")}`
const XDEFAULT = `<link rel="alternate" hreflang="x-default" href="${SITE}/">`

function root({ hash = RESOLVER_HASH, sheetFirst = false, xDefault = `${SITE}/` } = {}) {
	const sheet = '<link rel="stylesheet" href="/_astro/a.css">'
	return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="content-security-policy" content="script-src 'self' '${hash}'">${sheetFirst ? sheet : ""}<script>${RESOLVER}</script>${sheetFirst ? "" : sheet}<title>Rookdex</title><link rel="canonical" href="${SITE}/"><link rel="alternate" hreflang="en" href="${SITE}/en/"><link rel="alternate" hreflang="nb" href="${SITE}/nb/"><link rel="alternate" hreflang="x-default" href="${xDefault}"><meta property="og:image" content="${SITE}/og.png"><meta name="twitter:card" content="summary_large_image">${LD}</head><body></body></html>`
}

function sitemap(paths: string[]) {
	return `<?xml version="1.0" encoding="UTF-8"?><urlset>${paths.map((p) => `<url><loc>${SITE}/${p}</loc></url>`).join("")}</urlset>`
}

/** A dist/ that passes every rule. Settings is built but left out of the sitemap on purpose. */
function good(): Record<string, string> {
	return {
		"index.html": root(),
		"en/index.html": page(`${SITE}/en/`, LD + XDEFAULT),
		"nb/index.html": page(`${SITE}/nb/`, LD + XDEFAULT),
		"en/news/index.html": page(`${SITE}/en/news/`),
		"nb/news/index.html": page(`${SITE}/nb/news/`),
		"en/settings/index.html": page(`${SITE}/en/settings/`),
		"nb/settings/index.html": page(`${SITE}/nb/settings/`),
		// The body's language links carry hreflang; only the head is checked (rule 3).
		"404.html": `<html><head><title>Page not found · Rookdex</title></head><body><a href="/en/" hreflang="en">English</a></body></html>`,
		"nb/404.html": `<html lang="nb"><head><title>Siden finnes ikke · Rookdex</title></head><body><a href="/nb/" hreflang="nb">Norsk</a></body></html>`,
		"sitemap.xml": sitemap(["en/", "nb/", "en/news/", "nb/news/"]),
		// CRLF, as a Windows checkout may have it.
		"robots.txt": "User-agent: *\r\nAllow: /\r\n\r\nSitemap: https://rookdex.app/sitemap.xml\r\n",
		"indexnow-key.txt": "0123456789abcdef0123456789abcdef",
	}
}

const rules = (files: Record<string, string>) =>
	seoErrors(files, SITE).map((message) => message.slice(0, 7))

describe("seoErrors (SEO spec §4.8)", () => {
	it("passes a good build, CRLF robots.txt and 404 body hreflang included", () => {
		expect(seoErrors(good(), SITE)).toEqual([])
	})

	it("accepts the site with a trailing slash", () => {
		expect(seoErrors(good(), `${SITE}/`)).toEqual([])
	})

	it("rule 0: a missing or empty sitemap", () => {
		const missing = good()
		delete missing["sitemap.xml"]
		expect(rules(missing)).toContain("[seo 0]")
		expect(rules({ ...good(), "sitemap.xml": sitemap([]) })).toContain("[seo 0]")
	})

	it("rule 0: a URL on another host", () => {
		const files = good()
		files["sitemap.xml"] = files["sitemap.xml"].replace(
			`${SITE}/en/news/`,
			"https://rookdex.malinfossum-dev.workers.dev/en/news/"
		)
		expect(rules(files)).toContain("[seo 0]")
	})

	it("rule 0: a built page nobody added to the sitemap", () => {
		const files = { ...good(), "en/tracker/index.html": page(`${SITE}/en/tracker/`) }
		expect(seoErrors(files, SITE).join("\n")).toContain("[seo 0] https://rookdex.app/en/tracker/")
	})

	it("rule 1: a sitemap URL with no built page", () => {
		const files = good()
		delete files["nb/news/index.html"]
		expect(rules(files)).toContain("[seo 1]")
	})

	it("rule 2: a page with no canonical, two, or the wrong one", () => {
		const none = {
			...good(),
			"en/news/index.html": page(`${SITE}/en/news/`).replace(/<link[^>]*>/, ""),
		}
		const two = {
			...good(),
			"en/news/index.html": page(
				`${SITE}/en/news/`,
				`<link rel="canonical" href="${SITE}/en/news/">`
			),
		}
		const wrong = { ...good(), "en/news/index.html": page(`${SITE}/en/`) }
		for (const files of [none, two, wrong]) expect(rules(files)).toContain("[seo 2]")
	})

	it("rule 2 also covers pages kept out of the sitemap", () => {
		const files = { ...good(), "en/settings/index.html": page(`${SITE}/en/`) }
		expect(rules(files)).toContain("[seo 2]")
	})

	it.each([
		'<link rel="canonical" href="https://rookdex.app/en/">',
		'<link href="https://rookdex.app/en/" hreflang="en" rel="alternate">',
		'<meta content="https://rookdex.app/en/" property="og:url">',
		'<script type="application/ld+json">{}</script>',
	])("rule 3: the 404 head contains %s", (tag) => {
		for (const file of ["404.html", "nb/404.html"]) {
			const files = good()
			files[file] = files[file].replace("</head>", `${tag}</head>`)
			expect(seoErrors(files, SITE)).toEqual([expect.stringContaining(`[seo 3] ${file} head`)])
		}
	})

	it("rule 3: a missing 404, the Norwegian one included", () => {
		for (const file of ["404.html", "nb/404.html"]) {
			const files = good()
			delete files[file]
			expect(seoErrors(files, SITE)).toEqual([`[seo 3] ${file} is missing`])
		}
	})

	it("rule 4: a listed page without og:image, twitter:card or description", () => {
		for (const strip of [/<meta property="og:image"[^>]*>/, /<meta name="twitter:card"[^>]*>/]) {
			const files = { ...good(), "en/news/index.html": page(`${SITE}/en/news/`).replace(strip, "") }
			expect(rules(files)).toContain("[seo 4]")
		}
		const empty = {
			...good(),
			"en/news/index.html": page(`${SITE}/en/news/`).replace('content="D"', 'content=" "'),
		}
		expect(rules(empty)).toContain("[seo 4]")
	})

	it("rule 4: og:image on another host", () => {
		const files = {
			...good(),
			"en/news/index.html": page(`${SITE}/en/news/`).replace(
				`${SITE}/og.png`,
				"https://x.workers.dev/og.png"
			),
		}
		expect(rules(files)).toContain("[seo 4]")
	})

	it("rule 4: an empty title or one over 65 characters", () => {
		const empty = { ...good(), "en/news/index.html": page(`${SITE}/en/news/`, "", "") }
		const long = { ...good(), "en/news/index.html": page(`${SITE}/en/news/`, "", "x".repeat(66)) }
		expect(rules(empty)).toContain("[seo 4]")
		expect(rules(long)).toContain("[seo 4]")
	})

	it("rule 4 counts decoded text: 65 characters written with &amp; pass", () => {
		const title = `${"x".repeat(63)} &amp;` // 65 characters once decoded, 69 as written
		const files = { ...good(), "en/news/index.html": page(`${SITE}/en/news/`, "", title) }
		expect(seoErrors(files, SITE)).toEqual([])
	})

	it("rule 5: robots.txt missing or without the sitemap line", () => {
		const missing = good()
		delete missing["robots.txt"]
		expect(rules(missing)).toContain("[seo 5]")
		expect(rules({ ...good(), "robots.txt": "User-agent: *\nAllow: /\n" })).toContain("[seo 5]")
	})

	it.each([
		["missing", undefined],
		["trailing LF", "0123456789abcdef0123456789abcdef\n"],
		["trailing CRLF", "0123456789abcdef0123456789abcdef\r\n"],
		["upper case", "0123456789ABCDEF0123456789ABCDEF"],
		["too short", "0123456789abcdef"],
	])("rule 6: key file %s", (_label, key) => {
		const files = good()
		if (key === undefined) delete files["indexnow-key.txt"]
		else files["indexnow-key.txt"] = key
		expect(rules(files)).toContain("[seo 6]")
	})

	it("rule 7: a home page with no JSON-LD, two blocks, bad JSON or the wrong url", () => {
		const variants = [
			page(`${SITE}/en/`),
			page(`${SITE}/en/`, LD + LD),
			page(`${SITE}/en/`, '<script type="application/ld+json">{not json</script>'),
			page(`${SITE}/en/`, LD.replace("https://rookdex.app/", "https://rookdex.app/en/")),
		]
		for (const html of variants) {
			expect(rules({ ...good(), "en/index.html": html })).toContain("[seo 7]")
		}
	})

	it("rule 8: the root page is missing, or its canonical, hreflang or JSON-LD is wrong", () => {
		const missing = good()
		delete missing["index.html"]
		expect(rules(missing)).toContain("[seo 8]")
		for (const html of [
			root().replace(`rel="canonical" href="${SITE}/"`, `rel="canonical" href="${SITE}/en/"`),
			root().replace(`hreflang="nb" href="${SITE}/nb/"`, `hreflang="nb" href="${SITE}/en/"`),
			root({ xDefault: `${SITE}/en/` }),
			root().replace(LD, ""),
		]) {
			expect(rules({ ...good(), "index.html": html })).toContain("[seo 8]")
		}
	})

	it("rule 8: the resolver's hash is missing from the CSP, or a stylesheet loads first", () => {
		expect(rules({ ...good(), "index.html": root({ hash: "sha256-stale" }) })).toContain("[seo 8]")
		expect(rules({ ...good(), "index.html": root({ sheetFirst: true }) })).toContain("[seo 8]")
	})

	it("rule 8: the root has no og:image or twitter:card", () => {
		for (const html of [
			root().replace(/<meta property="og:image" [^>]*>/, ""),
			root().replace(/<meta name="twitter:card" [^>]*>/, ""),
		]) {
			expect(rules({ ...good(), "index.html": html })).toContain("[seo 8]")
		}
	})

	it("rule 8: the root is never a sitemap URL", () => {
		const files = good()
		files["sitemap.xml"] = sitemap(["", "en/", "nb/", "en/news/", "nb/news/"])
		expect(rules(files)).toContain("[seo 8]")
	})

	it("rule 9: a home page whose x-default is not the root", () => {
		const html = page(`${SITE}/en/`, LD + XDEFAULT.replace(`${SITE}/"`, `${SITE}/en/"`))
		expect(rules({ ...good(), "en/index.html": html })).toContain("[seo 9]")
	})

	it("rule 10: an inline script whose hash is not in its page's CSP", () => {
		const script = "document.currentScript.remove()"
		const hash = `sha256-${createHash("sha256").update(script).digest("base64")}`
		const csp = (value: string, directive = "script-src") =>
			`<meta http-equiv="content-security-policy" content="${directive} 'self' '${value}'">`
		const settings = (head: string) =>
			page(`${SITE}/en/settings/`, `${head}<script>${script}</script>`)
		const errors = (head: string) =>
			seoErrors({ ...good(), "en/settings/index.html": settings(head) }, SITE)
		expect(errors(csp(hash))).toEqual([])
		expect(errors(csp("sha256-stale"))).toEqual([
			"[seo 10] en/settings/index.html has an inline script whose hash is not in its CSP",
		])
		expect(errors("")).toHaveLength(1)
		// Only script-src counts, or default-src where there is none.
		expect(errors(csp(hash, "default-src"))).toEqual([])
		expect(
			errors(`${csp("sha256-other")}`.replace("'self'", `'self'; style-src '${hash}'`))
		).toHaveLength(1)
		// Data blocks and scripts with a src never run inline, so they need no hash.
		const data = `<script type="application/json" id="x">{}</script><script type="module" src="/_astro/a.js"></script>`
		expect(
			seoErrors({ ...good(), "en/news/index.html": page(`${SITE}/en/news/`, data) }, SITE)
		).toEqual([])
		// An end tag with a space before ">" still closes the script, so its body is checked too.
		const spaced = `<script>${script}</script ><script>alert(1)</script >`
		expect(
			seoErrors(
				{ ...good(), "en/settings/index.html": page(`${SITE}/en/settings/`, csp(hash) + spaced) },
				SITE
			)
		).toHaveLength(1)
	})
})

describe("rule 11: spoiler names stay out of snippets (spoiler switch spec §6)", () => {
	const NAME = "Cal Hockley"
	const FILE = "en/dex/contacts/index.html"
	type Accepted = { file: string; name: string; where: string; reason: string }
	const body = (inner: string, head = "") =>
		`<!DOCTYPE html><html><head><title>Contacts · Rookdex</title>${head}</head><body>${inner}</body></html>`
	const check = (
		html: string,
		extra: Record<string, string> = {},
		accepted: Accepted[] = [],
		retired: string[] = []
	) => spoilerErrors({ [FILE]: html, ...extra }, [NAME, "Cal"], accepted, retired)

	it("passes a name inside data-nosnippet, hidden or not", () => {
		expect(
			check(
				body(
					`<div data-nosnippet hidden><article><h3>${NAME}</h3><a title="${NAME}">x</a></article></div>`
				)
			)
		).toEqual([])
		expect(check(body(`<div data-nosnippet><span>Cal</span></div>`))).toEqual([])
		expect(check(body(`<main><div data-nosnippet><p>${NAME}</p></div></main>`))).toEqual([])
	})
	it.each([
		["the title", body("").replace("Contacts · Rookdex", NAME)],
		["a meta description", body("", `<meta name="description" content="Meet ${NAME}.">`)],
		["an og tag", body("", `<meta property="og:title" content="${NAME}">`)],
		["JSON-LD", body(`<script type="application/ld+json">{"name":"${NAME}"}</script>`)],
		["a hidden li without data-nosnippet", body(`<ul><li hidden>${NAME}</li></ul>`)],
		["an alias in data-search", body(`<li hidden data-search="cal hockley"></li>`)],
		["an alias in aria-label", body(`<button aria-label="Show Cal">x</button>`)],
		["a name with other case and accents", body(`<p>CÁL HOCKLEY</p>`)],
		["a name split across inline elements", body(`<p><b>Cal</b> Hockley</p>`)],
		[
			"a text node beside an inline element",
			body(`<ul><li>Cal<span class="badge">New</span></li></ul>`),
		],
		["a text node before a line break", body(`<p>Cal<br>Hockley</p>`)],
		["a group h2", body(`<h2>${NAME}</h2><div data-nosnippet><p>x</p></div>`)],
	])("fails a name in %s", (_where, html) => {
		expect(check(html).join("\n")).toMatch(
			/\[seo 11\] en\/dex\/contacts\/index\.html: spoiler name/
		)
	})
	it("fails a name in the sitemap and the manifest", () => {
		const page = body("")
		expect(
			check(page, { "sitemap.xml": `<loc>https://rookdex.app/en/cal-hockley/</loc>` })
		).toHaveLength(1)
		expect(check(page, { "manifest.webmanifest": `{"name":"Cal's app"}` })).toHaveLength(1)
	})
	it("matches whole words only", () => {
		expect(check(body("<p>Calendar and calm</p>"))).toEqual([])
	})
	it("reports one error per file, name and location", () => {
		expect(check(body("<p>Cal</p><p>Cal</p><div><p>Cal</p></div>"))).toHaveLength(1)
	})
	it("passes an accepted hit only at its file, name and location (A15)", () => {
		const accepted = [
			{
				file: FILE,
				name: "Cal",
				where: "body text outside data-nosnippet",
				reason: "the state's short name",
			},
		]
		expect(check(body("<p>Cal</p>"), {}, accepted)).toEqual([])
		expect(check(body("<p>Cal Hockley</p>"), {}, accepted)).toHaveLength(1)
		expect(
			check(body("<p>Cal</p>").replace("Contacts · Rookdex", "Cal"), {}, accepted).join("\n")
		).toMatch(/in <title>/)
		expect(
			check(body("<p>Cal</p>"), {}, [{ ...accepted[0], file: "nb/dex/contacts/index.html" }])
		).toHaveLength(1)
	})
	it("fails a retired spoiler id but passes a hash in #retired-items (A19)", () => {
		const block = (json: string) =>
			body(`<script type="application/json" id="retired-items">${json}</script>`)
		const ids = ["contacts/cal-hockley"]
		expect(check(block(`[{"hash":"0123456789abcdef","spoiler":true}]`), {}, [], ids)).toEqual([])
		expect(
			check(block(`[{"id":"contacts/cal-hockley","spoiler":true}]`), {}, [], ids).join("\n")
		).toMatch(
			/\[seo 11\] en\/dex\/contacts\/index\.html: retired spoiler id "contacts\/cal-hockley"/
		)
	})
	it("matches a retired id as a whole token, not inside a longer id", () => {
		const html = body("<p>see contacts/story-contact-10</p>")
		expect(check(html, {}, [], ["contacts/story-contact-1"])).toEqual([])
		expect(check(html, {}, [], ["contacts/story-contact-10"]).join("\n")).toMatch(
			/retired spoiler id "contacts\/story-contact-10"/
		)
	})
	it("flags a retired id right after a hyphen, as in #item-<id>", () => {
		const html = body(`<a href="/en/tracker/#item-contacts/old-name">x</a>`)
		expect(check(html, {}, [], ["contacts/old-name"]).join("\n")).toMatch(
			/retired spoiler id "contacts\/old-name"/
		)
	})
	it.each(["li", "article", "p"])("does not exempt data-nosnippet on a <%s>", (tag) => {
		const html = body(`<${tag} data-nosnippet>${NAME}</${tag}>`)
		expect(check(html).join("\n")).toMatch(/spoiler name/)
	})
	it("fails a retired spoiler name planted in #retired-items", () => {
		const html = body(
			`<script type="application/json" id="retired-items">[{"id":"x","name":"Old Name"}]</script>`
		)
		expect(spoilerErrors({ [FILE]: html }, ["Old Name"], [])).toHaveLength(1)
	})
	it("fails a secret label planted in an h2", () => {
		expect(spoilerErrors({ [FILE]: body("<h2>Secret Set</h2>") }, ["Secret Set"], [])).toHaveLength(
			1
		)
	})
	it("reads spoiler names, aliases and retired ids from the index, retired ones included", () => {
		const index = JSON.stringify({
			categories: [],
			groups: [
				{
					category: "contacts",
					id: "contacts",
					items: [
						{
							id: "contacts/story-contact-1",
							name: NAME,
							aliases: ["Cal"],
							status: "confirmed",
							spoiler: "story",
						},
						{
							id: "contacts/story-contact-9",
							name: "Old Name",
							status: "confirmed",
							spoiler: "story",
							retired: true,
						},
						{ id: "contacts/plain", name: "Plain", status: "confirmed", retired: true },
					],
				},
			],
		})
		expect(spoilerNames(index)).toEqual([NAME, "Cal", "Old Name"])
		expect(retiredSpoilerIds(index)).toEqual(["contacts/story-contact-9"])
	})
})
