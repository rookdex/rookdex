// Before first paint on the Dex and Sources pages: shows the spoiler lists the player opened, or
// every list and every unlock tip with the switch off (spoiler switch spec §5). ES5, no selector
// built from stored text, and any throw while reading the mode leaves everything hidden. The lists
// are read in their own try, so broken list JSON still honors "show" (plan P11). Its hash goes into
// the CSP by hand; seo-check rule 10 guards it.
import { SPOILER_LISTS_KEY, SPOILERS_KEY } from "../model/spoilerSetting"

export function spoilersPrepaintScript(): string {
	return [
		"(function () {",
		"  var show = false;",
		"  try {",
		`    show = localStorage.getItem(${JSON.stringify(SPOILERS_KEY)}) === "show";`,
		"  } catch (e) {",
		"    return;",
		"  }",
		"  var open = Object.create(null);",
		"  try {",
		`    var stored = JSON.parse(localStorage.getItem(${JSON.stringify(SPOILER_LISTS_KEY)}) || "[]");`,
		'    if (Object.prototype.toString.call(stored) === "[object Array]") {',
		"      for (var i = 0; i < stored.length; i++) {",
		'        if (typeof stored[i] === "string") open[stored[i]] = true;',
		"      }",
		"    }",
		"  } catch (e) {}",
		"  function shows(key) {",
		"    return show || open[key] === true;",
		"  }",
		'  var wraps = document.querySelectorAll("[data-spoiler-list]");',
		"  for (var j = 0; j < wraps.length; j++) {",
		'    if (shows(wraps[j].getAttribute("data-spoiler-list"))) wraps[j].hidden = false;',
		"  }",
		'  var lines = document.querySelectorAll("[data-spoiler-line]");',
		"  for (var k = 0; k < lines.length; k++) {",
		'    if (shows(lines[k].getAttribute("data-spoiler-line"))) lines[k].hidden = true;',
		"  }",
		"  if (!show) return;",
		'  var gates = document.querySelectorAll("details.tip-gate");',
		"  for (var g = 0; g < gates.length; g++) gates[g].open = true;",
		"})();",
	].join("\n")
}
