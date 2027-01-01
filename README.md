<p align="center">
  <img src="./assets/readme/venire.svg" width="100%" alt="Venire · 看插画，读漫画和小说">
</p>

<p align="center">
  <a href="#从源码运行">从源码运行</a>　·　<a href="./docs/ARCHITECTURE.md">项目架构</a>　·　<a href="#界面设计">界面设计</a>
</p>

在 **Venire** 里，用 **Ptilo** 浏览插画和小说，用 **Rossi** 整理漫画书架。在 Ptilo 发现喜欢的漫画，点开就能用 Rossi 阅读器翻页。

<p align="center">
  <a href="./assets/readme/discover.webp">
    <picture>
      <source media="(max-width: 600px)" srcset="./assets/readme/bubbles.webp">
      <img src="./assets/readme/discover.webp" width="100%" alt="Ptilo 发现页，侧栏保留了读到 64% 的小说和画师主页">
    </picture>
  </a>
</p>

**随时接着读。** 把读到一半的小说收进「工作区气泡」，就能去逛画师主页。再点侧栏里的《抚云间设定集》，就能从 64% 处继续读。

**常用搜索只设一次。** 把关键词、排序和筛选条件存成预设。下次点「白面鸮 · 1000+」，就能按同一组条件重新搜索。

<p align="center">
  <a href="./assets/readme/search.webp">
    <picture>
      <source media="(max-width: 600px)" srcset="./assets/readme/preset.webp">
      <img src="./assets/readme/search.webp" width="100%" alt="Ptilo 搜索页，预设中保存了「白面鸮 · 1000+」和「明日方舟 风景」">
    </picture>
  </a>
  <br>
  <sub>以上为深浅两种主题下的界面测试截图，内容均为示例。点击可查看大图。</sub>
</p>

## 从源码运行

以 macOS 为例。准备好 Xcode、CocoaPods、Rust 和 Flutter。仓库使用 [Flutter 的 main 通道](./.fvmrc)，[Dart 版本要求](./pubspec.yaml)为 `^3.13.0`。

<details>
<summary>首次运行前，拉取源码并初始化子模块</summary>

以下命令按 [macOS 构建流程](./.github/workflows/unified-macos.yml) 选取子模块，并为本地代理配置创建空文件。

```sh
git clone https://github.com/HibernalGlow/Venire.git
cd Venire
git submodule update --init
git -C vendor/rossi submodule update --init vendor/mimageviewer
# vendor/ptilo 的 venire 分支无嵌套 upstream submodule（已切 Rust fat 核心），
# 只需主 submodule 拉取即可；upstream/pixiv-api 是随仓库提供的普通目录。
touch vendor/rossi/.env.proxy flutter/apps/unified/.env.proxy
```

</details>

[Rust 构建缓存](./.cargo/config.toml)默认写入 `nsh/workbench/target`（内盘）。如需覆盖，可参考 [macOS 构建流程](./.github/workflows/unified-macos.yml) 设置 `CARGO_TARGET_DIR`。

用 `task target` 查看 NSH 的构建目录。`task target:local` 使用内盘 `nsh/workbench/target`。`task target:box` 使用 BOX 上的 APFS 稀疏映像 `/Volumes/BOX/VenireBuild.sparsebundle`，自动挂载到 `/Volumes/VenireBuild`。Cargo 编译的依赖、增量缓存、最终产物和宿主副本都存放在该卷的 `rossi-target` 下，避免直接在 NTFS 上清理 `._*` 时出错。

首次配置新盘时，可用 `diskutil image create blank --format UDSB --fs APFS --size 171798691840 --volumeName VenireBuild /Volumes/BOX/VenireBuild.sparsebundle` 创建上限 160 GiB 的按需增长映像。已有映像无需重建。拔盘前先结束使用该卷的任务，用 `diskutil eject /Volumes/VenireBuild` 弹出映像，再弹出 BOX。

选择保存在本地 Git 配置目录。两盘分别缓存，切换不会搬移或删除缓存，切回时可复用该盘已有的编译结果。BOX 模式下映像缺失、不可写或挂载点被占用时，NSH 停止构建。未设置或旧的 `auto` 模式下，NSH 固定使用内盘。`task target:auto` 只为其他 Rust 任务恢复自动选盘，同时将 NSH 重置到内盘。

NSH 默认编译 debug。`NSH_PROFILE=release`（或 `debug`）用于单次覆盖 Cargo profile：GPUI 宿主与 Breeze/Skwir/Quill 动态库都编到对应目录，release 宿主副本缓存在 `profiles/release/`。例如在 BOX 上临时编译 release：`task nsh NSH_TARGET=gpui-skwir NSH_PROFILE=release NSH_TARGET_MODE=box`。`NSH_TARGET_MODE=local|box` 只覆盖本次缓存盘、不改保存的选择；`NSH_TARGET_DIR=/abs/path` 直接指定 Cargo target 目录。这些参数也可用同名环境变量传入。

从仓库根目录启动聚合版，直接进入 **Ptilo**。

```sh
flutter pub get
cd flutter/apps/unified
flutter run -d macos \
  --dart-define=VENIRE_ENTRY=ptilo
```

打开「搜索」，试着用一个标签查找插画。想从 **Rossi** 书架开始，把最后一行的 `ptilo` 换成 `rossi`。

<details>
<summary>使用 Task 切换启动入口或运行独立版</summary>

在仓库根目录执行 `task pub`，再选择下表中的命令。[启动与构建任务](./Taskfile.yml) 会检查 `/Volumes/VenireBuild/{unified,ptilo,rossi}`，缺少目录或卷掉线时会尝试挂载 `/Volumes/BOX/venire-build.sparsebundle`。

| 打开方式 | 命令 |
| --- | --- |
| 聚合版 Ptilo | `task dev ENTRY=ptilo` |
| 聚合版 Rossi | `task dev ENTRY=rossi` |
| 独立版 Rossi | `task dev:rossi` |
| 独立版 Ptilo（Compose 桌面版） | `task dev:ptilo` |

</details>

## 界面设计

[Venire 的 Energy 主题](./docs/ENERGY_DESIGN.md) 用中性灰衬托作品，把彩色光带留给标识和交互提示。两种颜色相遇时，交叠处会亮起第三种颜色。

![交叠实验，蓝色圆形与浅蓝方块相交时泛出紫光，绿色与薄荷色相交时泛出青光](./assets/readme/overlap.webp)

在本地打开[设计演示](./docs/venire-energy-theme-demo.html)，切到第 01 页，拖动圆形就能看到交叠处的变化。

```sh
open docs/venire-energy-theme-demo.html
```

设计参考了 Google Design 的[品牌视觉演进](./docs/energy-design-reference/google-ai-era-visual-identity/article.md)和 [Gemini 插画设计](./docs/energy-design-reference/gemini-ai-visual-design/article.md)。实现可从[应用入口](./flutter/apps/unified/lib/main.dart)、[设计系统](./flutter/packages/venire_design_system/)和 [Rust 核心](./core/)读起。
