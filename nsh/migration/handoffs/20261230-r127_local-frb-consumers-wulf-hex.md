# R127 本地只读核实：`NSH-43` FRB 引用方 + `WulfperlSkwirTabView.tsx` 硬编码 Hex

- **Date**: `2026-12-30T05:21+08:00`
- **Source**: 宿主机 `glow-air` 只读扫描（`task-5932`），未修改源码。

## 1. `venire_bubbles_core` 与 `venire_novel_core` `Cargo.toml` 引用方（排除 `target/` 与 `.git/`）

### `venire_bubbles_core`
- `./core/venire_bubbles_core/Cargo.toml:2,9`（自身定义）
- `./nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml:14` → **`default-features = false`**（已剥离默认 FRB！）
- `./build/skwir-main-2142bb99.VJNHpF/source/core/venire_bubbles_core/Cargo.toml:2,9`（构建快照，非源码）

### `venire_novel_core`
- `./core/venire_novel_core/Cargo.toml:2,9`（自身定义）
- `./nsh/workbench/ext/venire-novel-nshm/Cargo.toml:13` → **`default-features = false`**（已剥离默认 FRB！）
- `./build/skwir-main-2142bb99.VJNHpF/source/core/venire_novel_core/Cargo.toml:2,9`（构建快照，非源码）

**结论（供 `05:57` `Neon` `NSH-43`）**：两个 crate 在仓库内的全部真实 Cargo 引用方均已显式设置 `default-features = false`，剥离 `default = ["frb"]` 的改动面极其干净（仍需核对 Flutter FRB codegen 配置）。

## 2. `nsh/workbench/WulfperlSkwirTabView.tsx` 硬编码 Hex 完整定位

- L123: `const bg = () => (dark() ? "#0B0C0E" : "#F5F7FA");`
- L124: `const cardBg = () => (dark() ? "#15171B" : "#FFFFFF");`
- L125: `const panelBg = () => (dark() ? "#101215" : "#EEF1F6");`
- L127: `const surfaceHigh = () => (dark() ? "#1F2229" : "#E4E8F0");`
- L128: `const textPrimary = () => (dark() ? "#F2F4F8" : "#16181D");`
- L129: `const textMuted = () => (dark() ? "#9097A3" : "#5D6472");`
- L130: `const accent = () => (dark() ? "#3AD17A" : "#0B8A42");` *(绿色硬编码，重点替换)*
- L342: `if (item.isDir) return { label: "目录", color: "#3186FF" };`
- L343: `if (item.isArchive) return { label: "归档", color: "#FF9F1C" };`
- L344: `if (item.isImage) return { label: "图像", color: "#00B853" };` *(绿色硬编码，重点替换)*
- L345: `if (item.isVideo) return { label: "视频", color: "#A259FF" };`
- L346: `return { label: "音频", color: "#FF5E7E" };`
- L651: `style={{ color: "#FF6B6B" }}`
- L702: `style={{ color: "#FFFFFF" }}`
- L864: `style={{ backgroundColor: "#D9304E" }}`
- L866: `style={{ color: "#FFFFFF" }}`
- L875: `style={{ color: "#FFFFFF" }}`
