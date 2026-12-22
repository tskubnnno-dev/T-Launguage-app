# T LANGUAGE — iOS WidgetKit Implementation

## Architecture
- **Shared Store**: `SharedWidgetStore.swift` persists `WidgetSyncPayload` inside the App Group container (`group.com.tlanguage.shared`) whenever the user selects the Male or Female avatar or picks a bilingual phrase.
- **Timeline Refresh**: On selection change, the host app calls `WidgetCenter.shared.reloadAllTimelines()`.
- **Deep Link Tap**: Tapping the Home Screen widget triggers `.widgetURL("tlanguage://avatar?phrase=...")`, opening the full-screen 3D animated avatar experience inside the app.

## Platform-Specific Limitations (Apple iOS WidgetKit)
1. **No Continuous 3D or Video Playback**: iOS WidgetKit extensions render static SwiftUI view snapshots archived by the system. Continuous 60fps 3D SceneKit/RealityKit/WebGL animation is prohibited inside Home Screen widgets.
2. **System-Managed Refresh Budget**: Timeline updates are throttled by iOS (~15–60 minute intervals for periodic snapshots, plus immediate reload when triggered from the foreground app via `WidgetCenter.shared.reloadAllTimelines()`).
3. **Solution Used Here**: The widget renders the selected Male/Female avatar portrait paired with a crisp pre-rendered sign gesture illustration frame, English text, Mongolian translation, and T LANGUAGE identity, then hands off full continuous sign animation to the full-screen app on tap.
