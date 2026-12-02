// Service worker. The two placeholders are filled by integrations/precache.mjs at build.
const VERSION = "__VERSION__"
const PRECACHE = "__PRECACHE__"
const CACHE = `rookdex-${VERSION}`

// URLs whose name changes whenever their bytes do: Astro's hashed assets, the seed chunks and the
// seed index file (/data/<name>.<10 hex>.json, the hash in src/model/seedDelivery.ts).
const CONTENT_ADDRESSED = /^\/(?:_astro\/|data\/[a-z0-9-]+\.[0-9a-f]{10}\.json$)/

// The new worker precaches, then waits. The page's update notice asks it to take over, so an open
// page never runs half on the old version and half on the new (feedback spec §10.1).
self.addEventListener("install", (event) => {
	event.waitUntil(precache())
})

/**
 * Fills this version's cache (spec §5). A content-addressed file a Rookdex cache already holds is
 * kept or copied from there, so a deploy downloads only what changed, and an install retried after
 * a failure downloads only what it is still missing. Pages, the root, icons and the manifest keep
 * their URL across versions, so they are always fetched, past the HTTP cache and checked against
 * this version (see `fetchOwn`). Any failed fetch rejects install: a half-filled cache never
 * activates.
 */
async function precache() {
	const cache = await caches.open(CACHE)
	const names = (await caches.keys()).filter((key) => key.startsWith("rookdex-") && key !== CACHE)
	const older = await Promise.all(names.map((name) => caches.open(name)))
	await Promise.all(
		PRECACHE.map(async (url) => {
			if (!CONTENT_ADDRESSED.test(url)) {
				await cache.put(url, await fetchOwn(url))
				return
			}
			// This version's own cache first: a retried install finds what the failed attempt stored.
			for (const source of [cache, ...older]) {
				try {
					const copy = await source.match(url)
					if (copy?.ok) {
						if (source !== cache) await cache.put(url, copy)
						return
					}
				} catch {
					// A copy that cannot be read or stored is fetched instead of failing the install.
				}
			}
			await cache.add(url)
		})
	)
}

/**
 * A file whose URL outlives a version, fetched for this one. `cache: "reload"` skips the browser's
 * HTTP cache, which may still hold the last version's page. Right after a deploy the edge can still
 * answer from the old build: that page would ask for scripts this version no longer has, so a
 * response stamped with another version fails the install, and the next update check tries again.
 * Hashed files are not checked: the same bytes keep their name, whichever build serves them.
 */
async function fetchOwn(url) {
	const response = await fetch(new Request(url, { cache: "reload" }))
	if (!response.ok) throw new TypeError(`Request failed: ${url}`)
	if (!sameVersion(response)) throw new TypeError(`Wrong version: ${url}`)
	return response
}

self.addEventListener("message", (event) => {
	if (event.data?.type === "SKIP_WAITING") self.skipWaiting()
})

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
			)
			.then(() => self.clients.claim())
	)
})

self.addEventListener("fetch", (event) => {
	const { request } = event
	if (request.method !== "GET") return
	const url = new URL(request.url)
	if (url.origin !== self.location.origin) return

	// Hashed build assets never change under the same name.
	if (url.pathname.startsWith("/_astro/")) {
		event.respondWith(cacheFirst(request))
		return
	}
	// Pages: cached copy at once, refreshed in the background; a deploy shows on the next load.
	if (request.mode === "navigate") {
		event.respondWith(staleWhileRevalidate(event, url))
		return
	}
	event.respondWith(cacheFirst(request))
})

async function cacheFirst(request) {
	const cached = await caches.match(request)
	if (cached) return cached
	const response = await fetch(request)
	if (response.ok) {
		try {
			const cache = await caches.open(CACHE)
			await cache.put(request, response.clone())
		} catch {
			// A full cache (QuotaExceededError) must not fail a response the network already gave us.
		}
	}
	return response
}

/** How long a page refresh behind a cached copy may keep the worker busy. A busy old worker keeps
 *  a new one from taking over when the visitor presses Reload. */
const REFRESH_TIMEOUT = 10_000

async function staleWhileRevalidate(event, url) {
	// The query string is dropped from the key so /en/tracker/?show=wildlife hits the precached page.
	const key = url.origin + url.pathname
	const cache = await caches.open(CACHE)
	const cached = await cache.match(key)
	// A new version waiting to take over brings its own fresh pages, and this cache is deleted when
	// it does, so a refresh here would only hold the take-over back.
	if (cached && self.registration?.waiting) return cached
	const refresh = fetch(event.request)
		.then(async (response) => {
			if (response.ok && sameVersion(response)) {
				try {
					await cache.put(key, response.clone())
				} catch {
					// A full cache must not turn a good network response into the home-page fallback.
				}
			}
			return response
		})
		.catch(() => undefined)
	if (cached) {
		// The worker stays busy for the refresh only so long. The request itself is left as it is: a
		// navigation request rebuilt with an abort signal would lose its mode. A refresh slower than
		// this may be stopped with the worker before it is stored; the next load refreshes again.
		event.waitUntil(
			Promise.race([refresh, new Promise((done) => setTimeout(done, REFRESH_TIMEOUT))])
		)
		return cached
	}
	const response = await refresh
	if (response) return response
	// Unknown page while offline: the same language's home, else the root, which resolves the language
	// itself (an old /no/ bookmark has no /no/ home in the cache any more).
	const localeHome = `/${url.pathname.split("/")[1] || "en"}/`
	return (await cache.match(localeHome)) ?? (await cache.match("/")) ?? Response.error()
}

/**
 * A page belongs in this worker's cache only if the server built it for this worker's version
 * (or didn't say). While a new worker waits, the old one still serves; without this, it would
 * store new pages that ask for scripts its cache never had. The page is still shown either way.
 */
function sameVersion(response) {
	const version = response.headers.get("X-Rookdex-Version")
	return version === null || version === VERSION
}
