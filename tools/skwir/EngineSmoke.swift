// Appended to SkwirFactory.swift only in the integration test. Unlike a fake
// registry this runs Flutter's platform-view compositor, including reparenting.

private func footprintKiB() -> UInt64 {
  var info = task_vm_info_data_t()
  let capacity = MemoryLayout.size(ofValue: info) / MemoryLayout<integer_t>.size
  var length = mach_msg_type_number_t(capacity)
  let status = withUnsafeMutablePointer(to: &info) {
    $0.withMemoryRebound(to: integer_t.self, capacity: capacity) {
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &length)
    }
  }
  precondition(status == KERN_SUCCESS)
  return info.phys_footprint / 1024
}

extension SkwirHostView {
  fileprivate static func check(_ window: NSWindow, direct: Bool, mounted: Bool) {
    let live = views.objectEnumerator()?.allObjects.compactMap { $0 as? SkwirHostView } ?? []
    precondition(live.count == (mounted ? 1 : 0), "Unexpected GPUI instance count")
    guard let view = live.first else { return }
    precondition(view.window === window)
    precondition((view.input?.layer is CAMetalLayer) == direct)
    if direct { return }
    guard let pixel = view.front.copyPixelBuffer()?.takeRetainedValue() else {
      fatalError("Missing texture")
    }
    let size = window.contentView!.convertToBacking(window.contentView!.bounds).size
    let width = CVPixelBufferGetWidth(pixel), height = CVPixelBufferGetHeight(pixel)
    print("surface=\(width)x\(height)")
    precondition(width == Int(size.width) && height == Int(size.height))
  }
}

private func probe() {
  let app = NSApplication.shared
  precondition(app.setActivationPolicy(.prohibited))
  app.finishLaunching()
  let win = ProbeWindow(contentRect: NSRect(x: 80, y: 80, width: 800, height: 500),
                        styleMask: [.titled, .resizable], backing: .buffered, defer: false)
  let controller = FlutterViewController(project: FlutterDartProject(precompiledDartBundle: Bundle.main))
  SkwirFactory.install(controller.engine)
  let channel = FlutterMethodChannel(name: "probe", binaryMessenger: controller.engine.binaryMessenger)
  var start = clock()
  let direct = CommandLine.arguments.contains("--direct")
  channel.setMethodCallHandler { call, result in
    let ticks = clock()
    print("\(call.method) footprintKiB=\(footprintKiB()) cpuTicks=\(ticks)")
    switch call.method {
    case "baseline": break
    case "resize":
      SkwirHostView.check(win, direct: direct, mounted: true)
      win.setContentSize(NSSize(width: 660, height: 430))
    case "settled":
      SkwirHostView.check(win, direct: direct, mounted: true)
      start = ticks
    case "idle":
      let cpu = Double(ticks - start) / Double(CLOCKS_PER_SEC)
      print("idleCpuSeconds=\(cpu)")
      precondition(cpu < 0.5, "Possible texture recomposition loop during two idle seconds")
      if CommandLine.arguments.contains("--exit-live") { exit(0) }
    case "hidden":
      SkwirHostView.check(win, direct: direct, mounted: false)
      exit(0)
    default: fatalError(call.method)
    }
    result(nil)
  }
  win.contentViewController = controller
  win.setContentSize(NSSize(width: 800, height: 500))
  // AppKit skips appearance callbacks for our permanently offscreen window.
  // FlutterViewController starts its engine in viewWillAppear.
  controller.viewWillAppear()
  win.simulateVisibility(true)
  DispatchQueue.main.asyncAfter(deadline: .now() + 60) { fatalError("Missing Flutter callback") }
  RunLoop.main.run()
}
probe()
