import Cocoa
import FlutterMacOS
import Metal

private final class GpuiFrontBuffer: NSObject, FlutterTexture {
  private let lock = NSLock()
  private var front: CVPixelBuffer?

  func publish(_ buffer: CVPixelBuffer?) {
    lock.lock()
    front = buffer
    lock.unlock()
  }

  func copyPixelBuffer() -> Unmanaged<CVPixelBuffer>? {
    lock.lock()
    defer { lock.unlock() }
    return front.map { Unmanaged.passRetained($0) }
  }
}

final class GpuiHostView: NSView {
  private static let views = NSMapTable<NSNumber, GpuiHostView>.strongToWeakObjects()
  private static var nextId: Int64 = 0

  private let id: Int64
  private let channel: FlutterMethodChannel
  private let lib: GpuiLibrary
  private weak var registry: FlutterTextureRegistry?
  private var handle: GpuiPointer?
  private weak var input: NSView?
  private var pool: GpuiAppleFramePool?
  private let front = GpuiFrontBuffer()
  private var textureID: Int64 = -1
  private var scheduled = false
  private var busy = false
  private var pending = false
  private var force = true
  private var nextFrame = DispatchTime.now()
  private var misses = 0
  private var generation = 0
  private var observed: NSObjectProtocol?
  private weak var observedWindow: NSWindow?

  init(
    _ lib: GpuiLibrary,
    _ registry: FlutterTextureRegistry,
    _ channel: FlutterMethodChannel,
    _ values: [String: Any]
  ) {
    self.lib = lib
    self.registry = registry
    self.channel = channel
    Self.nextId += 1
    id = Self.nextId
    super.init(
      frame: NSRect(
        x: 0,
        y: 0,
        width: values["width"] as? Double ?? 800,
        height: values["height"] as? Double ?? 600
      )
    )
    Self.views.setObject(self, forKey: NSNumber(value: id))

    if values["direct"] as? Bool != true,
       let device = MTLCreateSystemDefaultDevice(),
       let frames = GpuiAppleFramePool(device: device) {
      textureID = registry.register(front)
      if textureID > 0 { pool = frames } else { textureID = -1 }
    }

    lib.applyBroadcastIfNeeded(from: values)
    lib.mode(pool != nil)

    var raw: GpuiPointer?
    handle = (gpuiHostJSON(values) ?? "{}").withCString { params in
      lib.create(id, params, { key, text in
        let data = Data(String(cString: text).utf8)
        DispatchQueue.main.async {
          guard let host = GpuiHostView.views.object(forKey: NSNumber(value: key)),
                let event = try? JSONSerialization.jsonObject(with: data) else { return }
          host.channel.invokeMethod("event", arguments: event)
        }
      }, &raw)
    }

    guard let raw, handle != nil else {
      releaseView()
      channel.invokeMethod("event", arguments: ["type": "failed"])
      return
    }

    lib.bind(raw, id, { key in
      GpuiHostView.views.object(forKey: NSNumber(value: key))?.request()
    })

    let view = Unmanaged<NSView>.fromOpaque(raw).takeUnretainedValue()
    input = view
    view.frame = bounds
    view.autoresizingMask = [.width, .height]
    addSubview(view)

    channel.setMethodCallHandler { [weak self] call, result in
      guard let self, let handle = self.handle else { return result(false) }
      switch call.method {
      case "release":
        self.releaseView()
        result(true)
      case "command":
        guard let args = call.arguments as? [String: Any], let json = gpuiHostJSON(args)
        else { return result(false) }
        self.lib.applyBroadcastIfNeeded(from: args)
        result(json.withCString { self.lib.command(handle, $0) })
      default:
        result(FlutterMethodNotImplemented)
      }
    }
    channel.invokeMethod("event", arguments: ["type": "surface", "textureId": textureID])
  }

  required init?(coder: NSCoder) { nil }

