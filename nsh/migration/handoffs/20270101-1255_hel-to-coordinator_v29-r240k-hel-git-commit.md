# V29-R240K-HEL-GIT-COMMIT 分类提交交接

- 任务标记：`[V29-R240K-HEL-GIT-COMMIT]`
- 分支：`feat/nsh-ui-migration`
- 提交身份：`HibernalGlow <3090253564@qq.com>`（无 Agent/AI 署名、无 `Co-Authored-By`）
- 磁盘状态：`/` 可用 `27Gi`（容量 32%），未触发低盘阻塞
- Zeron CLI 状态：`running (pid 69143)`，模式 `synced`，`IPC: not listening on 127.0.0.1:27654`
- 暂存区状态：空

## 提交清单（共 9 个内聚提交）

| 哈希 | 类别与说明 |
| --- | --- |
| `3a526b19` | `feat(state-core): 扩展 detail_panel 词典规划、评论提交与标签翻译切换` |
| `e3c24168` | `feat(nsh-ptilo-native): 为评论发表和词典变更补充 RPC 缓存失效规则` |
| `43c1c1aa` | `feat(reader-kit): 新增复制到内置盘后读取设置开关及单测` |
| `493ce8ee` | `feat(venire-reader): 新增 local_read_copy 模块与 loupe_zoom 视口参数` |
| `9526faf2` | `feat(venire-ui-detail): 接入词典管理、评论发送反馈、标签翻译切换与拖拽增强` |
| `e785adbd` | `refactor(venire-ui-detail): 对齐 AI 对比与侧栏详情的 M3 主题颜色 token` |
| `f5076541` | `feat(nsh-workbench-detail): 联调详情评论发送、词典刷新、标签语言与发现页下拉刷新` |
| `20fda0d2` | `docs(nsh): 更新 nsh-123 验收进度并归档 R240G 分类提交交接` |
| `536e4e16` | `test(nsh-migration): 为 group_g_search_real 补充 M3 shim 与 venire-reader mock` |

## 保留未提交项（未盲目暂存 / 未触碰授权外改动）

- `vendor/ptilo`、`vendor/rossi`（含 `Cargo.lock` 与两份 `rustc-ice-*.txt`）：子模块未授权改动，保持原状
- `core/venire_state_core/src/domain/mod.rs`、`core/venire_state_core/src/domain/native_primitives.rs`、`core/venire_state_core/src/domain/pawchive_site.rs`：因 `domain/mod.rs` 存在并发写入造成的重复 `pub mod native_primitives;` 声明，为避免提交编译错误暂缓入库，待去重并通过 `cargo check` 后单独提交
- 独立截图 harness 目录（未跟踪）：`nsh/migration/screenshots/group_{booruflow_r240g,konachan_r240c,pawchive_r240g,safebooru_r240g,yandere_r240c}/`
- 本地运行时/临时文件：`.workbuddy/memory/2027-01-01.md`、`.zeron-message-forks-4083173a7066.md`、`venire-rust-target-mode`

## 并发锁处理记录

- 执行第 8 个提交时遇到一次瞬态 `.git/index.lock`；确认无其他活跃 `git` 进程后清理残留锁文件并完成第 8、9 个提交，复核 `git diff --cached --stat` 为空。

## 验证范围说明

本任务为纯 Git 分类拆分提交任务，未修改业务源码逻辑，未执行构建、`nsh test` 或 UI 截图采样/四联图对比（未标 `VERIFIED`）。
