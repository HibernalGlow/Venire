import 'package:flutter/foundation.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

/// 离线测试/夹具专用 Pawchive 样例数据（禁止在生产默认路径作为真实搜索结果返回）。
@visibleForTesting
const List<MediaWork> pawchiveOfflineSeedWorks = [
  MediaWork(
    id: 'fanbox:creator_ptilopsis:8801',
    sourceId: 'pawchive',
    sourceDisplayName: 'Pawchive',
    category: ContentSourceCategory.creatorArchive,
    kind: MediaWorkKind.imageGallery,
    title: 'Fanbox 月度差分合集 · 白面鸮冬日礼服',
    translatedTitle: 'Fanbox Monthly Variants · Ptilopsis Winter Dress',
    artistId: 'fanbox:creator_ptilopsis',
    artistName: '白面鸮画师 (Fanbox)',
    tags: ['ptilopsis', 'fanbox', 'arknights', 'psd', '差分'],
    aspectRatio: 0.74,
    pageCount: 8,
    score: 980,
    bookmarkCount: 980,
    md5: 'prisma_md5_pw_8801',
    creatorService: CreatorArchiveService.fanbox,
    accentTopHex: 0xFF5C4B99,
    accentBottomHex: 0xFF231D42,
    attachments: [
      CreatorPostAttachment(
        name: 'ptilopsis_winter_4k_pack.zip',
        url: 'venire://pawchive/data/pw_8801/pack.zip',
        kind: 'archive',
        sizeBytes: 42800000,
      ),
      CreatorPostAttachment(
        name: 'ptilopsis_layers.psd',
        url: 'venire://pawchive/data/pw_8801/layers.psd',
        kind: 'archive',
        sizeBytes: 86400000,
      ),
    ],
  ),
  MediaWork(
    id: 'patreon:creator_night_rail:8802',
    sourceId: 'pawchive',
    sourceDisplayName: 'Pawchive',
    category: ContentSourceCategory.creatorArchive,
    kind: MediaWorkKind.imageGallery,
    title: 'Patreon 赛博夜景笔刷与原图包',
    translatedTitle: 'Patreon Cyber Night Brushes & Full-Res Pack',
    artistId: 'patreon:creator_night_rail',
    artistName: '夜轨 Atelier (Patreon)',
    tags: ['cyberpunk', 'patreon', 'landscape', 'brushes'],
    aspectRatio: 0.82,
    pageCount: 5,
    score: 760,
    bookmarkCount: 760,
    md5: 'prisma_md5_pw_8802',
    creatorService: CreatorArchiveService.patreon,
    accentTopHex: 0xFF3F51B5,
    accentBottomHex: 0xFF1A2250,
    attachments: [
      CreatorPostAttachment(
        name: 'neon_brushes_2026.abr',
        url: 'venire://pawchive/data/pw_8802/brushes.abr',
        kind: 'archive',
        sizeBytes: 12400000,
      ),
    ],
  ),
];
