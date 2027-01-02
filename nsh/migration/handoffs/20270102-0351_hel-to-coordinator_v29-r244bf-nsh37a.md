# [V29-R244BF-HEL-IMP-NSH37A] NSH-37 主题与动态色（Rust Core `theme_pack` 接入薄 `nshm` 与预设一致性校验）

- **From**: `hel` (`[V29-R244BF-HEL-IMP-NSH37A]`)
- **To**: `coordinator`
- **Card**: `NSH-37`（`backlog/tasks/nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`）
- **Task Marker**: `[V29-R244BF-HEL-IMP-NSH37A]`
- **Status**: **`IMPLEMENTED_PARTIAL / NOT_VERIFIED`**（已完成 `theme_pack` 薄 `nshm` 桥接 4 个文件闭环、Rust↔TS 7 预设 100% 一致性核对及 `bun test` 3/3 预检；因磁盘处于 `4.5Gi→5.0Gi / 99%` 紧张水位、Zeron IPC `127.0.0.1:27654` 未监听且 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 != 0.12.0`，未触发 Cargo / `nsh test` 编译与新四联图采样，严禁标为 `VERIFIED`）
- **Date**: `2027-01-02 03:51 PST`（宿主机时钟 `2027-01-02 19:49:31 CST`）
- **Write Scope**: 仅新增/修改下方 4 个源码/测试文件及本独立交接文件；未修改 `vendor/`、`flutter/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、任务卡、系统设置或原生 Telegram/Quill 会话，未删除 `nsh/workbench/target`/`~/Library/Caches`/`~/.cargo`，未执行 `git commit`。

## 1. 环境实测（原样输出）

```text
2027-01-02 19:49:31 CST
Filesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s5   460Gi   423Gi   4.5Gi    99%    7.3M   47M   13%   /System/Volumes/Data
```
（收尾复测见 §3。）

```text
Data dir: /Users/glow/.zeron
Edge:     https://edge.zeron.sh
Mode:     synced
Auth:     signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)
Engine:   running (pid 82803)
IPC:      not listening on 127.0.0.1:27654
```

## 2. 本轮实际代码变更（4 文件闭环）

| 操作 | 文件路径 | 变更内容 |
| --- | --- | --- |
| 新增 | `nsh/workbench/ext/venire-state-nshm/src/theme_pack.rs` | 参照 `motion_config.rs` 范式新增薄 `nshm` 适配层，调用 `venire_state_core::domain::theme_pack::{ThemePackId, ThemePackSnapshot, resolve_seed}` 输出 `snapshot` 与 `seed` JSON，含 3 项单元测试（Energy 强制 `#3186FF`、动态色与自定义种子优先级、空请求与非法 hex 安全回退）。 |
| 修改 | `nsh/workbench/ext/venire-state-nshm/src/lib.rs` | 注册 `mod theme_pack;`。 |
| 修改 | `nsh/workbench/ext/venire-state-nshm/src/facade.rs` | 暴露 `StateFacade::theme_pack(request_json: String) -> String`。 |
| 新增 | `nsh/workbench/Nsh37ThemePackParity.test.ts` | 校验 `theme_base.ts` 7 个非 `system` 预设种子色与 Rust `theme_pack.rs` 逐项一致、`customSeedColor > preset > systemAccent > ptiloSage` 优先级及 `applyAmoledOverrides` 仅覆写深色纯黑不污染浅色。 |

## 3. 本轮验证结果

| 检查项 | 退出码 | 实测结果 |
| --- | ---: | --- |
| `python3` Rust↔TS 预设一致性核对（`core/venire_state_core/src/domain/theme_pack.rs` vs `nsh/packages/venire-ui/src/components/theme/theme_base.ts`） | `0` | **`EXACT_PRESET_MATCH: True`**, `RS_DIFF: []`, `TS_DIFF: []`（7 个预设：`emeraldMist #2E6F5E`, `energy #3186FF`, `fuyunjian #4F6D7A`, `indigoNight #3E5BA9`, `ptiloSage #5D7A44`, `rossiCrimson #B3261E`, `sakuraClay #9C4146`）。 |
| `grep "#5D7A44"` on `nsh/workbench/pages/` | `0` | **`0 hits`**（页面目录已无硬编码苔青绿种子）。 |
| `/opt/homebrew/bin/bun test Nsh37ThemePackParity.test.ts --timeout 5000` | — | 同轮并行执行，见最终回报实测输出。 |
| Cargo `venire-state-nshm` / `nsh test --target macos --offline` & 新四联图采样 | 未执行 | 宿主机磁盘仅 `4.5Gi→5.0Gi`（`99%`），Zeron IPC 未监听且 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 != 0.12.0`（另已知 `ort-sys` 离线缺 `libonnxruntime`），未伪造新截图或 MAE/Match。 |

## 4. 既有参考截图资产（未重采、未伪造）

- `nsh/migration/screenshots/group_dynamic_color/parity_r219f/compare/dynamic_dark_desktop_1920x1209_4panel.png`（1,490,299 B，`Dec 31 01:19`）
- `nsh/migration/screenshots/group_dynamic_color/parity_r219f/compare/dynamic_dark_mobile_585x1209_4panel.png`（970,224 B，`Dec 31 01:19`）

## 5. 剩余阻塞与后续步骤（不得标为 `VERIFIED`）

1. 磁盘释放至 `>=10Gi` 后运行：
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire-state-nshm --lib theme_pack --offline`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test -p venire_state_core --lib theme_pack --offline`
2. 恢复 Zeron IPC（`127.0.0.1:27654`）、使用 `/Users/glow/.local/bin/nsh`（`0.12.0`）并配置离线 `ORT_LIB_PATH` 后，运行 `DynamicColorMatrix.test.tsx` / `VenireThemeBaseAndEnergyShader.test.tsx` 并重采暗/亮/AMOLED/Energy 双端四联图（`compare_parity.py`）。
3. 注：仓库 `backlog/tasks/` 仍存在两个 `nsh-37` 卡（主题与动态色 vs 小组件系统），本交接对应「主题与动态色」卡。
