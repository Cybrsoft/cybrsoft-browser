/* Cybrsoft Browser for Android. Added by android/scripts/apply-cybrsoft.py.
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

package org.mozilla.fenix.onboarding

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import androidx.activity.compose.BackHandler
import androidx.appcompat.app.AppCompatDelegate
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import mozilla.components.browser.state.search.SearchEngine
import mozilla.components.browser.state.state.availableSearchEngines
import mozilla.components.browser.state.state.searchEngines
import mozilla.components.feature.search.ext.createSearchEngine
import mozilla.components.support.base.log.setupLogger.Logger
import org.mozilla.fenix.R
import org.mozilla.fenix.ext.components

/*
 * The Cybrsoft first-run setup, the Android counterpart of the desktop wizard
 * (branding/cybrsoft/firstrun/welcome.js): search engine, privacy level, appearance, summary.
 * Every choice is applied through Firefox's own settings, and each step reports success or
 * its real error; nothing fails silently.
 */

private val setupLogger = Logger("CybrsoftSetup")

/** A search engine offered in the setup. [url] and [suggestUrl] are used only if the build lacks it. */
private data class EngineChoice(
    val name: String,
    val note: String,
    val url: String? = null,
    val suggestUrl: String? = null,
    val iconColor: Int = 0,
)

// Same list and wording as desktop. Brave Search and Startpage aren't in Mozilla's Android
// search list, so they're added (same URLs as distribution/policies.json).
private val ENGINES =
    listOf(
        EngineChoice("DuckDuckGo", "Doesn't profile you or keep your search history."),
        EngineChoice(
            "Brave Search",
            "Independent index, privacy-focused.",
            url = "https://search.brave.com/search?q={searchTerms}",
            suggestUrl = "https://search.brave.com/api/suggest?q={searchTerms}",
            iconColor = 0xFFFB542B.toInt(),
        ),
        EngineChoice(
            "Startpage",
            "Google results without the tracking.",
            url = "https://www.startpage.com/sp/search?query={searchTerms}",
            iconColor = 0xFF6573FF.toInt(),
        ),
        EngineChoice("Google", "Largest index. Collects search data."),
        EngineChoice("Bing", "Microsoft's index. Collects search data."),
    )

private data class Choice(val id: String, val title: String, val note: String = "", val tag: String = "")

private val PRIVACY =
    listOf(
        Choice(
            CybrsoftPrivacyLevel.STRICT.name,
            "Strict",
            "Strongest protection, including every fingerprinting protection. Some sites may break.",
            "Most private",
        ),
        Choice(
            CybrsoftPrivacyLevel.BALANCED.name,
            "Balanced",
            "Blocks trackers and isolates cookies, without the settings that break sites most often.",
            "Recommended",
        ),
        Choice(
            CybrsoftPrivacyLevel.CUSTOM.name,
            "Custom",
            "Keep the current defaults and open the privacy settings so you can choose each protection.",
        ),
    )

private val THEMES = listOf(Choice("system", "Match phone"), Choice("light", "Light"), Choice("dark", "Dark"))
private val TOOLBAR = listOf(Choice("top", "Address bar on top"), Choice("bottom", "Address bar at the bottom"))

private class SetupState(initialBottomToolbar: Boolean) {
    var step by mutableIntStateOf(0)
    var engine by mutableStateOf<String?>(null)
    var privacy by mutableStateOf(CybrsoftPrivacyLevel.BALANCED.name)
    var theme by mutableStateOf("system")
    var toolbar by mutableStateOf(if (initialBottomToolbar) "bottom" else "top")
    var available by mutableStateOf<Set<String>>(emptySet())
    var searchBroken by mutableStateOf(false)
    var searchLoaded by mutableStateOf(false)
    var busy by mutableStateOf(false)
    var results by mutableStateOf<List<SummaryRow>?>(null)
}

private data class SummaryRow(val what: String, val value: String, val error: String? = null)

private const val STEP_COUNT = 4
private const val LAST_STEP = STEP_COUNT - 1

