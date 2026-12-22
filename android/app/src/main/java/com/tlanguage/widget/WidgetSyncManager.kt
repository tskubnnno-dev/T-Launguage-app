package com.tlanguage.widget

import android.content.Context
import androidx.glance.appwidget.updateAll
import org.json.JSONObject

data class WidgetSyncPayload(
    val selectedAvatar: String,
    val activePhraseId: String,
    val englishText: String,
    val mongolianText: String,
    val widgetGestureId: String,
    val verificationStatus: String,
    val deepLinkUrl: String
)

/**
 * Persists avatar selection and bilingual phrase data in SharedPreferences
 * and triggers an immediate Jetpack Glance widget update.
 */
object WidgetSyncManager {
    private const val PREFS_NAME = "tlanguage_widget_prefs"
    private const val KEY_PAYLOAD = "widget_payload_json"

    suspend fun saveAndSync(context: Context, payload: WidgetSyncPayload) {
        val json = JSONObject().apply {
            put("selectedAvatar", payload.selectedAvatar)
            put("activePhraseId", payload.activePhraseId)
            put("englishText", payload.englishText)
            put("mongolianText", payload.mongolianText)
            put("widgetGestureId", payload.widgetGestureId)
            put("verificationStatus", payload.verificationStatus)
            put("deepLinkUrl", payload.deepLinkUrl)
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_PAYLOAD, json.toString())
            .apply()

        TLanguageGlanceWidget().updateAll(context)
    }

    fun load(context: Context): WidgetSyncPayload {
        val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_PAYLOAD, null)

        if (raw.isNullOrBlank()) {
            return WidgetSyncPayload(
                selectedAvatar = "male",
                activePhraseId = "hello_how_are_you",
                englishText = "Hello! How are you?",
                mongolianText = "Сайн байна уу? Та сайн байна уу?",
                widgetGestureId = "greeting_wave",
                verificationStatus = "demo_unverified",
                deepLinkUrl = "tlanguage://avatar?phrase=hello_how_are_you"
            )
        }

        val json = JSONObject(raw)
        return WidgetSyncPayload(
            selectedAvatar = json.optString("selectedAvatar", "male"),
            activePhraseId = json.optString("activePhraseId", "hello_how_are_you"),
            englishText = json.optString("englishText", "Hello! How are you?"),
            mongolianText = json.optString("mongolianText", "Сайн байна уу? Та сайн байна уу?"),
            widgetGestureId = json.optString("widgetGestureId", "greeting_wave"),
            verificationStatus = json.optString("verificationStatus", "demo_unverified"),
            deepLinkUrl = json.optString("deepLinkUrl", "tlanguage://avatar?phrase=hello_how_are_you")
        )
    }
}
