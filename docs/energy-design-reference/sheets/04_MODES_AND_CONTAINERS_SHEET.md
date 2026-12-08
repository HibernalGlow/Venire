# Sheet 04 · 双模式架构与响应式容器（Utility-First vs. Dialogue-First）

> **原文核心依据**：*Designing Google for the AI Era — Designing for Intelligence*
> - **Utility-First（工具优先，Search / Workspace）**：*“Content is always king. Energy needs to stay out of the way, stepping in only to help people adapt to new interactions without cluttering the interface.”*
> - **Dialogue-First（对话优先，Gemini）**：*“When dialogue is the primary interaction, the model is the product... stripping back surface containers, adopting lightweight iconography, and relying on a muted grayscale framework.”*

## 1. 模式对比映射到 Venire 生态

| 维度 | Mode A · Utility-First（环境局部介入） | Mode B · Dialogue-First（沉浸对话主场） |
| :--- | :--- | :--- |
| **代表应用** | **Rossi 阅读器**、**Ptilo 图库**、图片查看器、本地文件管理 | **Venire AI Assistant**、多 Agent 协作面板、语音实时对话 |
| **常态界面** | 100% 纯净 Material 3 Expressive，**零发光、零彩虹装饰** | 极简中性灰度框架（去除多余容器边框，轻量化线性图标） |
| **Energy 出现时机** | 仅在用户主动触发 OCR、翻译、AI 标签、超分或 AI Mode 搜索栏时局部出现 | 作为核心交互媒介贯穿倾听、推理与生成，结果就绪后立即退让 |
| **退场原则** | 任务完成后光效立即消散，只保留干净的结果标签/译文 | 从光场收敛为清晰静态排版内容 |

## 2. 响应式容器塑形规范（Responsive Containers）

能量不作为独立悬浮球强行盖在界面上，而是**被所在容器的几何轮廓塑形**：

- **全胶囊搜索栏 / AI 输入框（Pill / Stadium）**：呼应 Pixel 相机栏与 Google Search 胶囊曲率；激活时由锐利前沿光带沿容器边缘定向掠过。
- **局部选区 / 漫画气泡（Inline Region）**：仅包裹待 OCR/翻译的局部边界，绝不照亮整页漫画。
- **横向语音栏（Horizontal Bar）**：集中式锐利光脊随音频横向起伏。
- **全屏/大面板（Immersive Canvas）**：柔和扩散尾迹铺垫氛围，前景文字保持 ≥ 4.5:1 高对比度。
