#!/usr/bin/env python3
"""Turn a Firefox for Android source tree into Cybrsoft Browser for Android.

Usage: apply-cybrsoft.py <firefox source dir>

1. Copies android/overlay/** over the tree: name, icons, logo (see
   tools/android/build-assets.py) and the Cybrsoft setup / uBlock Origin code
   (overlay/.../org/mozilla/fenix/onboarding/Cybrsoft*.kt).
2. Applies exact text edits below. Every edit must match exactly the number of
   times stated, or the script fails, naming the file and edit. So a Mozilla
   change can't silently undo a Cybrsoft setting.
"""
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ANDROID = os.path.dirname(HERE)
FENIX_APP = "mobile/android/fenix/app"
FENIX_SRC = f"{FENIX_APP}/src/main/java/org/mozilla/fenix"
SETTINGS = f"{FENIX_SRC}/utils/Settings.kt"
HOME_ACTIVITY = f"{FENIX_SRC}/HomeActivity.kt"
FENIX_APPLICATION = f"{FENIX_SRC}/FenixApplication.kt"
CORE = f"{FENIX_SRC}/components/Core.kt"
ONBOARDING_FRAGMENT = f"{FENIX_SRC}/onboarding/OnboardingFragment.kt"
WEBEXT_SUPPORT = ("mobile/android/android-components/components/support/webextensions/src/main/java/"
                  "mozilla/components/support/webextensions/WebExtensionSupport.kt")

