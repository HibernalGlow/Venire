/// Venire 主入口可选工作区。启动入口的解析与持久化依赖这几个纯函数，
/// 单独成文件以避免外部配置文件与 SharedPreferences 互相 import。
enum VenireEntry { rossi, ptilo }

VenireEntry? parseVenireEntry(String? value) => switch (value?.trim()) {
  'rossi' => VenireEntry.rossi,
  'ptilo' => VenireEntry.ptilo,
  _ => null,
};

/// 解析优先级：命令行参数 → 编译期 `VENIRE_ENTRY` → 外部配置文件 /
/// 应用内设置（由调用方先合并）→ 构建期默认值 → Rossi。
String resolveVenireEntry({
  required List<String> arguments,
  required String fallback,
  VenireEntry? stored,
  String? override,
}) =>
    (parseVenireEntry(arguments.firstOrNull) ??
            parseVenireEntry(override) ??
            stored ??
            parseVenireEntry(fallback) ??
            VenireEntry.rossi)
        .name;
