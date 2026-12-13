# 创作者归档站参考仓

2026-12-13 在 Venire 根目录核对。下表给出 GitHub 仓库、`ref/` 下的目录、当次提交缩写和仓内路径。缺少本地副本时可用 `git clone --depth 1 --single-branch --no-tags https://github.com/<owner>/<repo>.git ref/<repo>`，再用 `git -C ref/<repo> rev-parse HEAD` 核对版本。浅克隆默认取当前分支头，可能与记录不同。

| 仓库 | 本地目录和版本 | 从哪里查 |
| --- | --- | --- |
| Aerunox/Archive | `Archive` · `e8a2de9b1669` | 先看 `app/src/main/java/com/archive/app/ui/screens/FavoritesScreen.kt` 和同级 app 包下的 `data/repo/FavoriteActions.kt`。再对照 `data/src/main/java/com/archive/data/repository/AuthRepository.kt`、`work/FavoriteActionsSyncWorker.kt` 与 `docs/api/pawchive_openapi.json`，追踪收藏、刷新和离线写入。 |
| pawstash/pawstash | `pawstash` · `ee41a1b1841f` | `src-tauri/src/api/providers/pawchive.rs`、`src/lib/state/favoriteActions.svelte.ts` 和 `src-tauri/src/db/subscriptions.rs`。对照站点收藏与本地订阅的边界。 |
| Aerunox/Pawchive | `Pawchive` · `295e003db43a` | `feature-account/src/main/java/com/pawchive/ui/favorites/AccountFavoritesViewModel.kt`、`data/src/test/java/com/pawchive/data/repository/PendingFavoriteActionRepositoryTest.kt`。与 Archive 分开核对客户端版本和账号行为。 |
| VoxDroid/PawchiveDownloader | `PawchiveDownloader` · `30476f491fb7` | `src-tauri/src/pawchive/normalize.rs`、`jobs/plan.rs`、`jobs/transfer.rs`。对照附件归一化和下载任务拆分。 |
| Ljzd-PRO/KToolBox | `KToolBox` · `666651809a2b` | `k_generator/pawchive_openapi.normalized.json`、`ktoolbox/sync.py`、`tests/ktoolbox/test_webui_pawchive.py`。查接口差异和增量同步用例。 |
| ddd000987/Better-Pawchive | `Better-Pawchive` · `7446e12a216b` | `src/kemono/assetsPawchive.ts`、`src/download/DownloadPolicy.ts` 和 `tests/downloadQueue.test.ts`。查网页媒体和下载筛选。 |
| mikf/gallery-dl | `gallery-dl` · `ba971ee32512` | `gallery_dl/extractor/kemono.py` 与 `test/results/kemono.py`。用于同类站提取和分页对照，Pawchive 的请求要回原站复核。 |

## 如何使用

1. 先核实原站和插件的实际请求，再用客户端交叉检查。创作者以 service 和 id 联合定位。区分收藏创作者、收藏帖子、本地订阅与更新通知。用受控替身测远端增删、超时读回、断网、换号和重复点击。
2. `ref/` 由根目录 Git 忽略。应用构建和测试不能依赖这些目录。两个 Rust 项目的 `src-tauri/Cargo.toml` 都直接依赖 Tauri。其余项目依赖 Android、Python 或浏览器环境。本次仅作参考。
3. 评估直接复用时，先找可独立构建的库、核对许可和依赖，再检查能否沿用 windcore 网络策略及 Ptilo 既有下载、存储和绑定。确认有实际调用方后再引入 vendor 子模块。不得把第三方应用的账号或网络栈并入通用宿主。
