import Foundation

public enum AvatarChoice: String, Codable {
    case male
    case female
}

public struct WidgetSyncPayload: Codable {
    public let selectedAvatar: AvatarChoice
    public let activePhraseId: String
    public let englishText: String
    public let mongolianText: String
    public let widgetGestureId: String
    public let verificationStatus: String
    public let deepLinkUrl: String
    public let updatedAtIso: String
}

/// Synchronizes avatar selection and bilingual phrase snapshots via App Groups
/// between the T LANGUAGE iOS app and the WidgetKit extension.
public final class SharedWidgetStore {
    public static let appGroupSuite = "group.com.tlanguage.shared"
    private static let payloadKey = "tlanguage.widget.payload"

    private let defaults: UserDefaults?

    public init(suiteName: String = SharedWidgetStore.appGroupSuite) {
        self.defaults = UserDefaults(suiteName: suiteName)
    }

    public func savePayload(_ payload: WidgetSyncPayload) {
        guard let defaults = defaults,
              let data = try? JSONEncoder().encode(payload) else { return }
        defaults.set(data, forKey: Self.payloadKey)
    }

    public func loadPayload() -> WidgetSyncPayload? {
        guard let defaults = defaults,
              let data = defaults.data(forKey: Self.payloadKey),
              let decoded = try? JSONDecoder().decode(WidgetSyncPayload.self, from: data) else {
            return nil
        }
        return decoded
    }

    public static func defaultPayload() -> WidgetSyncPayload {
        WidgetSyncPayload(
            selectedAvatar: .male,
            activePhraseId: "hello_how_are_you",
            englishText: "Hello! How are you?",
            mongolianText: "Сайн байна уу? Та сайн байна уу?",
            widgetGestureId: "greeting_wave",
            verificationStatus: "demo_unverified",
            deepLinkUrl: "tlanguage://avatar?phrase=hello_how_are_you",
            updatedAtIso: ISO8601DateFormatter().string(from: Date())
        )
    }
}
