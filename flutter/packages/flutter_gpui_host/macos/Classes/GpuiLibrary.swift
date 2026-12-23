import Foundation

typealias GpuiPointer = UnsafeMutableRawPointer
typealias GpuiEventCallback = @convention(c) (Int64, UnsafePointer<CChar>) -> Void
typealias GpuiWakeCallback = @convention(c) (Int64) -> Void
typealias GpuiCreateFn = @convention(c) (
  Int64, UnsafePointer<CChar>, GpuiEventCallback, UnsafeMutablePointer<GpuiPointer?>
) -> GpuiPointer?
typealias GpuiBindFn = @convention(c) (GpuiPointer, Int64, GpuiWakeCallback?) -> Void
typealias GpuiFrameFn = @convention(c) (GpuiPointer, GpuiPointer?, Bool) -> GpuiPointer?
typealias GpuiModeFn = @convention(c) (Bool) -> Void
typealias GpuiCommandFn = @convention(c) (GpuiPointer, UnsafePointer<CChar>) -> Bool
typealias GpuiDropFn = @convention(c) (GpuiPointer) -> Void
typealias GpuiBroadcastFn = @convention(c) (UnsafePointer<CChar>) -> Void

/// Configuration describing how to load an embedded GPUI dynamic library.
public struct GpuiLibraryConfig {
  public let libraryName: String
  public let symbolPrefix: String
  public let broadcastKey: String?
  public let broadcastSymbolSuffix: String?
  public let onLoaded: (() -> Void)?

  public init(
    libraryName: String,
    symbolPrefix: String = "gpui_host",
    broadcastKey: String? = nil,
    broadcastSymbolSuffix: String? = "broadcast",
    onLoaded: (() -> Void)? = nil
  ) {
    self.libraryName = libraryName
    self.symbolPrefix = symbolPrefix
    self.broadcastKey = broadcastKey
    self.broadcastSymbolSuffix = broadcastSymbolSuffix
    self.onLoaded = onLoaded
  }
}

/// Lazy, process-lived loader for a GPUI cdylib because GPUI registers
/// Objective-C classes globally on load.
final class GpuiLibrary {
  private static var cache: [String: GpuiLibrary] = [:]

  let create: GpuiCreateFn
  let bind: GpuiBindFn
  let frame: GpuiFrameFn
  let mode: GpuiModeFn
  let command: GpuiCommandFn
  let drop: GpuiDropFn
  let broadcast: GpuiBroadcastFn?
  let broadcastKey: String?
  private var lastBroadcast: String?

  static func load(_ config: GpuiLibraryConfig) -> GpuiLibrary? {
    let key = "\(config.libraryName)#\(config.symbolPrefix)"
    if let existing = cache[key] { return existing }
    guard let loaded = GpuiLibrary(config) else { return nil }
    cache[key] = loaded
    return loaded
  }

  private init?(_ config: GpuiLibraryConfig) {
    guard let frameworks = Bundle.main.privateFrameworksPath,
          let lib = dlopen(frameworks + "/" + config.libraryName, RTLD_NOW | RTLD_LOCAL)
    else { return nil }

    let p = config.symbolPrefix
    guard let create = dlsym(lib, "\(p)_create"),
          let bind = dlsym(lib, "\(p)_bind"),
          let frame = dlsym(lib, "\(p)_frame"),
          let mode = dlsym(lib, "\(p)_next_target"),
          let command = dlsym(lib, "\(p)_command"),
          let drop = dlsym(lib, "\(p)_drop")
    else { return nil }

    self.create = unsafeBitCast(create, to: GpuiCreateFn.self)
    self.bind = unsafeBitCast(bind, to: GpuiBindFn.self)
    self.frame = unsafeBitCast(frame, to: GpuiFrameFn.self)
    self.mode = unsafeBitCast(mode, to: GpuiModeFn.self)
    self.command = unsafeBitCast(command, to: GpuiCommandFn.self)
    self.drop = unsafeBitCast(drop, to: GpuiDropFn.self)
    self.broadcastKey = config.broadcastKey
    if let suffix = config.broadcastSymbolSuffix,
       let sym = dlsym(lib, "\(p)_\(suffix)") {
      self.broadcast = unsafeBitCast(sym, to: GpuiBroadcastFn.self)
    } else {
      self.broadcast = nil
    }
    config.onLoaded?()
  }

  func applyBroadcastIfNeeded(from values: [String: Any]) {
    guard let broadcast, let key = broadcastKey,
          let payload = values[key],
          let json = gpuiHostJSON(payload),
          json != lastBroadcast else { return }
    lastBroadcast = json
    json.withCString { broadcast($0) }
  }
}

func gpuiHostJSON(_ value: Any) -> String? {
  guard JSONSerialization.isValidJSONObject(value),
        let data = try? JSONSerialization.data(withJSONObject: value, options: .sortedKeys)
  else { return nil }
  return String(data: data, encoding: .utf8)
}
