import ActivityKit
import Capacitor
import Foundation
import UIKit

// The rest between two sets on the lock screen and in the Dynamic Island. Called by the web app (lib/rest-alarm.ts):
// start({ end, total, title, name }) with end in milliseconds and total in seconds, and stop().
@objc(RestScreenPlugin)
class RestScreenPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "RestScreenPlugin"
    let jsName = "RestScreen"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]

    @objc func start(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.reject("needs iOS 16.2"); return }
        guard let ms = call.getDouble("end") else { call.reject("no end"); return }
        let end = Date(timeIntervalSince1970: ms / 1000)
        let from = end.addingTimeInterval(-max(1, call.getDouble("total") ?? 60))
        let about = RestAttributes(title: call.getString("title") ?? "Rest", name: call.getString("name") ?? "Trainbord")
        guard end > Date(), ActivityAuthorizationInfo().areActivitiesEnabled else { call.reject("not allowed"); return }
        Task {
            await RestScreenPlugin.endAll()
            do {
                let content = ActivityContent(state: RestAttributes.ContentState(from: from, end: end), staleDate: end)
                _ = try Activity.request(attributes: about, content: content, pushType: nil)
                call.resolve()
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.resolve(); return }
        Task {
            await RestScreenPlugin.endAll()
            call.resolve()
        }
    }

    @available(iOS 16.2, *)
    private static func endAll() async {
        for activity in Activity<RestAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }
}

/// The screen of the app, with our own plugin added to those of Capacitor.
class TrainbordViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        // iOS 26 lays a light haze over the top of a scrolling page; the app has its own dark bar there
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) { webView?.scrollView.topEdgeEffect.isHidden = true }
        #endif
        bridge?.registerPluginInstance(RestScreenPlugin())
        webView?.allowsBackForwardNavigationGestures = true   // swipe from the edge to go back
    }
}