private class Palette(dark: Boolean) {
    val bg = if (dark) Color(0xFF140D0B) else Color(0xFFFBF6F2)
    val surface = if (dark) Color(0xFF1F1613) else Color(0xFFFFFFFF)
    val surface2 = if (dark) Color(0xFF2B1D18) else Color(0xFFFFF1EA)
    val border = if (dark) Color(0xFF3A2A24) else Color(0xFFEEDDD3)
    val text = if (dark) Color(0xFFE4D6CF) else Color(0xFF4A3A33)
    val strong = if (dark) Color(0xFFFFF6F1) else Color(0xFF1B1210)
    val muted = if (dark) Color(0xFFA8968D) else Color(0xFF8A766C)
    val accent = if (dark) Color(0xFFFF8A5C) else Color(0xFFD4471D)
    val errorBg = if (dark) Color(0xFF3B1512) else Color(0xFFFDECEA)
    val error = if (dark) Color(0xFFFFB4A8) else Color(0xFF9B1C1C)
    val hero = Brush.linearGradient(listOf(Color(0xFFEE5A2F), if (dark) Color(0xFF5E1E0A) else Color(0xFFB53A17)))
}

/**
 * The setup screen. [onFinished] is called once everything was applied (or the user moved on
 * after seeing what failed); its argument says whether to open the privacy settings (Custom).
 */
@Composable
fun CybrsoftSetupScreen(onFinished: (openPrivacySettings: Boolean) -> Unit) {
    val context = LocalContext.current
    val state = remember { SetupState(context.components.settings.shouldUseBottomToolbar) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(Unit) {
        val store = context.components.core.store
        val loaded = withTimeoutOrNull(SEARCH_LOAD_TIMEOUT_MS) {
            while (!store.state.search.complete) delay(POLL_MS)
            true
        } ?: false
        if (loaded) {
            val names = (store.state.search.searchEngines + store.state.search.availableSearchEngines)
                .map { it.name.lowercase() }
                .toSet()
            state.available = ENGINES.filter { it.url != null || it.name.lowercase() in names }.map { it.name }.toSet()
        } else {
            setupLogger.error("Search engines didn't load")
            state.searchBroken = true
        }
        state.searchLoaded = true
    }

    BackHandler(enabled = state.step > 0 && state.results == null && !state.busy) {
        state.step -= 1
    }

    val dark =
        when (state.theme) {
            "light" -> false
            "dark" -> true
            else -> isSystemInDarkTheme()
        }
    val p = Palette(dark)

    val canNext = !state.busy && (state.step != 0 || state.engine != null || state.searchBroken)

    fun next() {
        if (state.busy) return
        val results = state.results
        if (results != null) {
            finish(context, state, onFinished)
            return
        }
        if (!canNext) return
        if (state.step < LAST_STEP) {
            state.step += 1
            return
        }
        state.busy = true
        scope.launch {
            val applied = applyAll(context, state)
            state.busy = false
            if (applied.all { it.error == null }) {
                finish(context, state, onFinished)
            } else {
                state.results = applied
            }
        }
    }

    Column(
        modifier = Modifier.fillMaxSize().background(p.bg).systemBarsPadding(),
    ) {
        Header(p)
        StepDots(p, state.step)
        Column(
            modifier =
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 8.dp),
        ) {
            val results = state.results
            if (results != null) {
                Banner(p, "Some settings could not be applied. Details below.")
            } else if (state.searchBroken && state.step == 0) {
                Banner(p, "The search engines didn't load, so none can be chosen here. You can pick one later in Settings, Search.")
            }
            when (state.step) {
                0 -> StepSearch(p, state)
                1 -> StepPrivacy(p, state)
                2 -> StepLook(p, state)
                else -> StepDone(p, state)
            }
        }
        Footer(
            p = p,
            showBack = state.step > 0 && state.results == null,
            nextLabel =
                when {
                    state.busy -> "Applying…"
                    state.results != null -> "Continue to browser"
                    state.step == LAST_STEP -> "Start browsing"
                    else -> "Continue"
                },
            nextEnabled = canNext || state.results != null,
            onBack = { if (!state.busy) state.step -= 1 },
            onNext = { next() },
        )
        Text(
            text = "You can change all of this later in Settings. Nothing here is sent anywhere.",
            color = p.muted,
            fontSize = 12.sp,
            modifier = Modifier.fillMaxWidth().padding(start = 20.dp, end = 20.dp, bottom = 12.dp),
        )
    }
}

