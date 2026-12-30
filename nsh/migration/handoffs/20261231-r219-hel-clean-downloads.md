# 20261231-r219-hel-clean-downloads

- **任务卡**: `【V29-R219-HEL-CLEAN-DOWNLOADS】下载中心禁用 NSH API 闭环清理（6–8 文件）`
- **状态**: `BLOCKED_TEST_ENV`（静态复扫零真实禁用 API 残留已完成；定向 `nsh test` 受 `error File exists (os error 17)` 阻塞未产出通过证据，未标为 `VERIFIED`）
- **提交状态**: 未提交（本轮零源码改动，仅新增本回执）

## 1. 目录核查与本批 8 文件范围

- `nsh/workbench/pages/` 下匹配 `PtiloDownloadsPage.tsx` 或 `*download*`：**0 个文件**（下载中心 UI 实际位于 `nsh/packages/venire-ui/src/components/downloads/`，共 35 个文件）。
- 选取 8 个核心下载中心组件文件作为本批闭环复核范围（无未提交冲突，与并行批次互不重叠）：

| # | 文件 | 本轮改动 | 禁用 API 命中 | 结论 |
| ---: | --- | --- | ---: | --- |
| 1 | `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view.tsx` | 无（已干净） | 0 | 零残留 |
| 2 | `nsh/packages/venire-ui/src/components/downloads/ptilo_downloads_view_parts.tsx` | 无（已干净） | 0 | 零残留 |
| 3 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools.tsx` | 无（已干净） | 0 | 零残留 |
| 4 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_center_tools_parts.tsx` | 无（已干净） | 0 | 零残留 |
| 5 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_history_parts.tsx` | 无（已干净） | 0 | 零残留 |
| 6 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_storage_panel.tsx` | 无（已干净） | 0 | 零残留 |
| 7 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_automation_section.tsx` | 无（已干净） | 0 | 零残留 |
| 8 | `nsh/packages/venire-ui/src/components/downloads/ptilo_download_path_planner_card.tsx` | 无（已干净） | 0 | 零残留 |

## 2. 全量静态扫描结果（`nsh/` 下 81 个 download 相关 `.ts`/`.tsx` 文件）

扫描规则：`<Each>`、`<If>`、`<Show>`、`<Pressable>`、`<ScrollView>`、`accessibilityRole`、JSX `id=`、`errorContainer`、`onErrorContainer`、`outline`、`<Image fit=>`、`accessibilityLabel={() => ...}`、裸 color token 字符串。

- **上述 8 个核心下载中心文件**：**0 命中**。
- **`nsh/packages/venire-ui/src/components/downloads/` 全目录 35 个文件**：34/35 文件 **0 命中**；仅 `ptilo_download_models.ts` 有 6 行（L168–169、L190–191、L212–213）为纯 TS 接口字段与十六进制色值常量（`errorContainer` / `onErrorContainer`），非 `theme().scheme` 调用，保持原样以免破坏导出类型契约。
- **`nsh/packages/reader-kit/src/reader/ptilo_novel_download_studio.tsx`**：3 处（L128 `REFRESH`、L137 `CLOSE`、L296 `DOWNLOAD`）为 `nsh-m3` `<Icon>` 的 `ColorRole` 类型参数（`color="onSurfaceVariant"` / `color="onPrimary"`），非裸 CSS 样式值，保持原样。
- **其余命中**：仅位于 `nsh/migration/screenshots/group_downloads_shell_real/.nsh/types/nsh/` 下自动生成的 `.d.ts` 类型声明文件（非业务源码）。
- **结论**：真实禁用 NSH API **零残留**。

## 3. 目录关联、Zeron 状态与定向测试记录

1. **目录关联（`client:connect_folders`）**:
   - `/Users/glow/Base/Code/Freya/Venire` → `NEWLY_CONNECTED`
   - `/Users/glow/.local/zeron-cli` → `NEWLY_CONNECTED`
   - `/Users/glow/.zeron` → `NEWLY_CONNECTED`
2. **Zeron CLI 检查**:
   - `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`
   - 输出：`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
3. **git 状态核查**:
   - `git status --short -- nsh/packages/venire-ui/src/components/downloads nsh/workbench/` → `exit_code: 0`；`downloads/` 目录干净，无他人冲突改动。
4. **定向 NSH 测试（`cwd`: `nsh/workbench`）**:
   - `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx`
     → `exit_code: 1`，stderr: `error File exists (os error 17)`
   - 加独立 `TMPDIR=/tmp/nsh-tmp-downloads` 重试同一命令
     → `exit_code: 1`，stderr: `error File exists (os error 17)`

## 4. 备注与剩余步骤

- 本卡为禁用 NSH API 静态闭环清理，未生成 Flutter/NSH 截图与 `compare_parity.py` 四联图。
- **待调度者/宿主终端补跑定向测试**：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline PtiloMeDownloadQueue.test.tsx
  ```
  退出码 `0` 后再由协调者决定是否标为 `VERIFIED`。
