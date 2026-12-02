// Registers the service worker once the page has loaded, so it never competes with first paint,
// then hands the registration to the update notice (feedback spec §10.3).
import { wireUpdateNotice } from "./update-notice"

if ("serviceWorker" in navigator) {
	const startController = navigator.serviceWorker.controller
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("/sw.js").then(
			(registration) => {
				wireUpdateNotice(document, {
					container: navigator.serviceWorker,
					startController,
					registration,
					storage: () => window.sessionStorage,
					reload: () => window.location.reload(),
					defer: (task) => window.setTimeout(task, 0),
					after: (ms, task) => window.setTimeout(task, ms),
					now: () => Date.now(),
				})
			},
			() => {
				// No service worker is a degraded mode, not an error the visitor can act on. Only a
				// failed register() lands here: an error while wiring the notice must stay visible.
			}
		)
	})
}
