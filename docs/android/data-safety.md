# Data safety

Play Console, Policy, App content, Data safety. The answers rest on the privacy page (`/en/privacy/`, Android spec §3), checked against the code on 2026-10-16 and again on 2026-10-27, after the Settings redesign.

## Data collection and security

| Question | Answer | Why |
|---|---|---|
| Does your app collect or share any of the required user data types? | **No** | Everything Rookdex stores stays on the device: profiles and ticks in IndexedDB, the active profile, language and two "already seen" flags in localStorage, an "update later" choice in sessionStorage, and the service worker cache. Nothing is sent anywhere. No account, no cookies, no analytics, no ads. The wrapper uses two Google libraries, plus the three small Play services libraries the second one pulls in: android-browser-helper, which opens rookdex.app, and the Play Age Signals library, which at launch asks Google Play whether a law requires an age check and only then asks for an age signal. Neither collects data, and Rookdex never stores or sends the answer. |

Answering No skips the encryption, deletion and per-data-type questions. Play then shows "No data collected" and "No data shared with third parties".

## If Play asks about the IP address

Cloudflare sees the visitor's IP address to deliver the pages, like any web host. Rookdex runs no server code and keeps no logs (`wrangler.jsonc` serves static assets only), so the IP address never reaches me and is used for nothing beyond routing the request. Play asks developers to disclose IP addresses "based on their particular usage and practices", and Rookdex has none, so the answer stays No.

Ephemeral processing is not the reason. Play's guidance says ephemerally processed data still has to be declared in the form; it is only left out of the public listing. If a reviewer disagrees with No, the fallback is to declare "Approximate location: IP address", collected, not shared, processed ephemerally, required, for app functionality. Play then still shows nothing for it on the listing.

## Share, Send feedback and Check for updates

Settings gained these three rows on 2026-10-26. None of them changes the answer:

- **Share Rookdex** opens the phone's own share sheet with the site's address. The user picks where it goes; Rookdex sends nothing.
- **Send feedback** is a `mailto:` link to feedback@rookdex.app. The user's own email app writes and sends the message, so the app never handles it.
- **Check for updates** asks the service worker to fetch the newest version of the site from rookdex.app. That is the same request as loading a page.

## Account deletion

Not applicable: Rookdex has no accounts. The "Delete your data" section of the privacy page explains how to delete on-device data.
