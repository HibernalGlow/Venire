# V29-R165-HEL-TG-DEPRECATE：现有自写 Telegram UI 冻结与退役清单

- **任务依据**：`NSH-88`（取代 `NSH-28` 自写 Telegram UI 路线；桌面端承载完整 `shinycake/quill` 并外置共享 `TDLib 1.8.73`，移动端零编译）。
- **状态**：调研落盘完成，未修改业务源码；待宿主机 AGY 执行全仓引用扫描、构建与提交兜底。
- **已读证据**：`backlog/tasks/nsh-88 - *.md`、`nsh/packages/venire-ui/src/components/telegram/ptilo_telegram_page.tsx`（L1-143）、`nsh/workbench/TelegramShowcase.tsx`（全量）、`nsh/packages/venire-ui/src/index.ts`（全量）。

## 1. 需冻结的目录与文件组

| 层级 | 路径 / 资产组 | 处置 | 备注 |
| --- | --- | --- | --- |
| 组件目录 | `nsh/packages/venire-ui/src/components/telegram/`（共 18 个文件） | 立即冻结 | 停止新增自写 UI 与样式对齐；已核对含 `ptilo_telegram_page.tsx`、`TelegramChannelCard`、`TelegramFeedMessageRow`、`TelegramMediaGrid`、`telegram_tokens`、`telegram_formatters` |
| 工作台展示 | `nsh/workbench/TelegramShowcase*` | 立即冻结 | 已核对 `TelegramShowcase.tsx`（NSH-28 交互演示页，依赖 `nsh-m3` 与 `expressive_theme`），不纳入后续功能回归 |
| 截图 / 基线 | `NSH-28` 相关 Telegram 截图、4-panel 对比图与验收基线 | 保留冻结 | 依据 `NSH-88` 约束，不得删除现有 `NSH-28` 历史证据文件，仅标记为已取代（superseded） |
| 文档 / 引用 | `nsh/workbench/` 下指向 `TelegramShowcase` 的路由或说明 | 暂缓新增 | 待桌面端 Quill 入口方案定型后统一替换或移除 |

## 2. 已核对依赖与潜在公共复用风险

1. **包主入口无暴露（低风险）**：已核对 `nsh/packages/venire-ui/src/index.ts` 全量导出，**未 re-export** `./components/telegram` 下任何符号。外部包若仅从 `@venire/ui` 根入口导入，不受退役影响。
2. **内部相对路径依赖（待宿主机 grep 核验）**：受本轮工具限制（禁调 `grep_search`/`list_dir`/`run_command`），未扫描其他目录的相对路径 import。宿主机在删除前须重点检索：
   - `telegram_tokens`（含 `resolveTelegramUiScheme`）是否被其他多站点或主题模块借用；
   - `telegram_formatters`（含 `telegramErrorForCode`）是否被其他错误码/文案映射复用；
   - `ptilo_telegram_page.tsx`（`Tree__siteFrame`、`Tree__PtiloTelegramPageState_*`）及 `TelegramChannelCard` / `TelegramFeedMessageRow` / `TelegramMediaGrid` 是否仍被非 Telegram 页面引用。
3. **反向依赖（安全）**：`ptilo_telegram_page.tsx` 与 `TelegramShowcase.tsx` 仅单向消费 `nsh`、`nsh-m3` 与 `expressive_theme`；冻结/退役它们不会反向影响 `expressive_theme` 或 `nsh-m3` 原语。
4. **共享热点与边界**：本次未触碰 `App.tsx`（维持 `<= 600` 行约束）、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 3. 分步安全退役顺序

1. **Phase 0｜立即冻结（当前）**：在 `NSH-88` 与本清单中标注 `components/telegram/`（18 文件）及 `TelegramShowcase*` 进入冻结态，停止派发任何自写 Telegram UI 改动。
2. **Phase 1｜宿主机引用清查**：由宿主机 AGY 在仓内检索 `components/telegram`、`telegram_tokens`、`telegram_formatters`、`TelegramShowcase`、`ptilo_telegram_page` 的全部调用方。
3. **Phase 2｜公共逻辑剥离（若命中）**：若存在跨站点复用 `telegram_tokens` 或 `telegram_formatters`，先抽离最小通用部分或迁入目标调用方，解除对 `components/telegram/` 的耦合。
4. **Phase 3｜工作台摘除**：在 `NSH-88` 确定 Quill 承载模式（进程内窗口嵌入 vs 独立进程拉起）并完成桌面端接入验收后，先摘除 `nsh/workbench/TelegramShowcase*` 及相关工作台入口引用，并确认移动端构建图零 Telegram / Quill / TDLib 依赖。
5. **Phase 4｜代码退役与证据归档**：确认零残余引用后，移除 `nsh/packages/venire-ui/src/components/telegram/` 业务代码；**保留** `NSH-28` 历史 handoff 与基线截图作为架构演进证据，并在退役 PR 中记录提交哈希。

## 4. 宿主机 AGY 兜底核对项

- [ ] 全仓搜索 `components/telegram`、`telegram_tokens`、`telegram_formatters`、`TelegramShowcase` 确认真实引用清单。
- [ ] 盘点 `components/telegram/` 全部 18 个文件名补入后续退役 PR。
- [ ] 维持 `NSH-88` 状态为 `To Do`，待 Quill 调研与 `QUILL_TDJSON_PATH` / 移动端零编译方案定型后再拆实施子卡。
