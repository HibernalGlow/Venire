# 20261230-r182_hel-port-setkit-b

- **任务**: `V29-R182-HEL-PORT-SETKIT-B`（`venire_settings_kit` 搜索、Scroll Spy、吸顶目录胶囊、WebDAV 表单 1:1 复刻）
- **产物**: `nsh/packages/venire-ui/src/components/settings/settings_kit_search_parity.tsx`
- **真源**:
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_search.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_scroll_spy.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_settings_sticky_outline_bar.dart`
  - `flutter/packages/venire_settings_kit/lib/src/venire_sync_login.dart`

## 已复刻并导出的同名符号（13/13）

1. `VenireSettingSearchCategory`
2. `VenireSettingSearchFieldItem`
3. `VenireSettingSearchHit`
4. `VenireSettingSearchEngine`（含 4 层匹配、多词分词、去重、`maxFieldHits` 与分数排序 120/115/110/108/100/96/92/88/82/76/72/64/48）
5. `VenireSettingSearchBar`
6. `VenireSettingSearchResultsList`
7. `VenireSettingSectionJumpTarget`（附带 `venireSettingSectionJumpRequest` 与 `requestVenireSettingSectionJump`）
8. `VenireSettingPageScrollSpyController`（含分组发现、520ms 主分组锁定、950ms 脉冲高亮定时器、`canClaimJump`、`scrollToSection`）
9. `VenireSettingScrollSpyScope`
10. `VenireSettingSectionAnchor`
11. `VenireSettingStickyOutlineBar`（仅 `sections.length >= 2` 渲染，`Overlay` 锚定弹出目录）
12. `VenireSecretField`（已保存密码仅作占位提示、不回填明文、空值自动隐藏且禁用切换）
13. `VenireWebDavForm`（URL 协议/host/userInfo/query/fragment 校验、`http://` 警告、必填校验）

## 约束自检

- 未调用 `run_command`、`grep_search`、`list_dir`
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`NSH-88`、`done_queue.jsonl`
- 零箭头函数 `style` / `accessibilityLabel` / `accessibilityState`，零 `numberOfLines` / `accessibilityRole`，零未定义 token，所有 `role="button"` 均带中文 `accessibilityLabel`
- 单文件 <=600 行；未执行编译/测试/提交，交由宿主机 AGY 兜底
