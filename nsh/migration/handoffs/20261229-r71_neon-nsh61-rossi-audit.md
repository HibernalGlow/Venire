# 【V29-R71-NEON-NSH61-ROSSI-PARITY】Rossi Reader 源码与截图 Harness 只读深审 + 宿主机执行清单

- **日期**：2026-12-29
- **关联任务卡**：`NSH-61`（`backlog/tasks/nsh-61 - Roselle-Rossi-Reader-移植-优化写法与Rossi顶栏底栏UI.md`）、联动 `NSH-62`（`backlog/tasks/nsh-62 - Reader-图片详情页交互接入.md`）
- **承接前序交接**：`nsh/migration/handoffs/20261229-r65_neon-nsh61-reader.md`
- **审计范围**：只读深审 `nsh/packages/reader-kit/src/rossi/`（16 个文件）、`nsh/packages/reader-kit/src/posture.ts` 与 `nsh/migration/screenshots/r65_neon_nsh61_reader/`（严禁修改 `PtiloReaderDetailAdapter.tsx` 及任何源码）
- **结论状态**：`PARTIAL`（**严禁标为 `VERIFIED`**）
  - 7 个 Rossi Reader Bun 单测复跑 **`73 pass / 0 fail / 565 expect()`**（退出码 `0`）；静态红线与边界全部合规。
  - 但存在 **2 项 P1 源码运行时风险**（`syncRestoredViewport` 未包 `effect` 导致详情返回/跳页不响应；`IconButton` `children` vs `icon` prop 需宿主实测）、**3 项 P2 闭环/性能缺口**，且宿主机 `nsh test --target macos` 截图与真实 Rossi Flutter 基准图均为空（`0` 张），尚未产出 `compare_parity.py` 四联图证据。
- **红线与边界核对**：
  - 未执行 `git commit`。
  - 未修改 `nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx`、`nsh/workbench/App.tsx`（实测 `436` 行 `<= 600`）、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
  - `rossi/` 全目录最大文件 `488` 行（`rossi_reader_contract.ts`），远低于 `1000` 行上限；源码零 `numberOfLines`、零内联 `<svg>`、零硬编码 hex 颜色、零 JSX 双重函数包装（`class={() =>` / `{() =>`）。

---

## 1. 实跑验证命令、退出码与结果

| 检查项 | 执行命令 | 退出码 | 实测结果 |
| --- | --- | ---: | --- |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，**`IPC: not listening on 127.0.0.1:27654`**（无法经 Zeron IPC 转发宿主机命令） |
| 沙箱 `nsh` CLI 检测 | `/Users/glow/.nsh/bin/nsh --version \|\| /Users/glow/.local/bin/nsh --version` | `0`（回退） | 沙箱拦截：`Operation not permitted`（`NSH_BLOCKED`，`nsh check`/`nsh test` 必须由宿主机终端复跑） |
| 复跑 7 个 Rossi Bun 单测 | `/opt/homebrew/bin/bun test nsh/packages/reader-kit/src/rossi/rossi_reader_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_preload_lru.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_bars_theme_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_detail_contract.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_pipeline_integration.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_posture_gesture.test.ts nsh/packages/reader-kit/src/rossi/rossi_reader_r65_closed_loop.test.ts` | `0` | **`73 pass, 0 fail, 565 expect() calls`**（7 个文件，耗时 `27.40s`） |
| 行数红线与禁用写法扫描 | `wc -l nsh/workbench/App.tsx nsh/packages/reader-kit/src/posture.ts nsh/packages/reader-kit/src/rossi/*.ts* nsh/migration/screenshots/r65_neon_nsh61_reader/*.ts* ...` + `grep -rnE` | `0` | `App.tsx = 436` 行，`rossi/` 最大 `488` 行；源码零 `numberOfLines` / `<svg>` / 硬编码 hex / JSX 双重包装（命中项均为测试断言或 `onPress={() => ...}` 回调） |
| Git 修改边界核对 | `git status --short nsh/packages/reader-kit nsh/packages/venire-ui/src/components/detail/PtiloReaderDetailAdapter.tsx nsh/workbench/App.tsx nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger nsh/migration/screenshots/r65_neon_nsh61_reader` | `0` | 输出为空（上述敏感路径与源码均未产生未提交改动） |
| 基准图与截图产物盘点 | `ls -la nsh/migration/screenshots/rossi_latest/macos/ nsh/migration/screenshots/r65_neon_nsh61_reader/{nsh,compare}/` | `0` | `rossi_latest/macos/` 为空（`0` 文件）；`r65_neon_nsh61_reader/nsh/` 为空（`0` 文件）；`r65_neon_nsh61_reader/compare/` 为空（`0` 文件） |

---

## 2. 只读深审发现（`nsh/packages/reader-kit/src/rossi/`）

### P1（阻塞真实运行时闭环 / 需优先修复）