# (file, description, old, new, expected count)
EDITS = [
    # --- identity: our own app ID, so it installs next to Firefox ---
    (f"{FENIX_APP}/build.gradle", "application ID base",
     'applicationId "org.mozilla"\n',
     'applicationId "com.cybrsoft"\n', 1),
    (f"{FENIX_APP}/build.gradle", "release ID suffix + deep-link scheme",
     '            applicationIdSuffix ".firefox"\n            def deepLinkSchemeValue = "fenix"\n',
     '            applicationIdSuffix ".browser"\n            def deepLinkSchemeValue = "cybrsoft"\n', 1),
    (f"{FENIX_APP}/build.gradle", "shared user ID (Firefox's would block installing next to it)",
     '"sharedUserId": "org.mozilla.firefox.sharedID",',
     '"sharedUserId": "com.cybrsoft.browser.sharedID",', 2),
    # --- no telemetry, no crash reporting (compiled off) ---
    (f"{FENIX_APP}/build.gradle", "telemetry + crash reporting off",
     "    buildConfigField 'boolean', 'CRASH_REPORTING', 'true'\n    buildConfigField 'boolean', 'TELEMETRY', 'true'\n",
     "    buildConfigField 'boolean', 'CRASH_REPORTING', 'false'\n    buildConfigField 'boolean', 'TELEMETRY', 'false'\n", 1),
    # --- privacy defaults (user can still change them in Settings) ---
    (SETTINGS, "telemetry setting default off (also turns off studies + daily usage ping)",
     "            appContext.getPreferenceKey(R.string.pref_key_telemetry),\n            default = true,\n",
     "            appContext.getPreferenceKey(R.string.pref_key_telemetry),\n            default = false,\n", 1),
    (SETTINGS, "HTTPS-only on",
     "            appContext.getPreferenceKey(R.string.pref_key_https_only),\n            default = false,\n",
     "            appContext.getPreferenceKey(R.string.pref_key_https_only),\n            default = true,\n", 1),
    (SETTINGS, "standard tracking protection not default",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_standard_option),\n            true,\n",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_standard_option),\n            false,\n", 1),
    (SETTINGS, "strict tracking protection default",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_strict_default),\n            false,\n        )\n\n    val useCustomTrackingProtection",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_strict_default),\n            true,\n        )\n\n    val useCustomTrackingProtection", 1),
    (SETTINGS, "no sponsored shortcuts",
     "            key = appContext.getPreferenceKey(R.string.pref_key_enable_contile),\n            default = true,\n",
     "            key = appContext.getPreferenceKey(R.string.pref_key_enable_contile),\n            default = false,\n", 1),
    (SETTINGS, "no sponsored stories",
     "            defaultValue = { homescreenSections[HomeScreenSection.POCKET_SPONSORED_STORIES] == true },\n",
     "            defaultValue = { false },\n", 1),
    (SETTINGS, "no sponsored suggestions",
     "            key = appContext.getPreferenceKey(R.string.pref_key_show_sponsored_suggestions),\n            defaultValue = { enableFxSuggest },\n",
     "            key = appContext.getPreferenceKey(R.string.pref_key_show_sponsored_suggestions),\n            defaultValue = { false },\n", 1),
    # --- Firefox's follow-up prompts off (Terms of Use sheet, cards spread over later days) ---
    (SETTINGS, "no Terms of Use prompt",
     "            key = appContext.getPreferenceKey(R.string.pref_key_terms_prompt_enabled),\n            default = { FxNimbus.features.termsOfUsePrompt.value().enabled },\n",
     "            key = appContext.getPreferenceKey(R.string.pref_key_terms_prompt_enabled),\n            default = { false },\n", 1),
    (SETTINGS, "no continuous onboarding",
     "            key = appContext.getPreferenceKey(R.string.pref_key_continuous_onboarding_enabled),\n            default = { FxNimbus.features.continuousOnboarding.value().enabled },\n",
     "            key = appContext.getPreferenceKey(R.string.pref_key_continuous_onboarding_enabled),\n            default = { false },\n", 1),
    (HOME_ACTIVITY, "no marketing notification channel or message notifications",
     "            // Register the [MARKETING_CHANNEL_ID] channel so that it appears in the Android Settings App.\n"
     "            ensureMarketingChannelExists(applicationContext)\n"
     "            if (NotificationManagerCompat.from(applicationContext).areNotificationsEnabled()) {\n"
     "                MessageNotificationWorker.setMessageNotificationWorker(applicationContext)\n"
     "            } else {\n"
     "                MessageNotificationWorker.cancelMessageNotificationWorker(applicationContext)\n"
     "            }\n",
     "            // Cybrsoft: no marketing notification channel and no message notifications.\n"
     "            MessageNotificationWorker.cancelMessageNotificationWorker(applicationContext)\n", 1),
    # --- Cybrsoft setup instead of Firefox's first-run cards (onboarding/CybrsoftSetup.kt) ---
    (ONBOARDING_FRAGMENT, "setup shows even when Firefox has no cards to show",
     "        if (pagesToDisplay.isEmpty()) {\n"
     "            // do not continue if there's no onboarding pages to display\n"
     "            onFinish(null)\n"
     "        }\n",
     "        // Cybrsoft: the Cybrsoft setup always shows; Firefox's cards aren't used.\n", 1),
    (ONBOARDING_FRAGMENT, "Cybrsoft setup screen replaces Firefox's cards",
     "    private fun ScreenContent() {\n        OnboardingScreen(\n",
     "    private fun ScreenContent() {\n"
     "        CybrsoftSetupScreen(onFinished = { openPrivacySettings -> onCybrsoftSetupFinished(openPrivacySettings) })\n"
     "    }\n"
     "\n"
     "    private fun onCybrsoftSetupFinished(openPrivacySettings: Boolean) {\n"
     "        onFinish(null)\n"
     "        if (openPrivacySettings) {\n"
     "            try {\n"
     "                findNavController().navigate(R.id.action_global_trackingProtectionFragment)\n"
     "            } catch (e: IllegalArgumentException) {\n"
     "                logger.error(\"Cybrsoft setup: could not open privacy settings\", e)\n"
     "            }\n"
     "        }\n"
     "    }\n"
     "\n"
     "    // Firefox's own first-run cards: kept so the rest of this file compiles, never shown.\n"
     "    @Composable\n"
     "    @Suppress(\"LongMethod\", \"UnusedPrivateMember\")\n"
     "    private fun FirefoxScreenContent() {\n        OnboardingScreen(\n", 1),
    (CORE, "Cybrsoft privacy level re-applied when the engine starts",
     "            FxNimbus.features.baselineFpp.value(),\n        )\n\n",
     "            FxNimbus.features.baselineFpp.value(),\n        )\n"
     "        org.mozilla.fenix.onboarding.CybrsoftPrivacy.applyTo(context, defaultSettings)\n\n", 1),
    # --- bundled uBlock Origin (onboarding/CybrsoftBundledAddons.kt, assets/extensions) ---
    (FENIX_APPLICATION, "install bundled uBlock Origin once extensions are loaded",
     "                    subscribeForNewAddonsIfNeeded(components.supportedAddonsChecker, extensions)\n                },\n",
     "                    subscribeForNewAddonsIfNeeded(components.supportedAddonsChecker, extensions)\n"
     "                    org.mozilla.fenix.onboarding.CybrsoftBundledAddons.installOnce(this@FenixApplication)\n"
     "                },\n", 1),
    (WEBEXT_SUPPORT, "list of add-ons the app installs itself",
     "    val installedExtensions = ConcurrentHashMap<String, WebExtension>()\n",
     "    val installedExtensions: ConcurrentHashMap<String, WebExtension> = ConcurrentHashMap()\n\n"
     "    /**\n"
     "     * Cybrsoft: IDs of add-ons the app installs itself (the bundled uBlock Origin). Their install\n"
     "     * permission prompt is accepted, private tabs included, and no \"added\" dialog is shown.\n"
     "     */\n"
     "    val silentInstallIds: MutableSet<String> = ConcurrentHashMap.newKeySet()\n", 1),
    (WEBEXT_SUPPORT, "accept the permission prompt of the app's own installs",
     "                    onConfirm: (PermissionPromptResponse) -> Unit,\n                ) {\n                    store.dispatch(\n",
     "                    onConfirm: (PermissionPromptResponse) -> Unit,\n                ) {\n"
     "                    if (silentInstallIds.contains(extension.id)) {\n"
     "                        onConfirm(PermissionPromptResponse(isPermissionsGranted = true, isPrivateModeGranted = true))\n"
     "                        return\n"
     "                    }\n"
     "                    store.dispatch(\n", 1),
    (WEBEXT_SUPPORT, "no \"added\" dialog for the app's own installs",
     "                    val shouldDispatchAction = !installedExtensions.containsKey(extension.id) && !extension.isBuiltIn()\n",
     "                    val isSilent = silentInstallIds.remove(extension.id)\n"
     "                    val shouldDispatchAction =\n"
     "                        !isSilent && !installedExtensions.containsKey(extension.id) && !extension.isBuiltIn()\n", 1),
]


