import Cocoa
import FlutterMacOS

/// Platform view factory and FlutterPlugin entry point for hosting GPUI views.
public final class GpuiHostPlugin: NSObject, FlutterPlugin, FlutterPlatformViewFactory {
  private let viewType: String
  private let config: GpuiLibraryConfig
  private let messenger: FlutterBinaryMessenger
  private weak var textures: FlutterTextureRegistry?

  private init(
    viewType: String,
    config: GpuiLibraryConfig,
    messenger: FlutterBinaryMessenger,
    textures: FlutterTextureRegistry
  ) {
    self.viewType = viewType
    self.config = config
    self.messenger = messenger
    self.textures = textures
  }

  /// Standard Flutter plugin hook. Because each app compiles its own GPUI
  /// `.dylib`, call `GpuiHostPlugin.register(registrar:viewType:config:)` (or
  /// `register(engine:viewType:config:)`) from your Runner to bind a library.
  public static func register(with registrar: FlutterPluginRegistrar) {
    // No-op by default until the host app binds its `.dylib` via `register(...)`.
  }

  /// Registers a GPUI view type backed by `config.libraryName` on a FlutterEngine.
  public static func register(
    engine: FlutterEngine,
    viewType: String = "flutter_gpui_host/view",
    config: GpuiLibraryConfig
  ) {
    let registrar = engine.registrar(forPlugin: "GpuiHost:\(viewType)")
    register(registrar: registrar, viewType: viewType, config: config)
  }

  /// Registers a GPUI view type backed by `config.libraryName` on a registrar.
  public static func register(
    registrar: FlutterPluginRegistrar,
    viewType: String = "flutter_gpui_host/view",
    config: GpuiLibraryConfig
  ) {
    let channel = FlutterMethodChannel(
      name: viewType,
      binaryMessenger: registrar.messenger
    )
    channel.setMethodCallHandler { call, result in
      guard call.method == "available" else {
        return result(FlutterMethodNotImplemented)
      }
      result(GpuiLibrary.load(config) != nil)
    }
    let factory = GpuiHostPlugin(
      viewType: viewType,
      config: config,
      messenger: registrar.messenger,
      textures: registrar.textures
    )
    registrar.register(factory, withId: viewType)
  }

  public func createArgsCodec() -> (FlutterMessageCodec & NSObjectProtocol)? {
    FlutterStandardMessageCodec.sharedInstance()
  }

  public func create(withViewIdentifier viewId: Int64, arguments args: Any?) -> NSView {
    guard let textures,
          let lib = GpuiLibrary.load(config),
          let values = args as? [String: Any],
          let token = values["token"] as? NSNumber
    else { return NSView() }
    let channel = FlutterMethodChannel(
      name: "\(viewType)/\(token)",
      binaryMessenger: messenger
    )
    return GpuiHostView(lib, textures, channel, values)
  }
}