1. **`syncRestoredViewport()` 未包 `effect()`，在 NSH 细粒度响应式下详情返回/跳页不会触发视口写回**
   - **位置**：`RossiReaderView.tsx:104-119, 179`、`RossiReaderSurface.tsx:79-91`
   - **问题**：NSH 组件函数体仅在 mount 时执行一次，不会因 prop 更新重跑。当前两处均在函数顶层直接调用 `syncRestoredViewport()`。在 `RossiReaderWithDetail` 中初始 `restoredViewport = null`、`restoreRequestId = 0`；当用户点击图片打开详情并点击「返回阅读」或「跳至第 N 页」后，`restoreRequestId` 递增为 `1`，但两处 `syncRestoredViewport()` 均不会被重新调用，导致 `currentPage` / `zoom` / `panX` / `panY` / `rotationDeg` 无法还原（现有 Bun 单测仅测试纯函数 contract 与静态字符串，未覆盖 NSH 真实 signal 更新链）。
   - **建议（下轮修复）**：引入 `effect` 包裹 `syncRestoredViewport()`，并在 `RossiReaderView` 中用 `effect` 监听 `props.epoch` 切换以自动清空旧 `requestedKeys` 并重派新章节预加载。

2. **`<IconButton>` 图标传参方式与 `PtiloReaderDetailAdapter` 存在不一致风险（`children` vs `icon` prop）**
   - **位置**：`RossiReaderTopBar.tsx:95-100, 170-232, 360-369`、`RossiReaderBottomBar.tsx:148-158, 176-186, 211-244`、`RossiReaderSurface.tsx:198-208, 304-336`
   - **对比**：`PtiloReaderDetailAdapter.tsx:136, 175, 344`（只读对照）统一使用 `<IconButton icon={<Icon ... />} />`，而 `rossi/` 三个组件均采用 `<IconButton><Icon ... /></IconButton>`。
   - **风险**：宿主机执行 `nsh check --offline` 与 `nsh test --target macos` 时须核实 `nsh-m3@0.3.3` 的 `IconButton` 是否渲染 `children`；若只识别 `icon` prop，顶底栏与浮层按钮将在截图中渲染为空白圆钮。

### P2（功能闭环与性能改进项）

3. **顶栏工具与手势闭环未完全打通**
   - `RossiReaderTopBar` 的 `sortOrder` 切换未实际重排页面，也未在 `RossiReaderViewProps` 暴露 `onSortOrderChange` / `onLayoutModeChange` / `onFitModeChange`。
   - `slideshow` 与 `magnifier` 二级面板仍为占位文案，未接入 Crux / `nshm` 状态机。
   - `RossiReaderSurface` 仅提供 `+/-` 步进缩放与复位按钮，尚无拖拽手势更新 `panX` / `panY`（`panX`/`panY` 仅能由 `restoredViewport` 注入）。

4. **`RossiReaderWithDetail.tsx` 轻微冗余与 props 泄漏**
   - `RossiReaderWithDetail.tsx:41-66` 的 `initialDetailOpen` 初始化手工拼接了 payload，未复用 `buildReaderDetailImagePayload`。
   - `RossiReaderWithDetail.tsx:144` 使用 `<RossiReaderView {...props} ... />`，会将 `RossiReaderWithDetailProps` 扩展字段（`isPhone`、`initialDetailMode`、`onDetailStateChange` 等）透传给 `RossiReaderView`。

5. **大数据量渲染性能隐患**
   - `RossiReaderBottomBar.tsx:76-78, 97-136`：底栏缩略图条未虚拟化，且 `rtl` 开启时每次调用 `displayPages()` 都会复制反转数组；遇到 500+ 页漫画会一次性挂载全部缩略图节点。
   - `RossiReaderSurface.tsx:266-286`：条漫滚动时 `onScroll` 与 JSX `virtualSlice()` 重复调用 `computeVirtualizedViewport`，建议抽为 `computed`。

---

## 3. 截图 Harness 与 Visual Parity 深审（`r65_neon_nsh61_reader/`）

- **产物现状**：`nsh/`、`compare/` 与 `rossi_latest/macos/` 均为空（`0` 张截图）；`.nsh/` 下仅有自动生成的 `tsconfig.json` / `types/` / `test/`。
- **矩阵覆盖缺口**：
  1. `RossiReaderParityHarness.test.tsx:4` 用例标题写着 `desktop dark/light`，但测试体**漏测了 `appearance="light"`**，当前仅产出 3 张暗色截图（`desktop_dark_1280x800`、`desktop_dark_detail_1280x800`、`mobile_dark_390x844`）。
  2. 未覆盖：浅色主题（桌面/移动）、Energy 主题态、条漫模式（`vertical`）、双页 RTL 模式、顶栏二级面板展开态、移动全屏详情态（`isPhone={true} initialDetailOpen={true}`）。
  3. `R65_SAMPLE_PAGES` 未设置 `src` / `thumbnailUrl`，页面区与缩略图均退化为占位文字卡片，尚不能验证真实图像缩放与缩略图视觉一致性。
  4. **模块解析风险**：`r65_neon_nsh61_reader/` 无本地 `node_modules` / `package.json`，依赖跨三层相对路径引用 `../../../packages/...`；宿主机首次运行 `nsh test --target macos` 时需确认 `nsh-m3` 与 `nsh` 包解析是否通过（若失败需在 `nsh/workbench` 侧建立临时测试入口或补齐依赖映射）。

