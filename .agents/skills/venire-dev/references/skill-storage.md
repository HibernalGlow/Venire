# Venire 项目细则

## 7. Skill 存放规范

- **唯一 skill 目录**：所有 Agent skill（含 OpenSpec 系列、AgentsORG DESIGN 的 `design`、项目自有 skill）只能放在仓库根 `.agents/skills/`。该目录是框架中立、harness 无关的规范位置。
- **禁止 harness dotfile 外置 skill**：严禁在 `.agents/` 以外为存放或写入 skill 创建 harness 专用 dotfile（如 `.codebuddy/`、`.claude/`、`.cursor/` 等）。已安装 skill 的 harness 链接必须由 `.agents/skills/` 指向，不得反向把真实 skill 复制进 harness 目录。
- **安装方式**：新增 skill 一律落到 `.agents/skills/`——用 skills CLI 时直接指定该目标或用 `--copy` 放置真实文件，OpenSpec 相关命令不得生成 harness 侧副本/链接；`skills-lock.json` 是 skill 来源清单，保留仓库根属正常工具产物，不算被禁的 harness dotfile。
- **全局与个人 skill 不受约束**：用户主目录下的全局 skill（如 `~/.codebuddy/skills`）属于个人环境，不在本规范范围内。
