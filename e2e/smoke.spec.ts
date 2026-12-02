import { test as base, expect, type Page } from "@playwright/test"

// Every test fails on an uncaught error or a console error, CSP violations and failed requests
// included: a build whose scripts load but break shows up here first.
const test = base.extend<{ errors: string[] }>({
	errors: [
		async ({ page }, use) => {
			const errors: string[] = []
			page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`))
			page.on("console", (message) => {
				if (message.type() === "error") errors.push(`console: ${message.text()}`)
			})
			await use(errors)
			expect(errors).toEqual([])
		},
		{ auto: true },
	],
})

/** Astro drops `ssr` from an island once it has hydrated; one left means its script broke. */
async function expectHydrated(page: Page): Promise<void> {
	await expect(page.locator("astro-island[ssr]")).toHaveCount(0)
}

/** Polls the tracker's database until the tick is stored, so a reload cannot race the write. */
async function storedTick(page: Page, itemId: string): Promise<boolean> {
	return page.evaluate(
		(id) =>
			new Promise<boolean>((resolve, reject) => {
				const open = indexedDB.open("rookdex")
				open.onerror = () => reject(open.error)
				open.onsuccess = () => {
					const db = open.result
					const all = db.transaction("progress").objectStore("progress").getAll()
					all.onerror = () => reject(all.error)
					all.onsuccess = () => {
						db.close()
						resolve(all.result.some((row: { item_id: string }) => row.item_id === id))
					}
				}
			}),
		itemId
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
	return itemId
}

const pages = [
	"/en/",
	"/nb/",
	"/en/tracker/",
	"/nb/tracker/",
	"/en/dex/",
	"/en/dex/vehicles/",
	"/en/news/",
	"/en/guides/before-you-start/",
	"/en/settings/",
	"/en/privacy/",
]

for (const path of pages) {
	test(`${path} loads and hydrates without errors`, async ({ page }) => {
		const response = await page.goto(path)
		expect(response?.status()).toBe(200)
		await expectHydrated(page)
		await page.waitForLoadState("networkidle")
	})
}

test("a tick survives a reload", async ({ page }) => {
	const itemId = await tickFirstItem(page)
	await page.reload()
	await expectHydrated(page)
	await expect(page.locator(`[id="item-${itemId}"]`)).toBeChecked()
})

test("Dex search finds an item by name", async ({ page }) => {
	await page.goto("/en/dex/")
	await expectHydrated(page)
	const row = page.locator("[data-dex-results] li").first()
	const name = (await row.locator(".row-name").textContent())?.trim() ?? ""
	expect(name).not.toBe("")
	await page.getByRole("searchbox", { name: "Search the Dex" }).fill(name)
	await expect(page.locator("[data-dex-results]")).toBeVisible()
	await expect(row).toBeVisible()
	await expect(page.locator("[data-dex-count]")).toBeVisible()
})

test("Settings backs up the ticks to a file", async ({ page }) => {
	const itemId = await tickFirstItem(page)
	await page.goto("/en/settings/")
	await expectHydrated(page)
	const download = page.waitForEvent("download")
	await page.getByRole("button", { name: "Back up", exact: true }).click()
	const file = await download
	expect(file.suggestedFilename()).toMatch(/^rookdex-backup-\d{4}-\d{2}-\d{2}\.json$/)
	const stream = await file.createReadStream()
	let text = ""
	for await (const chunk of stream) text += chunk
	const backup = JSON.parse(text)
	expect(backup).toMatchObject({ version: 2 })
	expect(text).toContain(itemId)
})
