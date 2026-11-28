# distribution/policies.json

Firefox **enterprise policies** shipped next to `cybrsoft.exe`
(`<install dir>/distribution/policies.json`, copied in by
`build/scripts/package.sh` before `mach package`). Policies are Firefox's
supported way to *remove* features: unlike prefs, they hide the UI instead of
leaving "not available" stubs, and users can't re-enable them.

| Policy | Why |
|---|---|
| `GenerativeAI` (all off, locked) | No AI chatbot sidebar, Smart Window, AI link previews or AI tab grouping |
| `PasswordManagerEnabled: false`, `OfferToSaveLogins: false` | Spec: no built-in password manager (use an extension like Bitwarden/KeePassXC). The leftover UI is hidden by `patches/0002-remove-password-manager-ui.patch` |
| `DisableFirefoxAccounts` | Spec: no accounts, no cloud sync — removes the Firefox Account UI |
| `DisableAppUpdate` | No Cybrsoft update server exists yet (blocker B4). Without this, Firefox's updater would contact Mozilla's update server, which has nothing for Cybrsoft. Remove once our own signed-update server is live (then point `AppUpdateURL` at it) |
| `DisableTelemetry`, `DisableFirefoxStudies`, `DisablePocket`, `DisableFeedbackCommands` | No telemetry / studies / Pocket / "send feedback to Mozilla" |
| `SearchEngines.Default: DuckDuckGo` | **Interim** privacy-respecting default until the Cybrsoft first-run search picker is wired in (spec: the user chooses) |
| `FirefoxHome`, `FirefoxSuggest` | No sponsored shortcuts/stories/suggestions |
| `UserMessaging` | No Mozilla onboarding, "More from Mozilla", recommendation pop-ups or Firefox Labs |

Side effect: because policies are active, Settings shows *"Your browser is
being managed by your organization"* and `about:policies` lists them. That is
expected — it's the same mechanism LibreWolf and other privacy forks use.

All keys were checked against Firefox 153.7.0esr's
`browser/components/enterprisepolicies/schemas/policies-schema.json`.
