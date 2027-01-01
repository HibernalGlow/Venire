import AppKit
import ImageIO
import UniformTypeIdentifiers

@_silgen_name("venire_ptilo_drag_original")
private func cachedOriginal(_ url: UnsafePointer<CChar>) -> UnsafeMutablePointer<CChar>?
@_silgen_name("venire_ptilo_drag_free")
private func freeOriginal(_ path: UnsafeMutablePointer<CChar>)

// The pasteboard retains its provider after the drag session ends. Keep the
// promise writer alive with that provider until the destination finishes.
private final class FileWriter: NSObject, NSFilePromiseProviderDelegate {
    let url: URL
    init(_ url: URL) { self.url = url }
    private let queue = OperationQueue()
    func operationQueue(for filePromiseProvider: NSFilePromiseProvider) -> OperationQueue { queue }
    func filePromiseProvider(_ provider: NSFilePromiseProvider, fileNameForType fileType: String) -> String {
        url.lastPathComponent
    }
    func filePromiseProvider(_ provider: NSFilePromiseProvider, writePromiseTo target: URL,
                             completionHandler: @escaping (Error?) -> Void) {
        guard let path = url.absoluteString.withCString({ cachedOriginal($0) }) else {
            completionHandler(CocoaError(.fileReadUnknown))
            return
        }
        defer { freeOriginal(path) }
        do {
            try FileManager.default.copyItem(at: URL(fileURLWithPath:String(cString:path)), to:target)
            completionHandler(nil)
        } catch { completionHandler(error) }
    }
}

private final class ArtworkPromise: NSFilePromiseProvider {
    override func writableTypes(for pasteboard: NSPasteboard) -> [NSPasteboard.PasteboardType] {
        super.writableTypes(for:pasteboard) + [.URL]
    }
    var link: String = ""
    override func pasteboardPropertyList(forType type: NSPasteboard.PasteboardType) -> Any? {
        if type == .URL { return link }
        return super.pasteboardPropertyList(forType:type)
    }
}

private final class ArtworkSource: NSObject, NSDraggingSource {
    static let shared = ArtworkSource()
    func draggingSession(_ session: NSDraggingSession,
                         sourceOperationMaskFor context: NSDraggingContext) -> NSDragOperation { .copy }

    // Match Flutter's 132-point cover crop and 16-point corners. Never
    // decode a full-size original or fetch remote bytes to paint a drag.
    @MainActor private func thumbnail(_ preview:String?) -> NSImage? {
        guard let preview, let url = URL(string:preview), url.isFileURL,
              let source = CGImageSourceCreateWithURL(url as CFURL, nil) else {return nil}
        let options: [CFString:Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways:true,
            kCGImageSourceCreateThumbnailWithTransform:true,
            kCGImageSourceThumbnailMaxPixelSize:264
        ]
        guard let cg = CGImageSourceCreateThumbnailAtIndex(source,0,options as CFDictionary) else {return nil}
        let size = NSSize(width:132,height:132)
        let src = NSImage(cgImage:cg, size:NSSize(width:cg.width,height:cg.height))
        let side = min(src.size.width,src.size.height)
        let crop = NSRect(x:(src.size.width-side)/2,y:(src.size.height-side)/2,width:side,height:side)
        return NSImage(size:size,flipped:false) { rect in
            NSBezierPath(roundedRect:rect,xRadius:16,yRadius:16).addClip()
            src.draw(in:rect,from:crop,operation:.sourceOver,fraction:1)
            return true
        }
    }

    @MainActor func start(link:String, original:String?, preview:String?) {
        // Only consume the ongoing local left drag. Never synthesize an event.
        guard let event = NSApp.currentEvent, event.type == .leftMouseDragged,
              let window = event.window, window.isKeyWindow, let view = window.contentView,
              let linkURL = URL(string:link) else {return}
        let writer: NSPasteboardWriting
        if let original, let url = URL(string:original),
           let kind = UTType(filenameExtension:url.pathExtension) {
            let file = FileWriter(url)
            let promise = ArtworkPromise(fileType:kind.identifier, delegate:file)
            promise.userInfo = file
            promise.link = link
            writer = promise
        } else { writer = linkURL as NSURL }
        let item = NSDraggingItem(pasteboardWriter:writer)
        let p = view.convert(event.locationInWindow,from:nil)
        let thumb = thumbnail(preview)
        let r:CGFloat = thumb == nil ? 22 : 66
        let image = thumb ?? NSImage(systemSymbolName:"photo", accessibilityDescription:nil)
        item.setDraggingFrame(NSRect(x:p.x-r,y:p.y-r,width:2*r,height:2*r),contents:image)
        view.beginDraggingSession(with:[item], event:event, source:self)
    }
}

@_cdecl("venire_ptilo_begin_drag")
public func beginArtworkDrag(_ link:UnsafePointer<CChar>, _ original:UnsafePointer<CChar>?, _ preview:UnsafePointer<CChar>?) {
    let address = String(cString:link)
    let file = original.map { String(cString:$0) }
    let image = preview.map { String(cString:$0) }
    DispatchQueue.main.async { ArtworkSource.shared.start(link:address, original:file, preview:image) }
}
