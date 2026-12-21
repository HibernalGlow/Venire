// Report only a visible, non-transient window belonging to our child process.
import CoreGraphics
guard CommandLine.arguments.count == 2, let pid = Int(CommandLine.arguments[1]) else { exit(2) }
let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
guard let windows = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]]
else { exit(1) }
for item in windows where item["kCGWindowOwnerPID"] as? Int == pid {
  guard let id = item["kCGWindowNumber"] as? Int, let bounds = item["kCGWindowBounds"] as? [String: Any],
        let width = bounds["Width"] as? Int, let height = bounds["Height"] as? Int,
        width > 320, height > 240 else { continue }
  print(id, width, height)
}
