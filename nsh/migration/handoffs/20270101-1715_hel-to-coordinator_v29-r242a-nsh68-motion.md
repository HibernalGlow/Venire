# Handoff: [V29-R242A-HEL-FEAT-NSH68] NSH-68 全局动效系统验证、隔离 Filmstrip 补齐与四联图实测

- **唯一标记**: `[V29-R242A-HEL-FEAT-NSH68]`
- **日期 / 时间**: 2027-01-01 17:15 (UTC-8 / local)
- **来源 → 目标**: `hel` → `coordinator`
- **关联任务卡**:
  - `NSH-68`（`全局动效系统优化（复用 nsh-m3 0.3.3 Expressive Motion 曲线与弹簧）`）：`status: To Do`，`priority: high`，`dependencies: [NSH-36]`，无 `ordinal` 字段
  - 规范依据：`backlog/docs/specs/motion-tier-system.md` (`doc-6`)、`flutter/packages/venire_design_system/lib/src/expressive_motion.dart`、`nsh/packages/venire-ui/src/components/expressive/expressive_motion.tsx`、`nsh/packages/venire-ui/src/components/expressive/motion_core_adapter.ts`、`core/venire_state_core/src/domain/motion_config.rs`
- **修改边界与热点守卫**:
  - 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`App.tsx`、`vendor/`、`flutter/`，未修改 `r225_neon_nsh68_motion/` 或 `group_recommend_shell_real/` 共享 shim，未执行 `git commit`。
  - 全部本轮测试 harness 与产物隔离存放于 `nsh/migration/screenshots/r242a_hel_nsh68_motion/`。
- **验收状态**: **NOT VERIFIED**（依赖 `NSH-36` 尚未收口，且 9 组四联图中仅 1 组达 `>=95%`；详见第 4 节实测差异与剩余阻塞）。

---

## 1. 环境检查与执行通道

1. **磁盘空间 (`df -h / /Users/glow`)** → exit `0`
   - `/dev/disk3s5`: `460Gi` 总容量，`423Gi` 已用，**`7.8Gi` 可用（99%）**（本轮严格采用零重编译 TSX harness，避免触发大型 Rust 构建）。
2. **`/Users/glow/.local/zeron-cli/zeron status`** → exit `0`
   - `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`。
3. **`zeron tool call run_command --stdin`** → exit `1`
   - 错误：`Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)`。
   - 按强制验证与不逃避规则，立即切换至独立 Paseo 工作区 **`NSH-68 Motion Parity V29-R242A`**（终端标签 `nsh68-verify`）完成全部 `nsh test` 与截图采集。

---

## 2. 自主验证命令、退出码与结果

