#if DEBUG
import Cocoa
import Darwin
import FlutterMacOS

private let panelType = "dev.venire/nsh"
private typealias Event = @convention(c) (Int64, UnsafePointer<CChar>) -> Void
private typealias Create = @convention(c) (Int64, UnsafePointer<CChar>, UnsafePointer<CChar>,
  Event, UnsafeMutablePointer<UnsafeMutableRawPointer?>) -> OpaquePointer?
private typealias SendTheme = @convention(c) (OpaquePointer, UnsafePointer<CChar>) -> Bool
private typealias DropView = @convention(c) (OpaquePointer) -> Void

// Keep the library loaded for the lifetime of its registered Objective-C classes.
private final class Library {
  static let shared = Library()
  let create: Create
  let send: SendTheme
  let drop: DropView
  let script: String
  private init?() {
    guard let frameworks = Bundle.main.privateFrameworksPath,
          let script = Bundle.main.path(forResource: "bundle", ofType: "js", inDirectory: "nsh"),
          let lib = dlopen(frameworks + "/libvenire_nsh_view.dylib", RTLD_NOW | RTLD_LOCAL),
          let create = dlsym(lib, "venire_panel_create"),
          let send = dlsym(lib, "venire_panel_theme"),
          let drop = dlsym(lib, "venire_panel_drop") else { return nil }
    self.script = script
    self.create = unsafeBitCast(create, to: Create.self)
    self.send = unsafeBitCast(send, to: SendTheme.self)
    self.drop = unsafeBitCast(drop, to: DropView.self)
  }
}

final class PanelFactory: NSObject, FlutterPlatformViewFactory {
  private let messenger: FlutterBinaryMessenger
  private init(_ messenger: FlutterBinaryMessenger) { self.messenger = messenger }

  static func install(_ registrar: FlutterPluginRegistrar) {
    registerProbe(registrar.messenger)
    let channel = FlutterMethodChannel(name: panelType, binaryMessenger: registrar.messenger)
    channel.setMethodCallHandler { call, result in
      guard call.method == "available" else { return result(FlutterMethodNotImplemented) }
      result(Library.shared != nil)
    }
    registrar.register(PanelFactory(registrar.messenger), withId: panelType)
  }

  func createArgsCodec() -> (FlutterMessageCodec & NSObjectProtocol)? {
    FlutterStandardMessageCodec.sharedInstance()
  }

  func create(withViewIdentifier id: Int64, arguments args: Any?) -> NSView {
    guard let lib = Library.shared, let values = args as? [String: Any],
          let token = values["token"] as? NSNumber,
          let params = panelJSON(values) else { return NSView() }
    return Panel(lib, messenger, token, params)
  }
}

private func panelJSON(_ value: Any) -> String? {
  guard JSONSerialization.isValidJSONObject(value),
        let data = try? JSONSerialization.data(withJSONObject: value) else { return nil }
  return String(data: data, encoding: .utf8)
}

private final class Panel: NSView {
  private static let panels = NSMapTable<NSNumber, Panel>.strongToWeakObjects()
  private static var next: Int64 = 0
  private let id: Int64
  private let channel: FlutterMethodChannel
  private let lib: Library
  private var handle: OpaquePointer?
  private weak var prior: NSResponder?
  private var keyMonitor: Any?

