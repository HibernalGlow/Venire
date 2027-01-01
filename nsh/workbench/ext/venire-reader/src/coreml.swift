import Foundation

// All borrowed pointers stay alive on the calling reader worker until signal.
// No Swift UI runtime, temporary image files or main queue callbacks.
private final class ReaderMLJob: @unchecked Sendable {
    let done = DispatchSemaphore(value: 0)
    let stop: UnsafeRawPointer
    let check: @convention(c) (UnsafeRawPointer) -> Bool
    let input: UnsafeRawPointer
    let output: UnsafeMutableRawPointer
    var failure: String?

    init(_ stop: UnsafeRawPointer, _ check: @escaping @convention(c) (UnsafeRawPointer) -> Bool,
         _ input: UnsafeRawPointer, _ output: UnsafeMutableRawPointer) {
        self.stop = stop
        self.check = check
        self.input = input
        self.output = output
    }

    func run(path: String, width: Int, height: Int, block: Int, shrink: Int, scale: Int, crop: Int) async throws {
        if check(stop) { throw CancellationError() }
        var config: [String: Any] = ["blockSize": block, "shrinkSize": shrink, "scale": scale]
        if crop > 0 {
            config["outputCrop"] = crop
            config["inputBias"] = 0.0
        }
        guard let model = try await ModelManager.shared.loadModel(
            fromPath: path, type: "multiarray", config: config
        ) as? MultiArrayModel else {
            throw CoreMLUpscaleError.modelLoadFailed(path)
        }
        // Rust owns both buffers until the worker signals completion. Avoid
        // full-page CGImage copies and Core Graphics raster scratch buffers.
        let bytes = Data(bytesNoCopy: UnsafeMutableRawPointer(mutating: input),
                         count: width * height * 4, deallocator: .none)
        let target = UnsafeMutableRawBufferPointer(start: output, count: width * height * scale * scale * 4)
        try await model.processRGBA(bytes, width: width, height: height, output: target,
                                    cancelled: { self.check(self.stop) })
    }
}

@_cdecl("venire_reader_coreml")
public func readerCoreML(_ path: UnsafePointer<CChar>, _ input: UnsafeRawPointer,
    _ output: UnsafeMutableRawPointer, _ width: Int, _ height: Int, _ block: Int,
    _ shrink: Int, _ scale: Int, _ crop: Int, _ stop: UnsafeRawPointer,
    _ check: @escaping @convention(c) (UnsafeRawPointer) -> Bool,
    _ message: UnsafeMutablePointer<CChar>, _ capacity: Int) -> Bool {
    let job = ReaderMLJob(stop, check, input, output)
    let name = String(cString: path)
    Task.detached {
        defer { job.done.signal() }
        do {
            try await job.run(path: name, width: width, height: height, block: block,
                              shrink: shrink, scale: scale, crop: crop)
        } catch {
            job.failure = error.localizedDescription
        }
    }
    job.done.wait()
    if let error = job.failure {
        _ = error.withCString { strlcpy(message, $0, capacity) }
        return false
    }
    return true
}

@_cdecl("venire_reader_coreml_release")
public func readerCoreMLRelease() {
    let done = DispatchSemaphore(value: 0)
    Task.detached {
        await ModelManager.shared.clearCache()
        done.signal()
    }
    done.wait()
}
