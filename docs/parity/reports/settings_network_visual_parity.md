# 网络与直连（Network & Direct）视觉截图与模块对账单

- **对账日期**：2026-12-05
- **账本条目 ID**：`settings.section.network` / `ui.pane.ptilo_direct_test_pane`
- **视口与主题**：Desktop `1280×800` Light (`ptiloSage`) / Mobile `390×844` Light (`ptiloSage`)
- **原版基线截图**：
  - `docs/parity/screenshots/settings_network/baseline_desktop_1280x800.png`
  - `docs/parity/screenshots/settings_network/baseline_mobile_390x844.png`
  - `docs/parity/screenshots/settings_network/baseline_direct_test_desktop_1280x800.png`
  - `docs/parity/screenshots/settings_network/baseline_direct_test_mobile_390x844.png`
- **Venire 实测截图**（待宿主机执行 Golden 命令生成后并排验收）：
  - `docs/parity/screenshots/settings_network/venire_desktop_1280x800.png`
  - `docs/parity/screenshots/settings_network/venire_mobile_390x844.png`
  - `docs/parity/screenshots/settings_network/venire_direct_test_desktop_1280x800.png`

## 1. 6 维视觉与结构对账

| 核对维度 | 原版 Ptilo (CMP) 表现 | Venire (Flutter) 复刻实现 | 状态 |
| :--- | :--- | :--- | :--- |
| 1. 表面层级与容器 | 无边框纯色调 `SegmentedListItem`（24dp/6dp，2dp 间距），顶部 `primaryContainer` 28dp Hero Banner | 已移除旧版 `ChoiceChip` 字段平铺；完整改用 `PtiloSegmentedTile`（24dp/6dp）+ `primaryContainer` 28dp Hero Banner | 待宿主机截图复核 |
| 2. 异形徽章与几何比例 | Hero Banner 左侧 44×44 `primary` 16dp 圆角闪电图标；顶栏 40dp 圆形 tonal 返回按钮；4 分区跳转胶囊（`1/4` + 图标 + 下拉） | 已 1:1 复刻 Hero Banner 44×44 徽章、圆形 tonal 返回按钮与 `PtiloSettingSectionJumpPill` 4 锚点跳转 | 待宿主机截图复核 |
| 3. 主视觉微件与子页 | `PtiloNetworkModeSettings` 4 目标列表（`App API`/`OAuth`/`Web API`/`图片`）点击弹出 `ModalBottomSheet` 5 档单选；独立「Shaft 完整直连测试」跳转 `PtiloDirectTestPane`（配置摘要卡 + 2 Checkbox + 作品 API 探测 OutlinedCard + 底部全宽操作栏） | 已完整复刻 `PixivTransportPicker` 底部抽屉与独立 `PtiloDirectTestPane` | 待宿主机截图复核 |
| 4. 排版层级与信息密度 | 居中 `maxWidth: 720`，大标题 `网络与直连` + 副标题 `Pixiv 传输策略、代理与诊断`，零开发者字段堆砌 | 已对齐原版 `PtiloStringsZh` 全部文案与 720dp 居中留白节奏 | 待宿主机截图复核 |
| 5. 交互态与动效 | `M3ESwitch` 开关、5 档 `ImageHostMode` 单选列表、圆形 `FilterChip` 代理类型切换、四维诊断 `✓/✗` 结果列表 | 已全部接入 `M3ESwitch`、`Radio`、`FilterChip(StadiumBorder)` 与 `PtiloSettingsStore` 真后端 RPC 回写 | 待宿主机截图复核 |
| 6. 双端视口与深浅主题 | 桌面 1280×800 与移动 390×844 零溢出 | 已在 `ptilo_network_settings_parity_test.dart` 编写双端 Golden 与行为测试 | 待宿主机跑通 Golden |

## 2. 对应底层模块复用（`ref/pixez-flutter` → `venire_network_direct`）

已直接对照 `ref/pixez-flutter/lib/network/pixez_network_settings.dart`、`ref/pixez-flutter/lib/er/hoster.dart` 与 `ref/pixez-flutter/lib/network/onezero_client.dart`，在 `flutter/packages/venire_network_direct/lib/src/pixez_direct_adapter.dart` 落地以下可复用组件：

- `PixezNetworkConstants`：复用 `app-api.pixiv.net` / `oauth.secure.pixiv.net` / `accounts.pixiv.net` / `i.pximg.net` / `s.pximg.net`、ECH 查询地址 `https://223.5.5.5/resolve`、Cloudflare ECH Edge IP (`104.18.10.118`, `104.18.11.118`) 与兼容回退 IP (`210.140.139.155`, `210.140.139.133`)。
- `PixezUrlValidators`：1:1 复用 `isValidProxyUrl` 与 `isValidEchLookupUrl`。
- `PixezHoster`：1:1 复用 DoH JSON (`application/dns-json`) 最大 TTL IPv4 择优、动态主机映射缓存与 `Hoster.header()` 防盗链请求头。
- `PixezDirectSettingsBuilder`：1:1 映射 `rhttp` `ClientSettings`（`forHost` / `forImages` / `compatible`），区分 ECH 校验与 SNI-Bypass 兼容模式。
- `PixezDohClient`：纯 Dart `dart:io` DoH JSON 探测执行器，零额外原生依赖即可执行真实 DoH 查询。

## 3. 宿主机验收命令（生成实测截图并升 `VERIFIED` 前必跑）

```bash
mise exec flutter@3.50.0 -- flutter test \
  flutter/modules/module_ptilo/test/ptilo_network_settings_parity_test.dart \
  --update-goldens
task verify:migration
```
