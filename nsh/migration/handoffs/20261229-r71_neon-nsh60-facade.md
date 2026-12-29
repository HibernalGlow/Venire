---
id: 20261229-r71_neon-nsh60-facade
from: r71-neon
to: coordinator
task: V29-R71-NEON-NSH60-FACADE-FIX
type: handoff
status: open
created: 2026-12-29 03:40
---

## 摘要

已定位并修复宿主机 `task-3138` 实测失败用例 `nsh/workbench/PtiloNshmFacade.test.tsx:39:24`（`NSH-60 R65: PtiloSystemFacade exposes capabilities and dictionary presets via nshm`，`expected undefined to be true`）的根因与潜在二级断言漂移，并在 `facades.rs` 与 `PtiloNshmFacade.test.tsx` 补充契约单测（未改 `App.tsx`、`components/x/`、`vendor/` 及共享热点文件，未执行 `git commit`）。

## 根因分析

1. **主根因（Line 39:24 `expected undefined to be true`）**：
   - 上游 `vendor/ptilo/rust/crates/ptilo-engine/src/local_store/dispatch.rs:181-202` 的 `system.capabilities` 返回的是**裸 JSON 对象**（`{"protocolVersion":"1.1","backendEngine":"venire-single-rust","supportedMethods":[...],...}`），不含 `{"ok":true,"data":...}` 信封；而 `dictionary.presets`、`search.parse_smart_route`、`booru_download.list`、`keep.toggle` 等均返回标准 `{"ok":true,"data":...}` 信封。
   - `nsh/workbench/ext/venire-ptilo-native/src/facades.rs` 中 `PtiloSystemFacade::system_capabilities()` 直接透传 `dispatch_async("system.capabilities", "{}")` 原始字符串，导致 `parseEnvelope(...)` 解析后 `caps.ok` 为 `undefined`、`caps.data` 为 `undefined`，直接触发第 39 行 `expect(caps.ok).toBe(true)` 失败。
   - 原 `facades.rs` 单元测试仅做 `.contains("venire-single-rust") && .contains("system.ping")` 子串匹配，未能暴露信封缺失。
2. **二级契约漂移（Line 43 `supportedMethods` 断言）**：
   - 核查 `vendor/ptilo/rust/crates/ptilo-engine/src/local_store.rs` 的 `SUPPORTED_METHODS` 及各域 `*_METHODS` 拼接表，`"search.parse_smart_route"` 实现在 `dart_migrated.rs:24`，**未登记**在 `system.capabilities` 返回的 `supportedMethods` 列表中；若仅修复信封，原第 43 行 `expect(caps.data?.supportedMethods?.includes("search.parse_smart_route")).toBe(true)` 将继续失败。
   - `PtiloSearchFacade.parseSmartRoute` 已在同文件首个用例中直接做 live Rust 路由实测；`system.capabilities` 用例应对齐 `SUPPORTED_METHODS` 真实登记项（`system.ping`、`system.capabilities`、`booru_download.list`、`illustration.detail`）。
3. **TS 侧解包兼容性（`nsh/workbench/src/ptiloBackend.ts`）**：
   - `ptiloBackend.ts` 的 `decodeReply` 同时兼容标准信封 `{"ok":true,"data":T}` 与裸对象 `T`，并会在 `ok === false` 时抛出错误；本次仅将其导出（`export function decodeReply`），保持 969 行（`<= 1000`）且零行为破坏，供 `PtiloNshmFacade.test.tsx` 直接做契约单测。

## 改动清单

- `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（410 行）：
  - 新增零外部依赖、UTF-8 安全的 `has_top_level_ok_key(&str) -> bool` 与 `normalize_rpc_envelope(String) -> String`；
  - 所有 `PtiloSearchFacade` / `PtiloArtworkFacade` / `PtiloDownloadFacade` / `PtiloSystemFacade` 方法统一经 `dispatch_facade_async` 归一化为 `{"ok":true,"data":...}` / `{"ok":false,"error":...}` 契约（`lib.rs` 中 `PtiloBackend::dispatch_json` / `dispatch_json_sync` 保持原样透传，不影响旧调用方）；
  - 新增单测 `normalizes_bare_and_enveloped_rpc_payloads_accurately` 覆盖裸对象、已封装 `ok:true`/`ok:false`、嵌套 `"ok"`、值 `"ok"`、转义 `\"ok\":`、裸数组、空字符串边界；更新 `dispatches_live_search_capabilities_and_dictionary_presets` 校验归一化后信封与真实 `supportedMethods` 字段。
- `nsh/workbench/src/ptiloBackend.ts`（969 行）：
  - 导出 `decodeReply` 供契约单测复用。
- `nsh/workbench/PtiloNshmFacade.test.tsx`（148 行）：
  - 对齐 `NSH-60 R65: PtiloSystemFacade exposes capabilities and dictionary presets via nshm` 断言（验证 `ok === true`、`protocolVersion`、`backendEngine === "venire-single-rust"`、`supportedMethods` 含 `system.ping`/`system.capabilities`/`booru_download.list`/`illustration.detail` 以及 `decodeReply` 解包一致）；
  - 新增单测 `NSH-60 R71: decodeReply aligns enveloped, bare, and error facade payloads`。
- 新增：`nsh/migration/handoffs/20261229-r71_neon-nsh60-facade.md`。

## 实测与验收证据

- **约束核对**：未改 `App.tsx`、`components/x/`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`；未执行 `git commit`。
- **Zeron 连接检查**：
  - 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 结果：`Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654`
- **沙箱内已通过验证**：
  - 命令：`/opt/homebrew/bin/bun -e '... new Bun.Transpiler({ loader: "tsx" / "ts" }).transformSync(...)'`
  - 退出码：`0`
  - 结果：`PtiloNshmFacade.test.tsx transpiles cleanly`、`ptiloBackend.ts transpiles cleanly`
  - 命令：`/opt/homebrew/bin/node -e '... decodeReply runtime verification ...'`
  - 退出码：`0`
  - 结果：`decodeReply runtime verification PASSED`（覆盖标准信封、裸对象、`ok: false` 异常抛出）
- **沙箱拦截项（待宿主机复跑）**：
  - `/Users/glow/.nsh/bin/nsh test PtiloNshmFacade.test.tsx` → 退出码 `126`（`Operation not permitted`，沙箱拦截 `~/.nsh/bin`）
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.cargo/bin/cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml -- --nocapture` → 退出码 `127` / `Operation not permitted`（沙箱拦截 `~/.cargo/bin`）
  - `/opt/homebrew/bin/bun x tsc --noEmit -p nsh/workbench/tsconfig.json` → 退出码 `1`（无网络权限 `DNSResolveFailed downloading package manifest typescript`）
- **校验状态**：`PENDING_HOST_VERIFY`（沙箱无法执行 `~/.nsh/bin/nsh` 与 `~/.cargo/bin/cargo`，缺宿主实测证据，不标为 `VERIFIED`）。

## 待宿主机复跑命令

```bash
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native/Cargo.toml -- --nocapture
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && nsh test PtiloNshmFacade.test.tsx
```
