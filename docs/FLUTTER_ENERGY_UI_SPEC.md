# Venire Flutter EnergyUI 实现规范 (`FLUTTER_ENERGY_UI_SPEC.md`)

> **适用范围**：`flutter/packages/venire_design_system` 与 `flutter/apps/{unified,venire_studio}`
> **底层策略**：保留现有 `M3E*`（`material_3_expressive` / `m3_expressive` / `m3e_collection`）作为基础交互组件库；`EnergyUI` 以纯 Dart 的 `ThemeExtension<VenireEnergyTheme>` + `VenireThemePack` 形式接入，**零 TypeScript / Node 运行时依赖**。
> **平台优先级**：**Desktop（macOS / Windows / Linux）为必选一级目标**；**Flutter Web（`flutter run -d chrome`）用于开发热重载预览与 Playwright 自动截图验收**。

---

## 1. 目录规划（构建期生成 + 分层 GLSL Shader + 纯 Dart 运行时）

```text
# 构建期工具链（不进入 Flutter UI 库依赖）
docs/energy-design-reference/tokens/energy_tokens.ts   # 或独立 venire-ui/design-source/
  └── (Build-time Generator + Schema Validation) ──▶ 生成纯 Dart Token 与 Theme

# Flutter 运行时 UI 库（删除 TS 生成器后仍可独立编译运行）
flutter/packages/venire_design_system/
├── shaders/
│   ├── common/                                # 通用纯 GLSL 算法（严禁出现 FlutterFragCoord()）
│   │   ├── energy_color.glsl                  # Hue-shifting 映射与光谱插值
│   │   ├── energy_sdf.glsl                    # M3E 有机多边形变形 SDF
│   │   ├── energy_ribbon.glsl                 # 锐利前沿 + 指数扩散尾迹
│   │   └── energy_intersection.glsl           # 1+1=3 交叠高光混合
│   ├── effects/                               # 平台无关效果入口函数
│   │   ├── energy_ribbon_effect.glsl
│   │   ├── radial_voice_beacon_effect.glsl
│   │   ├── borealis_dome_effect.glsl
│   │   └── thinking_morph_effect.glsl
│   └── adapters/
│       ├── flutter/                           # 极薄 Flutter Runtime Effect .frag 适配层
│       │   ├── energy_ribbon.frag
│       │   ├── radial_voice_beacon.frag
│       │   ├── borealis_dome.frag
│       │   └── thinking_morph.frag
│       └── webgl/                             # 未来 WebGL 2 (GLSL ES 3.00) 极薄适配层
│           └── (同名 Uniform 契约)
└── lib/src/energy/
    ├── venire_energy_tokens.dart              # 生成产物：零外部依赖常量
    ├── venire_energy_theme.dart               # ThemeExtension<VenireEnergyTheme>（深浅主题）
    ├── venire_energy_state.dart               # EnergyState + EnergyMode + Rust FRB EnergyEvent
    ├── venire_energy_controller.dart          # Ticker 驱动状态机与完成态退场控制
    ├── venire_energy_shader_bridge.dart       # Shader 加载、预热、统一 Uniform 绑定与降级切换
    ├── widgets/
    │   ├── energy_pill_input.dart             # 胶囊搜索/输入框（Light 模式白胶囊 + 柔和底晕）
    │   ├── energy_thinking_morph.dart         # M3E 有机多边形变形（复用 MaterialShapeBorder）
    │   ├── energy_voice_beacon.dart           # 集中蓝光地平线 / 径向三弧语音条
    │   ├── energy_region_scan.dart            # Rossi 气泡 OCR / Ptilo 图片局部锐利光刃扫描
    │   └── energy_biolum_icon.dart            # 单主色 1+1=3 交叠点亮图标 + 单色轮廓模式
    └── energy.dart
```

---

## 2. GLSL 共享层与 Flutter Runtime Effect 约束