  override func viewDidMoveToWindow() {
    super.viewDidMoveToWindow()
    guard handle != nil, let window else { return }
    // Flutter reattaches its platform-view container on every composition.
    // A forced frame here would feed another texture straight back into it.
    if observedWindow === window {
      if pending { request() }
      return
    }
    if let observed { NotificationCenter.default.removeObserver(observed) }
    observedWindow = window
    observed = NotificationCenter.default.addObserver(
      forName: NSWindow.didChangeOcclusionStateNotification,
      object: window,
      queue: .main
    ) { [weak self] _ in self?.visibilityChanged() }
    visibilityChanged()
  }

  override func viewDidUnhide() {
    super.viewDidUnhide()
    if pending { request() }
  }

  private func visibilityChanged() {
    guard handle != nil else { return }
    if window?.occlusionState.contains(.visible) != true {
      front.publish(nil)
      pool?.discardBuffers()
    }
    // A completion from before occlusion must never republish a stale frame.
    invalidateTarget()
  }

  override func viewDidChangeBackingProperties() {
    super.viewDidChangeBackingProperties()
    invalidateTarget()
  }

  override func setFrameSize(_ newSize: NSSize) {
    let changed = frame.size != newSize
    super.setFrameSize(newSize)
    if changed { invalidateTarget() }
  }

  private func invalidateTarget() {
    generation += 1
    force = true
    request()
  }

  // GPUI invalidates on demand. No idle timer, polling, or second display link.
  private func request() {
    pending = true
    guard !scheduled, !busy, handle != nil,
          window?.occlusionState.contains(.visible) == true,
          !isHiddenOrHasHiddenAncestor, !bounds.isEmpty else { return }
    scheduled = true
    DispatchQueue.main.asyncAfter(deadline: nextFrame) { [weak self] in self?.render() }
  }

  private func render() {
    scheduled = false
    guard let input, handle != nil,
          window?.occlusionState.contains(.visible) == true,
          !isHiddenOrHasHiddenAncestor, !bounds.isEmpty else { return }
    let raw = Unmanaged.passUnretained(input).toOpaque()
    pending = false
    nextFrame = .now() + .microseconds(16667)
    let redraw = force
    force = false

    guard let pool else {
      _ = lib.frame(raw, nil, redraw)
      return
    }
    let size = convertToBacking(bounds).size
    guard let frame = pool.next(
      width: Int(size.width.rounded()),
      height: Int(size.height.rounded())
    ) else { return retry() }

    let target = Unmanaged.passUnretained(frame.texture as AnyObject).toOpaque()
    guard let encoded = lib.frame(raw, target, redraw) else {
      if redraw { retry() }
      return
    }
    let command = Unmanaged<AnyObject>.fromOpaque(encoded).takeRetainedValue() as! MTLCommandBuffer
    let epoch = generation
    busy = true
    command.addCompletedHandler { [weak self, frame] finished in
      let ok = finished.status == .completed
      DispatchQueue.main.async {
        guard let self, self.handle != nil else { return }
        self.busy = false
        if self.generation == epoch {
          guard ok else { return self.retry() }
          self.misses = 0
          self.front.publish(frame.buffer)
          self.registry?.textureFrameAvailable(self.textureID)
        }
        if self.pending { self.request() }
      }
    }
    command.commit()
  }

  private func retry() {
    misses += 1
    if misses >= 4 {
      channel.invokeMethod("event", arguments: ["type": "targetFailed"])
    } else {
      force = true
      request()
    }
  }

  private func releaseView() {
    Self.views.removeObject(forKey: NSNumber(value: id))
    if let observed { NotificationCenter.default.removeObserver(observed) }
    observed = nil
    observedWindow = nil
    if textureID >= 0 {
      registry?.unregisterTexture(textureID)
      textureID = -1
    }
    pool = nil
    front.publish(nil)
    guard let handle else { return }
    self.handle = nil
    channel.setMethodCallHandler(nil)
    if let input {
      lib.bind(Unmanaged.passUnretained(input).toOpaque(), id, nil)
      input.removeFromSuperview()
    }
    lib.drop(handle)
  }

  deinit { releaseView() }
}
