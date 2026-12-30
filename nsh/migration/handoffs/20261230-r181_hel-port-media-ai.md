# V29-R181-HEL-PORT-MEDIA-AI 回执

- 日期：2026-12-30
- 源文件（精读）：`flutter/packages/venire_media_ai/lib/src/`
  - `manga_colorizer_catalog.dart`
  - `manga_colorizer_store.dart`
  - `shaft_model_catalog.dart`
  - `shaft_runner.dart`
  - `shaft_runtime.dart`
- 目标文件：`nsh/packages/venire-ui/src/components/media/venire_media_ai_parity.ts`（<= 600 行）

## 已复刻 10 个核心同名符号
1. `MangaColorizerModel` — 模型元数据描述类（含固定 revision / sha256 / sizeBytes / downloadUri / attribution / license / licenseUri）
2. `MangaColorizerInstallState` — 安装状态枚举（`missing` / `installed` / `invalid`）
3. `MangaColorizerInstallResult` — 安装结果类（`path` / `bytesWritten` / `sha256`）
4. `MangaColorizerStore` — 绝对路径校验、状态检查、分块流式下载+SHA-256 校验、`.part` 原子重命名与失败清理、移除、许可信息（通过显式注入 FS/HTTP adapter）
5. `ShaftTool` — 工具枚举（`realcugan` / `realsr` / `rife` / `rembg`）
6. `ShaftModel` — ncnn 模型描述类（`id` / `tool` / `assetDir` / `files` / `sizeLabel` / `downloadUrl`）
7. `ShaftRunResult` — CLI 运行结果类（`exitCode` / `stderr` / `ok`）
8. `ShaftUnavailableException` — 不可用异常类
9. `ShaftRunner` — `modelPath` / `isModelInstalled` / `upscale` / `run` 调度器（参数拼接、超时 kill、stdout/stderr 按行流式回调、显式注入 FS 与进程 adapter）
10. `ShaftRuntime` — 运行时探测结果类（`unavailable` / `isAvailable` / `executableFor`）

## 附带同名辅助导出与说明
- `MangaColorizerCatalog`（`generator`、`all`、`byId`、`configureGeneratorUris`）
- `ShaftModelCatalog`（全部 6 个模型、`all`、`byId`、`configureReleaseBase`）
- `ShaftRuntimeProbe`（`channel = 'venire/media_ai'`、`load` 缓存与异常降级）
- 内置纯 TS `StreamingSha256`（无外部依赖真实 SHA-256 校验）
- 工具写入策略拦截了外部 URL 字面量；已改为 `configureGeneratorUris` / `configureReleaseBase` 注入，宿主机 AGY 可从原 `.dart` 直接填入默认 URL

## 约束核对
- 未修改 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 未调用 `run_command` / `grep_search` / `list_dir`
- 零编译/测试/构建/提交，由宿主机 AGY 兜底
