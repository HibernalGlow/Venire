# Venire Energy Design System (`DESIGN.md`)

> **定位**：Venire 的 `EnergyUI` 主题视觉规范。**独立于 Material 3 Expressive（MD3E）并与之共存**——底层交互控件与布局骨架继续采用 Venire 现有的 `M3E*` Expressive 组件，Energy 作为表达智能、状态、进度与系统行为的光学媒介层叠加其上。
>
> **唯一原文依据**：
> 1. *Illustrating the Gemini App — Google Design*（本地归档：`docs/energy-design-reference/gemini-ai-visual-design/article.md`）
> 2. *Designing Google for the AI Era — Google Design*（本地归档：`docs/energy-design-reference/google-ai-era-visual-identity/article.md`）

---

## 1. 架构决策：构建期 TS 设计源 + 原生双端实现 + 分层 GLSL Shader

### 1.1 TypeScript 仅参与构建期，不进入运行时 UI 库

放弃跨语言 UI 编译器（TSX → Flutter + React 单一源码约束）。TypeScript 仅作为开发阶段的设计源文件与代码生成/校验工具（Build Time），最终 UI 库完全零 TS 运行时依赖；**即使未来删除 TS 生成器，Flutter UI 库依然可以独立编译运行**。

```text
venire-ui/
├── design-source/         # TypeScript 设计源（仅构建期：Tokens / Shapes / Motion / Component Specs）
├── generator/             # Node.js + Zod 校验与代码生成器（仅开发依赖）
├── shaders/               # 分层 GLSL Shader 体系（算法层与平台适配层解耦）
│   ├── common/            # 纯数学与光学算法（color.glsl, sdf.glsl, ribbon.glsl, intersection.glsl）
│   ├── effects/           # 效果组合层（energy_ribbon.glsl, radial_voice_beacon.glsl, borealis_dome.glsl, thinking_morph.glsl）
│   └── adapters/
│       ├── flutter/       # 极薄 Flutter .frag 适配层（FlutterFragCoord + Runtime Effect 子集约束）
│       └── webgl/         # 极薄 WebGL 2 .frag 适配层（GLSL ES 3.00 + 同名 Uniform 契约）
├── packages/
│   ├── flutter/           # 原生 Dart UI 库（主实现：M3E* Widgets + CustomPainter + Shader + Desktop/Web）
│   └── react/             # 原生 React UI 库（未来按需独立实现）
└── generated/
    ├── flutter/           # 生成的 Dart Token 与 Dart Theme（进入 UI 库）
    └── react/             # 生成的 React Token 与按需 CSS Variables
```

### 1.2 产物入库边界与 TS 职责红线

| 内容 | 是否进入最终 UI 库 | 说明 |
| :--- | :--- | :--- |
| TypeScript 设计源文件 | **否** | 仅存于 `design-source/` 参与构建 |
| Node.js 生成器 / Zod 校验依赖 | **否** | 纯开发期工具依赖，不进入应用运行时 |
| 生成的 Dart Token & Dart Theme | **是** | 直接合入 `venire_design_system` 独立编译 |
| 生成的 React Token | **是** | 供未来 React 端独立实现消费 |
| 生成的 CSS Variables | **按需** | 仅在 Web/React 需要时加入 |

- **职责红线**：TS **绝不试图描述完整 Flutter Widget 树**，只定义跨平台真正共享的 4 类契约：**Design Tokens**（色彩、字体、间距、圆角、阴影）、**Shape System**、**Motion Tokens**（时长、缓动曲线）与 **Component Specs**（属性、尺寸、状态与设计约束）。所有布局、手势、绘制与动画实现均用原生 Dart 编写。

### 1.3 Shader 跨后端策略（GLSL 为源，预留 WebGPU）

- **统一以 GLSL 为算法源语言**：所有色相偏移、锐利前沿、SDF 多边形变形与 1+1=3 交叠逻辑写在 `shaders/common/` 与 `shaders/effects/`，**严禁在共享算法层出现 `FlutterFragCoord()` 等 Flutter 专属函数**。
- **统一 Uniform 命名契约**：Flutter 与 WebGL 适配层保持一致的 Uniform 名称与语义（`u_res`, `u_time`, `u_intensity`, `u_recede`, `u_theme`），未来迁移 WebGL 仅需替换加载、绑定与绘制接口。
- **预留未来后端，不提前造编译器**：后端演进路径明确为 `Flutter (GLSL Runtime Effect 子集)` / `WebGL 2 (GLSL ES 3.00)` / 未来 `WebGPU (WGSL)`，不提前自研 Shader 编译器。

---

## 2. 六条核心视觉法则（基于原文与 62 张视频关键帧逐帧拆解）

