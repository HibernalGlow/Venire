# Skwir 桌面构建

独立 Wulfperl 与 Venire 内嵌视图共用 HibernalGlow/skwir 的 `venire` 分支。新增插件和宿主扩展直接在该分支维护。不要在本目录恢复补丁栈，也不要修改生成的构建缓存。

## 本地开发

Wulfperl 的 `vendor/skwir` 子模块是常用工作目录。以下示例假定两个仓库位于同一目录，且子模块已切到开发分支。已有本地改动时请保留当前工作树。

```sh
export SKWIR_SOURCE="$(cd ../Wulfperl/vendor/skwir && pwd)"
python3 tools/skwir/prepare.py
python3 tools/skwir/prepare.py --tree
python3 tools/skwir/test_prepare.py
```

如需让 Xcode 也使用同一工作树，可在 Venire 根目录执行以下命令。已存在链接时先检查目标。

```sh
mkdir -p build/skwir
ln -s "$SKWIR_SOURCE" build/skwir/local
```

`SKWIR_SOURCE` 优先于本地链接。CI 忽略链接，并校验显式指定的源码。开发分支允许未提交的改动。分离 HEAD 的检出必须匹配锁定提交和源码树。没有本地来源时，脚本验证 `fork.lock` 中的提交属于远端 `venire` 的历史，将其检出到 `build/skwir/fork-<commit>`，并核对源码树。找不到时明确失败。修改过的缓存不能复用。

## 构建与验收

```sh
python3 tools/skwir/prepare.py --check
src="$(python3 tools/skwir/prepare.py)"
cargo check --locked --manifest-path "$src/Cargo.toml" -p skwir -p skwir-macos-view -p skwir-archive-worker -p skwir-index-cli
bash tools/skwir/check_macos.sh
bash tools/skwir/package_standalone_dmg.sh
```

运行插件测试时，先构建归档辅助程序并将其路径传给测试。测试可执行文件可能位于 Cargo 的嵌套输出目录，无法自动找到旁边的辅助程序。

```sh
src="$(python3 tools/skwir/prepare.py)"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$PWD/build/skwir/target}"
cargo build --locked --manifest-path "$src/Cargo.toml" -p skwir-archive-worker
SKWIR_ARCHIVE_WORKER="$CARGO_TARGET_DIR/debug/skwir-archive-worker" \
  cargo test --locked --manifest-path "$src/Cargo.toml" -p skwir-plugin-search-pool \
  -p skwir-plugin-light-reader -p skwir-plugin-system-menu -p skwir-plugin-tagspaces-index \
  -p tagspaces-indexer -p skwir-index-cli -p ptilo-dictionary
```

独立版输出至 `build/dist`，可通过 `SKWIR_DIST_DIR` 重定向。`--skip-build` 要求目标目录有匹配当前提交和源码树的版本戳，并检查主程序和十个辅助程序的 SHA-256 摘要。`--install` 会替换已安装应用。Xcode 调用 `embed_macos.sh`，完成后对应用的 Contents 目录运行 `verify_macos.sh`。两条路径可用 `SKWIR_TARGET_DIR` 指定 Cargo 缓存。

`package_standalone_dmg.sh` 优先通过 `tools/skwir/macos_signing_from_infisical.sh` 从 Infisical 项目 `venire-macos-signing`（`prod` 环境）拉取签名证书并在临时钥匙串中签名（支持 CI 预先注入 `MACOS_CODESIGN_*` 环境变量）；未配置时回退到本地钥匙串（`Venire Local Codesign` / `Wulfperl Local Codesign` / `Developer ID Application:` / `Apple Development:`）或 ad-hoc（`-`）。每台运行应用的 Mac 首次只需执行一次 `bash tools/skwir/macos_signing_from_infisical.sh trust` 信任公钥证书（不落盘私钥），此后重打包无需重新授权文件夹权限；可用 `WULFPERL_SIGN_IDENTITY` 指定身份或 `WULFPERL_USE_INFISICAL=0` 跳过 Infisical。

Xcode 嵌入完成后，可用已签名的库做原生及 Flutter 引擎离屏检查。引擎测试使用本机 Flutter SDK 和离线 pub 缓存。测试在隔离的用户目录中运行，不抢占键盘焦点。

```sh
lib="$TARGET_BUILD_DIR/$FRAMEWORKS_FOLDER_PATH/libvenire_skwir_view.dylib"
bash tools/skwir/smoke.sh "$lib"
bash tools/skwir/engine_smoke.sh "$lib" --exit-live
```

## 同步与发布

1. 在 fork 的 `venire` 分支合并 skwir-org/skwir 上游更新。记录 `fork.lock` 中的上游提交 `upstream`。文件对照见 [迁移记录](../../backlog/archive/openspec-changes/migrate-skwir-to-fork/migration.md)。
2. Ptilo 字典业务在 Ptilo 维护。更新依赖时，从 `rust/crates/ptilo-dictionary/src` 整体刷新 fork 的 `crates/ptilo-dictionary/src`，比对目录与 LICENSE，复核依赖和 Cargo.lock，运行字典及查询测试。保留 GPL-3.0-or-later 声明。发布前确认共享代码可随 fork 分发。
3. `--tree` 使用临时索引计算工作树 ID，包含未忽略的新文件。验证改动后，先在获得授权时提交并发布子仓。核对已发布的 `git rev-parse HEAD 'HEAD^{tree}'`。将两个值分别写入 Venire 的 `fork.lock` 的 `commit` 和 `tree`、Wulfperl 的 `UPSTREAM_PROVENANCE.json` 的 `submodule_commit` 和 `fork_tree`，同步 gitlink。仅更新本地锁不能使新版本在 CI 可用。
4. 从 Venire 运行 `CI=true SKWIR_SOURCE= python3 tools/skwir/prepare.py --check`，用空缓存确认发布版本可拉取，再发布两侧父仓。回退时同步恢复双方锁定的已发布版本。

`sync_gpui_host.py` 仅为独立的 flutter_gpui_host 包导出通用 GPUI 差异。它需要 fork 中的上游提交历史，生成物不参与 Skwir 构建。
