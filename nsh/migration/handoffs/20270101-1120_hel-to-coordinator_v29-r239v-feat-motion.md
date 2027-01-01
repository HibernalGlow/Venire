# [V29-R239V-HEL-FEAT-MOTION] 全局 M3E Motion 动效系统接入（Rust Core 下沉 + TSX 薄适配层 + GPU 红线守卫）

- **From**: `hel` (`[V29-R239V-HEL-FEAT-MOTION]`)
- **To**: `coordinator`
- **Date**: `2027-01-01 11:20`
- **Related Card**: `NSH-68`（`backlog/tasks/nsh-68 - 全局动效系统优化-复用nsh-m3-Expressive-Motion.md`，依赖 `NSH-36`）
- **Status**: `PARTIAL / BLOCKED_ON_OFFLINE_TOOLCHAIN`（**未标为 `VERIFIED`**，详见下方实测与阻塞说明）

## 1. 变更文件清单（零共享热点碰撞）

未触碰 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，也未改动任何并行任务正在修改的文件。

1. `core/venire_state_core/src/domain/motion_config.rs`（新增，纯框架无关 Rust Core 领域切片）
   - `MotionTier` 四档（`Off` / `Reduced` / `Standard` / `Rich`）、`resolve_from_settings`（兼容旧键 `appearance.reducedMotion`）与 `clamp_for_system`（系统减弱动效强制钳制为 `Off`）。
   - `canonical_springs` 7 组临界阻尼零过冲弹簧（`damping >= 2 * sqrt(k * m)`）：`defaultSpatial`、`fastSpatial`、`snappyPress`、`sheetSettle`、`mediaStage`、`autoLayout`、`sharedFlight`，附带 `evaluate_curve`。
   - `MotionDurations` 7 项统一时长（140 / 160 / 240 / 260 / 280 / 300 / 180 ms）。
   - `M3MotionToken` 镜像 `nsh-m3@0.3.3` 6 项 token，`MotionRole` 12 项语义角色全覆盖（页面切换 `navWorkspace`/`navTab`、列表项 `listItem`、详情页转场 `mediaStage`/`surfaceCard`、气泡/浮层 `overlayPopover`/`overlayDialog`/`overlaySheet`、微交互 `microEffect` 等）。
   - `MotionGpuBudget` GPU 红线契约：`allowBackdropBlur: false`、`allowOffscreenPass: false`、`pauseWhenInvisible: true`、`preferCompositorOnly: true`、`maxConcurrentSprings` 按档位上限（`0 / 0 / 8 / 16`）。
   - `MotionConfigSnapshot` 完整可序列化快照（`schemaVersion: 1`，`to_json()` / `from_json()`）。
   - 内置 5 项 Rust 单元测试覆盖临界阻尼单调性、设置回退、系统 `disableAnimations` 归零、`reduced` 档位 `<= 150ms` 无空间位移、JSON 往返与 GPU 红线断言。
2. `core/venire_state_core/src/domain/mod.rs`（新增 1 行：`pub mod motion_config;`）
3. `nsh/packages/venire-ui/src/components/expressive/motion_core_adapter.ts`（新增，TSX 薄适配层）
   - 复用既有 `expressive_motion.tsx`（无重复手搓平行曲线库）。
   - 提供 `exportMotionConfigSnapshot`、`parseMotionConfigSnapshot`（含 GPU 红线安全校验）、`sanitizeCompositorProperties`（仅保留 `opacity`/`transform`/`background-color`）、`mapCoreRoleToTransitionStyle`（`visible === false` 自动暂停返空对象 `{}`）、`buildVisibilityAwareMotionStyle` 与 `diffMotionSnapshots`。
4. `nsh/workbench/V29R239vMotionCoreAdapter.test.ts`（新增，契约与 GPU 红线测试）
   - 覆盖 12 角色快照序列化往返、拒绝 `allowBackdropBlur: true` 不安全预算、过滤 `filter`/`backdrop-filter`/`box-shadow` 非合成属性、不可见暂停与页面切换/列表项/详情转场/气泡浮层 4 大域验证。

## 2. 统一动效对照记录（Rust Core ↔ nsh-m3 0.3.3 ↔ TSX）

