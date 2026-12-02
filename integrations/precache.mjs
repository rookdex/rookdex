// Astro integration. After the static build it lists every file in dist/, writes the list
// and a content hash into the service worker, saves it as dist/sw.js, and stamps the same version
// into dist/_headers.
import { createHash } from "node:crypto"
import { readdir, readFile, writeFile } from "node:fs/promises"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const SKIP = new Set([
	"404.html",
	"sw.js",
	"_headers",
	"_redirects",
	"robots.txt",
	"sitemap.xml",
	"indexnow-key.txt",
])
/** A face's latin subset, matched on the part of the basename before the first dot, because
 *  Astro's base64url hashes can contain "-" themselves. "-latin-ext-" is not "-latin-". */
const LATIN_FONT = /^[^.]*-latin-(?!ext-)/

/** Which built files the worker precaches: pages and assets, minus the worker's own files, the
 *  crawler-only files (robots, sitemap, IndexNow key, OG banner, the Digital Asset Links file), the
 *  icons only an installer reads (app shortcuts, the monochrome mark), every non-latin font
 *  subset (they load on demand online) and the .woff fallbacks. */
export function shouldPrecache(file) {
	if (SKIP.has(file)) return false
	// nb/404.html too: Cloudflare serves it with a 404 status, the worker never needs it.
	if (file.endsWith("/404.html")) return false
	if (/^og\./.test(file)) return false
	if (/^(shortcut-|monochrome-icon-)/.test(file)) return false
	if (file.startsWith(".well-known/")) return false
	// A .woff is the fallback after a .woff2 in each @font-face, so a browser that runs this
	// worker never asks for it.
	if (file.startsWith("_astro/") && file.endsWith(".woff")) return false
	if (file.startsWith("_astro/") && file.endsWith(".woff2")) {
		return LATIN_FONT.test(file.slice("_astro/".length))
	}
	return true
}

/** Posix-relative file paths from dist/ → URLs the worker precaches. */
export function precacheUrls(files) {
	return files
		.filter(shouldPrecache)
		.map((file) => {
			if (file === "index.html") return "/"
			if (file.endsWith("/index.html")) return `/${file.slice(0, -"index.html".length)}`
			return `/${file}`
		})
		.sort()
}

/** Every file under `root`, as posix paths relative to it. */
export async function listFiles(root) {
	const entries = await readdir(root, { recursive: true, withFileTypes: true })
	return entries
		.filter((entry) => entry.isFile())
		.map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"))
}

/** The worker with its two placeholders filled. */
export function fillWorker(template, version, urls) {
	return template
		.replace('"__VERSION__"', JSON.stringify(version))
		.replace('"__PRECACHE__"', JSON.stringify(urls))
}

/**
 * The HTML with every `[data-build-stamp]` element emptied. A stamp marks something that changes
 * on every build without a real change (the countdown's server-rendered time, the commit link).
 * Only the hash input is normalised; the page written to dist/ keeps its content.
 */
export function withoutBuildStamps(html) {
	const dom = new JSDOM(html)
	for (const stamp of dom.window.document.querySelectorAll("[data-build-stamp]")) {
		stamp.replaceChildren()
	}
	return dom.serialize()
}

/** A 12-character hash of every precached file's path and content. HTML is hashed with its build
 *  stamps emptied, so an identical build gives an identical version. `_headers` is not precached,
 *  so the version line written into it never changes the version. */
export async function computeVersion(root, files) {
	const hash = createHash("sha256")
	for (const file of files.filter(shouldPrecache)) {
		hash.update(file)
		const bytes = await readFile(join(root, file))
		hash.update(file.endsWith(".html") ? withoutBuildStamps(bytes.toString("utf8")) : bytes)
	}
	return hash.digest("hex").slice(0, 12)
}

/**
 * `_headers` with `X-Rookdex-Version` added to its `/*` block (feedback spec §10.2). Throws unless
 * there is exactly one: a missing header silently switches the worker's version guard off.
 */
export function withVersionHeader(headers, version) {
	const lines = headers.split(/\r?\n/)
	const blocks = lines.flatMap((line, i) => (line.trim() === "/*" ? [i] : []))
	if (blocks.length !== 1) {
		throw new Error(`_headers needs exactly one "/*" block, found ${blocks.length}`)
	}
	lines.splice(blocks[0] + 1, 0, `  X-Rookdex-Version: ${version}`)
	return lines.join("\n")
}

export default function precache() {
	return {
		name: "rookdex-precache",
		hooks: {
			"astro:build:done": async ({ dir, logger }) => {
				const root = fileURLToPath(dir)
				const files = await listFiles(root)
				const urls = precacheUrls(files)

				const version = await computeVersion(root, files)

				const template = await readFile(new URL("../src/sw/sw.js", import.meta.url), "utf8")
				await writeFile(join(root, "sw.js"), fillWorker(template, version, urls))

				const headersFile = join(root, "_headers")
				await writeFile(
					headersFile,
					withVersionHeader(await readFile(headersFile, "utf8"), version)
				)
				logger.info(`sw.js written: ${urls.length} URLs, version ${version}; _headers versioned`)
			},
		},
	}
}