1. **严格隔离 Flutter 专属语法**：
   - `shaders/common/` 与 `shaders/effects/` 仅使用标准 GLSL 数学与 `float/vec2/vec3/vec4/sampler2D` 函数签名，**严禁调用 `FlutterFragCoord()`**，坐标与 UV 由上层适配器以参数传入。
   - 严禁在共享算法中依赖 **UBO、SSBO 或额外 `varying`**，确保同时满足 Flutter Runtime Effect 子集与 WebGL 2。
2. **统一 Uniform 命名契约**（Flutter 与 WebGL 适配层保持一致）：
   - `u_res (vec2)`、`u_time (float)`、`u_intensity (float)`、`u_recede (float)`、`u_theme (float)`、`u_pointer (vec2)`。
3. **未来 WebGPU 预留**：
   - 保持效果函数纯数学化与极薄适配层；未来若引入 WebGPU（WGSL）按需移植或离线转换，当前**不自建 Shader 编译器**。

---

## 3. Desktop（必选）与 Flutter Web（单独验证）适配矩阵

| 能力维度 | Desktop (macOS / Windows / Linux) | Flutter Web (`flutter run -d chrome`) | 降级与验收要求 |
| :--- | :--- | :--- | :--- |
| **自定义 Shader (`.frag`)** | Impeller / Metal / Vulkan 原生 120 FPS 编译运行 | **不可假定与原生端完全一致**；CanvasKit / SkWasm 支持有限，HTML Renderer 不支持 | 启动调用 `VenireEnergyShaderBridge.warmUp()`；Web 端必须独立实测每支 `.frag`，加载或编译失败时无缝降级至 `CustomPainter` 多段锐利渐变 |
| **高刷与重绘隔离** | ProMotion 120Hz；窗口失焦/最小化通过 `AppLifecycleListener` 暂停 `Ticker` | 跟随浏览器 `requestAnimationFrame`；标签页不可见自动休眠 | 所有 `Energy*` Widget 必须包裹 `RepaintBoundary`，禁止触发静止 M3E 内容层重绘 |
| **桌面交互适配** | 必须适配鼠标 `MouseRegion` 悬停点亮 1+1=3 图标、快捷键（`⌘K`/`⌘J`）唤起 AI 胶囊、宽屏分栏 | 完整复用桌面指针与键盘事件，方便 Chrome DevTools 检查 | 桌面端以侧边/底部焦点光刃替代移动端长按电源键手势 |
| **热重载与自动截图** | `flutter run -d macos` + Flutter Golden Test | `flutter run -d chrome`（Flutter 3.35+ 默认开启 Web Hot Reload）+ Playwright 自动截图 | 在 `venire_studio` 提供路由参数（如 `?energy_demo=true&state=thinking&theme=light`），一键驱动 Playwright 批量截齐所有状态 |

---

## 4. M3E 共存与 Rust FRB 语义事件边界

- **M3E 零侵入**：按钮、开关、滑块、卡片、侧边栏继续使用 `M3EButton` / `M3ESwitch` / `M3ECard` / `VenireSidebar`；启用 `VenireThemePack.energy` 时仅将 `ColorScheme.surface*` 校准为纯中性灰度基座，不魔改 `primaryContainer`。
- **Rust FRB 只传低频语义事件，不控帧**：

```dart
enum VenireEnergyState { idle, listening, thinking, generating, completed, error }
enum VenireEnergyMode { utilityAmbient, dialogueImmersive }

@immutable
class VenireEnergyEvent {
  const VenireEnergyEvent({
    required this.state,
    this.intensity = 0.65,
    this.progress,
    this.targetRegionId,
  });
  final VenireEnergyState state;
  final double intensity;
  final double? progress;
  final String? targetRegionId;
}
```

- 收到 `VenireEnergyState.completed` 后，`VenireEnergyController` 在 `480ms` 内执行 `emphasizedDecelerate` 退场收敛并自动停止 `Ticker`，把界面彻底归还给内容。
