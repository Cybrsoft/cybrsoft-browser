# Cybrsoft Browser — notes for Claude

## Working preferences
- Give every change that goes into a build a new Cybrsoft version: bump `CB_VERSION` in `config/cybrsoft.conf` (minor for features, patch for fixes) and add a matching `## <version>` section to `CHANGELOG.md`; releases are named from it.
- For the Android app, the same rule with its own number: bump `CB_ANDROID_VERSION` in `android/config.sh` and add a `## <version>` section to `android/CHANGELOG.md`.
