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
git -C vendor/FlClash config \
  submodule.plugins/prism_ui.url \
  https://github.com/chen08209/prism_ui.git
git -C vendor/FlClash submodule update --init plugins/prism_ui
git -C vendor/rossi submodule update --init vendor/mimageviewer
git -C vendor/ptilo submodule update --init \
  upstream/pixiv-shaft upstream/pipixiv
touch vendor/rossi/.env.proxy flutter/apps/unified/.env.proxy
```

</details>

[Rust 构建缓存](./.cargo/config.toml)默认写入 `/Volumes/BOX/rossi-target`。请先确认该目录可写。没有挂载该卷时，可参考 [macOS 构建流程](./.github/workflows/unified-macos.yml) 设置 `CARGO_TARGET_DIR`。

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

在仓库根目录执行 `task pub`，再选择下表中的命令。[聚合版启动任务](./Taskfile.yml) 会检查 `/Volumes/VenireBuild/unified`，缺少该目录时会尝试挂载 `/Volumes/BOX/venire-build.sparsebundle`。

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
