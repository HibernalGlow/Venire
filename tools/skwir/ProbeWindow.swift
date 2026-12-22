// Used by both probes only. Never order a test window onto the user's desktop.
// Drive the production occlusion observer with synthetic visibility changes.
private final class ProbeWindow: NSWindow {
  private var simulatedVisible = true
  override var canBecomeKey: Bool { false }
  override var canBecomeMain: Bool { false }
  override func order(_ place: NSWindow.OrderingMode, relativeTo otherWin: Int) {
    precondition(place == .out, "Test window must remain offscreen")
    super.order(place, relativeTo: otherWin)
  }
  override var occlusionState: NSWindow.OcclusionState {
    simulatedVisible ? [.visible] : []
  }
  func simulateVisibility(_ visible: Bool) {
    precondition(!isVisible && !isKeyWindow && !isMainWindow)
    simulatedVisible = visible
    NotificationCenter.default.post(name: NSWindow.didChangeOcclusionStateNotification, object: self)
  }
}