  init(_ lib: Library, _ messenger: FlutterBinaryMessenger, _ token: NSNumber, _ params: String) {
    self.lib = lib
    Self.next += 1
    id = Self.next
    channel = FlutterMethodChannel(name: "\(panelType)/\(token)", binaryMessenger: messenger)
    super.init(frame: .zero)
    Self.panels.setObject(self, forKey: NSNumber(value: id))
    var raw: UnsafeMutableRawPointer?
    handle = lib.create(id, lib.script, params, { key, text in
      let data = Data(String(cString: text).utf8)
      DispatchQueue.main.async {
        guard let panel = Panel.panels.object(forKey: NSNumber(value: key)),
              let event = try? JSONSerialization.jsonObject(with: data) else { return }
        panel.channel.invokeMethod("event", arguments: event)
      }
    }, &raw)
    guard let raw, handle != nil else {
      channel.invokeMethod("failed", arguments: nil)
      return
    }
    let root = Unmanaged<NSView>.fromOpaque(raw).takeUnretainedValue()
    root.frame = bounds
    root.autoresizingMask = [.width, .height]
    addSubview(root)
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self, let handle = self.handle else { return result(false) }
      switch call.method {
      case "theme":
        guard let value = call.arguments, let json = panelJSON(value) else { return result(false) }
        result(lib.send(handle, json))
      case "focus":
        guard let window = self.window else { return result(false) }
        self.prior = window.firstResponder
        let focused = self.focusInside(root, window)
        if focused {
          self.keyMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self, event.window === self.window, event.keyCode == 53 else { return event }
            self.channel.invokeMethod("cancel", arguments: nil)
            return nil
          }
        }
        result(focused)
      case "release":
        self.releasePanel()
        result(true)
      default: result(FlutterMethodNotImplemented)
      }
    }
  }

  private func focusInside(_ view: NSView, _ window: NSWindow) -> Bool {
    if view.acceptsFirstResponder && window.makeFirstResponder(view) { return true }
    return view.subviews.contains { focusInside($0, window) }
  }

  private func releasePanel() {
    Self.panels.removeObject(forKey: NSNumber(value: id))
    guard let handle else { return }
    self.handle = nil
    if let keyMonitor { NSEvent.removeMonitor(keyMonitor) }
    if let first = window?.firstResponder as? NSView, first.isDescendant(of: self) {
      window?.makeFirstResponder(prior)
    }
    channel.setMethodCallHandler(nil)
    subviews.forEach { $0.removeFromSuperview() }
    lib.drop(handle)
  }

  required init?(coder: NSCoder) { nil }
  deinit { releasePanel() }
}
#endif

#if DEBUG
// Only the isolated process launched by tools/nsh/e2e opts into native input.
// Restrict events to its own window, with no system-wide event taps.
private func registerProbe(_ messenger: FlutterBinaryMessenger) {
  guard ProcessInfo.processInfo.environment["VENIRE_NSH_PROBE"] == "1" else { return }
  let channel = FlutterMethodChannel(name: panelType + "/probe", binaryMessenger: messenger)
  channel.setMethodCallHandler { call, reply in
    guard call.method == "window",
          let window = NSApp.keyWindow ?? NSApp.mainWindow ??
            NSApp.windows.first(where: {
              $0.isVisible && $0.contentViewController is FlutterViewController
            }),
          let content = window.contentView else { return reply(nil) }
    NSApp.activate(ignoringOtherApps: true)
    window.makeKeyAndOrderFront(nil)
    reply(window.windowNumber)
    let input = FileHandle.standardInput
    input.readabilityHandler = { [weak window, weak content] source in
      let data = source.availableData
      guard !data.isEmpty else {
        source.readabilityHandler = nil
        return
      }
      let command = String(decoding: data, as: UTF8.self)
        .trimmingCharacters(in: .whitespacesAndNewlines)
      DispatchQueue.main.async {
        guard let window, let content, window.isVisible else { return }
        NSLog("NSH input %@ bounds %@", command, NSStringFromRect(content.bounds))
        let number = window.windowNumber
        if command == "escape" {
          for type: NSEvent.EventType in [.keyDown, .keyUp] {
            if let event = NSEvent.keyEvent(with: type, location: .zero,
              modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
              windowNumber: number, context: nil, characters: "\u{1b}",
              charactersIgnoringModifiers: "\u{1b}", isARepeat: false, keyCode: 53) {
              NSApp.sendEvent(event)
            }
          }
          return
        }
        let coords = command.split(separator: ",").compactMap { Double($0) }
        guard coords.count == 2 else { return }
        let local = NSPoint(x: coords[0],
          y: content.isFlipped ? coords[1] : content.bounds.height - coords[1])
        let point = content.convert(local, to: nil)
        NSLog("NSH target %@ local %@ window %@",
          String(describing: content.hitTest(local)), NSStringFromPoint(local),
          NSStringFromPoint(point))
        for type: NSEvent.EventType in [.mouseMoved, .leftMouseDown, .leftMouseUp] {
          if let event = NSEvent.mouseEvent(with: type, location: point,
            modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
            windowNumber: number, context: nil, eventNumber: 1,
            clickCount: 1, pressure: 1) {
            NSApp.sendEvent(event)
          }
        }
      }
    }
  }
}
#endif
