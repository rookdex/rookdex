/**
 * Fewer, larger script files for the browser build. Lighthouse CI serves dist over HTTP/1.1 with six
 * connections, so every request before the tracker's first paint adds a round trip: the default
 * split gave the tracker 21 files, most under 1 KB. Each group only joins files that the same pages
 * already load, or adds a few plain functions to a page, so no page runs code it did not run before.
 */

/** The scripts every page loads through Base, Footer and HistoryButtons. Paths under src/. */
export const siteModules = ["scripts/standalone", "i18n/locales", "lib/i18n/index", "model/launch"]

/**
 * Small store and format helpers shared by the tracker, hub and Settings. Plain functions and
 * constants only, so a page that loads one it does not use runs nothing. Search stays out: the Dex
 * index loads it alone.
 */
export const appModules = [
	"model/store",
	"model/profiles",
	"model/progress",
	"model/savedView",
	"model/exportFile",
	"model/limits",
	"model/days",
	"model/percent",
	"islands/seenFlag",
	"scripts/download",
]

/** Matches the module ids of these src/ paths, with either path separator. */
const srcModules = (paths) =>
	new RegExp(
		`[\\\\/]src[\\\\/](${paths.map((path) => path.replaceAll("/", "[\\\\/]")).join("|")})\\.[jt]s(\\?|$)`
	)

/** @type {import("rolldown").CodeSplittingGroup[]} */
export const chunkGroups = [
	// React and its DOM renderer, loaded together by every island page.
	{ name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
	{ name: "site", test: srcModules(siteModules) },
	{ name: "app", test: srcModules(appModules) },
]
