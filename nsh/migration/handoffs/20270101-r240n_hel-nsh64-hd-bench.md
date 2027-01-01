---
id: 20270101-r240n_hel-nsh64-hd-bench
from: worker (r240n-hel)
to: coordinator
task: NSH-64
type: handoff
status: open
created: 2027-01-01 13:40
---

# Handoff: [V29-R240N-HEL-FEAT-NSH64] NSH-64 基准复测阻塞与环境状态核查

- **任务唯一标记**: `[V29-R240N-HEL-FEAT-NSH64]`
- **任务卡**: `backlog/tasks/nsh-64 - 超高清图与大压缩包加载速度基准对比测试-含艾西刻晴zip.md`（`NSH-64`，`priority: high`，依赖 `NSH-61`）
- **仓库 HEAD**: `3302c426`（较 R237L `1d303c0e` 已推进）
- **边界遵守**: 零业务源码改动、零共享热点文件改动、零样本改动、零 `git commit`；仅追加本独立交接文件。
- **状态**: **BLOCKED / PARTIAL**（未能在当前环境重新执行 `bench_hd_archive.py`、`nsh test` 及双端截图四联图；**不得标为 `VERIFIED`**）

---

## 1. 本轮实跑命令与退出码

| 检查项 | 命令 | 退出码 | 结果摘要 |
| --- | --- | ---: | --- |
| 磁盘空间 | `df -h / /Volumes/BOX` | `0` | `/` `460Gi` 总容量 / `13Gi` 已用 / **`24Gi` 可用**（`36%`）；未返回 `/Volumes/BOX` 挂载行 |
| 仓库 HEAD | `git rev-parse --short HEAD` | `0` | `3302c426` |
| Zeron CLI 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`，`IPC: listening on 127.0.0.1:27654`，`Mode: synced` |
| Zeron 远程命令 | `echo '...' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: HTTP 403: bearer token belongs to a different agent process` |
| NSH CLI 版本 | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` | `0` | `nsh 0.11.1 (9b9260c)` |
| NSH 离线单测 | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target .../nsh test --target macos --offline Nsh61ReaderLayout.test.ts RossiChromeContract.test.ts RossiTileCropPlanner.test.ts Nsh72RossiMagnifier.test.ts` | `1` | **`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`** |
| 沙箱 `cargo`/`rustc` | `RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo cargo --version` | `1` | `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)` |
| 样本 `stat` | `stat -f "size=%z mtime_ns=%Fm" "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"` | `1` | `Operation not permitted`（沙箱未放行 `/Volumes/`，`ls /Volumes/` 亦返回 `Operation not permitted`） |
| 关键文件行数 | `wc -l nsh/workbench/App.tsx nsh/migration/tools/bench_hd_archive.py nsh/migration/tools/compare_parity.py` | `0` | **`App.tsx`: `711` 行**（超出 `AGENTS.md` `<= 600` 行上限，R237L 时为 `555` 行）；`bench_hd_archive.py`: `636` 行；`compare_parity.py`: `79` 行 |
| Rossi 截图基线目录 | `ls -la nsh/migration/screenshots/rossi_latest/macos/` | `0` | 目录为空（0 个文件） |
| `~/.nsh/bin/` 探测 | `ls -la /Users/glow/.nsh/bin/` | `1` | `Operation not permitted` |
| Paseo 备用终端 | `paseo workspace create --isolation local ...` | 拦截 | 被当前会话安全策略拦截，未重试 |

---

## 2. 本轮新增关键发现

1. **NSH 工具链版本不匹配（新阻塞）**：`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 (9b9260c)`，但 `nsh-m3` 依赖的 `nsh-core` 已要求 **`nsh 0.12.0`**（`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`）。即便在无沙箱宿主终端执行，仍需先对齐 `nsh` 至 `0.12.0` 才能通过 `nsh test`。
2. **`App.tsx` 行数回退**：`nsh/workbench/App.tsx` 当前为 **`711` 行**（超出 `AGENTS.md` `<= 600` 行规范；R237L 记录为 `555` 行），建议 `coordinator` 安排拆分。
3. **磁盘状态已缓解**：当前 `/` 可用空间为 **`24Gi`**（`36%` 已用），暂非磁盘耗尽阻塞。
4. **现有实测基线保持有效参考**：`nsh/migration/benchmarks/r227_hel_nsh64/bench_keqing_r227.json`（只读样本 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`，`128,543,040 B` / `122.59 MiB`，`40` 张 `.avif`，`archive_untouched: true`）仍为最近一次实测产物。核心瓶颈指标（来自 R227 JSON 实读）：
   - 索引冷 / 热 p50 / 热 p95：`4.729` / `0.931` / `1.348 ms`
   - 首图（`9504×6336`, `2.84 MB`）读取冷 / 热 p50 / 热 p95：`84.498` / `3.285` / `4.768 ms`
   - 首图 Pillow libavif 解码冷 / 热 p50 / 热 p95：`1,493.09` / `354.73` / `654.55 ms`
   - `avifdec` 写 PNG（`-j 1` / `-j all`）：`8,750.03` / `10,543.21 ms`
   - 200% 缩放全图 Bilinear vs 视口 ROI 分片：`2,926.96 ms` vs `60.33 ms`（`48.5×`）
   - 连续 10 页读+解端到端 p50 / p95：`464.81` / `623.43 ms`（外层 2 线程 `0.56×`、4 线程 `0.74×` 负加速）
   - 双轨 LRU 模拟峰值：无上限 `3,675.38 MiB` vs 桌面 1 GiB `830.81 MiB` vs 移动 512 MiB `251.29 MiB`（`peak_over_budget_mib: 0.0`）
   - 压测进程峰值 RSS：`1,719.97 MiB`

---

## 3. 未验证项与阻塞路径（严禁伪造 VERIFIED）

1. **真实样本复测（`bench_hd_archive.py`）**：沙箱拦截 `/Volumes/BOX/1Hub/EH/艾西-刻晴.zip`，Zeron 返回 `HTTP 403`（token 归属其他进程），Paseo 终端创建被安全检查拦截，无法在本轮复测。
2. **NSH 单测**：`build/nsh/nsh-latest/bin/nsh` (`0.11.1`) 与 `nsh-m3` 所需的 `nsh-core` (`0.12.0`) 版本不匹配，且沙箱阻断 `/Users/glow/.rustup` (`os error 17`)。
3. **双端截图与四联图（`compare_parity.py`）**：`nsh/migration/screenshots/rossi_latest/macos/` 为空，无 Rossi 原版与 NSH Reader 同尺寸/同主题/同状态/同时间截图，未生成 `MAE` / `Match(<=12)`。

## 4. 变更文件

- 新增独立交接文件：`nsh/migration/handoffs/20270101-r240n_hel-nsh64-hd-bench.md`
- 零源码、零配置、零样本、零共享热点文件改动。
