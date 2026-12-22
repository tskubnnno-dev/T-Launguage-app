# T LANGUAGE — Android Jetpack Glance Widget

## Architecture
- **Shared Persistence**: `WidgetSyncManager.kt` stores `WidgetSyncPayload` JSON in `SharedPreferences` (`tlanguage_widget_prefs`) and calls `TLanguageGlanceWidget().updateAll(context)` immediately upon avatar selection or phrase update.
- **Home Screen UI**: `TLanguageGlanceWidget.kt` uses Jetpack Glance `Row` + `Column` + `Image` + `Text` primitives to display the selected Male or Female avatar, pre-rendered sign gesture frame drawable, English + Mongolian text, and T LANGUAGE brand mark.
- **Deep Link Tap**: Tapping the widget dispatches an explicit `ACTION_VIEW` intent (`tlanguage://avatar?phrase=...`) into the full-screen 3D animated avatar activity.

## Platform-Specific Limitations (Android App Widgets / Glance)
1. **RemoteViews Execution Surface**: Android launcher home screen widgets render inside the system launcher via `RemoteViews`. Arbitrary 3D OpenGL/Filament/WebGL viewports cannot run inside home screen widgets.
2. **Minimum Periodic Update Interval**: `updatePeriodMillis` has a 30-minute floor (`1800000ms`), while foreground user changes trigger immediate updates via `GlanceAppWidget.updateAll`.
3. **Solution Used Here**: Display high-legibility avatar + gesture illustration frames on the home screen and open the full-screen interactive 3D avatar when tapped.
