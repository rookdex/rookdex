import { expect, type Page, test } from "@playwright/test"

// 768 px is where the row first holds all seven tabs, so it is the tightest width for them.
async function openRow(page: Page, locale: string, textPx: number) {
	await page.setViewportSize({ width: 768, height: 850 })
	const cdp = await page.context().newCDPSession(page)
	await cdp.send("Page.setFontSizes", { fontSizes: { standard: textPx, fixed: textPx } })
	await page.goto(`/${locale}/`)
	await page.evaluate(() => document.fonts.ready)
	const tabs = page.locator(".tabbar > ul > li:visible")
	await expect(tabs).toHaveCount(7)
	return tabs.evaluateAll((items) => ({
		tops: new Set(items.map((li) => li.getBoundingClientRect().top)).size,
		right: Math.max(...items.map((li) => li.getBoundingClientRect().right)),
		page: document.documentElement.scrollWidth,
		view: document.documentElement.clientWidth,
	}))
}

for (const locale of ["en", "nb"]) {
	test(`the seven tabs share one line in ${locale}`, async ({ page }) => {
		const row = await openRow(page, locale, 16)
		expect(row.tops).toBe(1)
		expect(row.right).toBeLessThanOrEqual(row.view)
	})

	test(`the tab row fits enlarged text in ${locale}`, async ({ page }) => {
		const row = await openRow(page, locale, 32)
		expect(row.right).toBeLessThanOrEqual(row.view)
		expect(row.page).toBeLessThanOrEqual(row.view)
	})
}