### 2.1 前序 `r225_neon_nsh68_motion` 复测（揭示共享 shim 过期）
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh68R225MotionHarness.test.tsx` / `Nsh68R225Filmstrip.test.tsx`
- 退出码：`1` / `1`（均失败）
- 根因：`RossiPageAvatar.tsx` 新增从 `nsh-m3/icons/rounded` 导入 `EMOJI_EVENTS`、`EXPLORE`、`LANGUAGE`、`UPDATE`、`BOOK`，而前序共享的 `../group_recommend_shell_real/nsh-m3-icons.shim.ts` 缺失这些导出。本轮不修改其他任务目录，在隔离目录 `r242a_hel_nsh68_motion/` 自建完整本地 shim（补齐 `RECOMMEND`、`VIEW_DAY` 与 `Carousel`/`CarouselItem`）。

### 2.2 隔离 `r242a_hel_nsh68_motion` 全量验证（Paseo `nsh68-verify`）
1. **`Nsh68R242aMotionHarness.test.tsx`** → **exit `0`（6/6 passed, 0 failed, 2.5s）**
   - 覆盖：`nsh-m3@0.3.3` 6 个 MotionToken 清单与 12 语义角色桥接、7 组临界阻尼零过冲弹簧单调性、`motion_core_adapter.ts` `MotionCoreSnapshot` GPU 红线（禁用 `backdropBlur`/`offscreenPass`、不可见自动暂停、`sanitizeCompositorProperties`）、`VenireMotionTheme` 4 级时长、Carousel/详情侧栏 4 形态/`WorkspaceSwitcherPopover` `reducedMotion` 降级、桌面端 `reducedMotion` 截图（`960×605`）。
2. **`Nsh68R242aFilmstrip.test.tsx`** → **exit `0`（3/3 passed, 0 failed, 8.6s）**
   - 覆盖：6 帧关键帧 Filmstrip（`t=0, 40, 80, 120, 200, 300ms`）+ `reduced=ON`、桌面端（`960×605`）、移动端（`293×605`）实测采集。

### 2.3 新采集原图与拼接 Filmstrip
- 原图目录：`nsh/migration/screenshots/r242a_hel_nsh68_motion/nsh/`
  - `filmstrip_t000.png`、`filmstrip_t040.png`、`filmstrip_t080.png`、`filmstrip_t120.png`、`filmstrip_t200.png`、`filmstrip_t300.png`、`filmstrip_reduced_off.png`
  - `desktop_motion_stage.png`（`960×605`）、`desktop_reduced_motion.png`（`960×605`）、`mobile_motion_stage.png`（`293×605`）
- 拼接 Filmstrip：
  - `nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/r242a_keyframe_filmstrip_0_300ms.png`（`5944×628`，目检确认 `seg=0.00->0.53->0.87->0.97->1.00->1.00` 与 `rail=64->129->185->209->219->220px` 单调收敛零过冲，`reduced=ON` 瞬时落位）
  - `nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/sidebar_flutter_vs_nsh_filmstrip.png`（`1368×3300`）

---

## 3. 四联图对比实测结果（`compare_parity.py`，全部 9/9 exit `0`）

输出目录：`nsh/migration/screenshots/r242a_hel_nsh68_motion/compare/`

| 场景 / 关键帧 | Flutter 原图 | NSH 原图 | 四联图输出 | MAE | Match(<=12) | 差异说明 |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| Sidebar `t=0ms` | `flutter_latest/motion/sidebar_t000.png` | `nsh_latest/motion/sidebar_t000.png` | `sidebar_t000_4panel.png` | 1.66 | **97.0%** | 达标（>=95%） |
| Sidebar `t=120ms` | `flutter_latest/motion/sidebar_t120.png` | `nsh_latest/motion/sidebar_t120.png` | `sidebar_t120_4panel.png` | 6.78 | 87.8% | 基线导航条目清单不一致 + 底部行纵偏 |
| Sidebar `t=300ms` | `flutter_latest/motion/sidebar_t300.png` | `nsh_latest/motion/sidebar_t300.png` | `sidebar_t300_4panel.png` | 7.20 | 90.2% | 同上 |
| TopBar `t=0ms` | `flutter_latest/motion_topbar/t000.png` | `nsh_latest/motion_topbar/t000.png` | `topbar_t000_4panel.png` | 2.42 | 93.9% | CJK 字重与 4-tab 胶囊内边距微差 |
| TopBar `t=300ms` | `flutter_latest/motion_topbar/t300.png` | `nsh_latest/motion_topbar/t300.png` | `topbar_t300_4panel.png` | 2.41 | 93.9% | 同上 |
| Bubbles `t=0ms` | `flutter_latest/motion_bubbles/bubbles_t000.png` | `nsh_latest/motion_bubbles/bubbles_t000.png` | `bubbles_t000_4panel.png` | 17.75 | **60.7%** | **目检实锤基线状态漂移**：NSH `bubbles_t000.png` 中底部「切换工作空间」Popover 处于展开态，而 Flutter 基线为收起态 |
| Bubbles `t=300ms` | `flutter_latest/motion_bubbles/bubbles_t300.png` | `nsh_latest/motion_bubbles/bubbles_t300.png` | `bubbles_t300_4panel.png` | 14.94 | 87.1% | 较 r225（91.4%）进一步漂移，同属 `nsh_latest/motion_bubbles` 基线更新后的状态/布局差异 |
| FeedCards `t=0ms` | `flutter_latest/ptilo_feed_cards_motion_t0.png` | `nsh_latest/ptilo_feed_cards_motion_t0.png` | `feed_cards_t0_4panel.png` | 5.38 | 91.4% | 角标胶囊内边距与 CJK 字重/基线微差 |
| FeedCards `t=240ms` | `flutter_latest/ptilo_feed_cards_motion_t240.png` | `nsh_latest/ptilo_feed_cards_motion_t240.png` | `feed_cards_t240_4panel.png` | 5.48 | 91.3% | 同上 |

---

## 4. 阻塞与后续待办

1. **未达 `>=95%` 的基线重采（8/9）**：
   - `bubbles_t000`（60.7%）与 `bubbles_t300`（87.1%）为 `nsh_latest/motion_bubbles/` 与 Flutter 基线开关态不一致导致，需统一在相同展开/收起态下重新采集。
   - `sidebar_t120/t300`（87.8%/90.2%）、`topbar_t000/t300`（93.9%）、`feed_cards_t0/t240`（91.4%/91.3%）需对齐条目清单与胶囊内边距后复测。
2. **共享热点导出待 `coordinator` 处理**：`nsh/packages/venire-ui/src/index.ts` 尚未 re-export `expressive_motion.tsx` 中的 `VENIRE_MOTION_CURVES`、`formatVenireNshSpring`、`resolveBridgedM3LayoutSpring`、`buildVenireTransitionStyle`。
3. **依赖未闭合**：`NSH-36` 仍为 `In Progress`，且磁盘仅剩 `7.8Gi`（99%），未触发 `nsh/workbench` 全量 Rust rebuild。
4. **共享 shim 更新建议**：`nsh/migration/screenshots/group_recommend_shell_real/nsh-m3-icons.shim.ts` 缺少 `BOOK`、`EMOJI_EVENTS`、`EXPLORE`、`LANGUAGE`、`RECOMMEND`、`UPDATE`、`VIEW_DAY` 导出。

---

**任务标记**: `[V29-R242A-HEL-FEAT-NSH68]`