private const val SEARCH_LOAD_TIMEOUT_MS = 10_000L
private const val ADDON_WAIT_MS = 20_000L
private const val POLL_MS = 100L

private fun finish(context: Context, state: SetupState, onFinished: (Boolean) -> Unit) {
    onFinished(state.privacy == CybrsoftPrivacyLevel.CUSTOM.name)
    // Switching day/night recreates the activity, so it's done last, and only if it changes.
    val mode =
        when (state.theme) {
            "light" -> AppCompatDelegate.MODE_NIGHT_NO
            "dark" -> AppCompatDelegate.MODE_NIGHT_YES
            else -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM
        }
    if (AppCompatDelegate.getDefaultNightMode() != mode) {
        try {
            AppCompatDelegate.setDefaultNightMode(mode)
        } catch (e: IllegalStateException) {
            setupLogger.error("Cybrsoft setup: could not switch theme now", e)
        }
    }
    context.components.settings.onboardingCurrentPageIndex = 0
}

/* ---------- applying ---------- */

private suspend fun applyAll(context: Context, state: SetupState): List<SummaryRow> {
    val rows = mutableListOf<SummaryRow>()
    suspend fun step(what: String, value: String, block: suspend () -> Unit) {
        try {
            block()
            rows.add(SummaryRow(what, value))
        } catch (e: Exception) {
            setupLogger.error("Cybrsoft setup: $what failed", e)
            rows.add(SummaryRow(what, value, e.message ?: e.javaClass.simpleName))
        }
    }
    step("Search engine", state.engine ?: "—") { applySearch(context, state) }
    step("Privacy", label(PRIVACY, state.privacy)) {
        CybrsoftPrivacy.choose(context, CybrsoftPrivacyLevel.valueOf(state.privacy))
    }
    step("Theme", label(THEMES, state.theme)) { applyTheme(context, state.theme) }
    step("Address bar", label(TOOLBAR, state.toolbar)) { applyToolbar(context, state.toolbar == "bottom") }
    step("Ad and tracker blocker", "uBlock Origin") { awaitBlocker() }
    return rows
}

private fun label(list: List<Choice>, id: String) = list.firstOrNull { it.id == id }?.title ?: "—"

private suspend fun applySearch(context: Context, state: SetupState) {
    check(!state.searchBroken) { "search engines unavailable" }
    val choice = ENGINES.first { it.name == state.engine }
    val components = context.components
    val store = components.core.store
    val useCases = components.useCases.searchUseCases
    fun find(): SearchEngine? = store.state.search.searchEngines.firstOrNull { it.name.equals(choice.name, ignoreCase = true) }

    if (find() == null) {
        val hidden = store.state.search.availableSearchEngines.firstOrNull { it.name.equals(choice.name, ignoreCase = true) }
        val url = choice.url
        when {
            hidden != null -> useCases.addSearchEngine(hidden)
            url != null ->
                useCases.addSearchEngine(
                    createSearchEngine(
                        name = choice.name,
                        url = url,
                        icon = letterIcon(choice.name.first(), choice.iconColor),
                        suggestUrl = choice.suggestUrl,
                        isGeneral = true,
                    ),
                )
            else -> error("not available in this build")
        }
        withTimeoutOrNull(SEARCH_LOAD_TIMEOUT_MS) {
            while (find() == null) delay(POLL_MS)
        }
    }
    val engine = find() ?: error("could not be added")
    useCases.selectSearchEngine(engine)
    useCases.selectPrivateSearchEngine(engine)
}

private fun applyTheme(context: Context, theme: String) {
    with(context.components.settings) {
        shouldFollowDeviceTheme = theme == "system"
        shouldUseLightTheme = theme == "light"
        shouldUseDarkTheme = theme == "dark"
    }
}

private fun applyToolbar(context: Context, bottom: Boolean) {
    val settings = context.components.settings
    settings.shouldUseBottomToolbar = bottom
    settings.preferences.edit()
        .putBoolean(context.getString(R.string.pref_key_toolbar_top), !bottom)
        .apply()
}

