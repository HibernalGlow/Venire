// Compiled alongside SkwirFactory by smoke.sh. Use the real view, scheduler,
// GPU and texture protocol, replacing only Flutter's engine and Dart consumer.
private final class Consumer: NSObject, FlutterTextureRegistry, FlutterBinaryMessenger {
  var frames = 0
  var ready = 0
  var texture: FlutterTexture?
  var sizes = Set<Int>()
  var colors = Set<UInt32>()
  var handler: FlutterBinaryMessageHandler?

  func releaseView() {
    let codec = FlutterStandardMethodCodec.sharedInstance()
    let call = FlutterMethodCall(methodName: "release", arguments: nil)
    guard let handler else { fatalError("Missing release handler") }
    handler(codec.encode(call)) { reply in
      precondition(codec.decodeEnvelope(reply!) as? Bool == true)
    }
  }

  func register(_ texture: FlutterTexture) -> Int64 {
    self.texture = texture
    return 1
  }
  func unregisterTexture(_ id: Int64) { texture = nil }
  func textureFrameAvailable(_ id: Int64) {
    guard let buffer = texture?.copyPixelBuffer()?.takeRetainedValue() else {
      fatalError("No published frame")
    }
    frames += 1
    precondition(CVPixelBufferGetIOSurface(buffer) != nil)
    if sizes.insert(CVPixelBufferGetWidth(buffer)).inserted || colors.count < 5 {
      // Read a few pixels only in this test, after the Metal completion fence.
      CVPixelBufferLockBaseAddress(buffer, .readOnly)
      defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
      let base = CVPixelBufferGetBaseAddress(buffer)!
      for y in stride(from: 0, to: CVPixelBufferGetHeight(buffer), by: 7) {
        for x in stride(from: 0, to: CVPixelBufferGetWidth(buffer), by: 7) {
          colors.insert(base.load(fromByteOffset: y * CVPixelBufferGetBytesPerRow(buffer) + x * 4,
                                  as: UInt32.self))
        }
      }
    }
  }

  func send(onChannel channel: String, message: Data?) {
    send(onChannel: channel, message: message, binaryReply: nil)
  }
  func send(onChannel channel: String, message: Data?, binaryReply: FlutterBinaryReply?) {
    let call = FlutterStandardMethodCodec.sharedInstance().decodeMethodCall(message!)
    if let args = call.arguments as? [String: Any], let type = args["type"] as? String {
      precondition(!["failed", "targetFailed"].contains(type), type)
      if type == "ready" { ready += 1 }
    }
    binaryReply?(nil)
  }
  func setMessageHandlerOnChannel(_ channel: String, binaryMessageHandler handler: FlutterBinaryMessageHandler?) -> FlutterBinaryMessengerConnection {
    self.handler = handler
    return 1
  }
  func cleanUpConnection(_ connection: FlutterBinaryMessengerConnection) { handler = nil }
}

private func footprint() -> Int {
  var info = task_vm_info_data_t()
  let count = MemoryLayout.size(ofValue: info) / MemoryLayout<integer_t>.size
  var length = mach_msg_type_number_t(count)
  let status = withUnsafeMutablePointer(to: &info) {
    $0.withMemoryRebound(to: integer_t.self, capacity: count) {
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &length)
    }
  }
  precondition(status == KERN_SUCCESS)
  return Int(info.phys_footprint / 1024)
}

private func cycle(_ seconds: Double) {
  let end = Date(timeIntervalSinceNow: seconds)
  while end.timeIntervalSinceNow > 0 {
    autoreleasepool {
      _ = RunLoop.main.run(mode: .default, before: Date(timeIntervalSinceNow: 0.01))
    }
  }
}


private func run() {
  let direct = CommandLine.arguments.contains("--direct")
  let app = NSApplication.shared
  precondition(app.setActivationPolicy(.prohibited))
  app.finishLaunching()
  let win = ProbeWindow(contentRect: NSRect(x: 80, y: 80, width: 800, height: 500),
                     styleMask: [.titled, .resizable], backing: .buffered, defer: false)
  win.simulateVisibility(true)
  cycle(0.2)
  let baseline = footprint()
  guard let lib = SkwirLibrary.shared else {
    fatalError("Skwir load failed: \(dlerror().map { String(cString: $0) } ?? "missing export")")
  }
  func mount(_ consumer: Consumer) -> SkwirHostView {
    let channel = FlutterMethodChannel(name: "test", binaryMessenger: consumer)
    let view = SkwirHostView(lib, consumer, channel, [
      "width": 800.0, "height": 500.0, "path": ProcessInfo.processInfo.environment["FREYA_HOME"]!,
      "direct": direct
    ])
    view.autoresizingMask = [.width, .height]
    win.contentView!.addSubview(view)
    return view
  }
  let consumer = Consumer()
  var first: SkwirHostView? = mount(consumer)
  cycle(7.0)
  NSLog("Visible=%@ ready=%d frames=%d colors=%d", String(win.occlusionState.contains(.visible)), consumer.ready, consumer.frames, consumer.colors.count)
  precondition(consumer.ready == 1)
  precondition(direct == (first?.subviews.first?.layer is CAMetalLayer))
  if !direct { precondition(consumer.frames > 0 && consumer.colors.count > 4) }
  // Flutter can detach and reinsert the input plane during composition.
  // A same-window reattachment must not trigger a new texture indefinitely.
  let idleStart = consumer.frames
  let container = win.contentView!
  first?.removeFromSuperview()
  container.addSubview(first!)
  let start = clock()
  cycle(1)
  let cpu = Double(clock() - start) / Double(CLOCKS_PER_SEC)
  print("direct=\(direct) baselineKiB=\(baseline) liveKiB=\(footprint()) idleFrames=\(consumer.frames - idleStart) cpuSeconds=\(cpu)")
  if !direct { precondition(consumer.frames - idleStart <= 1, "Reparent caused repeated paints") }
  win.setContentSize(NSSize(width: 720, height: 460))
  cycle(0.5)
  if !direct { precondition(consumer.sizes.count >= 2) }
  win.simulateVisibility(false)
  cycle(0.2)
  let hidden = consumer.frames
  cycle(0.5)
  precondition(consumer.frames == hidden)
  win.simulateVisibility(true)
  cycle(0.5)
  if !direct { precondition(consumer.frames > hidden) }
  let second = Consumer()
  var other: SkwirHostView? = mount(second)
  cycle(0.5)
  precondition(second.ready == 1 && (direct || second.frames > 0))
  consumer.releaseView()
  first?.removeFromSuperview()
  first = nil
  cycle(0.3)
  precondition(consumer.texture == nil)
  second.releaseView()
  other?.removeFromSuperview()
  other = nil
  cycle(0.5)
  precondition(second.texture == nil)
  print("frames=\(consumer.frames) sampledColors=\(consumer.colors.count) detachedKiB=\(footprint())")
}
run()
