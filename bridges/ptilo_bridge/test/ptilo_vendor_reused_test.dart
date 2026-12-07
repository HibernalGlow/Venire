import 'dart:typed_data';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  group('probeImageDimensionsFromHeader (freepiv reuse)', () {
    test('extracts PNG dimensions from IHDR header', () {
      final png = Uint8List.fromList([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
        0x00, 0x00, 0x00, 0x0D, // IHDR length
        0x49, 0x48, 0x44, 0x52, // "IHDR"
        0x00, 0x00, 0x06, 0x40, // width = 1600
        0x00, 0x00, 0x09, 0x60, // height = 2400
      ]);
      final dims = probeImageDimensionsFromHeader(png);
      expect(dims, isNotNull);
      expect(dims!.width, 1600);
      expect(dims.height, 2400);
    });

    test('extracts GIF dimensions from logical screen descriptor', () {
      final gif = Uint8List.fromList([
        0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // GIF89a
        0x20, 0x03, // width = 800 (LE)
        0x58, 0x02, // height = 600 (LE)
      ]);
      final dims = probeImageDimensionsFromHeader(gif);
      expect(dims, isNotNull);
      expect(dims!.width, 800);
      expect(dims.height, 600);
    });
  });

  group('selectPtilo*ImageUrl (freepiv reuse)', () {
    const urls = PtiloImageUrlSet(
      squareMedium: 'https://cdn.example.invalid/sq.jpg',
      medium: 'https://cdn.example.invalid/med.jpg',
      large: 'https://cdn.example.invalid/large.jpg',
      original: 'https://cdn.example.invalid/orig.png',
    );

    test('follows preview and viewer quality fallback order', () {
      expect(
        selectPtiloPreviewImageUrl(urls, PtiloPreviewImageQuality.medium),
        'https://cdn.example.invalid/med.jpg',
      );
      expect(
        selectPtiloPreviewImageUrl(urls, PtiloPreviewImageQuality.large),
        'https://cdn.example.invalid/large.jpg',
      );
      expect(
        selectPtiloViewerImageUrl(
          urls,
          PtiloViewerImageQuality.original,
          singlePageOriginalUrl: 'https://cdn.example.invalid/single_orig.png',
        ),
        'https://cdn.example.invalid/single_orig.png',
      );
      expect(
        selectPtiloPlaceholderImageUrl(urls),
        'https://cdn.example.invalid/med.jpg',
      );
    });
  });

  group('PtiloBackendRoutingConfig.vendorPixivRustFirst', () {
    test('routes Pixiv and local Rust domains to Rust', () {
      const cfg = PtiloBackendRoutingConfig.vendorPixivRustFirst;
      expect(cfg.shouldRouteToRust('feed.home'), isTrue);
      expect(cfg.shouldRouteToRust('ranking.feed'), isTrue);
      expect(cfg.shouldRouteToRust('search.illustrations'), isTrue);
      expect(cfg.shouldRouteToRust('illustration.detail'), isTrue);
      expect(cfg.shouldRouteToRust('novel.read'), isTrue);
      expect(cfg.shouldRouteToRust('gesture.recognize'), isTrue);
      expect(cfg.shouldRouteToRust('sync.now'), isTrue);
      expect(cfg.isRustOnly('sync.now'), isTrue);
      expect(cfg.isRustOnly('local_ranking.list'), isTrue);
      expect(cfg.isRustOnly('search.presets.list'), isTrue);
      expect(cfg.isRustOnly('search.history.list'), isTrue);
    });
  });
}
