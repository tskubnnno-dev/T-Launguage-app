import WidgetKit
import SwiftUI

struct TLanguageEntry: TimelineEntry {
    let date: Date
    let payload: WidgetSyncPayload
    let frameIndex: Int
}

struct TLanguageProvider: TimelineProvider {
    private let store = SharedWidgetStore()

    func placeholder(in context: Context) -> TLanguageEntry {
        TLanguageEntry(date: Date(), payload: SharedWidgetStore.defaultPayload(), frameIndex: 0)
    }

    func getSnapshot(in context: Context, completion: @escaping (TLanguageEntry) -> Void) {
        let payload = store.loadPayload() ?? SharedWidgetStore.defaultPayload()
        completion(TLanguageEntry(date: Date(), payload: payload, frameIndex: 0))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<TLanguageEntry>) -> Void) {
        let payload = store.loadPayload() ?? SharedWidgetStore.defaultPayload()
        let now = Date()

        // WidgetKit does not support continuous 60fps 3D WebGL/RealityKit rendering.
        // Instead, schedule clean periodic timeline snapshots (every 15 minutes)
        // cycling pre-rendered gesture illustration frames and bilingual text.
        var entries: [TLanguageEntry] = []
        for step in 0..<4 {
            let entryDate = Calendar.current.date(byAdding: .minute, value: step * 15, to: now) ?? now
            entries.append(TLanguageEntry(date: entryDate, payload: payload, frameIndex: step % 2))
        }

        let nextRefresh = Calendar.current.date(byAdding: .hour, value: 1, to: now) ?? now
        let timeline = Timeline(entries: entries, policy: .after(nextRefresh))
        completion(timeline)
    }
}

struct TLanguageWidgetEntryView: View {
    var entry: TLanguageProvider.Entry
    @Environment(\.widgetFamily) var family

    private var avatarAssetName: String {
        switch entry.payload.selectedAvatar {
        case .male:
            return entry.frameIndex == 0 ? "avatar_male_pose_a" : "avatar_male_pose_b"
        case .female:
            return entry.frameIndex == 0 ? "avatar_female_pose_a" : "avatar_female_pose_b"
        }
    }

    private var gestureAssetName: String {
        "gesture_\(entry.payload.widgetGestureId)"
    }

    var body: some View {
        let deepLink = URL(string: entry.payload.deepLinkUrl) ?? URL(string: "tlanguage://avatar")!

        ZStack {
            LinearGradient(
                colors: [Color(red: 0.08, green: 0.12, blue: 0.19), Color(red: 0.12, green: 0.17, blue: 0.27)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )

            if family == .systemSmall {
                VStack(alignment: .leading, spacing: 6) {
                    HStack {
                        Image("tlanguage_mark")
                            .resizable()
                            .frame(width: 18, height: 18)
                            .clipShape(RoundedRectangle(cornerRadius: 4))
                        Text("T LANGUAGE")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundColor(.white.opacity(0.85))
                        Spacer()
                        Image(gestureAssetName)
                            .resizable()
                            .scaledToFit()
                            .frame(width: 18, height: 18)
                    }

                    HStack(spacing: 8) {
                        Image(avatarAssetName)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 52, height: 64)
                            .clipShape(RoundedRectangle(cornerRadius: 10))

                        VStack(alignment: .leading, spacing: 3) {
                            Text(entry.payload.englishText)
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundColor(.white)
                                .lineLimit(2)
                            Text(entry.payload.mongolianText)
                                .font(.system(size: 10, weight: .medium))
                                .foregroundColor(Color(red: 0.56, green: 0.80, blue: 0.98))
                                .lineLimit(2)
                        }
                    }
                }
                .padding(12)
            } else {
                HStack(spacing: 12) {
                    Image(avatarAssetName)
                        .resizable()
                        .scaledToFill()
                        .frame(width: 82, height: 118)
                        .clipShape(RoundedRectangle(cornerRadius: 14))

                    VStack(alignment: .leading, spacing: 6) {
                        HStack(spacing: 6) {
                            Image("tlanguage_mark")
                                .resizable()
                                .frame(width: 18, height: 18)
                                .clipShape(RoundedRectangle(cornerRadius: 4))
                            Text("T LANGUAGE")
                                .font(.system(size: 10, weight: .bold))
                                .tracking(0.5)
                                .foregroundColor(.white.opacity(0.8))
                            Spacer()
                            Image(gestureAssetName)
                                .resizable()
                                .scaledToFit()
                                .frame(width: 24, height: 24)
                        }

                        Text(entry.payload.englishText)
                            .font(.system(size: 14, weight: .semibold))
                            .foregroundColor(.white)
                            .lineLimit(2)

                        Text(entry.payload.mongolianText)
                            .font(.system(size: 12, weight: .medium))
                            .foregroundColor(Color(red: 0.56, green: 0.80, blue: 0.98))
                            .lineLimit(2)

                        Text("Tap to animate full-screen sign")
                            .font(.system(size: 10))
                            .foregroundColor(.white.opacity(0.55))
                    }
                }
                .padding(14)
            }
        }
        .widgetURL(deepLink)
    }
}

@main
struct TLanguageWidget: Widget {
    let kind: String = "TLanguageHomeWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: TLanguageProvider()) { entry in
            if #available(iOS 17.0, *) {
                TLanguageWidgetEntryView(entry: entry)
                    .containerBackground(.fill.tertiary, for: .widget)
            } else {
                TLanguageWidgetEntryView(entry: entry)
            }
        }
        .configurationDisplayName("T LANGUAGE Avatar")
        .description("Bilingual Mongolian-English sign language avatar on your Home Screen.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