def copy_overlay(src_root):
    overlay = os.path.join(ANDROID, "overlay")
    n = 0
    for dirpath, _, files in os.walk(overlay):
        for name in files:
            rel = os.path.relpath(os.path.join(dirpath, name), overlay)
            dest = os.path.join(src_root, rel)
            if not os.path.isdir(os.path.dirname(dest)):
                sys.exit(f"overlay target folder missing in Firefox source (moved upstream?): {os.path.dirname(rel)}")
            shutil.copyfile(os.path.join(dirpath, name), dest)
            n += 1
    return n


def apply_edits(src_root, edits=EDITS):
    problems = []
    for rel, what, old, new, count in edits:
        path = os.path.join(src_root, rel)
        if not os.path.isfile(path):
            problems.append(f"{rel}: file missing ({what})")
            continue
        with open(path, encoding="utf-8") as f:
            text = f.read()
        found = text.count(old)
        if found != count:
            problems.append(f"{rel}: expected {count} match(es) for '{what}', found {found}")
            continue
        with open(path, "w", encoding="utf-8") as f:
            f.write(text.replace(old, new))
    return problems


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: apply-cybrsoft.py <firefox source dir>")
    src = sys.argv[1]
    problems = apply_edits(src)
    if problems:
        sys.exit("Cybrsoft Android edits failed:\n  " + "\n  ".join(problems))
    n = copy_overlay(src)
    print(f"Cybrsoft Android: {len(EDITS)} edits applied, {n} overlay files copied")


if __name__ == "__main__":
    main()
