// The tab bar (spec §5; Dex added in November; Guides and Menu in the guides-nav spec §2.1). The
// current tab is worked out at build from the page's path, so lighting it needs no JavaScript.

export const TABS = ["dashboard", "dex", "tracker", "guides", "menu"] as const
export type Tab = (typeof TABS)[number]
/** The tabs that are links. Menu is a button that opens the panel, so it has no path. */
export type LinkTab = Exclude<Tab, "menu">
export const LINK_TABS: readonly LinkTab[] = TABS.filter((id): id is LinkTab => id !== "menu")

/** Route of each linked tab without the locale prefix, the same shape `Base.astro`'s `path` has. */
export const TAB_PATHS: Record<LinkTab, string> = {
	dashboard: "",
	dex: "dex",
	tracker: "tracker",
	guides: "guides",
}

/** The pages the Menu panel lists, in order. Story and Multiplayer join later. */
export const MENU_PAGES = ["news", "cheats", "settings"] as const
export type MenuPage = (typeof MENU_PAGES)[number]
export const MENU_PATHS: Record<MenuPage, string> = {
	news: "news",
	cheats: "cheats",
	settings: "settings",
}

/** Every icon TabIcon draws: the five tabs and the Menu rows. */
export type NavIcon = Tab | MenuPage

/** The pages the manifest's app shortcuts open, in menu order (public/manifest.webmanifest). A
 *  shortcut's URL is `/?tab=<id>`: the root page sends it to that path in the reader's language.
 *  Not a subset of `Tab`, since News moved into the Menu; the paths never change (spec §2.3). */
export const SHORTCUT_PATHS = [
	{ id: "tracker", path: TAB_PATHS.tracker },
	{ id: "dex", path: TAB_PATHS.dex },
	{ id: "news", path: MENU_PATHS.news },
] as const

/** The Menu page the path's first segment names, or null. */
export function menuPageOf(path: string): MenuPage | null {
	const first = path.split("/")[0]
	return MENU_PAGES.find((id) => MENU_PATHS[id] === first) ?? null
}

/** The tab the page belongs to, from the first path segment. A Menu page lights Menu; a page in
 *  neither list (privacy, the 404) lights none unless it passes `tab`. */
export function currentTab(path: string, tab?: Tab | null): Tab | null {
	if (tab !== undefined) return tab
	if (menuPageOf(path) !== null) return "menu"
	const first = path.split("/")[0]
	return LINK_TABS.find((id) => TAB_PATHS[id] === first) ?? null
}
