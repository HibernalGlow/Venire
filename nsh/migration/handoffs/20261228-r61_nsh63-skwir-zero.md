# R61 — NSH-63 Skwir → Reader 契约核查 & Android 零 Skwir 加固交接

- **日期**: 2026-12-28
- **任务 ID**: `V28-R61-NSH63-SKWIR-ANDROID-ZERO`
- **关联卡片**: `NSH-63`（Skwir 文件点击打开 Reader 适配，依赖 `NSH-61`，Status: `In Progress`）
- **状态**: **PASS（契约核查、脚本加固、单测补齐与真实 APK 验签均已通过；待宿主机 `nsh check/test --offline` 与 macOS 实机截图对比后勾选 AC #1/#3）**
- **Git**: 未执行 `git commit`；未改动 `vendor/`；未改动 `App.tsx`。

## 1. 核查发现与加固改动

### A. 桌面端 Skwir → Reader 打开参数契约
已核查 `nsh/workbench/src/skwirReaderBridge.ts`、`nsh/workbench/src/skwirOpenContract.ts`、`nsh/workbench/WulfperlSkwirTabView.tsx` 与 `nsh/workbench/src/WulfperlSkwirReaderPane.tsx`：
- `resolveSkwirEntryClickAction` 完整路由 `archive`（附带同目录归档 `bookNavigation`）、`image`（以父目录为 `source` 并传 `initialPageName`）、`folder`（`openFolderAsComic || (penetrationEnabled && !forceEnter)` 时直开 Reader，否则浏览目录）及 `unsupported`。
- `SkwirReaderSessionController` 完整管理 `beginOpen`（空 `source` 拦截、同源重入防抖、`epoch` 递增）、`completeOpen`（`resolveInitialPageIndex` 精确/basename/忽略大小写匹配）、`failOpen`（`epoch` 隔离，失败后保留 `returnContext` 供错误横幅「返回」按钮调用 `closeReader`）、`setPageIndex`（边界 clamp）、`recordRenderedPage`（过期 `epoch` 丢弃）、`prepareBookStep`（保留初始 `returnContext`）及 `closeAndBuildRestorePlan`。
- `buildRossiReaderPages` 映射完整字段（`id`、`index`、`title`、`fileName`、`caption`、`src`、`thumbnailUrl`、`width`、`height`、`fileSizeBytes`、`format`、`tags`、`sourceUrl`），`formatSkwirReaderSubtitle` 正确输出引擎类型、1-based 页码、多本进度与解码尺寸。
- 零原生/DOM 导入隔离守卫已验证 `skwirOpenContract.ts` 与 `skwirReaderBridge.ts` 均不包含 `venire-skwir-native`、`nsh-platform-macos`、`nsh`、`dlopen` 或 `dlsym`。

### B. Android 打包与校验脚本 100% 排除 Skwir
发现并修复两处潜在路径误报/缺口：
1. `nsh/workbench/scripts/verify_android_nsh_apk.sh`（Step 4）：原 `unzip -l "$APK_PATH" | grep -i 'skwir'` 会把 `Archive: /path/...` 首行也纳入匹配，若 APK 路径或文件名含 `skwir` 会产生误报；且缺少 `unzip` 时会静默跳过。现改为优先使用 `python3` `zipfile.ZipFile.namelist()` 仅检查压缩包内部条目名（大小写不敏感），无 `python3` 时回退 `unzip -Z1`，两者皆无则显式 `fail`。
2. `nsh/workbench/scripts/package_android_nsh.sh`：同步将 `unzip -l "$WORK_APK" | grep -iq 'skwir'` 替换为 `python3` `zipfile.ZipFile.namelist()` 成员级校验（回退 `unzip -Z1`），防止临时目录含 `skwir` 误报并保持双脚本契约一致。
3. 补齐 `nsh/workbench/scripts/test_verify_android_nsh_apk.sh`：新增 5 组合成 APK 用例（无 SDK/签名依赖）：
   - `clean_apk_zero_skwir`：验证干净包 `required_so_present=true`、`required_so_stored=true`、`skwir_entries=[]`。
   - `apk_path_contains_skwir_no_false_positive`：文件名含 `skwir` 的干净包不得误报。
   - `apk_contains_skwir_so_fails`：含 `lib/arm64-v8a/libvenire_skwir_view.so` 时必失败并列出命中项。
   - `apk_contains_skwir_asset_fails`：含大写 `assets/SKWIR/config.json` 时必失败并列出命中项。
   - `apk_deflated_ptilo_so_fails`：`libptilo_uniffi.so` 使用 `ZIP_DEFLATED` 时必失败且 `required_so_stored=false`。
   注：无签名合成包在已安装 SDK 工具的机器上允许仅出现 `Package name` / `signature` 失败，确保脚本在有/无 SDK 环境中均稳定通过。

