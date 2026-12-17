# Venire 多产品发布说明（Release Please Manifest）

本仓库通过 [Release Please](https://github.com/googleapis/release-please) Manifest 模式独立管理三条发布线，合并对应的 Release PR 后自动创建 Git Tag、GitHub Release，并串联现有构建工作流上传产物：

| 产品线 | Manifest 路径 | Tag 格式 | 触发构建 |
| --- | --- | --- | --- |
| **Venire Unified** | `flutter/apps/unified` | `venire-vX.Y.Z` | Android APK (`android.yml`) + macOS ZIP (`unified-macos.yml`) |
| **Rossi 独立版** | `releases/rossi` | `rossi-vX.Y.Z` | Android APK (`standalone-apk.yml`, `app: rossi`) |
| **Ptilo 独立版** | `releases/ptilo` | `ptilo-vX.Y.Z` | Android APK (`standalone-apk.yml`, `app: ptilo`) |

## 为什么 Rossi / Ptilo 使用 `releases/*` 锚点目录？

`vendor/rossi` 与 `vendor/ptilo` 是 Git Submodule，主仓库的 Release PR 无法直接修改子仓库内部文件。通过主仓库中的 `releases/rossi/` 和 `releases/ptilo/` 作为版本与 `CHANGELOG.md` 锚点：

1. 子仓库仍可独立维护各自的开发分支与版本；
2. 主仓库发独立版时，构建工作流通过 `--build-name` 将 Release Please 计算出的版本号注入 Flutter 产物，不破坏子仓库内的 `pubspec.yaml`；
3. 手动触发 `android.yml`、`unified-macos.yml`、`android-rossi.yml`、`android-ptilo.yml` 仍保持原有行为不变。

## 日常触发发布

- **Venire Unified**：常规推送符合 [Conventional Commits](https://www.conventionalcommits.org/) 的提交（`feat:` / `fix:` / `perf:`），只要改动涉及 `flutter/apps/unified/` 下的文件，Release Please 会自动创建或更新 `venire` 的 Release PR，并同步更新 `flutter/apps/unified/pubspec.yaml`（保留 `+build` 构建号）与 `flutter/apps/unified/CHANGELOG.md`。
- **Rossi / Ptilo 独立版**：由于 Release Please 按目录归属提交，在主仓库更新 `vendor/rossi` 或 `vendor/ptilo` submodule 指针并准备发布独立版时，在同一提交（或单独提交）中附带改动对应锚点目录（例如在 `releases/rossi/notes.md` 记录本次子仓库变更摘要，或通过提交信息附带 `Release-As: X.Y.Z`）：
  ```text
  feat(rossi): sync search subscription schema fix

  Refs: openspec/<change-id>
  ```
- **手动指定版本号**：在对应目录的提交正文中加入 `Release-As: 0.3.0` 即可强制指定下一版本号。

## GitHub 仓库权限检查

首次启用前，确认 GitHub 仓库设置：
**Settings → Actions → General → Workflow permissions** 已勾选 **Allow GitHub Actions to create and approve pull requests**。
