import { describe, expect, it } from "vitest"
import { currentTab, MENU_PAGES, MENU_PATHS, menuPageOf, SHORTCUT_PATHS, TABS } from "./tabs"

describe("currentTab (guides-nav spec §2.1)", () => {
	it.each([
		["", "dashboard"],
		["dex", "dex"],
		["dex/vehicles", "dex"],
		["tracker", "tracker"],
		["tracker/sources", "tracker"],
		["guides", "guides"],
		["guides/before-you-start", "guides"],
		["news", "menu"],
		["cheats", "menu"],
		["settings", "menu"],
		["privacy", null],
		["no-such-page", null],
	])("maps %j to %j", (path, tab) => {
		expect(currentTab(path)).toBe(tab)
	})

	it("marks no tab when tab is null, whatever the path", () => {
		expect(currentTab("", null)).toBeNull()
	})

	it("lets an explicit tab override the path", () => {
		expect(currentTab("privacy", "menu")).toBe("menu")
	})
})

describe("tab and Menu lists (guides-nav spec §2.1)", () => {
	it("keeps the five tabs in order, Menu last", () => {
		expect(TABS).toEqual(["dashboard", "dex", "tracker", "guides", "menu"])
	})

	it("lists News, Cheats and Settings in the Menu, in that order", () => {
		expect(MENU_PAGES).toEqual(["news", "cheats", "settings"])
		expect(MENU_PAGES.map((id) => MENU_PATHS[id])).toEqual(["news", "cheats", "settings"])
	})

	it.each([
		["news", "news"],
		["settings", "settings"],
		["cheats", "cheats"],
		["guides", null],
		["", null],
	])("finds the Menu page of %j", (path, page) => {
		expect(menuPageOf(path)).toBe(page)
	})

	it("keeps the three shortcut targets and their old paths (spec §2.3)", () => {
		expect(SHORTCUT_PATHS).toEqual([
			{ id: "tracker", path: "tracker" },
			{ id: "dex", path: "dex" },
			{ id: "news", path: "news" },
		])
	})
})