private suspend fun awaitBlocker() {
    val status =
        withTimeoutOrNull(ADDON_WAIT_MS) {
            var s = CybrsoftBundledAddons.status.value
            while (s is CybrsoftBundledAddons.Status.Pending) {
                delay(POLL_MS)
                s = CybrsoftBundledAddons.status.value
            }
            s
        }
    when (status) {
        is CybrsoftBundledAddons.Status.Failed -> error(status.error)
        null -> error("still installing; check Menu, Extensions in a minute")
        else -> Unit
    }
}

private const val ICON_SIZE = 96

/** A plain letter icon, so adding an engine needs no network request. */
private fun letterIcon(letter: Char, color: Int): Bitmap {
    val bitmap = Bitmap.createBitmap(ICON_SIZE, ICON_SIZE, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    paint.color = color
    val half = ICON_SIZE / 2f
    canvas.drawCircle(half, half, half, paint)
    paint.color = android.graphics.Color.WHITE
    paint.textSize = ICON_SIZE * 0.55f
    paint.typeface = Typeface.DEFAULT_BOLD
    paint.textAlign = Paint.Align.CENTER
    val y = half - (paint.descent() + paint.ascent()) / 2f
    canvas.drawText(letter.toString(), half, y, paint)
    return bitmap
}

/* ---------- UI ---------- */

@Composable
private fun Header(p: Palette) {
    Row(
        modifier =
            Modifier
                .fillMaxWidth()
                .padding(16.dp)
                .background(p.hero, RoundedCornerShape(16.dp))
                .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier.size(56.dp).background(Color(0xFFEE5A2F), RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Image(
                painter = painterResource(R.drawable.ic_launcher_foreground),
                contentDescription = null,
                modifier = Modifier.size(56.dp),
            )
        }
        Spacer(Modifier.width(14.dp))
        Column {
            Text(
                text = "Welcome to Cybrsoft Browser",
                color = Color.White,
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.semantics { heading() },
            )
            Text(text = "No account. No telemetry. Let's set it up your way.", color = Color(0xFFFFE9DF), fontSize = 14.sp)
        }
    }
}

@Composable
private fun StepDots(p: Palette, step: Int) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 4.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        for (i in 0 until STEP_COUNT) {
            Box(
                modifier =
                    Modifier
                        .weight(1f)
                        .height(4.dp)
                        .background(if (i <= step) p.accent else p.border, RoundedCornerShape(2.dp)),
            )
        }
    }
}

@Composable
private fun Banner(p: Palette, text: String) {
    Text(
        text = text,
        color = p.error,
        fontSize = 14.sp,
        modifier =
            Modifier
                .fillMaxWidth()
                .padding(vertical = 8.dp)
                .background(p.errorBg, RoundedCornerShape(10.dp))
                .padding(12.dp),
    )
}

@Composable
private fun Title(p: Palette, title: String, lead: String) {
    Text(
        text = title,
        color = p.strong,
        fontSize = 20.sp,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.padding(top = 12.dp).semantics { heading() },
    )
    Text(text = lead, color = p.text, fontSize = 14.sp, modifier = Modifier.padding(top = 4.dp, bottom = 12.dp))
}

@Composable
private fun Label(p: Palette, text: String) {
    Text(
        text = text,
        color = p.muted,
        fontSize = 12.sp,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.padding(top = 12.dp, bottom = 6.dp),
    )
}

@Composable
private fun Option(
    p: Palette,
    title: String,
    note: String,
    tag: String,
    selected: Boolean,
    enabled: Boolean = true,
    onClick: () -> Unit,
) {
    val shape = RoundedCornerShape(12.dp)
    Row(
        modifier =
            Modifier
                .fillMaxWidth()
                .padding(vertical = 4.dp)
                .background(if (selected) p.surface2 else p.surface, shape)
                .border(if (selected) 2.dp else 1.dp, if (selected) p.accent else p.border, shape)
                .clickable(enabled = enabled, role = Role.RadioButton, onClick = onClick)
                .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier =
                Modifier
                    .size(18.dp)
                    .border(2.dp, if (selected) p.accent else p.muted, CircleShape)
                    .padding(4.dp)
                    .background(if (selected) p.accent else Color.Transparent, CircleShape),
        )
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(text = title, color = if (enabled) p.strong else p.muted, fontSize = 16.sp, fontWeight = FontWeight.Bold)
            if (note.isNotEmpty()) Text(text = note, color = p.text, fontSize = 13.sp)
        }
        if (tag.isNotEmpty()) {
            Spacer(Modifier.width(8.dp))
            Text(
                text = tag,
                color = p.accent,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.border(1.dp, p.accent, RoundedCornerShape(50)).padding(horizontal = 8.dp, vertical = 2.dp),
            )
        }
    }
}

