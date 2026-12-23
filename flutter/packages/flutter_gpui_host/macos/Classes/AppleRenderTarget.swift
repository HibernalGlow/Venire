import Foundation
import CoreVideo
import Metal

/// Allocates Flutter-compatible IOSurface-backed BGRA pixel buffers and wraps
/// them as Metal textures via CVMetalTextureCache.
public enum GpuiAppleRenderTarget {
  public static func pool(width: Int, height: Int, minimum: Int) -> CVPixelBufferPool? {
    let attributes: [CFString: Any] = [
      kCVPixelBufferPixelFormatTypeKey: kCVPixelFormatType_32BGRA,
      kCVPixelBufferWidthKey: width,
      kCVPixelBufferHeightKey: height,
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

  public static func wrap(_ buffer: CVPixelBuffer, cache: CVMetalTextureCache) -> CVMetalTexture? {
    var wrapped: CVMetalTexture?
    let status = CVMetalTextureCacheCreateTextureFromImage(
      nil, cache, buffer, nil, .bgra8Unorm,
      CVPixelBufferGetWidth(buffer), CVPixelBufferGetHeight(buffer), 0, &wrapped)
    return status == kCVReturnSuccess ? wrapped : nil
  }
}

/// One GPU submission at a time. Flutter can hold the previous front buffer
/// while the producer writes the next one, with at most three pool allocations.
public final class GpuiAppleFramePool {
  private let cache: CVMetalTextureCache
  private var pool: CVPixelBufferPool?
  private var size = CGSize.zero
  private let limit = [kCVPixelBufferPoolAllocationThresholdKey: 3] as CFDictionary

  public init?(device: MTLDevice) {
    var value: CVMetalTextureCache?
    guard CVMetalTextureCacheCreate(nil, nil, device, nil, &value) == kCVReturnSuccess,
          let value else { return nil }
    cache = value
  }

  public struct Frame {
    public let buffer: CVPixelBuffer
    public let wrapper: CVMetalTexture
    public let texture: MTLTexture
  }

  /// Drops the allocation pool on occlusion. Flutter and an in-flight command
  /// may still own individual frames, which remain valid until released.
  public func discardBuffers() {
    pool = nil
    size = .zero
    CVMetalTextureCacheFlush(cache, 0)
  }

  public func next(width: Int, height: Int) -> Frame? {
    guard width > 0, height > 0 else { return nil }
    let nextSize = CGSize(width: width, height: height)
    if pool == nil || nextSize != size {
      CVMetalTextureCacheFlush(cache, 0)
      pool = GpuiAppleRenderTarget.pool(width: width, height: height, minimum: 1)
      size = nextSize
    }
    var buffer: CVPixelBuffer?
    guard let pool,
          CVPixelBufferPoolCreatePixelBufferWithAuxAttributes(nil, pool, limit, &buffer)
            == kCVReturnSuccess, let buffer,
          let wrapper = GpuiAppleRenderTarget.wrap(buffer, cache: cache),
          let texture = CVMetalTextureGetTexture(wrapper) else { return nil }
    return Frame(buffer: buffer, wrapper: wrapper, texture: texture)
  }
}
