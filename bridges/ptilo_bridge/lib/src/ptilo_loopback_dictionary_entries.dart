part of 'ptilo_core_transport.dart';

/// Deterministic loopback dictionary seed used by bridge/widget tests.
///
/// Mirrors the real Rust contract: Pixiv rows carry multi-label `categories`
/// and Danbooru rows carry aliases plus wiki `otherNames`.
List<Map<String, Object?>> _loopbackDictionaryPresets() => [
  {
    'id': 'ffdkj_pixiv',
    'site': 'pixiv',
    'inputFormat': 'ffdkj_pixiv_sqlite',
    'title': 'Pixiv 中文标签词典 (ffdkj)',
    'description': '每日更新 ~16.9 万条 Pixiv 日/英/中对照标签 (SQLite)',
    'approxSizeMb': 15,
    'recommended': true,
    'urls': [
      'https://raw.githubusercontent.com/ffdkj/Pixiv_Tag-Chinese-English-Translation-Table/main/tag.sqlite',
    ],
  },
  {
    'id': 'ffdkj_danbooru',
    'site': 'danbooru',
    'inputFormat': 'ffdkj_danbooru_sqlite',
    'title': 'Danbooru 中文标签词典 (ffdkj)',
    'description': '约 34.2 万条 Danbooru 标签中英文对照与分类 (SQLite)',
    'approxSizeMb': 25,
    'recommended': true,
    'urls': [
      'https://raw.githubusercontent.com/ffdkj/ffdkj-Danbooru_Tag-Chinese-English-Translation-Table/main/tag.sqlite',
    ],
  },
  {
    'id': 'deepghs_e621',
    'site': 'e621',
    'inputFormat': 'deepghs_site_tags_sqlite',
    'title': 'e621 站点标签库 (deepghs/site_tags)',
    'description': 'HuggingFace deepghs/site_tags e621.net 全量标签库',
    'approxSizeMb': 281,
    'recommended': false,
    'urls': [
      'https://huggingface.co/datasets/deepghs/site_tags/resolve/main/e621.net/tags.sqlite',
    ],
  },
  {
    'id': 'deepghs_danbooru_wiki',
    'site': 'danbooru',
    'inputFormat': 'danbooru_wiki_pages_csv',
    'title': 'Danbooru Wiki Other names (deepghs/danbooru_wikis_full)',
    'description': '约 68 MB Wiki 页 CSV，含跨站 other_names',
    'approxSizeMb': 68,
    'recommended': true,
    'urls': [
      'https://huggingface.co/datasets/deepghs/danbooru_wikis_full/resolve/main/wiki_pages.csv',
    ],
  },
  {
    'id': 'deepghs_danbooru_alias',
    'site': 'danbooru',
    'inputFormat': 'danbooru_tag_aliases_csv',
    'title': 'Danbooru Tag Aliases (deepghs/danbooru_wikis_full)',
    'description': '约 3.7 MB 别名表（仅 active）',
    'approxSizeMb': 4,
    'recommended': true,
    'urls': [
      'https://huggingface.co/datasets/deepghs/danbooru_wikis_full/resolve/main/tag_aliases.csv',
    ],
  },
];

List<_LoopbackDictEntry> _loopbackDictionaryEntries() => [
  _LoopbackDictEntry(
    site: 'pixiv',
    rawTag: '初音ミク',
    canonicalTag: '初音ミク',
    category: 'character',
    postCount: 245000,
    description: 'Crypton Future Media virtual singer Hatsune Miku.',
    enName: 'Hatsune Miku',
    zhName: '初音未来',
    aliases: ['miku', 'hatsune_miku'],
  ),
  _LoopbackDictEntry(
    site: 'pixiv',
    rawTag: '風景',
    canonicalTag: '風景',
    category: 'general',
    postCount: 185000,
    description: 'Natural or urban scenery illustrations.',
    enName: 'scenery',
    zhName: '风景',
  ),
  _LoopbackDictEntry(
    site: 'danbooru',
    rawTag: 'hatsune_miku',
    canonicalTag: 'hatsune_miku',
    category: 'character',
    postCount: 151152,
    description: 'Vocaloid character.',
    enName: 'Hatsune Miku',
    zhName: '初音未来',
    aliases: ['miku'],
    otherNames: ['初音ミク'],
  ),
  _LoopbackDictEntry(
    site: 'danbooru',
    rawTag: 'blue_eyes',
    canonicalTag: 'blue_eyes',
    category: 'general',
    postCount: 2581527,
    description: 'Characters depicted with blue irides.',
    enName: 'blue eyes',
    zhName: '蓝瞳',
    aliases: ['aqua_eyes'],
  ),
  _LoopbackDictEntry(
    site: 'e621',
    rawTag: 'feral',
    canonicalTag: 'feral',
    category: 'species',
    postCount: 420000,
    description: 'Non-anthropomorphic anatomy.',
    enName: 'feral',
    zhName: '兽态',
  ),
];
