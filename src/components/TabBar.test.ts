import { describe, expect, it } from "vitest"
import { renderDoc } from "../test/render"
import TabBar from "./TabBar.astro"

const bar = (props: Record<string, unknown>) =>
	renderDoc(TabBar, { props: { locale: "en", current: "dashboard", ...props } })
const label = (el: Element | null | undefined) => el?.textContent?.trim()

describe("TabBar (guides-nav spec §2)", () => {
	it.each([
		["en", ["Dashboard", "Dex", "Tracker", "Guides", "Menu"]],
		["nb", ["Dashbord", "Dex", "Oversikt", "Guider", "Meny"]],
	])("shows the five phone tabs in order in %s", async (locale, labels) => {
		const doc = await bar({ locale })
		const items = [...doc.querySelectorAll(".tabbar > ul > li:not(.tab-wide)")]
		expect(items.map((li) => label(li))).toEqual(labels)
	})

	it.each([
		["en", ["Dashboard", "Dex", "Tracker", "Guides", "News", "Cheats", "Settings"]],
		// nav.settings carries a soft hyphen in Norwegian.
		["nb", ["Dashbord", "Dex", "Oversikt", "Guider", "Nyheter", "Juksekoder", "Inn­stillinger"]],
	])(
		"lists all seven pages as row links in %s, shown from 768 px (plan P7)",
		async (locale, labels) => {
			const doc = await bar({ locale })
			const links = [...doc.querySelectorAll(".tabbar > ul > li:not(.tab-menu-item) > a")]
			expect(links.map((a) => label(a))).toEqual(labels)
			expect(doc.querySelectorAll(".tabbar > ul > li.tab-wide")).toHaveLength(3)
			expect(doc.querySelectorAll(".tab-wide svg")).toHaveLength(0)
		}
	)

	it("makes Menu a button that opens the panel, never a link", async () => {
		const doc = await bar({})
		const button = doc.querySelector(".tabbar > ul > li:last-child > *")
		expect(button?.tagName).toBe("BUTTON")
		expect(button?.getAttribute("type")).toBe("button")
		expect(button?.getAttribute("popovertarget")).toBe("menu-panel")
		expect(doc.getElementById("menu-panel")?.getAttribute("popover")).toBe("auto")
	})

	it("gives each tab and each Menu row its own icon", async () => {
		const doc = await bar({})
		const icons = [...doc.querySelectorAll(".tabbar svg")].map((svg) => svg.innerHTML)
		expect(icons).toHaveLength(8)
		expect(new Set(icons).size).toBe(8)
		expect(icons).not.toContain("")
	})

	it("lists News, Cheats and Settings as links in a named list, not a menu widget", async () => {
		const doc = await bar({})
		const panel = doc.querySelector("[data-menu-panel]")
		const list = panel?.querySelector("ul")
		expect(list?.getAttribute("aria-label")).toBe("Menu")
		expect([...(list?.querySelectorAll("a") ?? [])].map((a) => label(a))).toEqual([
			"News",
			"Cheats",
			"Settings",
		])
		expect([...(list?.querySelectorAll("a") ?? [])].map((a) => a.getAttribute("href"))).toEqual([
			"/en/news/",
			"/en/cheats/",
			"/en/settings/",
		])
		expect(doc.querySelector('[role="menu"], [role="menuitem"], .menu')).toBeNull()
		expect(panel?.hasAttribute("aria-label")).toBe(false)
	})

	it.each(["news", "cheats", "settings"] as const)(
		"on %s lights Menu by class and marks the row and the wide tab, never the button",
		async (page) => {
			const doc = await bar({ current: "menu", menuPage: page })
			const button = doc.querySelector("[data-menu-button]")
			expect(button?.classList.contains("lit")).toBe(true)
			expect(button?.hasAttribute("aria-current")).toBe(false)
			// One per width: the wide tab from 768 px, the panel row below it (plan P7).
			const current = [...doc.querySelectorAll("[aria-current]")]
			expect(current.map((a) => a.getAttribute("href"))).toEqual([`/en/${page}/`, `/en/${page}/`])
			expect(current.map((a) => a.getAttribute("aria-current"))).toEqual(["page", "page"])
			expect(current[0].closest(".tab-wide")).not.toBeNull()
			expect(current[1].closest("[data-menu-panel]")).not.toBeNull()
		}
	)

	it("says true on the Settings row for a page under it (Privacy, plan P2)", async () => {
		const doc = await bar({ current: "menu", menuPage: "settings", menuSub: true })
		const current = [...doc.querySelectorAll("[aria-current]")]
		expect(current.map((a) => a.getAttribute("aria-current"))).toEqual(["true", "true"])
	})

	it("lights Guides with true under a guide, like Sources under Tracker", async () => {
		const doc = await bar({ current: "guides", sub: true })
		const lit = doc.querySelector(".tabbar > ul [aria-current]")
		expect(label(lit)).toBe("Guides")
		expect(lit?.getAttribute("aria-current")).toBe("true")
		expect(doc.querySelector("[data-menu-button]")?.classList.contains("lit")).toBe(false)
	})

	it("has a page behind every Menu row", async () => {
		const { existsSync } = await import("node:fs")
		for (const id of ["news", "cheats", "settings"]) {
			const page = `../pages/[locale]/${id}`
			const found = [`${page}.astro`, `${page}/index.astro`].some((file) =>
				existsSync(new URL(file, import.meta.url))
			)
			expect(found, id).toBe(true)
		}
	})
})