---

## 4. 宿主机执行清单（`nsh test --target macos` 截图 + `compare_parity.py`）

> 请在宿主机终端（非沙箱）依次执行；所有 Rust 构建产物严格保持在 `/Volumes/BOX/rossi-target`。

### Step 1：配置环境并验证 `nsh` 工具链与工作台类型检查
```bash
cd /Users/glow/Base/Code/Freya/Venire
export PATH="$HOME/.nsh/bin:$HOME/.local/bin:$HOME/.cargo/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export CARGO_TARGET_DIR=/Volumes/BOX/rossi-target

nsh --version
(cd nsh/workbench && nsh check --offline)
```
- **验收点**：`nsh check --offline` 退出码 `0`；重点观察 `RossiReaderTopBar/BottomBar/Surface` 的 `<IconButton>` 是否出现 `children` vs `icon` prop 类型告警。

### Step 2：运行独立 Parity Harness 生成 macOS NSH 截图
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r65_neon_nsh61_reader
mkdir -p nsh compare flutter
nsh test --target macos RossiReaderParityHarness.test.tsx
ls -la nsh/
```
- **预期落盘产物**：
  - `nsh/desktop_dark_1280x800.png`
  - `nsh/desktop_dark_detail_1280x800.png`
  - `nsh/mobile_dark_390x844.png`
- **人工目检点**：确认顶栏返回/工具图标按钮、底栏翻页/书签/详情/设置图标按钮均正常绘制（非空白圆钮）；确认 `desktop_dark_detail_1280x800.png` 右侧 `PtiloReaderDetailAdapter` 侧栏正常展开。

### Step 3：补齐真实 Flutter Rossi Reader 基准图
- 将同分辨率、同主题、同状态的真实 Flutter Rossi Reader 截图放入 `nsh/migration/screenshots/rossi_latest/macos/`（或在 `r65_neon_nsh61_reader/flutter/` 下建立对应文件）：
  - `nsh/migration/screenshots/rossi_latest/macos/desktop_dark_1280x800.png`
  - `nsh/migration/screenshots/rossi_latest/macos/desktop_dark_detail_1280x800.png`
  - `nsh/migration/screenshots/rossi_latest/macos/mobile_dark_390x844.png`

### Step 4：执行 `compare_parity.py` 生成 4 联图并记录 `MAE` 与 `Match(<=12)`
```bash
cd /Users/glow/Base/Code/Freya/Venire

# 1. Desktop Dark 阅读态
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/rossi_latest/macos/desktop_dark_1280x800.png \
  nsh/migration/screenshots/r65_neon_nsh61_reader/nsh/desktop_dark_1280x800.png \
  nsh/migration/screenshots/r65_neon_nsh61_reader/compare/desktop_dark_4panel.png \
  "Rossi Reader Desktop Dark (1280x800)"

# 2. Desktop Dark + 详情侧栏展开态
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/rossi_latest/macos/desktop_dark_detail_1280x800.png \
  nsh/migration/screenshots/r65_neon_nsh61_reader/nsh/desktop_dark_detail_1280x800.png \
  nsh/migration/screenshots/r65_neon_nsh61_reader/compare/desktop_dark_detail_4panel.png \
  "Rossi Reader Desktop Dark Detail (1280x800)"

# 3. Mobile Dark 阅读态
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/rossi_latest/macos/mobile_dark_390x844.png \
  nsh/migration/screenshots/r65_neon_nsh61_reader/nsh/mobile_dark_390x844.png \
  nsh/migration/screenshots/r65_neon_nsh61_reader/compare/mobile_dark_4panel.png \
  "Rossi Reader Mobile Dark (390x844)"
```
- **升级 `VERIFIED` 硬门槛**：
  1. 修复上述 P1 缺陷（`syncRestoredViewport` `effect()` 响应式接线 + 确认/修复 `IconButton` 图标渲染）；
  2. `nsh check --offline` 与 `nsh test --target macos` 零报错；
  3. 补齐 Light 主题与真实页面对比，所有核心态四联图达成 **`Match(<=12) >= 95%`**；
  4. 仅在证据齐全后，由总控更新 `nsh/migration/ledger/` 与 `backlog/tasks/nsh-61*.md` 为 `VERIFIED`。
