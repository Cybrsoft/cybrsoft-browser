/* Cybrsoft Browser for Android. Added by android/scripts/apply-cybrsoft.py.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

package org.mozilla.fenix.onboarding

import android.content.Context
import androidx.core.content.edit
import mozilla.components.concept.engine.Settings
import org.mozilla.fenix.R
import org.mozilla.fenix.ext.components
import org.mozilla.fenix.settings.doh.DefaultDohSettingsProvider
import org.mozilla.fenix.settings.doh.ProtectionLevel

/** The privacy levels of the Cybrsoft setup, matching desktop (prefs/profiles, docs/PRIVACY_PROFILES.md). */
enum class CybrsoftPrivacyLevel { STRICT, BALANCED, CUSTOM }

/**
 * Applies a Cybrsoft privacy level through Firefox's own settings, so the Settings screens
 * show the same thing. The fingerprinting part has no Settings screen, so the level is
 * stored and re-applied each time the engine starts (Core.kt calls [applyTo]).
 */
object CybrsoftPrivacy {
    /** Cybrsoft's own preferences file. */
    const val PREFS = "cybrsoft"
    private const val KEY_LEVEL = "privacy_level"

    /** Every fingerprinting protection target: the strongest set Gecko offers. */
    private const val ALL_FINGERPRINTING_TARGETS = "+AllTargets"

    fun savedLevel(context: Context): CybrsoftPrivacyLevel? {
        val name = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_LEVEL, null)
        return CybrsoftPrivacyLevel.entries.firstOrNull { it.name == name }
    }

    /** Engine settings for the stored level. Called when the engine is created and after [choose]. */
    fun applyTo(context: Context, settings: Settings) {
        when (savedLevel(context)) {
            CybrsoftPrivacyLevel.STRICT -> {
                settings.fingerprintingProtection = true
                settings.fingerprintingProtectionPrivateBrowsing = true
                settings.fingerprintingProtectionOverrides = ALL_FINGERPRINTING_TARGETS
            }
            CybrsoftPrivacyLevel.BALANCED -> {
                settings.fingerprintingProtection = true
                settings.fingerprintingProtectionPrivateBrowsing = true
            }
            CybrsoftPrivacyLevel.CUSTOM, null -> Unit
        }
    }

    /**
     * Applies [level] now. Strict and Balanced both use strict tracking protection, HTTPS-only,
     * DNS over HTTPS (increased), Global Privacy Control and fingerprinting protection; Strict
     * turns on every fingerprinting protection. Custom keeps the current settings.
     * Throws if a step fails, so the setup can say which one.
     */
    fun choose(context: Context, level: CybrsoftPrivacyLevel) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit { putString(KEY_LEVEL, level.name) }
        if (level == CybrsoftPrivacyLevel.CUSTOM) return

        val components = context.components
        val settings = components.settings
        val engine = components.core.engine

        settings.preferences.edit {
            putBoolean(context.getString(R.string.pref_key_tracking_protection_strict_default), true)
            putBoolean(context.getString(R.string.pref_key_tracking_protection_standard_option), false)
            putBoolean(context.getString(R.string.pref_key_tracking_protection_custom_option), false)
        }
        settings.shouldUseTrackingProtection = true
        settings.shouldUseHttpsOnly = true
        settings.shouldUseHttpsOnlyInAllTabs = true
        settings.shouldUseHttpsOnlyInPrivateTabsOnly = false
        settings.shouldEnableGlobalPrivacyControl = true

        engine.settings.trackingProtectionPolicy =
            components.core.trackingProtectionPolicyFactory.createTrackingProtectionPolicy()
        engine.settings.httpsOnlyMode = settings.getHttpsOnlyMode()
        engine.settings.globalPrivacyControlEnabled = true

        val doh = DefaultDohSettingsProvider(engine, settings)
        doh.setProtectionLevel(ProtectionLevel.Increased, doh.getDefaultProviders().first())

        applyTo(context, engine.settings)
    }
}
