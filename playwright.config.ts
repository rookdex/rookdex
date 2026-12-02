import { defineConfig, devices } from "@playwright/test"

// Smoke tests over the built site: they catch a build whose scripts load but break, which the unit
// tests cannot see. Run `npm run build` first; `npm run test:smoke` serves dist/ with astro preview.
// astro preview ignores public/_headers and wrangler.jsonc, so headers and Cloudflare's routing
// are not covered here.
// Outside the ports astro dev falls back to when 4321 is busy.
const port = 4399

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
		// Never reuse a server: with several worktrees open, it could be another checkout's build.
		// A busy port fails the run instead.
		reuseExistingServer: false,
	},
})