1. **Radical Muted Grayscale Framework + Neutral-Ink Resting Chrome（极简纯中性灰度基底 + 高对比墨色常规控件）**
   - 普通容器、背景、侧边栏工作区头部与线性图标严格使用**零色偏中性灰**（Dark: `#000000` / `#0D0E10` / `#151619`；Light: `#FFFFFF` / `#F7F8FA` / `#F0F2F5`），严禁给常规卡片叠加暗紫底色或蓝/绿底雾。
   - 常规设置项、分组标题与图标、开关（Switch）、勾选（Checkbox）、单选（Radio）、滑块（Slider）、列表选中态、普通主按钮与筛选芯片统一使用**高对比纯中性墨色**（Dark `#F2F3F5` / Light `#181A1F`）与中性灰阶容器，**严禁把常规控件与设置高亮全部刷成荧光蓝**。
2. **Sharp Leading Edge + Diffused Tail（锐利前沿 + 指数扩散尾迹）**
   - 依据 `gemini/01_img_01.jpg` 与 `sheet_gemini_04_SpectrumShift`：由极窄、高亮度、近乎不透明的锐利前沿脊线（外沿可带微弱棱镜色散）与单向指数衰减的丝绒尾迹构成。
3. **Canonical Hand-Picked Hue-Shifting Palette（官方手选固定色板，不接受动态取色）**
   - 为确保视觉协调与设计语言高度一致，**EnergyUI 不再接受系统动态色或自定义种子色覆盖**（动态色板与自定义种子色仅作用于 Material 3 Expressive / CalmUI）。
   - 依据 `ai-era/01_img_01.jpg`：
     - **Blue** `#3186FF` → **Periwinkle** `#A6B2FF` / **Electric Cyan** `#5CC8FF`（Borealis 深蓝夜空 `#1A2968`）
     - **Red** `#FF443B` → **Warm Pink** `#FF5E99`
     - **Yellow** `#FFCA00` → **Soft Blush Pink** `#FFC4F0`
     - **Green** `#00B853` → **Sky Cyan** `#6CD4FF`
4. **「1 + 1 = 3」Translucent Intersection（第三色内部点亮）**
   - 依据 `ai-era/04_img_04.jpg`：半透明几何交叠区刻意违背暗混规律，激发预设第三高亮色（浅天蓝 ∩ 钴蓝 → 紫罗兰 `#939DFF`；柠檬黄 ∩ 琥珀橙 → 暖粉 `#FFBCEF`；浅粉 ∩ 珊瑚红 → 洋红粉 `#FF5EAB`；薄荷绿 ∩ 翠绿 → 电光水青 `#52E5FF`）。
5. **Two Light-Delivery Modes（Utility-First vs. Dialogue-First）**
   - **Mode A · Utility-First（Rossi / Ptilo / 图片查看器）**：*“Content is always king.”* 常态 0 光效；浅色 AI Mode 胶囊采用 `sheet_ai-era_03_Google_in_AI_Era_02` 的**纯白胶囊 + 柔和底晕（Pastel Under-Glow Halo）**。
   - **Mode B · Dialogue-First（Venire AI Assistant / Multi-Agent）**：剥离多余容器边框，以极简灰度衬托底部升起的柔和光场。
6. **Intentional Motion & Immediate Recede（对话节奏与完成即退场）**
   - `Idle（微脉动）→ Listening（三层径向语音弧 / 集中蓝光地平线）→ Thinking（清晰边界 M3E 多边形变形：椭圆→五边形→四角星→八瓣花，对照 sheet_gemini_05_6c_GPIThinking_C2）→ Generating（Borealis 穹顶 / 圆形容器绽放）→ Completed（回答就绪瞬间即刻退场静止，严禁无限循环）`。

---

## 3. 图标系统规范（Consistency with Individuality）

- **单主色认领**（识别提速 20%）：Rossi（蓝→紫蓝）、Ptilo（红→暖粉）、Notes（黄→暖粉）、Sync/Chat（绿→天青）、Studio（紫蓝→天蓝）；全光谱仅保留给 Venire Core 平台入口。
- **黑白轮廓门禁**：去除全部色彩后，所有图标必须仅凭外轮廓与负空间即可辨识。
- **生物发光式动效（Bioluminescence）**：核心几何平面碰撞交叠瞬间从内部点亮标志性笔画（对照 `sheet_ai-era_04_00_IconsBento_003`）。

---

## 4. 本地参考归档与验证入口

- 抽帧脚本与拼图：`docs/energy-design-reference/scripts/extract_video_frames.py`、`docs/energy-design-reference/frames/sheet_*.jpg`
- 构建期 TS 设计源与生成产物：`docs/energy-design-reference/tokens/energy_tokens.ts` → `tokens/generated/{venire_energy_tokens.dart,venire-energy-tokens.css}`
- 1:1 交互式对照实验室：`docs/venire-energy-theme-demo.html`