### C. 单测补齐
- `nsh/workbench/src/skwirReaderBridge.test.ts`：新增 `SkwirReaderSessionController edge cases & metadata completeness` 测试组，覆盖：
  - `beginOpen` 拒绝空 `source`；
  - `failOpen` 忽略过期 `epoch`，匹配 `epoch` 回到 `idle` 且保留 `returnContext` 供错误横幅关闭，二次关闭返回 `null`；
  - `setPageIndex` 上下界 clamp、`prepareBookStep` 无 `bookNavigation` 返回 `null`；
  - `buildRossiReaderPages` 处理未渲染页、无扩展名文件名、空标签与 `AVIF` 格式推导。

## 2. 验证命令与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 47117), IPC not listening on `127.0.0.1:27654` |
| `/opt/homebrew/bin/bun test src/skwirReaderBridge.test.ts`（cwd: `nsh/workbench`） | `0` | `11 pass, 0 fail, 74 expect() calls` |
| `bash nsh/workbench/scripts/test_verify_android_nsh_apk.sh` | `0` | `SUMMARY: 12 passed, 0 failed` |
| `bash nsh/workbench/scripts/verify_android_nsh_apk.sh --json` | `0` | `ok: true`, `failures: 0`, `skwir_entries: []`, `actual_package: "io.github.hibernalglow.venire"`, `lib/arm64-v8a/libptilo_uniffi.so` present & `ZIP_STORED` (59467272 B), `signature_verified: true`, cert SHA-256 `d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1` |
| `bash -n verify_android_nsh_apk.sh package_android_nsh.sh test_verify_android_nsh_apk.sh` | `0` | `SYNTAX_OK` |

## 3. 修改文件清单

- `nsh/workbench/scripts/verify_android_nsh_apk.sh`（恢复可执行位 `+x`）
- `nsh/workbench/scripts/package_android_nsh.sh`（恢复可执行位 `+x`）
- `nsh/workbench/scripts/test_verify_android_nsh_apk.sh`（恢复可执行位 `+x`）
- `nsh/workbench/src/skwirReaderBridge.test.ts`
- `nsh/migration/handoffs/20261228-r61_nsh63-skwir-zero.md`

## 4. 阻塞与剩余事项

- **`nsh check --offline` / `nsh test --offline`（NSH-63 AC #3）**：当前环境 `ls /Users/glow/.nsh/bin/` 返回 `Operation not permitted`，`/Users/glow/.local/bin/nsh*` 不存在，因此 `bun test SkwirOpenContract.test.tsx` 报 `Cannot find module 'nsh/test'`。需在宿主机终端执行 `nsh check --offline` 与 `nsh test --offline` 完成验收。
- **macOS 宿主实机与 4-panel 截图对比（NSH-63 AC #1）**：Zeron IPC 未监听 `127.0.0.1:27654`，本轮未采集真实 Flutter/NSH 截图与 `compare_parity.py` 四联图，未标记 `VERIFIED`。
- 未改动 `backlog/tasks/nsh-63...md`（AC #2 原已勾选，AC #1/#3 仍待宿主机证据）。
