# Venire 多产品发布说明（Release Please Manifest）

本仓库通过 [Release Please](https://github.com/googleapis/release-please) Manifest 模式管理三个产品标签。Venire 与 Ptilo 共用版本，Rossi 独立更新。合并对应的 Release PR 后自动创建 Git Tag、GitHub Release，并串联现有构建工作流上传产物：

| 产品线 | Manifest 路径 | Tag 格式 | 触发构建 |
| --- | --- | --- | --- |
| **Venire Unified** | `flutter/apps/unified` | `venire-vX.Y.Z` | Android APK (`android.yml`) + macOS ZIP (`unified-macos.yml`) |
| **Rossi 独立版** | `releases/rossi` | `rossi-vX.Y.Z` | Android APK (`standalone-apk.yml`, `app: rossi`) |
| **Ptilo 独立版** | `releases/ptilo` | `ptilo-vX.Y.Z` | Android APK (`standalone-apk.yml`, `app: ptilo`) |

## 为什么 Rossi / Ptilo 使用 `releases/*` 锚点目录？

`vendor/rossi` 与 `vendor/ptilo` 是 Git Submodule，主仓库的 Release PR 无法直接修改子仓库内部文件。通过主仓库中的 `releases/rossi/` 和 `releases/ptilo/` 作为版本与 `CHANGELOG.md` 锚点：

1. 子仓库仍可独立维护各自的开发分支与版本。
2. `linked-versions` 为 Venire 和 Ptilo 生成同一个 Release PR。两者中较高的候选版本用于两个产品和各自的版本文件，合并后分别构建和发布。Rossi 保持单独的 Release PR。
3. `task build:ptilo:apk` 和独立 APK 工作流都从 `flutter/apps/unified/version.txt` 取版本，显式设置 Flutter 的 `--build-name` 和 `--build-number`，再用 aapt2 核对成品。构建号为 `major × 10000 + minor × 100 + patch`，minor 和 patch 各限两位。例如 `1.2.0` 对应 `10200`。直接在子模块运行 Flutter 仍使用其自身默认值。

## Android arm64 原生依赖

三个 APK 任务与 Actions 从 Rossi 的 `rust-toolchain.toml` 读取工具链，需安装 rustup 和对应的 Android target。构建过程用 `rustup which` 解析编译器，无需全局调整 PATH。

`tools/android_dav1d.sh` 检查工作区缓存和 NDK 版本，未命中时从 `HibernalGlow/dav1d-prebuilt` 下载并校验 SHA-256、pkg-config 及 AArch64 架构。镜像可设 `DAV1D_PREBUILT_BASE` 和 `DAV1D_PREBUILT_TAG`，内容须匹配固定摘要。升级 NDK 时同步调整脚本的预编译版本与摘要。缺包时使用 Meson、Ninja 和固定源码交叉编译。本地需要 pkg-config，旧的 android_sysroot 软链应先移除并保留其目标目录。

## 日常触发发布

- **Venire Unified**：常规推送符合 [Conventional Commits](https://www.conventionalcommits.org/) 的提交（`feat:` / `fix:` / `perf:`），只要改动涉及 `flutter/apps/unified/` 下的文件，Release Please 会自动创建或更新 Venire 与 Ptilo 的联合 Release PR，并同步更新 `flutter/apps/unified/pubspec.yaml` 与 `flutter/apps/unified/CHANGELOG.md`。
- **Rossi / Ptilo 独立版**：由于 Release Please 按目录归属提交，在主仓库更新 `vendor/rossi` 或 `vendor/ptilo` submodule 指针并准备发布独立版时，在同一提交（或单独提交）中附带改动对应锚点目录（例如在 `releases/rossi/notes.md` 记录本次子仓库变更摘要，或通过提交信息附带 `Release-As: X.Y.Z`）：
  ```text
  feat(rossi): sync search subscription schema fix

  Refs: openspec/<change-id>
  ```
- **手动指定版本号**：在对应目录的提交正文中加入 `Release-As: 0.3.0` 即可强制指定下一版本号。

## GitHub 仓库权限检查

首次启用前，确认 GitHub 仓库设置：
**Settings → Actions → General → Workflow permissions** 已勾选 **Allow GitHub Actions to create and approve pull requests**。
