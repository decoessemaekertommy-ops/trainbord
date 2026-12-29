import ActivityKit
import SwiftUI
import WidgetKit

private let gold = Color(red: 0.773, green: 0.635, blue: 0.404)
private let cream = Color(red: 0.961, green: 0.957, blue: 0.941)

@main
struct RestWidgetBundle: WidgetBundle {
    var body: some Widget {
        RestWidget()
    }
}

struct RestWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RestAttributes.self) { context in
            HStack(spacing: 16) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(context.attributes.title).font(.subheadline).foregroundColor(gold)
                    Text(context.attributes.name).font(.headline).foregroundColor(cream).lineLimit(1)
                    Bar(state: context.state)
                }
                Clock(state: context.state)
                    .font(.system(size: 44, weight: .light, design: .rounded))
                    .foregroundColor(cream)
                    .frame(width: 124)
            }
            .padding(18)
            .activityBackgroundTint(Color.black)
            .activitySystemActionForegroundColor(gold)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.attributes.title).foregroundColor(gold)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Clock(state: context.state).font(.title2).foregroundColor(cream).frame(width: 72)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Bar(state: context.state)
                }
            } compactLeading: {
                Image(systemName: "timer").foregroundColor(gold)
            } compactTrailing: {
                Clock(state: context.state).foregroundColor(cream).frame(width: 44)
            } minimal: {
                Image(systemName: "timer").foregroundColor(gold)
            }
        }
    }
}

/// Counts down by itself, also when the app is asleep.
private struct Clock: View {
    let state: RestAttributes.ContentState
    var body: some View {
        Text(timerInterval: state.from...max(state.from, state.end), countsDown: true)
            .monospacedDigit()
            .multilineTextAlignment(.trailing)
    }
}

private struct Bar: View {
    let state: RestAttributes.ContentState
    var body: some View {
        ProgressView(timerInterval: state.from...max(state.from, state.end), countsDown: true, label: { EmptyView() }, currentValueLabel: { EmptyView() })
            .tint(gold)
    }
}
