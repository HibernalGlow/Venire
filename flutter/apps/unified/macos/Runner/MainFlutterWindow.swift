import Cocoa
import FlutterMacOS

class MainFlutterWindow: NSWindow {
  private var gpuPresentBridge: GpuPresentBridgeMac?
  /// 必须持有：TranslationBridgeMac 的 channel handler 通过弱引用回调自身。
  private var translationBridge: TranslationBridgeMac?

  static let usesWindowing = Bundle.main.url(
    forResource: "VenireWindowing", withExtension: "flag"
  ) != nil

  override func awakeFromNib() {
    // Flutter must create the first view itself in multi-view mode.
    if Self.usesWindowing {
      super.awakeFromNib()
      return
    }
    let flutterViewController = FlutterViewController()
    let windowFrame = self.frame
    self.contentViewController = flutterViewController
    self.setFrame(windowFrame, display: true)

    RegisterGeneratedPlugins(registry: flutterViewController)
    #if DEBUG
    PanelFactory.install(flutterViewController.registrar(forPlugin: "VenirePanel"))
    #endif

    gpuPresentBridge = GpuPresentBridgeMac(
      textureRegistry: flutterViewController.engine,
      binaryMessenger: flutterViewController.engine.binaryMessenger
    )
    translationBridge = TranslationBridgeMac()
    translationBridge?.install(on: flutterViewController.engine.binaryMessenger)

    super.awakeFromNib()

    installFullscreenTitlebarObservers()
  }

  // MARK: - 原生全屏期间收走标题栏那条

  private var nativeTitlebarContainer: NSView? {
    standardWindowButton(.closeButton)?.superview?.superview
  }

  private func installFullscreenTitlebarObservers() {
    let center = NotificationCenter.default
    for (selector, name) in [
      (#selector(handleWillEnterFullScreen(_:)), NSWindow.willEnterFullScreenNotification),
      (#selector(handleDidEnterFullScreen(_:)), NSWindow.didEnterFullScreenNotification),
      (#selector(handleDidExitFullScreen(_:)), NSWindow.didExitFullScreenNotification),
    ] {
      center.addObserver(self, selector: selector, name: name, object: self)
    }
  }

  @objc private func handleWillEnterFullScreen(_ notification: Notification) {
    nativeTitlebarContainer?.isHidden = true
  }

  @objc private func handleDidEnterFullScreen(_ notification: Notification) {
    nativeTitlebarContainer?.isHidden = true
  }

  @objc private func handleDidExitFullScreen(_ notification: Notification) {
    nativeTitlebarContainer?.isHidden = false
  }
}

// Register only the windows requested by the workspace host. AppKit also owns
// the hidden storyboard window, panels and transient Flutter popups.
final class WorkspaceWindows: NSObject {
  private let channel: FlutterMethodChannel
  private let windows = NSMapTable<NSNumber, NSWindow>.strongToWeakObjects()
  private var observations: [NSNumber: NSKeyValueObservation] = [:]
  private var pendingUpdate = false
  private var previousState: NSDictionary?

  init(engine: FlutterEngine) {
    channel = FlutterMethodChannel(
      name: "dev.venire/workspace_windows", binaryMessenger: engine.binaryMessenger
    )
    super.init()
    channel.setMethodCallHandler { [weak self] call, reply in
      guard let self else { reply(nil); return }
      switch call.method {
      case "register":
        guard let id = call.arguments as? NSNumber,
              let window = self.register(id) else { reply(nil); return }
        reply(window.windowNumber)
      case "merge":
        self.merge()
        reply(nil)
      case "detach":
        if let current = self.current, (current.tabbedWindows?.count ?? 0) > 1 {
          current.moveTabToNewWindow(nil)
          current.makeKeyAndOrderFront(nil)
          self.scheduleUpdate()
        }
        reply(nil)
      default:
        reply(FlutterMethodNotImplemented)
      }
    }
    NotificationCenter.default.addObserver(
      self, selector: #selector(keyChanged), name: NSWindow.didBecomeKeyNotification, object: nil
    )
    NotificationCenter.default.addObserver(
      self, selector: #selector(closing), name: NSWindow.willCloseNotification, object: nil
    )
  }

  private func register(_ id: NSNumber) -> NSWindow? {
    if let window = windows.object(forKey: id) { return window }
    guard let window = NSApp.windows.first(where: {
      guard let controller = $0.contentViewController as? FlutterViewController else { return false }
      return controller.viewIdentifier == id.int64Value
    }) else { return nil }
    windows.setObject(window, forKey: id)
    window.tabbingIdentifier = "Venire.Workspaces"
    window.tabbingMode = .automatic
    window.tab.title = window.title
    observations[id] = window.observe(\.contentLayoutRect, options: [.new]) { [weak self] _, _ in
      self?.scheduleUpdate()
    }
    scheduleUpdate()
    return window
  }

  private var current: NSWindow? {
    guard let key = NSApp.keyWindow ?? NSApp.mainWindow,
          windows.objectEnumerator()?.allObjects.contains(where: { ($0 as? NSWindow) === key }) == true
    else { return nil }
    return key
  }

  private func merge() {
    guard let anchor = current else { return }
    for case let other as NSWindow in windows.objectEnumerator()?.allObjects ?? [] {
      if other === anchor || anchor.tabbedWindows?.contains(other) == true { continue }
      if other.isMiniaturized { other.deminiaturize(nil) }
      anchor.addTabbedWindow(other, ordered: .above)
    }
    anchor.tabGroup?.selectedWindow = anchor
    anchor.makeKeyAndOrderFront(nil)
    scheduleUpdate()
  }

  @objc private func keyChanged(_ note: Notification) {
    scheduleUpdate()
  }

  @objc private func closing(_ note: Notification) {
    guard let window = note.object as? NSWindow,
          let id = observations.keys.first(where: { windows.object(forKey: $0) === window })
    else { return }
    observations.removeValue(forKey: id)
    windows.removeObject(forKey: id)
    scheduleUpdate()
  }

  // Defer until AppKit has finished laying out the tab strip. Resizing a
  // window should not produce Dart messages unless the top inset changes.
  private func scheduleUpdate() {
    guard !pendingUpdate else { return }
    pendingUpdate = true
    DispatchQueue.main.async { [weak self] in
      guard let self else { return }
      self.pendingUpdate = false
      var insets = [NSNumber: Double]()
      for id in self.observations.keys {
        guard let window = self.windows.object(forKey: id),
              (window.tabbedWindows?.count ?? 0) > 1 else { continue }
        insets[id] = max(0, window.frame.height - window.contentLayoutRect.maxY)
      }
      let count = self.current?.tabbedWindows?.count ?? 1
      let state: NSDictionary = [
        "merge": self.observations.count > count, "detach": count > 1, "insets": insets,
      ]
      guard self.previousState != state else { return }
      self.previousState = state
      self.channel.invokeMethod("layout", arguments: state)
    }
  }
}
