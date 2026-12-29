# Postmortem: `R129–R135` Gemini Web ↔ `glow-air` 卡死与 `client.permission_denied` 复盘

- **Date**: `2026-12-30T07:51+08:00`
- **Root Cause**: 诊断日志 `~/Library/Caches/com.google.GeminiMacOS/Logs/diagnostic20261230-074232-70C5.log` 实证：
  - `connect_folders` + `view_file` 正常；
  - 新建会话未先关联文件夹即调 `run_command`（或远程 `run_command` 权限被拒），返回 `errorCode=client.permission_denied` → 云端反复重试 8–15 次 → 最终超时报 `无法连接到 Gemini` / `REMOTE_TOOL_DEVICE_UNREACHABLE`。
  - 调度侧失误：干等 1 小时才查 `diagnostic*.log` 与重启 `Gemini.app`（`pid 518` → `pid 24632`），且 `R129` 一次发 14 路放大了重试风暴。
- **Fix (Proven in `R135`, 4 outputs in 30–60s)**:
  1. 提示词第一步**必须**显式发起「关联文件夹」`/Users/glow/Base/Code/Freya/Venire`；
  2. 在 `run_command` 返回 `client.permission_denied` 期间，严禁任务调用 `run_command`，统一改用纯文件工具（`view_file`/`replace_file_content`/`write_to_file`），测试/构建/提交由宿主机 AGY 兜底；
  3. 派单后 **30–60s** 立即扫审批卡并单击 `允许`；
  4. 遇到僵死超过 **10 分钟**（连续 2 轮无产出）：先查 `diagnostic*.log`，确认异常立刻重启 `Gemini.app`，再用 1 路 `Helium` 写文件实测探活，严禁干等或大波次盲发 `Neon`。
- **Durable Runbook**: `/Users/glow/.local/state/gemini-nsh-dispatch/runbook-relay-outage.md`
