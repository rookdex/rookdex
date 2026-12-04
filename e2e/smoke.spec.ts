import { readFile } from "node:fs/promises"
import { test as base, expect, type Page } from "@playwright/test"
import { DB_NAME } from "../src/model/store"
import { EXPORT_VERSION } from "../src/model/transfer"

// Every test fails on an uncaught page error or a console error, CSP violations and failed page
// requests included: a build whose scripts load but break shows up here first. The service
// worker's own errors stay invisible to these listeners; its test below checks that it activates.
const test = base.extend<{ errors: string[] }>({
	errors: [
		async ({ page }, use) => {
			const errors: string[] = []
			page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`))
			page.on("console", (message) => {
				if (message.type() === "error")
					errors.push(`console: ${message.text()} (${message.location().url})`)
			})
			await use(errors)
			expect(errors).toEqual([])
		},
		{ auto: true },
	],
})

/** The first install fetches every precached file, which takes a while on a cold runner. */
const WORKER_TIMEOUT = 20_000

/**
 * The hub and the tracker catch a failed start or a failed data file and show a message without
 * logging it. Empty alert slots sit in the markup; only one with text means something failed.
 */
async function expectNoFailure(page: Page): Promise<void> {
	await expect(page.locator(".tracker-alert").filter({ hasText: /\S/ })).toHaveCount(0)
	await expect(page.locator(".chunk-notice")).toHaveCount(0)
}

/** Astro drops `ssr` from an island once it has hydrated; one left means its script broke. */
async function expectHydrated(page: Page): Promise<void> {
	await expect(page.locator("astro-island[ssr]")).toHaveCount(0)
}

/**
 * Whether the tracker's database holds `itemId` as done, so a reload cannot race the write. It
 * opens the database only as it is, like Settings does, so it never creates an empty one.
 */
async function storedTick(page: Page, itemId: string): Promise<boolean> {
	return page.evaluate(
		({ name, id }) =>
			new Promise<boolean>((resolve, reject) => {
				const open = indexedDB.open(name)
				open.onupgradeneeded = () => open.transaction?.abort()
				open.onerror = () => resolve(false)
				open.onsuccess = () => {
					const db = open.result
					try {
						const all = db.transaction("progress").objectStore("progress").getAll()
						all.onerror = () => {
							db.close()
							reject(all.error)
						}
						all.onsuccess = () => {
							db.close()
							resolve(
								all.result.some(
									(row: { item_id: string; done: boolean }) => row.item_id === id && row.done
								)
							)
						}
					} catch (error) {
						db.close()
						reject(error)
					}
				}
			}),
		{ name: DB_NAME, id: itemId }
	)
}

/** Ticks the first item on the tracker and waits until it is saved. Returns the item id. */
async function tickFirstItem(page: Page): Promise<string> {
	await page.goto("/en/tracker/")
	await expectHydrated(page)
	const box = page.locator(".item-check").first()
	await expect(box).toBeEnabled()
	const inputId = await box.getAttribute("id")
	expect(inputId).toMatch(/^item-/)
	// The label covers the card, so a player taps it rather than the checkbox underneath.
	await page.locator(`label[for="${inputId}"]`).click()
	await expect(box).toBeChecked()
	const itemId = String(inputId).slice("item-".length)
	await expect.poll(() => storedTick(page, itemId)).toBe(true)
	await expectNoFailure(page)
	// A page opened before the first worker takes control would read its claim as an update and
	// reload, so the next page waits for it.
	await expect
		.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), {
			timeout: WORKER_TIMEOUT,
		})
		.toBe(true)
	return itemId
}

// The hub and the tracker are checked once they are ready; the hub's skeleton also carries the
// `dashboard` class. Pages without an island are checked for errors only; the flows below cover
// their scripts.
const ready: Record<string, string> = {
	"/en/": ".dashboard:not(.is-skeleton)",
	"/nb/": ".dashboard:not(.is-skeleton)",
	"/en/tracker/": ".item-check:enabled",
	"/nb/tracker/": ".item-check:enabled",
}
const pages = [
	...Object.keys(ready),
	"/en/dex/",
	"/en/dex/vehicles/",
	"/en/news/",
	"/en/guides/before-you-start/",
	"/en/settings/",
	"/en/privacy/",
]

for (const path of pages) {
	test(`${path} loads without errors`, async ({ page }) => {
		const response = await page.goto(path)
		expect(response?.status()).toBe(200)
		await expectHydrated(page)
		if (ready[path]) await expect(page.locator(ready[path]).first()).toBeVisible()
		await page.waitForLoadState("networkidle")
		await expectNoFailure(page)
	})
}

test("the service worker installs and activates", async ({ page }) => {
	await page.goto("/en/")
	// Install rejects when any precached file fails to load, so the worker never activates.
	// Reads the registration as it is, so a failed install shows up as the state it stopped at.
	await expect
		.poll(
			() =>
				page.evaluate(async () => {
					const registration = await navigator.serviceWorker.getRegistration()
					const worker = registration?.active ?? registration?.waiting ?? registration?.installing
					return worker?.state ?? "none"
				}),
			{ timeout: WORKER_TIMEOUT }
		)
		.toBe("activated")
})

test("a tick survives a reload", async ({ page }) => {
	const itemId = await tickFirstItem(page)
	await page.reload()
	await expectHydrated(page)
	await expect(page.locator(`[id="item-${itemId}"]`)).toBeChecked()
	await expectNoFailure(page)
})

test("Dex search shows the matching item and hides the rest", async ({ page }) => {
	await page.goto("/en/dex/")
	await expectHydrated(page)
	const rows = page.locator("[data-dex-results] li")
	const total = await rows.count()
	const row = rows.first()
	const name = (await row.locator(".row-name").textContent())?.trim() ?? ""
	expect(name).not.toBe("")
	await page.getByRole("searchbox", { name: "Search the Dex" }).fill(name)
	await expect(row).toBeVisible()
	await expect(page.locator("[data-dex-count]")).toBeVisible()
	await expect(page.locator("[data-dex-tiles]")).toBeHidden()
	expect(await rows.filter({ visible: true }).count()).toBeLessThan(total)
})

test("Settings backs up the ticks to a file", async ({ page }) => {
	const itemId = await tickFirstItem(page)
	await page.goto("/en/settings/")
	await expectHydrated(page)
	const download = page.waitForEvent("download")
	await page.getByRole("button", { name: "Back up", exact: true }).click()
	const file = await download
	expect(file.suggestedFilename()).toMatch(/^rookdex-backup-\d{4}-\d{2}-\d{2}\.json$/)
	const backup = JSON.parse(await readFile(await file.path(), "utf8"))
	expect(backup).toMatchObject({ version: EXPORT_VERSION })
	const records = backup.profiles.flatMap((p: { records: unknown[] }) => p.records)
	expect(records).toContainEqual(expect.objectContaining({ item_id: itemId, done: true }))
	// The date stamp the tracker's backup reminder reads is written after the download.
	await expect(page.locator("[data-backup-status]")).toHaveText(/^Backup saved as rookdex-backup-/)
})

test("a Dex type link lands its set's summary in view", async ({ page }) => {
	await page.goto("/en/dex/vehicles/")
	await page
		.getByRole("list", { name: "Types: Cars" })
		.getByRole("link", { name: /Supercars/ })
		.click()
	await expect(page.locator('[id="set-vehicles/cars/supercars"] > summary')).toBeInViewport()
})
