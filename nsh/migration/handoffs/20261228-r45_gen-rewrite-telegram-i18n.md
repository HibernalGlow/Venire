# V28-GEN-REWRITE-TELEGRAM-I18N-R45 Handoff

- **日期 / 时间**：2026-12-28 18:04
- **小组**：`group-page-discover` → `coordinator`
- **任务**：`V28-GEN-REWRITE-TELEGRAM-I18N-R45`（原地重写 `nsh/packages/venire-ui/src/components/telegram/` 全部 8 个 `.gen.tsx` 与 `nsh/packages/venire-ui/src/i18n/` 全部 2 个 `.gen.tsx`，共 10 个文件）
- **写边界合规**：仅原地重写目标 10 个 `.gen.tsx` 并新增本 handoff；未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。

## 1. 重写对比矩阵（10/10 完成，全部 `<= 276` 行）

| 文件 | 原行数 | 新行数 | 消除 `⟦nX⟧` | 保留导出名 | 关键功能还原点 |
| --- | ---: | ---: | ---: | --- | --- |
| `components/telegram/ptilo_telegram_page.gen.tsx` | 76 | 141 | 3 | `Tree__siteFrame`, `Tree__PtiloTelegramPageState__logout`, `Tree__PtiloTelegramPageState_build` | 顶部分区 `Chip` 切换（会话/消息/账号/设置）、错误重试 `Card` + `Button`、登出按钮 |
| `components/telegram/telegram_account.gen.tsx` | 236 | 167 | 41 | `Tree__TelegramAccountPane_build`, `Tree__PtiloTelegramProfilePageState_build`, `Tree__SectionHeader_build` | 账号连接状态 `Card`/`Badge`、资料页 `media`/`messages` 标签切换 `Chip` |
| `components/telegram/telegram_chat_layout.gen.tsx` | 73 | 139 | 2 | `Tree__TelegramChatLayout__buildChats` | 桌面双栏/窄屏单栏会话布局、未读数 `Badge`、空态提示 `Card` |
| `components/telegram/telegram_chats.gen.tsx` | 35 | 89 | 2 | `Tree__ChatsState__openLink`, `Tree__ChatsState__buildDetailShell`, `Tree__ChatsState_build` | 外链打开 `Button`、详情外壳 `Card`、本地选中会话 `signal` |
| `components/telegram/telegram_image.gen.tsx` | 53 | 114 | 2 | `Tree__MessageImageState__retry`, `Tree__MessageImageState__content`, `Tree__MessageImageState_build` | 剧透遮罩点击揭晓（`signal`）、失败重试 `Card` + `Button` |
| `components/telegram/telegram_thread.gen.tsx` | 243 | 276 | 12 | `Tree__ThreadState__buildSingleMedia`, `Tree__ThreadState__wrapGroupBadge`, `Tree__ThreadState__buildMedia`, `Tree__ThreadState__buildMedia_buildCell`, `Tree__ThreadState__buildUnifiedTopBar`, `Tree__ThreadState__buildPtiloWaterfall`, `Tree__ThreadState__buildPtiloFeed_buildPost`, `Tree__ThreadState__buildPtiloFeed`, `Tree__ThreadState_build` | 统一顶栏（返回 + 信息流/瀑布流切换 `Chip`）、相册组数量角标、Feed 卡片流与瀑布流双视图、加载更早消息按钮 |
| `components/telegram/telegram_video.gen.tsx` | 40 | 125 | 2 | `Tree__VideoPreview_build`, `Tree__MessageVideoState_build` | 视频预览 `Card`、时长/分辨率 `Badge`（使用 `primaryContainer`/`onPrimaryContainer`）、失败重试 |
| `components/telegram/telegram_work.gen.tsx` | 127 | 166 | 4 | `Tree__buildTelegramLiveMedia`, `Tree__WorkDetailPaneState__metadata`, `Tree__WorkDetailPaneState_build` | 图文/视频媒体分发、元数据 `Card`/`Divider`/标签 `Badge`、下载/阅读器打开/关闭按钮 |
| `i18n/strings.g.gen.tsx` | 16 | 92 | 0 | `Tree_TranslationProvider_of`, `Tree_BuildContextTranslationsExtension_t` | `PtiloTranslations` 强类型字典、`DEFAULT_EN_TRANSLATIONS`、`context()` 驱动 `TranslationProvider` / `usePtiloTranslations` |
| `i18n/strings_zh_CN.g.gen.tsx` | 10 | 47 | 0 | `Tree_Translations_of` | `ZH_CN_TRANSLATIONS` 简体中文字典与 `overrides` 合并注入 |

- **合计消除 `⟦nX⟧` 占位符**：**68 处**（全部清零）。
- **红线核查（全部 10 文件）**：`bulk_emit.py = False`、`⟦nX⟧ = 0`、`props.scope?.nX = False`、`key="index" = False`、`numberOfLines = False`、`<svg = False`，Telegram 组件全部接入 `useVenireExpressiveTheme()` 动态语义色与 `nsh-m3@0.3.3` 原生组件。

## 2. 校验结果与修正记录

- 首次 `nsh check --offline` 捕获 `telegram_video.gen.tsx` 2 处 `VenireResolvedColors` 缺失 `inverseSurface`/`inverseOnSurface` 报错，已替换为 `primaryContainer`/`onPrimaryContainer`。
- **最终静态校验（全部通过）**：
  - `build/nsh/nsh-latest/bin/nsh check --offline`（覆盖全部 10 个重写文件，临时校验文件已清理 `TMP_CLEANED: OK`）：`GLOBAL_NSH_CHECK_EXIT=0`、`GLOBAL_TS_ERROR_COUNT=0`。
  - `npx tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤本轮 10 个目标文件）：`TSC_FILTERED_ERRORS: 0`。
- **Zeron / 运行时截图状态**：
  - `/Users/glow/.local/zeron-cli/zeron status`：`Engine: running (pid 47117)`，`IPC: not listening on 127.0.0.1:27654`。
  - 因 Zeron IPC 未监听，本轮未采集实机截图与 `compare_parity.py` 四联图，仅标为**静态编译通过（未做运行时截图 VERIFIED）**。
