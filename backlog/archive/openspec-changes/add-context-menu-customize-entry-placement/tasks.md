# 更多菜单自定义入口可布局
## 1. 共享上下文菜单
- [x] 1.1 「自定义此菜单…」注入为常驻项，支持置顶 / 常规 / 置底、图标条、段内排序，禁止隐藏与折叠；`flutter test test/venire_context_menu_customize_entry_test.dart` 覆盖注入幂等、三种位置与隐藏保护。
- [x] 1.2 自定义面板与菜单同源列出该入口，回调把解析后的定义传回宿主；同一测试覆盖从面板置顶 + 图标条后重新打开菜单渲染为图标条。
- [x] 1.3 底部区段桶顺序改为「行在上、图标条在下」，与面板展示一致。
## 2. Ptilo 详情页
- [x] 2.1 「自定义此菜单…」文案统一为 `kPtiloDetailMoreMenuCustomizeLabel`，菜单行与面板共用。
- [x] 2.2 「自定义详情页与工具区」统一改用 dock / `AppGlyphs.layoutTabs` 字形（更多菜单、溢出菜单、工具条、设置面板、标题图标）。
- [x] 2.3 `flutter test test/ptilo_detail_live_settings_test.dart --plain-name "自定义详情页与工具区"` 与 `dart analyze` 通过。Needs Verification 为真机截图对齐。
## 3. 门禁
- [x] 3.1 `dart analyze` 无新增问题、`openspec validate --specs --strict` 通过。Unknown 为真实双端截图证据。
