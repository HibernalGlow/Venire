# Sheet 03 · 意图动效与对话节奏（Intentional Motion & Cadence）

> **原文核心依据**：*Illustrating the Gemini App — Intentional motion* & *Designing Google for the AI Era — Designing for Intelligence / Icons in motion*
> - 动画绝非装饰，而是带有**明确起点、方向与终点**的交互信息。
> - 速度曲线表达**预期与释放（anticipation, then release）**。
> - 遵循自然对话节奏：**待命脉动 → 说话聚集 → 思考微移 → 回答就绪即刻退去（receding the moment an answer is ready）**。

## 1. 四阶段对话节奏（Conversational Cadence）

| 阶段 | 原文描述 | 形态与运动特征 | 是否循环 |
| :--- | :--- | :--- | :--- |
| **Idle（待命）** | *pulsing when idle* | 极低强度、平静的呼吸脉动，不抢占视觉注意力 | 极慢微循环 |
| **Listening（倾听）** | *gathering presence as a person speaks* | 能量从边缘向焦点汇聚；语音以**同心径向蓝光弧线（radial arcs）**向外波纹扩散 | 随语音振幅 |
| **Thinking（思考）** | *shifting subtly while processing* | 内部持续流动与有机变形（圆点→柔和 Material 形态→流动光脊），透明化推理过程 | 仅思考期间 |
| **Ready / Completed（完成）** | *receding the moment an answer is ready* | 明确收敛并**退场归于静止**，把舞台彻底交还给内容 | **严禁无限循环** |

## 2. 手势激活序列（对照 `gemini/03_PressHold_SideSwipe_Carousel`）

- **电源键长按激活**：静态实心蓝胶囊 → 转化为边缘柔和扩散的发光能量带。
- **底部边角滑入激活**：实心弧形手势引导 → 触发从角落涌出的多光谱光波。

## 3. 生物发光式图标动效（Bioluminescence，对照 `ai-era/04_00_IconsBento_003.mp4`）

原文原话（Gus Winkelman）：*“Think of bioluminescence where motion illuminates the surface.”*
- 图标不是机械旋转，而是**核心几何平面发生碰撞与交叠**的瞬间，标志性细节（如微笑弧线、表格线、对勾）作为交汇副产物被瞬间点亮并“书写”出来。

## 4. Venire Flutter + Rust FRB 事件边界

- **Rust 端**只通过 FRB Stream 发送低频语义事件：`EnergyEvent { state, intensity, progress }`。
- **Flutter 端**（Ticker + Fragment Shader）独立负责 60/120 FPS 插值、锐利前沿衰减与完成态退场，避免跨 FFI 逐帧传输瓶颈。