| 交互域 | MotionRole | `nsh-m3 0.3.3` Token | 弹簧 (m/k/c) | 时长 (Rich / Reduced / Off) | 曲线 / Easing | GPU 红线 |
| --- | --- | --- | --- | --- | --- | --- |
| 页面切换（工作区） | `navWorkspace` | `slowSpatial` | `1 / 380 / 39.0` | `300ms / 150ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 仅合成层、不可见暂停 |
| 页面切换（Tab） | `navTab` | `defaultSpatial` | `1 / 380 / 39.0` | `240ms / 120ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 仅合成层、不可见暂停 |
| 列表项进出 | `listItem` | `defaultSpatial` | `1 / 420 / 41.0` | `240ms / 120ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 交错 24ms（Reduced 归零） |
| 详情页转场 | `mediaStage` | `slowSpatial` | `1 / 340 / 36.9` | `300ms / 120ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 无模糊/无离屏 |
| 详情卡片 | `surfaceCard` | `defaultSpatial` | `1 / 380 / 39.0` | `240ms / 120ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 无模糊/无离屏 |
| 气泡 / Popover | `overlayPopover` | `fastSpatial` | `1 / 620 / 49.85` | `160ms / 80ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 无模糊/无离屏 |
| 弹窗 Dialog | `overlayDialog` | `fastSpatial` | `1 / 620 / 49.85` | `240ms / 120ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 无模糊/无离屏 |
| 抽屉 Sheet | `overlaySheet` | `defaultSpatial` | `1 / 420 / 41.0` | `300ms / 150ms / 0ms` | `cubic-bezier(0.2, 0, 0, 1)` | 无模糊/无离屏 |
| 微交互 / 按压 | `microEffect` | `fastEffects` | `1 / 780 / 55.9` | `160ms / 80ms / 0ms` | `ease-out` | 纯效果、无空间位移 |

## 3. 实测命令、退出码与阻塞点

1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
   - `Engine: running (pid 69143)`，`IPC: not listening on 127.0.0.1:27654`。
2. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `nsh 0.11.1 (9b9260c)`
   - `nsh test --target macos --offline Nsh68GlobalMotionSuite.test.tsx` → `exit_code: 1`
   - 错误：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
   - `nsh test --target macos --offline V29R239vMotionCoreAdapter.test.ts` → `exit_code: 1`（同上）
3. `/Users/glow/.nsh/bin/nsh --version` → `nsh 0.12.0 (7b4d3a7)`
   - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/.nsh/bin/nsh test --target macos --offline V29R239vMotionCoreAdapter.test.ts` → `exit_code: 1`
   - 错误：离线构建 `venire-reader` → `wulfperl` → `rossi-source-extract` 时无法 checkout `https://github.com/HibernalGlow/Wulfperl.git?rev=2d118cf2892e62827286b87d1dd62088c47104da#2d118cf2`（`--offline` 未缓存）。
   - `Nsh68GlobalMotionSuite.test.tsx` → `exit_code: 1`（同上）
4. `HOME=/Users/glow ... /Users/glow/.nsh/bin/nsh test --target unit --offline V29R239vMotionCoreAdapter.test.ts` → `exit_code: 1`（`nsh 0.12.0` 无 `unit` target）。
5. `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib motion_config` → 提交后台等待共享 `nsh/workbench/target` 文件锁释放（并行任务占用构建锁，未强杀其他任务）。

## 4. 未验证范围与下一步建议

- **未验证（不得标为 `VERIFIED`）**：
  - `nsh test --target macos --offline` 执行通过与实机/隔离环境 keyframe filmstrip / 四联图（`compare_parity.py` MAE / Match(<=12)）。原因：后台桌面隔离禁启 GUI 宿主、`build/nsh/nsh-latest` 仍为 `0.11.1`，且 `nsh 0.12.0` 离线缺少 `rossi-source-extract` git 缓存。
- **建议 coordinator 后续合入步骤**：
  1. 确认并统一 `build/nsh/nsh-latest` 到 `0.12.0` 并预拉取 `Wulfperl.git@2d118cf2` 离线依赖缓存。
  2. 在构建锁空闲后复跑 `cargo test --offline --manifest-path core/venire_state_core/Cargo.toml --lib motion_config` 与 `nsh test --target macos --offline V29R239vMotionCoreAdapter.test.ts Nsh68GlobalMotionSuite.test.tsx`。
  3. 需由 `coordinator` 决定是否将 `motion_core_adapter.ts` 从 `nsh/packages/venire-ui/src/index.ts` 对外 re-export。
  4. 在隔离桌面环境补采 Flutter vs NSH 关键帧对照图并运行 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`。
