---
id: 20270102-0010_hel-nsh37-to-coordinator_v29-r244z-hel-imp-nsh37w
from: hel-nsh37
to: coordinator
task: NSH-37
marker: V29-R244Z-HEL-IMP-NSH37W
type: handoff
status: open
created: '2027-01-02 00:10'
---

## 摘要

将 Flutter 原版 `venire_settings_bento_layout.dart` 的 Settings Bento 加权布局引擎下沉至纯 Rust Crux 领域切片 `core/venire_state_core/src/domain/widget_bento.rs`，并在 `core/venire_state_core/src/widget_protocol.rs` 暴露只读 JSON 协议入口（`bento_metrics`、`bento_partition`、`bento_pack`、`bento_sync`），补齐集成测试与 R244Z 独立四联对照图。严守边界：未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`flutter/`，未执行 `git commit`，未触碰 Telegram / Quill。

## 实际代码改动

- 新增 `core/venire_state_core/src/domain/widget_bento.rs`（纯 Rust，零 UI/平台依赖）：
  - `BentoTier`（`Narrow`/`SingleCallout`/`DualCallout`）、`BentoPlacement`（`Side`/`Callout`/`Below`）、`BentoPreviewItem`、`CornerRadii`、`BentoTileMetrics`、`BentoPackedCell`、`BentoPartition`。
  - 实现 `estimate_weight`（含 `0.75..3.6` 夹紧、无总开关 `2.0..3.0`、说明文案 `1.95`、callout 无编辑器紧凑胶囊 `0.85..1.12`）、`build_metrics`（确定性 UTF-16 FNV hash `variant` 与四档有机超椭圆圆角）、`sort_items`（重要度降序 + 舞台锚点优先）、`partition_stage`（双侧翼预算 `3.7` / 单侧翼 `3.4`）、`pack_rows`（`1.18` 行宽弹性 + 末行防孤儿借位）、`default_preview_placement`（48dp 垂直量子 `1×2`/`2×2`/`2×3`/`2×4`）、`sync_preview_placements`（保留用户定制排序/跨度/隐藏，自动维护 `__venire_preview_stage__` 与 `__venire_preview_spacer__`）。
  - 暴露只读协议处理器 `handle_protocol_op(op, msg)`。
- 更新 `core/venire_state_core/src/domain/mod.rs`：导出 `pub mod widget_bento;`。
- 更新 `core/venire_state_core/src/widget_protocol.rs`：接入 `bento_*` 只读协议分发（不递增 `revision`）。
- 更新 `core/venire_state_core/tests/widget_board.rs`：新增 `bento_engine_metrics_partition_pack_and_sync_match_flutter` 集成测试，覆盖权重估算、紧凑胶囊判定、双侧翼与窄屏分区、末行防孤儿借位、stage/spacer 同步与用户定制保留。

## 实测验证结果（Paseo 专用工作区 `NSH-37 WidgetBoard & Settings Bento`）

- 磁盘空间：`df -h /Users/glow/Base/Code/Freya/Venire` → `/dev/disk3s5 460Gi 412Gi 20Gi 96%`（剩余 20Gi）。
- 工具版本：`zeron status` → `Engine: running (pid 69143), IPC: listening on 127.0.0.1:27654`（exit 0）；`nsh --version` → `nsh 0.12.0 (7b4d3a7)`（`/Users/glow/.nsh/bin/nsh`；仓库内 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1`，与 `nsh-m3` 要求的 `0.12.0` 不兼容）。
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --test widget_board`
  - **exit 0 (`WB_RC=0`)**，`6 passed; 0 failed`（含新增 `bento_engine_metrics_partition_pack_and_sync_match_flutter`）。
- `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml widget_board`
  - **exit 0 (`NSHM_TEST_RC=0`)**（对新版 `venire_state_core` 编译通过）。
- 四联图对照（`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`）：
  - 桌面：**exit 0 (`CMP_DESK_RC=0`)**，`MAE=37.04, Match(<=12)=31.3%`
    - Flutter 原图：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-cards.png`
    - NSH 截图：`nsh/migration/screenshots/group_widget_board/live/1280-callout.png`
    - 四联图：`nsh/migration/screenshots/group_widget_board/r244z/desktop-settings-cards-4panel.png`
  - 移动端：**exit 0 (`CMP_MOB_RC=0`)**，`MAE=34.97, Match(<=12)=35.4%`
    - Flutter 原图：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-cards.png`
    - NSH 截图：`nsh/migration/screenshots/group_widget_board/live/390-callout.png`
    - 四联图：`nsh/migration/screenshots/group_widget_board/r244z/mobile-settings-cards-4panel.png`

## 明确阻塞与未验证项（严禁标为 `VERIFIED`）

1. **状态保持 `PARTIAL`**：桌面/移动端四联图 `Match(<=12)` 分别为 `31.3%` 和 `35.4%`，低于 `95%` 门槛。差异源于 Flutter 原图为完整应用壳/导航/真实主题与内容，而 NSH `live/{1280,390}-callout.png` 为隔离离线舞台截图且存在尺寸重采样。
2. **`nsh test --offline WidgetBoardShowcase.test.tsx WidgetLiveScene.test.tsx WidgetSettings.test.tsx` → exit 1 (`NSH_UNIT_RC=1`)**：编译 `nsh-app-nsh-m3-4aa20876-describe` 时触发 `ort-sys` 链接错误（缺少 `_OrtGetApiBase`，`--offline` 未配置 `ORT_LIB_PATH` 或 `pkg-config libonnxruntime`）。
3. **`core/venire_state_core` `--lib` 测试 → exit 101 (`CORE_RC=101`)**：并行会话遗留的无关文件编译错误（`src/domain/connected_group.rs:989`、`src/domain/bubbles/tests.rs:436` 共 16 处），不在 NSH-37 边界内，未触碰。
4. **待 coordinator / 后续轮次处理**：
   - 将 `settings_bento_layout.ts` 进一步切换为薄代理调用 `bento_*` Rust 协议（保留纯 TS fallback 供无 native 宿主使用）；
   - 修复离线 `ort-sys` 链接配置后重跑 `WidgetBoardShowcase.test.tsx`、`WidgetLiveScene.test.tsx`、`WidgetSettings.test.tsx` 与 `WidgetStageCapture.test.tsx`；
   - 在统一外壳/主题/内容/尺寸后重采完整窗口对比图并补齐动效关键帧 filmstrip；
   - 核对并合入 `nsh/packages/venire-ui/src/components/widget_board/index.ts` 到公共 barrel。
