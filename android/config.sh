# Cybrsoft Browser for Android — build configuration (sourced by scripts).
# Android follows Mozilla's regular Firefox for Android releases (there is no
# Android ESR). Bump FENIX_TAG to the newest FIREFOX-ANDROID_*_RELEASE tag for
# security updates, and CB_ANDROID_VERSION + CHANGELOG.md for every change.
CB_ANDROID_VERSION="0.2.0"
FENIX_TAG="FIREFOX-ANDROID_161_0_RELEASE"
FIREFOX_GIT="https://github.com/mozilla-firefox/firefox"
CB_ANDROID_APP_ID="com.cybrsoft.browser"
# Bundled ad/tracker blocker: version and hash come from config/extensions.lock.
CB_UBLOCK_ID="uBlock0@raymondhill.net"
