import Cocoa

func fail(_ reason: String) -> Never {
    FileHandle.standardError.write(Data((reason + "\n").utf8))
    exit(1)
}

let args = CommandLine.arguments
if args.count == 2 && args[1] == "probe" {
    let info: [String: Any] = [
        "accessibility": AXIsProcessTrusted(),
        "capture": CGPreflightScreenCaptureAccess(),
        "post": CGPreflightPostEventAccess(),
        "lowPower": ProcessInfo.processInfo.isLowPowerModeEnabled,
        "screens": NSScreen.screens.map { ["width": $0.frame.width, "height": $0.frame.height,
                                           "scale": $0.backingScaleFactor] }
    ]
    FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: info))
    exit(0)
}
guard args.count >= 3, let pid = pid_t(args[1]), pid > 0, AXIsProcessTrusted(),
      CGPreflightPostEventAccess() else { fail("Need a PID, command and accessibility permission") }
let target = AXUIElementCreateApplication(pid)
func attribute(_ item: AXUIElement, _ key: CFString) -> CFTypeRef? {
    var value: CFTypeRef?
    guard AXUIElementCopyAttributeValue(item, key, &value) == .success else { return nil }
    return value
}
func window() -> AXUIElement {
    for _ in 0..<500 {
        if let list = attribute(target, kAXWindowsAttribute as CFString) as? [AXUIElement],
           let first = list.first { return first }
        usleep(10_000)
    }
    fail("No accessible reader window")
}
if args[2] == "page" {
    let win = window()
    // Read only the counter from Rosier::name_window, never log the file name.
    guard args.count == 4 else { fail("Expected page counter") }
    var counter = ""
    let deadline = ProcessInfo.processInfo.systemUptime + 5
    while ProcessInfo.processInfo.systemUptime < deadline {
        if let title = attribute(win, kAXTitleAttribute as CFString) as? String {
            let fields = title.components(separatedBy: " — ")
            if fields.count >= 2 {
                counter = fields[fields.count - 2]
                if counter == args[3] { exit(0) }
            }
        }
        usleep(10_000)
    }
    let digits = counter.filter { "0123456789 /-".contains($0) }
    fail("Expected \(args[3]), found counter \(digits)")
}
if args[2] == "size" {
    let win = window()
    var size = CGSize(width: 1280, height: 800)
    let key = kAXSizeAttribute as CFString
    guard AXUIElementSetAttributeValue(win, key, AXValueCreate(.cgSize, &size)!) == .success
    else { fail("Cannot resize window") }
    for _ in 0..<100 {
        var actual = CGSize.zero
        if let result = attribute(win, key),
           AXValueGetValue(result as! AXValue, .cgSize, &actual), actual == size { exit(0) }
        usleep(10_000)
    }
    fail("Wrong window size")
}
let keys: [String: CGKeyCode] = ["right":124, "left":123, "home":115, "end":119,
                                "zero":29, "b":11, "v":9]
if let code = keys[args[2]] {
    guard NSWorkspace.shared.frontmostApplication?.processIdentifier != pid else {
        fail("Background testing requires a non-active reader")
    }
    let count = args.count == 4 ? Int(args[3]) ?? 0 : 1
    guard (1...30).contains(count) else { fail("Bad repeat count") }
    for i in 0..<count {
        if i > 0 { usleep(32_000) }
        for down in [true,false] {
            guard let event = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: down)
            else { fail("Cannot create key event") }
            event.flags = (123...126).contains(code) ? [.maskNumericPad, .maskSecondaryFn] : []
            event.postToPid(pid)
            if down { usleep(8_000) }
        }
    }
    exit(0)
}
fail("Unknown input")
