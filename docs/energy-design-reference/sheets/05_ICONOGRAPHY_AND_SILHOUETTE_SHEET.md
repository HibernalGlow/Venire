# Sheet 05 · 图标系统：单主色识别 × 轮廓独立 × 内部交汇点亮

> **原文核心依据**：*Designing Google for the AI Era — Modernizing Our Most Iconic Assets*
> - 放弃把所有应用图标都涂成四色（导致桌面同质化）。
> - **全光谱仅保留给核心平台/品牌入口**；单个工具认领**唯一主色（Single Dominant Hue）**，实测用户识别速度提升 **20%**。
> - 轮廓必须在 Android 动态主题 / iOS 黑白单色模式下**不依赖颜色即可独立辨识**。

## 1. Venire 图标色彩与层级分配

| 图标层级 | 色彩策略 | 几何构造规则 | Venire 示例 |
| :--- | :--- | :--- | :--- |
| **核心平台 / 品牌入口** | 全四色 Hue-Shifted 光谱或双层交汇光晕 | 强识别几何轮廓 + 交汇区 1+1=3 内部高光 | Venire Core / AI Assistant |
| **独立子工具应用** | **单一主色** + 同家族色相偏移高光 | 继承经典隐喻 + 统一硬件圆角曲率 + 平面交叠内部点亮 | Rossi（蓝→紫蓝）、Ptilo（红→暖粉）、Notes（黄→暖粉）、Chat/Sync（绿→天青）、Studio（紫蓝→天蓝） |
| **界面内普通工具图标** | 纯净单色线框（Lightweight Monochrome） | 轻量一致的线宽，无渐变无阴影，为 Energy 留出呼吸空间 | 返回、书架、设置、下载、收藏 |

## 2. 强制验收项：黑白轮廓测试（Monochrome Silhouette Gate）

所有 Venire 图标在去除一切颜色（纯黑或纯白单色渲染）后，仍必须通过外轮廓与负空间一眼区分功能：
- **Rossi**：翻页折角 / 双页叠层轮廓
- **Ptilo**：错位倾斜画框 + 山峰折线轮廓
- **Venire AI**：四圆负空间星芒或双圆交汇轮廓
- **Tasks / Agent**：叠加卡片与内部负空间对勾
