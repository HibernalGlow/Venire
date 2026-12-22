import Foundation
import CoreVideo
import Metal

/// Both the page presenter and GPUI render into Flutter-compatible IOSurfaces.
/// No AppKit or UIKit lifecycle is required by the allocator.
enum AppleRenderTarget {
  static func pool(width: Int, height: Int, minimum: Int) -> CVPixelBufferPool? {
    let attributes: [CFString: Any] = [
      kCVPixelBufferPixelFormatTypeKey: kCVPixelFormatType_32BGRA,
      kCVPixelBufferWidthKey: width, kCVPixelBufferHeightKey: height,
      kCVPixelBufferIOSurfacePropertiesKey: [:] as [String: Any],
      kCVPixelBufferMetalCompatibilityKey: true,
      kCVPixelBufferCGImageCompatibilityKey: true,
    ]
    var pool: CVPixelBufferPool?
    let options = [kCVPixelBufferPoolMinimumBufferCountKey: minimum] as CFDictionary
    guard CVPixelBufferPoolCreate(nil, options, attributes as CFDictionary, &pool)
      == kCVReturnSuccess else { return nil }
    return pool
  }

  static func wrap(_ buffer: CVPixelBuffer, cache: CVMetalTextureCache) -> CVMetalTexture? {
    var wrapped: CVMetalTexture?
    let status = CVMetalTextureCacheCreateTextureFromImage(
      nil, cache, buffer, nil, .bgra8Unorm,
      CVPixelBufferGetWidth(buffer), CVPixelBufferGetHeight(buffer), 0, &wrapped)
    return status == kCVReturnSuccess ? wrapped : nil
  }
}

/// One GPU submission at a time. Flutter can hold the previous front buffer
/// while the producer writes the next one, with at most three pool allocations.
final class AppleFramePool {
  private let cache: CVMetalTextureCache
  private var pool: CVPixelBufferPool?
  private var size = CGSize.zero
  private let limit = [kCVPixelBufferPoolAllocationThresholdKey: 3] as CFDictionary

  init?(device: MTLDevice) {
    var value: CVMetalTextureCache?
    guard CVMetalTextureCacheCreate(nil, nil, device, nil, &value) == kCVReturnSuccess,
          let value else { return nil }
    cache = value
  }

  struct Frame {
    let buffer: CVPixelBuffer
    let wrapper: CVMetalTexture
    let texture: MTLTexture
  }

  // Drop the allocation pool on occlusion. Flutter and an in-flight command
  // may still own individual frames, which remain valid until released.
  func discardBuffers() {
    pool = nil
    size = .zero
    CVMetalTextureCacheFlush(cache, 0)
  }

  func next(width: Int, height: Int) -> Frame? {
    guard width > 0, height > 0 else { return nil }
    let nextSize = CGSize(width: width, height: height)
    if pool == nil || nextSize != size {
      CVMetalTextureCacheFlush(cache, 0)
      pool = AppleRenderTarget.pool(width: width, height: height, minimum: 1)
      size = nextSize
    }
    var buffer: CVPixelBuffer?
    guard let pool,
          CVPixelBufferPoolCreatePixelBufferWithAuxAttributes(nil, pool, limit, &buffer)
            == kCVReturnSuccess, let buffer,
          let wrapper = AppleRenderTarget.wrap(buffer, cache: cache),
          let texture = CVMetalTextureGetTexture(wrapper) else { return nil }
    return Frame(buffer: buffer, wrapper: wrapper, texture: texture)
  }
}
