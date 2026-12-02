/**
 * The Settings page's inline pre-paint script. The storage, usage and backup rows ship shown, so
 * About doesn't move when the page script fills them. This takes out, before first paint, each row
 * whose browser API is missing, so it never shows and then vanishes: the storage row without
 * `persisted()`, the usage row without `estimate()` (Safari before 17), the backup rows without
 * IndexedDB. The page script still removes a row whose call rejects.
 *
 * A classic script placed right after the Data list, inside its section. ES5 on purpose: it ships
 * exactly as written, and its text never changes between builds, so its CSP hash stays the same.
 */
export function settingsPrepaintScript(): string {
	return [
		"(function () {",
		"  var script = document.currentScript;",
		"  var section = script && script.parentNode;",
		"  if (!section) return;",
		"  function drop(selector) {",
		"    var row = section.querySelector(selector);",
		"    if (row) row.parentNode.removeChild(row);",
		"  }",
		"  var storage = navigator.storage;",
		'  if (!storage || typeof storage.persisted !== "function") drop("[data-storage-row]");',
		'  if (!storage || typeof storage.estimate !== "function") drop("[data-usage-row]");',
		"  var idb;",
		"  try {",
		"    idb = window.indexedDB;",
		"  } catch (e) {}",
		"  if (!idb) {",
		'    drop("[data-backup-date]");',
		'    drop("[data-backup-row]");',
		"  }",
		"})();",
	].join("\n")
}
