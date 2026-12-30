# R167-NEON-WULF-HELPERS-TEST 回执

- **日期**: 2026-12-30
- **任务**: Wulfperl 辅助模块真实行为单测 (`WulfperlTabViewHelpers.test.ts`)
- **状态**: 已落地（零编译，待宿主机 AGY 统一测试/构建/提交）

## 变更文件

- 新增 `nsh/workbench/WulfperlTabViewHelpers.test.ts`（基于 `nsh/test` 的 `expect, test`，无 `node:*`、无 `.toString()`、无 `expect.objectContaining`）

## 覆盖范围

1. **缩略图预取窗口与缓存规划**:
   - `resolveWulfperlThumbSide`（grid/list × compact）
   - `computeWulfperlThumbPrefetchWindow`（空/负/NaN/`maxItems=0`、默认前瞻 12 / 后顾 4、越界与小数裁剪）
   - `planWulfperlVisibleThumbnails`（经内存 mock adapter 验证 `planFrame` 传参与去重标志）
2. **安全 URL 规范化与校验**:
   - `normalizeWulfperlSafeUrl` / `isSafeWulfperlPreviewUri` 放行绝对 POSIX 路径转 `file://`、`file://localhost`、`https://`、`http://`（含 `allowHttp: false` 开关）及光栅 base64 `data:image/*`（png/jpeg/webp/avif/gif）
   - 拦截 `javascript:`、`vbscript:`、SVG/HTML `data:`、非 base64 data URI、控制字符（`\u0000`/`\n`/`\r`/`\t`/`\u007F`）、非 localhost `file://`、含 userinfo 的 URL 及未知 scheme
3. **本地化状态、失败横幅与筛选**:
   - `formatWulfperlBytes`、`resolveWulfperlEntryBadgeKind`、`getWulfperlEntryBadgeMeta`、`formatWulfperlCardTitle`
   - `formatWulfperlEntryStatus`、`formatWulfperlListTrailingStatus`、`formatWulfperlSidebarTagStatus`、`formatWulfperlDirectoryStatus`
   - `formatWulfperlNativeFailureBanner`（空/`null`/`undefined`/`unknown` 大小写及空白 -> `未知原因`）
   - `formatWulfperlTagChipText`、`filterWulfperlEntries`
4. **全部无障碍标签构造器**:
   - `buildWulfperlModeSwitchA11yLabel`、`buildWulfperlRootItemA11yLabel`、`buildWulfperlTagFacetA11yLabel`、`buildWulfperlClearTagFilterA11yLabel`、`buildWulfperlViewSwitchA11yLabel`、`buildWulfperlThemeToggleA11yLabel`、`buildWulfperlEntryCardA11yLabel`、`buildWulfperlOpenDirAsComicA11yLabel`、`buildWulfperlToolbarActionA11yLabel`

## 约束自检

- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl` 或任何源码导出契约。
- 严格遵循工具铁律，仅使用 `view_file` / `write_to_file`。
