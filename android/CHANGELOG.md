# Cybrsoft Browser for Android — changelog

Android has its own version numbers (`android/config.sh` → `CB_ANDROID_VERSION`).
Each section becomes the release notes for that APK on GitHub.

## 0.2.0 — 2026-12-14
- **Cybrsoft setup on first start**, the same steps as on desktop:
  - search engine: DuckDuckGo, Brave Search, Startpage, Google or Bing (nothing pre-selected);
  - privacy: Strict, Balanced (recommended) or Custom;
  - appearance: theme (match phone, light, dark) and address bar on top or at the bottom;
  - a summary that says if any setting could not be applied, and why.
- Firefox's first-run screens are gone: no Mozilla terms, no Firefox account sign-in, no marketing-data question, no "set as default" card. The later Terms of Use pop-up, the tips spread over the first days and marketing notifications are off too.
- **uBlock Origin built in** (1.77.4, the same pinned, hash-checked file as desktop). It's installed once on first start, also on phones that already have 0.1.0, and allowed in private tabs. If you remove it, it stays removed. It updates from addons.mozilla.org.
- Strict and Balanced turn on strict tracking protection, HTTPS-only, DNS over HTTPS (increased protection), Global Privacy Control and fingerprinting protection; Strict turns on every fingerprinting protection.

## 0.1.0 — 2026-11-30
- First test build: Firefox for Android 161.0, rebuilt as **Cybrsoft** with its own app ID (`com.cybrsoft.browser`). It installs next to Firefox.
- Cybrsoft name, B app icon (including themed icons), and Cybrsoft logo on the home screen.
- **Private by default:**
  - telemetry and crash reporting compiled off;
  - Mozilla studies and experiments off;
  - strict tracking protection;
  - HTTPS-only mode;
  - no sponsored shortcuts, sponsored stories or sponsored suggestions.
- uBlock Origin isn't bundled yet: install it from **Menu → Add-ons**.
- For 64-bit ARM phones (practically every phone from the last several years).
