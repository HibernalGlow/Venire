// Appended to Rossi's macOS probe helpers by flutter_compare.py.
func libraryHash(_ path: String) throws -> String {
    let data = try Data(contentsOf: URL(fileURLWithPath: path))
    return SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
}
let portrait = makeBuffer(width: height, height: width)
var runs: [[String: Any]] = []
let opened = DispatchTime.now().uptimeNanoseconds
let pageCount = openSource()
let openMs = Double(DispatchTime.now().uptimeNanoseconds - opened) / 1e6
precondition(pageCount == 40)
for (label, page) in [("open", 0), ("next", 1), ("back", 0)] {
    let frame = page == 0 ? buffer : portrait
    let elapsed = present(page, destination: frame)
    let stats = probe()
    runs.append(["operation": label, "ms": elapsed + (label == "open" ? openMs : 0),
        "showMs": elapsed, "stats": stats,
        "width": CVPixelBufferGetWidth(frame), "height": CVPixelBufferGetHeight(frame)])
}
let report: [String:Any] = ["runs": runs, "library": primary.librarySHA256, "openMs": openMs]
try JSONSerialization.data(withJSONObject: report).write(to: URL(fileURLWithPath: output))
