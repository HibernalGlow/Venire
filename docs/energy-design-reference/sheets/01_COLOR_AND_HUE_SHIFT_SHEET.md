# Sheet 01 · 色彩系统：Hue-Shifting 与「1 + 1 = 3」交叠高光

> **原文核心依据**：*Designing Google for the AI Era — Energizing Colors*
> - 摒弃纯数学线性插值（容易导致浅色发粉发灰、渐变失去生命力）。
> - 先由设计师手工挑选高亮度邻近色相（**Hue-Shifting**），视觉和谐后再固化为 Design Tokens。
> - 模拟真实物理光感：阳光掠过玫瑰花瓣曲面的色相偏移、烈焰从深橙升腾为白炽黄。
> - 两个图层交汇时，违背传统暗混物理规律，刻意产生意外的第三种明亮色相（**1 + 1 = 3**）。

## 1. 四组核心 Hue-Shifting 色柱（采样自原文 `01_img_01.jpg`）

| 家族 | 核心基色（Base） | 色相偏移高光（Hue-Shifted Highlight） | 视觉特征 |
| :--- | :--- | :--- | :--- |
| **Blue** | `#3186FF` / `#2B7FFF` | `#A6B2FF`（Periwinkle） / `#5CC8FF`（Electric Cyan） | 蓝色随亮度弯向长春花紫蓝或电光青，Gmail 实测更清晰且更具吸引力 |
| **Red** | `#FF443B` / `#F93A3A` | `#FF5E99`（Warm Pink） | 红色随亮度弯向暖粉，而非发白的粉红 |
| **Yellow** | `#FFCA00` / `#FFC400` | `#FFC4F0`（Soft Blush Pink） | 金黄随亮度弯向柔和浅粉，避免刺眼惨白 |
| **Green** | `#00B853` / `#00B34E` | `#6CD4FF`（Sky Cyan） | 翠绿随亮度弯向清透天青 |

## 2. 「1 + 1 = 3」半透明交叠矩阵（采样自原文 `04_img_04.jpg`）

原文原话：*“It intentionally defies how transparency behaves in the physical world, using an unexpected third hue to signal an internal activation.”*

| 底层平面（Rounded Square） | 顶层平面（Circle / Sheet） | 交叠区域激发的第三色（Intersection Ignition） | 对应图标案例 |
| :--- | :--- | :--- | :--- |
| 浅樱花粉 `#FFDFF0` | 亮珊瑚红 `#FF293B` | **高能洋红粉** `#FF529E → #FF88BD` | Gallery |
| 浅天蓝 `#BFE6FF` | 饱和钴蓝 `#007BFF` | **明艳紫罗兰 / 长春花紫** `#8F9BFF → #A8A4FF`（绝非藏青） | Calendar |
| 亮柠檬黄 `#FFE600` | 暖琥珀橙 `#FFA800` | **暖粉光晕** `#FFB5E8 → #FFD6F5` | Keep 灯泡中心 |
| 浅薄荷绿 `#B3F4BA` | 饱和翠绿 `#00B24A` | **电光水青** `#4AE5FF → #7DF2FF` | Chat / Sheets |

## 3. 极简灰度界面框架（Muted Grayscale Framework）

原文原话（Henry Villiers, Gemini designer）：*“Gemini needed radical simplicity, including stripping back surface containers, adopting lightweight iconography, and relying on a muted grayscale framework. That simplicity sets the stage for energy to bring the model to life.”*

- **禁止用彩色/紫调污染普通背景和卡片**；普通 UI 保持纯净中性灰（Dark: `#000000` / `#101114` / `#191B20`；Light: `#FFFFFF` / `#F5F6F8` / `#ECEEF2`）。
- 只有这样，当 Energy 光带或 1+1=3 交叠色出现时，才能产生真正的发光对比与呼吸感。
