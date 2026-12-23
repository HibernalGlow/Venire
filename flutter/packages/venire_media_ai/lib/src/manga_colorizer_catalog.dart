/// Fixed metadata for the optional Manga Light Colorizer generator.
///
/// The SAM encoder is intentionally not part of this descriptor. The reader
/// baseline uses generator-only inference.
final class MangaColorizerModel {
  const MangaColorizerModel({
    required this.id,
    required this.fileName,
    required this.revision,
    required this.sha256,
    required this.sizeBytes,
    required this.downloadUri,
    required this.attribution,
    required this.license,
    required this.licenseUri,
  });

  final String id;
  final String fileName;
  final String revision;
  final String sha256;
  final int sizeBytes;
  final Uri downloadUri;
  final String attribution;
  final String license;
  final Uri licenseUri;
}

abstract final class MangaColorizerCatalog {
  static final generator = MangaColorizerModel(
    id: 'manga-light-colorizer-v6-generator',
    fileName: 'v6_generator.onnx',
    revision: 'a7f6e8c30343379c6526c2a1e9340cf28cd6e222',
    sha256: '48284fcf0b7a606270702630f559af88eecf95bc6cdec1ff8bce8663d12b4bb6',
    sizeBytes: 191335312,
    downloadUri: Uri.https(
      'huggingface.co',
      '/sharky172/manga-light-colorizer/resolve/a7f6e8c30343379c6526c2a1e9340cf28cd6e222/models/v6_generator.onnx',
      {'download': 'true'},
    ),
    attribution: 'sharky172, Manga Light Colorizer',
    license: 'CC BY-NC-SA 4.0',
    licenseUri: Uri.https('creativecommons.org', '/licenses/by-nc-sa/4.0/'),
  );

  static final all = <MangaColorizerModel>[generator];

  static MangaColorizerModel? byId(String? id) {
    for (final model in all) {
      if (model.id == id) return model;
    }
    return null;
  }
}
