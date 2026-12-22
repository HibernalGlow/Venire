// No NSApplication, Flutter engine or NSWindow. Exercise the production
// IOSurface path, including buffer pressure, resizing and GPU completion.
import CoreVideo
import Foundation
import Metal

@main
struct FramePoolTests {
  static func main() {
    guard let device = MTLCreateSystemDefaultDevice(),
          let queue = device.makeCommandQueue(),
          let pool = AppleFramePool(device: device) else {
      print("A Metal device is required")
      exit(1)
    }
    precondition(pool.next(width: 0, height: 8) == nil)
    precondition(pool.next(width: 8, height: -1) == nil)
    autoreleasepool {
      let held = (0..<3).map { _ in pool.next(width: 64, height: 32)! }
      withExtendedLifetime(held) {
        precondition(pool.next(width: 64, height: 32) == nil)
        pool.discardBuffers()
        // A new pool must be usable even if all old slots are still leased.
        let resumed = pool.next(width: 64, height: 32)!
        for frame in held {
          precondition(frame.buffer !== resumed.buffer)
          precondition(CVPixelBufferGetIOSurface(frame.buffer) != nil)
          precondition(frame.texture.pixelFormat == .bgra8Unorm)
          precondition(frame.texture.width == 64 && frame.texture.height == 32)
        }
      }
    }
    let frame = pool.next(width: 64, height: 32)!
    let pass = MTLRenderPassDescriptor()
    let target = pass.colorAttachments[0]!
    target.texture = frame.texture
    target.loadAction = .clear
    target.storeAction = .store
    target.clearColor = MTLClearColorMake(1, 0, 0, 1)
    let command = queue.makeCommandBuffer()!
    command.makeRenderCommandEncoder(descriptor: pass)!.endEncoding()
    let resized = pool.next(width: 48, height: 16)!
    precondition(resized.texture.width == 48 && resized.texture.height == 16)
    command.commit()
    command.waitUntilCompleted()
    precondition(command.status == .completed)
    // Readback is confined to this test.
    precondition(CVPixelBufferLockBaseAddress(frame.buffer, .readOnly) == kCVReturnSuccess)
    defer { CVPixelBufferUnlockBaseAddress(frame.buffer, .readOnly) }
    precondition(CVPixelBufferGetBaseAddress(frame.buffer)!.load(as: UInt32.self) == 0xffff0000)
    print("IOSurface pool, resize, Metal render and BGRA pixel passed")
  }
}
