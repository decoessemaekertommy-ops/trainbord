import ActivityKit
import Foundation

// What the countdown on the lock screen shows. Part of both the app and the widget.
@available(iOS 16.2, *)
struct RestAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var from: Date
        var end: Date
    }
    var title: String   // "Rest", in the language of the app
    var name: String    // the training
}
