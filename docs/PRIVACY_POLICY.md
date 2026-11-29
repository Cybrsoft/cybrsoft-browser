# Cybrsoft Browser — Privacy policy

_Last updated: 2026-11-28. Applies to Cybrsoft Browser test builds based on
Firefox 153 ESR._

## The short version
- **No telemetry.** Cybrsoft Browser does not collect usage data, crash
  reports, studies/experiments data or health reports, and does not send any
  to Cybrsoft or Mozilla. These features are switched off by default
  (`prefs/cybrsoft.js`). Compile-time and locked enforcement is in progress
  (see `docs/PROJECT_STATUS.md`).
- **No accounts, no cloud sync.** Firefox Accounts/Sync are disabled. Your
  history, bookmarks and settings stay on your computer.
- **Cybrsoft runs no servers that receive your browsing data.** There is no
  Cybrsoft analytics or account service.

## Connections the browser makes
A web browser connects to the sites **you** visit. Apart from that, Cybrsoft
Browser inherits some **automatic background connections** from Firefox.
They exist for security or core functionality. They do not include your
browsing history, but the remote server sees your IP address.

| Purpose | Contacted service | Default | How to turn it off |
|---|---|---|---|
| Malware/phishing protection: downloads hashed block-lists. URLs are checked **locally**; remote download checks are off | Google Safe Browsing | On | Settings → Privacy & Security → Deceptive Content |
| Encrypted DNS (DNS-over-HTTPS, fallback mode): DNS lookups go to the DoH resolver | Firefox's default DoH provider (Cloudflare) | On | Settings → Privacy & Security → DNS over HTTPS |
| Certificate checks (OCSP / revocation lists) | The certificate authority of the site, Mozilla Remote Settings | On | Not recommended |
| Security block-lists for add-ons, certificates and plugins | Mozilla Remote Settings | On | Not recommended |
| Captive-portal / connectivity detection | Mozilla | On | `about:config` → `network.captive-portal-service.enabled` |
| Add-on updates, for extensions you install | addons.mozilla.org, or the add-on's own update server | On | Add-ons Manager → ⚙ → Update Add-ons Automatically |
| Bundled uBlock Origin: filter-list updates | The list publishers (e.g. EasyList, uBlock's own lists on GitHub/jsDelivr) | On | uBlock Origin dashboard → Filter lists |
| Bundled uBlock Origin: extension updates | addons.mozilla.org | On | Add-ons Manager → uBlock Origin → Allow automatic updates |
| Cookie-banner rules (reject banners automatically) | Mozilla Remote Settings | On | Settings → Privacy & Security → Cookie banner blocking |
| Update check, once a day (no ID, no personal data) | `raw.githubusercontent.com` (Cybrsoft's update feed on GitHub) | On | Settings → General → Updates |
| Downloading an update, when there is one | `github.com` / `objects.githubusercontent.com` | On | Settings → General → Updates |
| Search suggestions, only for the search engine **you** choose | The search engine you chose | Only after you pick one | Settings → Search |

⚠️ **This table is still being verified.** It is based on Firefox's defaults
and our configuration, and will be confirmed by recording the network traffic
of a fresh Cybrsoft Browser profile. Anything the recording finds that isn't
listed here will be added or turned off. Updates come from Cybrsoft's own
signed feed on GitHub (see `docs/UPDATES.md`).

## Data kept on your computer
- **New-tab stats** (`cybrsoft-stats.json` in your profile). To count *different*
  sites where Cybrsoft blocked something, it stores a scrambled (keyed hash)
  form of each site plus the last day you visited it; no site names. When you
  clear your history the scrambled list and its key are deleted; the totals are
  kept as plain numbers. Private windows are never counted. Never sent anywhere.
- Tracker counts come from Firefox's own local tracking-protection database.

## Extensions and websites
Websites you visit and extensions you install have their own privacy policies.
The bundled content blocker (uBlock Origin, once bundled) only downloads filter
lists.

## Contact
Questions or concerns: open an issue at
<https://github.com/Cybrsoft/cybrsoft-browser/issues>, or for security issues
use private vulnerability reporting (see `SECURITY.md`).
