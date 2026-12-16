# Design

## Context

参见 proposal.md。共享侧栏已按材质偏好绘制半透明表面，Ptilo 主导航 `Scaffold` 仍绘制不透明的窗口根背景。桌面窗口材质由 `venire_window_chrome` 承载。

## Goals / Non-Goals

**Goals:** 材质开启时让系统窗口材质能透过侧栏表面显示，同时保留右侧内容面板的既有背景。

**Non-Goals:** 改动原生材质 API、任意主题 surface 或移动端 Dock。

## Decisions

- 仅当当前平台支持窗口材质且侧栏材质偏好开启时，将 Ptilo 主导航 `Scaffold` 背景设为透明。关闭偏好或不支持该能力时继续使用现有主题背景。
- 保留右侧 `Material` 内容面板的现有实色表面，使窗口材质只从侧栏半透明区域透出。此方式直接消除覆盖材质的那层根背景，避免给共享侧栏增加窗口职责。
- macOS Flutter Native Assets 以 `venire_window_material.framework/venire_window_material` 放入 app 的 `Contents/Frameworks`，运行时加载器按该包内路径解析，避免只搜索独立 `.dylib` 文件。
- 在 Ptilo 桌面侧栏集成测试中检查开启、关闭及不支持平台时的根背景颜色，并在窗口材质包测试中锁定 macOS framework 路径。

## Risks / Trade-offs

- 原生库加载或应用失败时透明根背景可能缺少预期材质。宿主会安全回退原生调用并输出诊断日志；实机验证仍需确认系统材质可见。
- macOS 需实机窗口视觉验证；Windows 构建和视觉状态为 Unknown/Needs Verification。
