import { expect, test } from "@playwright/test"

// 768 px is where the row first holds all seven tabs, so it is the tightest width for them.
for (const locale of ["en", "nb"]) {
	test(`the tab row fits enlarged text in ${locale}`, async ({ page }) => {
		await page.setViewportSize({ width: 768, height: 850 })
		const cdp = await page.context().newCDPSession(page)
		await cdp.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 32 } })
		await page.goto(`/${locale}/`)
		await page.evaluate(() => document.fonts.ready)
		await expect(page.locator(".tabbar .tab-wide").last()).toBeVisible()
		const sizes = await page.evaluate(() => ({
			page: document.documentElement.scrollWidth,
			view: document.documentElement.clientWidth,
		}))
		expect(sizes.page).toBeLessThanOrEqual(sizes.view)
	})
}
