import { defineConfig, devices } from "@playwright/test"

// Smoke tests over the built site: they catch a build whose scripts load but break, which the unit
// tests cannot see. Run `npm run build` first; `npm run test:smoke` serves dist/ with astro preview.
const port = 4322

export default defineConfig({
	testDir: "e2e",
	forbidOnly: Boolean(process.env.CI),
	retries: 0,
	reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${port}`,
		trace: "retain-on-failure",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command: `npx astro preview --port ${port}`,
		env: { ASTRO_TELEMETRY_DISABLED: "1" },
		url: `http://localhost:${port}/en/`,
		reuseExistingServer: !process.env.CI,
	},
})
