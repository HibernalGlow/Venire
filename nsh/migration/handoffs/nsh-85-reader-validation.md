# NSH-85 → coordinator / 84 / 86

入口为 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx`。NSH-84 已支持 pinchScale，生成的 ReaderModule 和控件层定向类型检查通过。NSH-86 可将 Crux 书签查询与切换传给可选的 `bookmarked(index)` 和 `onToggleBookmark(index)`。模式与方向目前只有命令和控件选中态，仍需原生低频状态回送才能显示外部更新。当前桥接没有排序、幻灯片和增强等命令。

打开、重试、选择原像素和 Mod+0 请求 original 与 1 倍，主动切换适配同时复位手势倍率。未把页面变更当作加载完成。显示采样、预览替换和超大图边缘可达性仍需 NSH-87 的真实呈现证据。

见 NSH-85 卡片记录。24 项 Bun 测试和 6 项隔离 headless 契约通过。全工作台检查仍有 NSH-42/46/48 测试的五处 TS2322。仅后台验证，未运行 GUI、截图与性能比较。功能账本位于 `nsh/migration/handoffs/reader-feature-ledger.json`，0 / 105 VERIFIED，无豁免，暂不归档。
