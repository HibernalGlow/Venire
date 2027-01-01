# V29-R240G-HEL-GIT-COMMIT 分类提交交接

- 任务标记：`[V29-R240G-HEL-GIT-COMMIT]`
- 分支：`feat/nsh-ui-migration`
- 提交身份：`HibernalGlow <3090253564@qq.com>`（无 Agent/AI 署名、无 `Co-Authored-By`）
- 磁盘状态：`/System/Volumes/Data` 可用 `35Gi`（容量 92%），未触发低盘阻塞
- Zeron CLI 状态：`running (pid 69143)`，模式 `synced`，IPC 未监听 `127.0.0.1:27654`

## 提交清单（共 13 个内聚提交）

| 哈希 | 类别与说明 |
| --- | --- |
| `0168d22f5` | `feat(cli): 新增 venire-cli-cross 翻译命令` |
| `6d944639a` | `feat(timeline-core): 抽离搜索语法解析与匹配器` |
| `396760ce4` | `fix(state-core): 修正播放器在阅读器关闭前的挂起状态断言` |
| `3d1bfd583` | `feat(state-core): 新增 me_auth_header、mobile_adapt 与 skwir_settings_sync 领域切片` |
| `06745ac13` | `feat(state-core): 扩展 detail_panel 下载投影、拖拽、页签恢复与分批翻译` |
| `5f951724c` | `feat(nsh-ptilo-native): 接入 macOS 原生拖拽与详情下载状态查询` |
| `e62845f50` | `test(nsh-state-ext): 补充轮盘锚点与评分命中测试` |
| `db80020dc` | `feat(nsh-material): 完善系统材质与侧栏材质设置及拖拽交互测试` |
| `b5fdf05e` | `feat(venire-ui-reactions): 扩展行内表情轮盘属性与浮层测试` |
| `44e3cffd` | `feat(venire-ui-detail): 优化详情面板、操作度量、下载反馈与多语言文案` |
| `818db1eb` | `feat(nsh-workbench-detail): 联调详情宿主、下载/拖拽桥接与分批翻译测试` |
| `d48c3cc9` | `docs(nsh): 更新 backlog 任务状态并归档 R239Z-R240A 交接记录` |
| `d0ec7dec` | `feat(state-core): 补交 booruflow_site 纯 Rust 领域切片` |

## 保留未提交项（未盲目暂存 / 未触碰授权外改动）

- `vendor/ptilo`、`vendor/rossi`：子模块未授权改动，保持原状
- 并行任务进行中改动：`backlog/tasks/nsh-123 ...`（提交后有并发更新）、`nsh/migration/screenshots/group_g_search_real/nsh-m3*.shim.*`、`nsh/packages/venire-ui/src/components/detail/{DetailDynamicColorScope,DetailLaneBPrimitives,ptilo_ai_compare_viewer*,ptilo_context_menu_and_ugoira,ptilo_ugoira_settings,side_detail_media_parity,side_detail_shell_parity}.tsx`
- 独立截图 harness 目录（未跟踪）：`nsh/migration/screenshots/group_{booruflow_r240g,konachan_r240c,safebooru_r240g,yandere_r240c}/`
- 本地运行时/临时文件：`.workbuddy/`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`
- 暂存区状态：空

## 验证范围说明

本任务为纯 Git 分类拆分提交任务，未修改源码逻辑、未执行构建或 UI 截图采样（未标 `VERIFIED`）。
