/**
 * Fewer, larger script files for the browser build. Lighthouse CI serves dist over HTTP/1.1 with six
 * connections, so every request before the tracker's first paint adds a round trip: the default
 * split gave the tracker 21 files, most under 1 KB. Each group joins files that the same pages
 * already load before their first view. The one exception: before launch the hub loads the app
 * group's store code early, which it otherwise fetched with its dashboard.
 */

/**
 * Our own modules by group, in order: a module imports at runtime only from its own group or an
 * earlier one (chunk-groups.test.ts), so no group pulls a later group's code onto its pages.
 * Paths are under src/, without the extension.
 */
export const sourceGroups = [
	// The scripts every page loads through Base, Footer and HistoryButtons.
	{
		name: "site",
		modules: ["scripts/standalone", "i18n/locales", "lib/i18n/index", "model/launch"],
	},
	// Date, percent and saved-view helpers, and the IndexedDB store with profiles, progress and
	// export on top: the tracker and Settings load them up front, and the hub too since launch, when
	// its dashboard replaced the countdown (a split store group cost the hub a round trip in
	// Lighthouse, 2.74 s against 2.58 s). Search stays out: the Dex index loads it alone.
	{
		name: "app",
		modules: [
			"model/days",
			"model/percent",
			"model/savedView",
			"islands/seenFlag",
			"model/store",
			"model/profiles",
			"model/progress",
			"model/exportFile",
			"model/limits",
			"scripts/download",
		],
	},
]

/** A src/ path as a pattern: regex characters escaped, either path separator. */
const pathPattern = (path) => path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("/", "[\\\\/]")

/** Matches the module ids of these src/ paths, with either path separator, outside node_modules. */
const srcModules = (paths) =>
	new RegExp(
		`^(?!.*[\\\\/]node_modules[\\\\/]).*[\\\\/]src[\\\\/](${paths.map(pathPattern).join("|")})\\.[jt]s(\\?|$)`
	)

/**
 * Two small files stay on their own: Astro's React renderer is an entry, which Rolldown keeps as a
 * file, and grouping Vite's preload helper into app measured no faster in Lighthouse.
 */
export const chunkGroups = [
	// React and its DOM renderer, loaded together by every island page.
	{ name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
	...sourceGroups.map(({ name, modules }) => ({ name, test: srcModules(modules) })),
]
