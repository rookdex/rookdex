# Data safety

Play Console, Policy, App content, Data safety. The answers rest on the privacy page (`/en/privacy/`, Android spec §3), checked against the code on 16.10.2026, on 27.10.2026 after the Settings redesign, on 02.12.2026 against every storage key in `src/` and the live response headers, and on 15.12.2026 against every storage key again (the spoiler keys were missing) and the live response headers (Network Error Logging off).

## Data collection and security

| Question | Answer | Why |
|---|---|---|
| Does your app collect or share any of the required user data types? | **No** | Everything Rookdex stores stays on the device. IndexedDB holds the profiles and ticks. localStorage holds the active profile, the language, the before-launch list, whether Hide found is on, whether Hide spoilers is on with the spoiler lists the player opened, the last backup date with the backup reminder's tick count, and two "already seen" flags (the install prompt and the storage hint). sessionStorage holds an "update later" choice and the tracker's filter, search, folded groups and scroll position until the tab closes. The service worker cache holds the offline copy. Rookdex itself sends none of it anywhere. No account, no cookies, no analytics, no ads. The wrapper uses two Google libraries, plus the three small Play services libraries the second one pulls in: android-browser-helper, which opens rookdex.app, and the Play Age Signals library, which at launch asks Google Play whether a law requires an age check and only then asks for an age signal. Neither collects data, and Rookdex never stores or sends the answer. |

Answering No skips the encryption, deletion and per-data-type questions. Play then shows "No data collected" and "No data shared with third parties".

## Network Error Logging (Cloudflare)

Off in the Cloudflare dashboard (zone, Network) for rookdex.app since 15.12.2026 and for rookdex.com, which only redirects to rookdex.app. Responses carry no Cloudflare `NEL` or `Report-To` header. A browser that visited before then keeps the cached policy for up to its `max_age` (7 days), so the privacy page kept the disclosure until 23.12.2026 and drops it from that day.

Since #244, `public/_headers` also sends `NEL: {"max_age":0}` on rookdex.app, which deletes a cached policy on the next response (W3C Network Error Logging, § 4.2 step 8). A returning browser stops reporting before its 7 days run out. The rookdex.com redirect answers before `_headers` applies, so policies cached for that origin simply expire.

Preview builds on `*.workers.dev` (wrangler `preview_urls`, linked from PR comments) sit in Cloudflare's own zone, which the toggle does not reach, so they used to send Cloudflare's headers. With the `_headers` line they send only `NEL: {"max_age":0}`, because Cloudflare leaves its own header out when the response already has one (checked on the #244 preview, 15.12.2026). The privacy page describes rookdex.app, and previews exist only to test a PR.

If the toggle is ever turned back on, the Hosting text on the privacy page has to describe it again in the same change, and the `NEL` line in `public/_headers` has to go, or it deletes the new policy on every response. The Data safety answer still stays No then: a report is the host's diagnostics, on the same footing as the IP address below.

## If Play asks about the IP address

Cloudflare sees the visitor's IP address to deliver the pages, like any web host. Rookdex runs no server code and keeps no logs (`wrangler.jsonc` serves static assets only), so the IP address never reaches me and is used for nothing beyond routing the request. Play asks developers to disclose IP addresses "based on their particular usage and practices", and Rookdex has none, so the answer stays No.

Ephemeral processing is not the reason. Play's guidance says ephemerally processed data still has to be declared in the form; it is only left out of the public listing. If a reviewer disagrees with No, the fallback is to declare "Approximate location: IP address", collected, not shared, processed ephemerally, required, for app functionality. Play then still shows nothing for it on the listing.

## Share, Send feedback, Check for updates and Report

Settings gained the first three rows on 26.10.2026, and each tracker item has a Report button. None of them changes the answer:

- **Share Rookdex** opens the phone's own share sheet with the site's address. The user picks where it goes; Rookdex sends nothing.
- **Send feedback** is a `mailto:` link to feedback@rookdex.app. The user's own email app writes and sends the message, so the app never handles it.
- **Check for updates** asks the service worker to fetch the newest version of the site from rookdex.app. That is the same request as loading a page.
- **Report** on a tracker item opens GitHub's issue form in the browser, filled in with the item. The user writes and posts the issue on GitHub with their own account, where it is public. Rookdex sends nothing and never sees the report until it is public. The privacy page says so under Links to other sites.

## Account deletion

Not applicable: Rookdex has no accounts. The "Delete your data" section of the privacy page explains how to delete on-device data.
