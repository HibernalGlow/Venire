# shared-data Specification

## ADDED Requirements

### Requirement: Ptilo 标签词典与操作审计路径布局
系统 SHALL 在 `.freya/shared/dictionaries/ptilo/` 存放可原子更新回滚的多站点只读公共标签词典及版本清单，并在 `.freya/projects/ptilo/database/` 下独立存放用户标签覆盖/缓存库（`ptilo_tag_user.db`）与 Agent 操作审计库（`ptilo_agent_ops.db`），保持 `ptilo_rust.db` 的 Room v14 兼容版本不变。

#### Scenario: 解析词典与项目隔离数据库路径
- **WHEN** 通过 `FreyaLayout` 或 `VenireProfile` 解析 Ptilo 词典与操作审计路径
- **THEN** 公共词典根 SHALL 位于 `.freya/shared/dictionaries/ptilo/`，用户词典与审计库 SHALL 位于 `.freya/projects/ptilo/database/`，且 CLI `--freya-root` 与 `--ptilo-db` 覆盖参数 SHALL 同步作用于这组路径
