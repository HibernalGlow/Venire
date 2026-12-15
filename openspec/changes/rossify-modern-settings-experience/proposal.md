# Proposal

## Why

Rossi 已接入 Bento 设置首页、连线预览与画布模式，但多数设置分区仍只有通用流程占位，设置侧栏与详情预览还没有形成完整、可用的统一体验。此次补齐 Rossi 与 Ptilo 共用的现代设置交互，同时保留 Rossi 可随时回到经典界面的独有能力。

## What Changes

- **Change Classification**：`FEATURE` + `BEHAVIOR` + `VISUAL` + `BUGFIX` + `INTEGRATION`
- 将现代设置浏览与主题选择解耦，使经典/现代 UI 切换入口在所有主题下均可达，且选择持久化。
- 补齐设置 Bento 首页、可折叠侧栏、搜索结果直达、紧凑屏导航和详情舞台之间的状态衔接。
- 为 Rossi 可内嵌的设置分区提供与真实配置项相符的舞台预览、连线锚点和可编辑节点；引线、自由画布、列表及图层模式继续复用 `venire_settings_kit`。
- 保留既有设置表单与未保存编辑页面的原有行为，确保每个设置编辑器只挂载一份。
- 增加桌面、窄屏、主题切换、分区覆盖和现代/经典往返测试。

## Capabilities

### New Capabilities

无。该体验属于 Venire 聚合层的跨模块设置集成契约。

### Modified Capabilities

- `design-integration`：规范 Rossi 与 Ptilo 共用的现代设置工作区行为，以及 Rossi 可持久化回退到经典 UI 的差异。

## Impact

- Venire 根级集成规格与稳定 ID 注册表。
- `vendor/rossi` 的设置浏览器、首页与详情舞台实现及设置 UI 控制器。
- `vendor/rossi` 现代设置交互测试。
- 复用现有 `venire_settings_kit`、`venire_design_system`、`venire_shell_ui` 组件，不新增依赖。

## Out of scope

- 不修改 Ptilo 的设置实现或其当前未提交改动。
- 不迁移 Rossi 设置业务逻辑、设置表单数据源或经典设置页面。
- 不更新 `venire.DESIGN`，不为其他模块批量新增 capability 或迁移账本条目。
- 不处理工作区中并行文件管理器、下载、导航及生成文件改动。
