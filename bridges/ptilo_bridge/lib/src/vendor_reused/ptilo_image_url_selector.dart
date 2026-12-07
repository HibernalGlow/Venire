/// Adapted from `vendor/freepiv/lib/core/utils/illust_image_url.dart`.
/// Centralizes Pixiv image quality fallback chains for feed cards, detail
/// viewers, and placeholders so UI modules do not duplicate fallback order.
enum PtiloPreviewImageQuality { medium, large }

enum PtiloViewerImageQuality { large, original }

final class PtiloImageUrlSet {
  const PtiloImageUrlSet({
    this.squareMedium,
    this.medium,
    this.large,
    this.original,
  });

  final String? squareMedium;
  final String? medium;
  final String? large;
  final String? original;
}

String selectPtiloPreviewImageUrl(
  PtiloImageUrlSet urls,
  PtiloPreviewImageQuality quality,
) {
  return switch (quality) {
    PtiloPreviewImageQuality.medium => _firstNonEmpty([
      urls.medium,
      urls.large,
      urls.original,
      urls.squareMedium,
    ]),
    PtiloPreviewImageQuality.large => _firstNonEmpty([
      urls.large,
      urls.medium,
      urls.original,
      urls.squareMedium,
    ]),
  };
}

String selectPtiloViewerImageUrl(
  PtiloImageUrlSet urls,
  PtiloViewerImageQuality quality, {
  String? singlePageOriginalUrl,
}) {
  return switch (quality) {
    PtiloViewerImageQuality.large => _firstNonEmpty([
      urls.large,
      urls.medium,
      singlePageOriginalUrl,
      urls.original,
      urls.squareMedium,
    ]),
    PtiloViewerImageQuality.original => _firstNonEmpty([
      singlePageOriginalUrl,
      urls.original,
      urls.large,
      urls.medium,
      urls.squareMedium,
    ]),
  };
}

String selectPtiloPlaceholderImageUrl(PtiloImageUrlSet urls) {
  return _firstNonEmpty([
    urls.medium,
    urls.squareMedium,
    urls.large,
    urls.original,
  ]);
}

String _firstNonEmpty(Iterable<String?> candidates) {
  for (final url in candidates) {
    if (url != null && url.isNotEmpty) return url;
  }
  return '';
}
