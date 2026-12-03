# ADR-0005：Upstreams 挂载治理与多端云同步主干

> 所属合集：[Venire 架构决策记录（ADR）索引](README.md) · v1.0 定稿  
> 适用仓库：`/Users/glow/Base/Code/Freya/Venire`

- **状态**：已采纳（Q10-A、Q11-A）
- **决策**：
  1. **同级仓库 + 软链零拷贝**：
     - 所有上游仓库统一 clone 至 `/Users/glow/Base/Code/Freya/` 同级目录（`rossi`、`Ptilo`、`Fushi`、`Prisma`），通过 `task link:siblings` 软链到 `Venire/upstreams/`；
     - `upstreams/*` 默认列入 `.gitignore`，保持各自独立 git 历史与上游同步脚本（`git submodule update --remote` 等）零冲突。
  2. **统一云同步主干**：
     - **冷备与跨网同步**：WebDAV / S3（含 path-style 开关），以统一压缩快照同步 `venire_library`、账号凭证（脱敏加密）、标签池、手势与阅读进度；
     - **多设备局域网 / 端到端直连同步**：直接复用 Fushi 的 `fushi_p2p`（Rust `iroh`）独立子包，免中转服务器完成 macOS ↔ Android 实时状态同步。
