# [V29-R240M-HEL-GIT-COMMIT] Venire 分类提交 Git 交接记录

- **日期**：2027-01-01
- **分支**：`feat/nsh-ui-migration`
- **提交身份**：`HibernalGlow <3090253564@qq.com>`（严格沿用仓库既有身份，无 Agent/AI 署名）
- **磁盘检查**：`df -h /` 可用 `26Gi`（使用率 34%）
- **Zeron 状态**：Engine running (`pid 69143`)；IPC 未监听 `127.0.0.1:27654`

## 已提交分类清单（按最小内聚功能拆分）

| 序号 | 提交哈希 | 类别与说明 | 变更范围 |
| :--- | :--- | :--- | :--- |
| 1 | `cc897835` | `refactor(state-core)`: 拆分 `reader_bindings` 为子模块并补齐绑定编辑器状态机 | `core/venire_state_core/src/domain/reader_bindings*` (5 files) |
| 2 | `3be131f1` | `feat(state-core)`: 拆分 `detail_panel` 评论模块并完善词典与动作规划 | `core/venire_state_core/src/domain/detail_panel/*` (4 files) |
| 3 | `d8278c31` | `feat(state-core)`: 新增 `anime_pictures`、`pawchive`、`site_switch` 与 `native_primitives` 领域切片 | `core/venire_state_core/src/domain/{mod,anime_pictures_site,pawchive_site,site_switch,native_primitives}.rs` (5 files) |
| 4 | `6a410cf8` | `feat(venire-reader)`: 接入绑定编辑器状态锁与冲突计算并透传 `loupeZoom` | `nsh/workbench/ext/venire-reader/src/{bindings,viewport}.rs`, `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` (3 files) |
| 5 | `2bbd5234` | `feat(venire-ui)`: 新增 `native_primitives` 基础控件与展示页测试 | `nsh/packages/venire-ui/src/components/native_primitives/`, `nsh/workbench/NativePrimitivesShowcase*` (6 files) |
| 6 | `3c45dabb` | `feat(venire-ui-i18n)`: 新增 `dict_media` 词条、补齐 board 文案并扩展语言偏好回退链 | `nsh/packages/venire-ui/src/i18n/{dict_media,dict_settings,nsh_i18n}.ts`, `nsh/workbench/Nsh71I18nSymmetry.test.ts` (4 files) |
| 7 | `b17766d7` | `feat(venire-ui-detail)`: 完善详情评论、词典管理、媒体模块与空间度量测试 | `nsh/packages/venire-ui/src/components/detail/{DetailDictionaryManager,PtiloDetail*,detail_*}.*` (9 files) |
| 8 | `07afd516` | `refactor(venire-ui-artist)`: 对齐画师工作区组件、平台身份与选区栏样式 | `nsh/packages/venire-ui/src/components/detail/ptilo_artist_*.tsx` (10 files) |
| 9 | `85ac50e4` | `feat(nsh-workbench-detail)`: 联调详情宿主、图像会话与评论动作测试 | `nsh/workbench/Detail*`, `nsh/workbench/src/{DesktopDetailSidebarHost,appBackendController,detailViewHostProps,ptilo/imageDetail,ptiloBackend}.*` (7 files) |
| 10 | `d2703e94` | `refactor(nsh-workbench-artist)`: 精简画师客户端与气泡宿主并更新页头引用 | `nsh/workbench/src/{AppBubblePages,PtiloArtistBubbleHost,ptiloArtistClient}.*`, `nsh/workbench/pages/ptilo_following_page_header.tsx` (4 files) |
| 11 | `64be5b94` | `feat(nsh-workbench-siteswitch)`: 支持侧边栏按站点原型分组并按 `canonicalKey` 解析布局 | `nsh/workbench/src/freyaSharedStore.ts`, `nsh/workbench/SiteSwitchRuntimeLinkage.test.ts` (2 files) |
| 12 | `78f5e59c` | `test(nsh-migration)`: 更新 `anime_pictures` 与 `rossi_reader_settings` 对照截图及 shim | `nsh/migration/screenshots/{group_multisite_anime_pictures_real,rossi_reader_settings_parity}/` (25 files) |
| 13 | `a45a4c2a` | `test(nsh-migration)`: 归档 R240C/R240G 多站点与阅读器/关注页 parity 截图 | `nsh/migration/screenshots/{group_booruflow_r240g,group_c_topbar_real,group_konachan_r240c,group_pawchive_r240g,group_safebooru_r240g,group_yandere_r240c,nsh70_r240g,r240g_hel_nsh72_reader,r240g_hel_nsh79_following_parity,r240g_hel_verify_page_cont}/` (149 files) |
| 14 | (本提交) | `docs(nsh)`: 归档 R240G/R240I/R240K/R240M 交接记录 | `nsh/migration/handoffs/*.md` (10 files) |

## 刻意保留未提交项

- **未授权子模块改动（严格不动）**：`vendor/ptilo`、`vendor/rossi`
- **并发任务进行中改动（避免覆盖/混入半成品）**：
  - `core/venire_state_core/src/domain/reader_bindings/mod.rs`
  - `core/venire_state_core/src/domain/reader_bindings/view.rs`
  - `nsh/packages/venire-ui/src/components/x/XActionButton.tsx`
- **本地临时/工具文件（不入库）**：
  - `.workbuddy/memory/2027-01-01.md`
  - `.zeron-message-forks-4083173a7066.md`
  - `venire-rust-target-mode`
