// Unchecks the Hide spoilers switch before first paint when the stored value is "show" (spoiler
// switch spec §2). ES5; its hash goes into the CSP by hand, and seo-check rule 10 guards it.
import { SPOILERS_KEY } from "../islands/seenFlag"

export function spoilerSettingPrepaintScript(): string {
	return [
		"(function () {",
		"  var script = document.currentScript;",
		"  var section = script && script.parentNode;",
		"  if (!section) return;",
		'  var box = section.querySelector("[data-spoiler-switch]");',
		"  if (!box) return;",
		"  try {",
		`    if (localStorage.getItem(${JSON.stringify(SPOILERS_KEY)}) === "show") box.checked = false;`,
		"  } catch (e) {}",
		"})();",
	].join("\n")
}