@Composable
private fun StepSearch(p: Palette, state: SetupState) {
    Title(p, "Choose your search engine", "Cybrsoft doesn't pick one for you. You can add others later in Settings, Search.")
    for (e in ENGINES) {
        val available = state.searchLoaded && !state.searchBroken && e.name in state.available
        Option(
            p = p,
            title = e.name,
            note =
                when {
                    !state.searchLoaded -> "Loading…"
                    available -> e.note
                    else -> "Not available in this build."
                },
            tag = "",
            selected = state.engine == e.name,
            enabled = available,
        ) { state.engine = e.name }
    }
}

@Composable
private fun StepPrivacy(p: Palette, state: SetupState) {
    Title(p, "How strict should privacy protection be?", "Every level blocks telemetry, trackers and third-party cookies. You can fine-tune it later.")
    for (c in PRIVACY) {
        Option(p, c.title, c.note, c.tag, state.privacy == c.id) { state.privacy = c.id }
    }
}

@Composable
private fun StepLook(p: Palette, state: SetupState) {
    Title(p, "Appearance", "Pick a theme and where the address bar goes.")
    Label(p, "THEME")
    for (c in THEMES) Option(p, c.title, "", "", state.theme == c.id) { state.theme = c.id }
    Label(p, "ADDRESS BAR")
    for (c in TOOLBAR) Option(p, c.title, "", "", state.toolbar == c.id) { state.toolbar = c.id }
}

@Composable
private fun StepDone(p: Palette, state: SetupState) {
    val rows =
        state.results ?: listOf(
            SummaryRow("Search engine", state.engine ?: "—"),
            SummaryRow("Privacy", label(PRIVACY, state.privacy)),
            SummaryRow("Theme", label(THEMES, state.theme)),
            SummaryRow("Address bar", label(TOOLBAR, state.toolbar)),
            SummaryRow("Ad and tracker blocker", "uBlock Origin"),
        )
    if (state.results != null) {
        Title(p, "Some settings could not be applied", "Everything else was applied. You can set the failed items yourself in Settings.")
    } else {
        Title(p, "Ready to go", "Here's what will be set. Change any of it later in Settings.")
    }
    for (r in rows) {
        val err = r.error
        Row(
            modifier =
                Modifier
                    .fillMaxWidth()
                    .padding(vertical = 3.dp)
                    .background(if (err != null) p.errorBg else p.surface, RoundedCornerShape(10.dp))
                    .padding(12.dp),
        ) {
            Text(text = r.what, color = p.text, fontSize = 14.sp, modifier = Modifier.weight(1f))
            Text(
                text = if (err != null) "Failed: $err" else r.value,
                color = if (err != null) p.error else p.strong,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
        }
    }
}

@Composable
private fun Footer(
    p: Palette,
    showBack: Boolean,
    nextLabel: String,
    nextEnabled: Boolean,
    onBack: () -> Unit,
    onNext: () -> Unit,
) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (showBack) {
            Text(
                text = "Back",
                color = p.text,
                fontSize = 16.sp,
                modifier =
                    Modifier
                        .border(1.dp, p.border, RoundedCornerShape(10.dp))
                        .clickable(role = Role.Button, onClick = onBack)
                        .padding(horizontal = 18.dp, vertical = 12.dp),
            )
        }
        Spacer(Modifier.weight(1f))
        Text(
            text = nextLabel,
            color = Color.White,
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold,
            modifier =
                Modifier
                    .background(if (nextEnabled) p.accent else p.muted, RoundedCornerShape(10.dp))
                    .clickable(enabled = nextEnabled, role = Role.Button, onClick = onNext)
                    .padding(horizontal = 22.dp, vertical = 12.dp),
        )
    }
}
