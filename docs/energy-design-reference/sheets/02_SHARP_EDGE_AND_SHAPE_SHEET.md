# Sheet 02 · 形态与光场解剖：锐利前沿 + 扩散尾迹 & 圆形容器塑形

> **原文核心依据**：*Illustrating the Gemini App — A history of fluidity / Spectrum shift / Foundational shapes*
> - **Energy over Objectness**：渐变是氛围与能量（vibe & energy），不是 Clippy 式的静态拟人实体。
> - **Sharp Leading Edge + Diffused Tail**（最核心视觉特征）：渐变必须拥有**锐利、近乎不透明的前沿（leading edge）**，并在尾部**柔和扩散消散（diffused tail）**，从而作为明确的视觉指针引导视线。
> - **Circle as Dynamic Vessel**：圆形不是简单画一个圆球，而是作为**塑形容器**，把能量先汇聚成锐利焦点，再向外绽放（blossom outwards）。

## 1. 锐利前沿渐变解剖（对照原文 `gemini/01_img_01.jpg` & `04_SpectrumShift`）

| 结构区域 | 光学特征 | 渲染实现要点（GLSL / Flutter Shader） |
| :--- | :--- | :--- |
| **Leading Edge（前沿脊线）** | 极窄、高亮度、近似不透明的锐利光刃 | `smoothstep(0.0, 0.018, dist)` 形成锐利亮脊，叠加高亮度白炽芯 |
| **Chromatic Body（色相主体）** | 紧贴前沿下方/后方的饱和 Hue-shifting 色带 | 沿曲线参数 `x` 或角度 `θ` 过渡：蓝→紫蓝→暖粉→金黄→翠绿→天青 |
| **Diffused Tail（扩散尾迹）** | 指数衰减的柔和雾状光晕，自然融入纯黑或纯白基底 | `exp(-abs(dist) * k)` 配合单向不对称衰减（前沿截断、尾迹拉长） |

## 2. 从基础几何到思考形态的演变（对照原文 `02_img_02.jpg`, `03_img_03.jpg`, `05_6c_GPIThinking_C2.mp4`）

1. **Four-Color Dots（四色圆点）**：品牌乐观、圆润语言的起点（红、黄、绿、蓝）。
2. **Softened Material Shapes（柔化模糊的 Material 有机形状）**：将圆角矩形、扇贝花形、半圆等经典 Material 形状边缘羽化模糊，赋予空灵（ethereal）的非线性思考质感。
3. **Negative Space & Vessel（负空间与塑形容器）**：Gemini 四角星本质由四个相切圆的负空间构成；在 UI 中，圆角按钮、搜索胶囊与 Pixel 硬件圆弧共享同一套曲率基因（对照 `ai-era/03_img_03.jpg`）。

## 3. 两种光密度（Light Density）应用

- **Focused / Concentrated（集中单色光刃）**：用于精准语音转写、单点聚焦输入（如 `gemini/01_img_01.jpg` 左图，纯蓝白锐利地平线）。
- **Diffused / Multi-Spectrum（多光谱流动丝带）**：用于多模态理解、主动思考与灵感展开（如 `gemini/01_img_01.jpg` 右图，蜿蜒起伏的全光谱光脊）。
