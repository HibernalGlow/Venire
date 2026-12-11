/// Shaft ncnn 模型目录（移植自 vendor/ptilo MediaAI `ShaftModelCatalog`）。
/// 模型统一位于 `<modelsDir>/ncnn/<assetDir>/`，其中 modelsDir 由宿主经
/// freya_core 解析为 `~/.freya/shared/models` 后注入，本包不自行推导。
library;

enum ShaftTool { realcugan, realsr, rife, rembg }

final class ShaftModel {
  const ShaftModel({
    required this.id,
    required this.tool,
    required this.assetDir,
    required this.files,
    required this.sizeLabel,
    this.downloadUrl,
  });

  final String id;
  final ShaftTool tool;
  final String assetDir;
  final List<String> files;
  final String sizeLabel;

  /// null 表示需宿主自带或手动导入。
  final String? downloadUrl;
}

abstract final class ShaftModelCatalog {
  static const _release =
      'https://github.com/CeuiLiSA/Pixiv-Shaft/releases/download/v4.5.1';

  static const realEsrganAnime = ShaftModel(
    id: 'realesrgan_anime',
    tool: ShaftTool.realsr,
    assetDir: 'models-Real-ESRGANv3-anime',
    files: ['x2.bin', 'x2.param'],
    sizeLabel: '4MB',
  );

  static const realCuganPro = ShaftModel(
    id: 'realcugan_pro',
    tool: ShaftTool.realcugan,
    assetDir: 'models-pro',
    files: ['up2x-no-denoise.bin', 'up2x-no-denoise.param'],
    sizeLabel: '4MB',
  );

  static const realCuganSe = ShaftModel(
    id: 'realcugan_se',
    tool: ShaftTool.realcugan,
    assetDir: 'models-se',
    files: ['up2x-denoise1x.bin', 'up2x-denoise1x.param'],
    sizeLabel: '4MB',
  );

  static const u2netp = ShaftModel(
    id: 'rembg_u2netp',
    tool: ShaftTool.rembg,
    assetDir: 'u2netp',
    files: ['u2netp.param', 'u2netp.bin'],
    sizeLabel: '4MB',
  );

  static const isnetAnime = ShaftModel(
    id: 'rembg_isnet_anime',
    tool: ShaftTool.rembg,
    assetDir: 'isnet-anime',
    files: ['isnet-anime.param', 'isnet-anime.bin'],
    sizeLabel: '84MB',
    downloadUrl: '$_release/isnet-anime.zip',
  );

  static const rifeV46 = ShaftModel(
    id: 'rife_v4_6',
    tool: ShaftTool.rife,
    assetDir: 'rife-v4.6',
    files: ['flownet.param', 'flownet.bin'],
    sizeLabel: '11MB',
    downloadUrl: '$_release/rife-v4.6.zip',
  );

  static const all = [
    realEsrganAnime,
    realCuganPro,
    realCuganSe,
    u2netp,
    isnetAnime,
    rifeV46,
  ];

  static ShaftModel? byId(String? id) {
    for (final m in all) {
      if (m.id == id) return m;
    }
    return null;
  }
}
