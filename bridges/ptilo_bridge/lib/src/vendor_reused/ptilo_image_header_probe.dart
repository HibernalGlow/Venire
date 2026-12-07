import 'dart:typed_data';

/// Adapted from `vendor/freepiv/lib/core/media/image_size_from_header.dart`
/// into pure Dart (no `dart:ui` dependency) so both `bridges/ptilo_bridge` and
/// `module_ptilo` can probe JPEG/PNG/GIF/WebP dimensions from the first 64 KB
/// without full image decoding.
const int ptiloImageHeaderProbeLimit = 64 * 1024;

typedef PtiloImageDimensions = ({int width, int height});

PtiloImageDimensions? probeImageDimensionsFromHeader(Uint8List bytes) {
  if (bytes.length < 4) return null;
  if (bytes[0] == 0xFF && bytes[1] == 0xD8) return _jpeg(bytes);
  if (bytes[0] == 0x89 &&
      bytes[1] == 0x50 &&
      bytes[2] == 0x4E &&
      bytes[3] == 0x47) {
    return _png(bytes);
  }
  if (bytes[0] == 0x47 && bytes[1] == 0x49 && bytes[2] == 0x46) {
    return _gif(bytes);
  }
  if (bytes[0] == 0x52 &&
      bytes[1] == 0x49 &&
      bytes[2] == 0x46 &&
      bytes[3] == 0x46) {
    return _webp(bytes);
  }
  return null;
}

PtiloImageDimensions? _dims(int width, int height) =>
    width > 0 && height > 0 ? (width: width, height: height) : null;

int _be16(Uint8List b, int at) => (b[at] << 8) | b[at + 1];
int _le16(Uint8List b, int at) => b[at] | (b[at + 1] << 8);
int _be32(Uint8List b, int at) =>
    (b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3];
int _le24(Uint8List b, int at) =>
    b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);

PtiloImageDimensions? _jpeg(Uint8List b) {
  var at = 2;
  while (at < b.length) {
    if (b[at] != 0xFF) return null;
    while (at < b.length && b[at] == 0xFF) {
      at++;
    }
    if (at >= b.length) return null;
    final marker = b[at++];
    if (marker == 0x00 ||
        marker == 0x01 ||
        (marker >= 0xD0 && marker <= 0xD9)) {
      continue;
    }
    if (at + 2 > b.length) return null;
    final length = _be16(b, at);
    if (length < 2) return null;
    if (marker >= 0xC0 &&
        marker <= 0xCF &&
        marker != 0xC4 &&
        marker != 0xC8 &&
        marker != 0xCC) {
      if (at + 7 > b.length) return null;
      return _dims(_be16(b, at + 5), _be16(b, at + 3));
    }
    if (marker == 0xDA) return null;
    at += length;
  }
  return null;
}

PtiloImageDimensions? _png(Uint8List b) {
  if (b.length < 24) return null;
  if (b[12] != 0x49 || b[13] != 0x48 || b[14] != 0x44 || b[15] != 0x52) {
    return null;
  }
  return _dims(_be32(b, 16), _be32(b, 20));
}

PtiloImageDimensions? _gif(Uint8List b) {
  if (b.length < 10) return null;
  return _dims(_le16(b, 6), _le16(b, 8));
}

PtiloImageDimensions? _webp(Uint8List b) {
  if (b.length < 16) return null;
  if (b[8] != 0x57 || b[9] != 0x45 || b[10] != 0x42 || b[11] != 0x50) {
    return null;
  }
  final kind = String.fromCharCodes(b.sublist(12, 16));
  const data = 20;
  switch (kind) {
    case 'VP8 ':
      if (b.length < data + 10) return null;
      if (b[data + 3] != 0x9D || b[data + 4] != 0x01 || b[data + 5] != 0x2A) {
        return null;
      }
      return _dims(_le16(b, data + 6) & 0x3FFF, _le16(b, data + 8) & 0x3FFF);
    case 'VP8L':
      if (b.length < data + 5) return null;
      if (b[data] != 0x2F) return null;
      final bits =
          b[data + 1] |
          (b[data + 2] << 8) |
          (b[data + 3] << 16) |
          (b[data + 4] << 24);
      return _dims((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1);
    case 'VP8X':
      if (b.length < data + 10) return null;
      return _dims(_le24(b, data + 4) + 1, _le24(b, data + 7) + 1);
  }
  return null;
}
