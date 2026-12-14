/* Cybrsoft Browser for Android. Added by android/scripts/apply-cybrsoft.py.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

package org.mozilla.fenix.onboarding

import android.content.Context
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import mozilla.components.support.base.log.logger.Logger
import mozilla.components.support.webextensions.WebExtensionSupport
import org.mozilla.fenix.ext.components

/**
 * Installs the add-ons Cybrsoft ships (uBlock Origin) once per install, like desktop's
 * distribution add-ons: the AMO-signed file from the app's assets, pinned and hash-checked
 * at build time (config/extensions.lock). It then updates from addons.mozilla.org like any
 * add-on. If the user removes it later, it stays removed: we only ever try once successfully.
 */
object CybrsoftBundledAddons {
    const val UBLOCK_ID = "uBlock0@raymondhill.net"
    private const val UBLOCK_URL = "resource://android/assets/extensions/$UBLOCK_ID.xpi"
    private const val KEY_DONE = "ublock_install_done"
    private const val KEY_ERROR = "ublock_install_error"

    private val logger = Logger("CybrsoftBundledAddons")

    /** What happened to the bundled uBlock Origin, for the setup summary. */
    sealed class Status {
        /** Not finished yet. */
        data object Pending : Status()

        /** Installed (now or earlier). */
        data object Installed : Status()

        /** Installing failed, with the engine's error. */
        data class Failed(val error: String) : Status()
    }

    private val _status = MutableStateFlow<Status>(Status.Pending)
    val status: StateFlow<Status> = _status

    @Volatile private var inProgress = false

    /**
     * Call once the engine has loaded installed extensions (FenixApplication, onExtensionsLoaded).
     * Does nothing if it already succeeded on this install.
     */
    fun installOnce(context: Context) {
        val prefs = context.getSharedPreferences(CybrsoftPrivacy.PREFS, Context.MODE_PRIVATE)
        if (prefs.getBoolean(KEY_DONE, false)) {
            _status.value = Status.Installed
            return
        }
        if (WebExtensionSupport.installedExtensions.containsKey(UBLOCK_ID)) {
            // The user had already installed it themselves.
            prefs.edit { putBoolean(KEY_DONE, true) }
            _status.value = Status.Installed
            return
        }
        if (inProgress) return
        inProgress = true
        _status.value = Status.Pending
        // Accept its permission prompt (and allow it in private tabs) for this install only, and
        // skip the "was added" dialog: it's part of the browser, as on desktop.
        WebExtensionSupport.silentInstallIds.add(UBLOCK_ID)
        context.components.addonManager.installAddon(
            url = UBLOCK_URL,
            onSuccess = {
                prefs.edit {
                    putBoolean(KEY_DONE, true)
                    remove(KEY_ERROR)
                }
                inProgress = false
                _status.value = Status.Installed
                logger.info("uBlock Origin installed")
            },
            onError = { e ->
                WebExtensionSupport.silentInstallIds.remove(UBLOCK_ID)
                val message = e.message ?: e.javaClass.simpleName
                prefs.edit { putString(KEY_ERROR, message) }
                inProgress = false
                _status.value = Status.Failed(message)
                logger.error("uBlock Origin install failed", e)
            },
        )
    }
}
