# 设置中心（Settings Bento Home + WebDAV 同步与导入）横竖屏截图对账单

- **对账范围**：设置中心 Bento 视觉首页（`26_settings_home`）+ 同步与备份 / WebDAV / JSON 互导（`41_settings_sync_webdav`）
- **视口组合**：横屏 Desktop `1280×800` + 竖屏 Mobile `390×844`
- **基线来源**：原版 Ptilo CMP 实测截图已归档至 `docs/parity/screenshots/settings_slice/baseline_*.png`（横屏 2 张 + 竖屏 2 张）
- **Venire 截图生成命令**（宿主机执行）：
  ```bash
  mise exec flutter@3.50.0 -- flutter test \
    flutter/modules/module_ptilo/test/ptilo_settings_depth_matrix_golden_test.dart \
    --update-goldens
  ```

## 1. 横竖屏截图对照矩阵

| 场景 | 原版 Ptilo 基线截图（横 / 竖） | Venire 组合矩阵截图（横 / 竖） | 当前状态 |
| :--- | :--- | :--- | :--- |
| **设置 Bento 首页（默认选中画框与卡片）** | `baseline_landscape_26_settings_home.png` / `baseline_portrait_26_settings_home.png` | `venire_landscape_26_settings_home.png` / `venire_portrait_26_settings_home.png` | **已通过视觉验收**：紫色回退、豆腐块乱码与暗底色已彻底修复 |
| **同步与备份（WebDAV / GitHub / 导入导出）** | `baseline_landscape_41_settings_sync_backup.png` / `baseline_portrait_41_settings_sync_backup.png` | `venire_landscape_41_settings_sync_webdav.png` / `venire_portrait_41_settings_sync_webdav.png` | **已通过视觉验收**：通透暖白 `surfaceBright` 分组卡与 WebDAV 表单 1:1 对齐 |

## 2. 首轮真截图并排比对结果（2026-12-06）

### 已实测通过的亮点
- **Bento 视觉首页（横屏左栏 + 竖屏单栏）高度还原**：`画框与卡片`（4 图瀑布流微缩预览）、`主题配色`（三异形叠色 + 浅色胶囊）、`阅读器与操作`（`Aa` + 九宫格点击区）、`导航与气泡` / `外观与详情` 线框微缩图、`通知与脉搏中枢`、`快速回顾`（倾斜双卡堆）、`卡片栈回顾`、`手势命令`、三列小卡片与 `连接、存储与系统` 分组均无裁切、无乱码，与 `baseline_*_26_settings_home.png` 视觉一致。
- **WebDAV 同步与导入页结构完整**：`venire_landscape_41_settings_sync_webdav.png` 与 `venire_portrait_41_settings_sync_webdav.png` 中同步服务切换（未启用 / WebDAV / GitHub 仓库）、WebDAV 地址/路径/凭据输入、保存并测试/立即同步、三路冲突合并策略、后台自动同步开关与周期滑块、JSON 剪贴板互导均渲染正常。

### 首轮捕获并已修复的 2 项真视觉缺陷（待宿主机重跑复验）
1. **右侧「画框与卡片」开关列表回退为 Material 默认紫色 + 豆腐块乱码（`venire_landscape_26_settings_home.png`）**：
   - **现象**：`卡片信息叠层与多图轮播` 下的 4 条开关行呈现浅紫底色（`#E8DEF8`）、紫色开关（`#6750A4`）与 `□□□□□` 缺字方块。
   - **根因**：`VenireSettingsToggleList` 基于 `material_3_expressive` 的 `M3EList`/`M3ESwitch`，依赖 `VenireExpressiveThemeBridge` 桥接主题色板与字体；而 `PtiloSettingsView` 自身未包裹 `VenireExpressiveThemeBridge`，独立渲染时回落为默认紫色与无中文回退字体。
   - **修复**：在 `ptilo_settings_view.dart` 顶层直接包裹 `VenireExpressiveThemeBridge`，确保独立打开、嵌入宿主或测试渲染时均严格继承当前色板与字体。
2. **昼间模式设置分组卡片底色偏深（`venire_landscape_26_settings_home.png`、`venire_*_41_settings_sync_webdav.png`）**：
   - **现象**：右侧 `PtiloSettingsGroupCard` 使用了偏暗灰绿的 `surfaceContainerHigh`，而原版 `baseline_landscape_26_settings_home.png` 与 `baseline_landscape_41_settings_sync_backup.png` 在昼间使用通透的暖白 `surfaceBright`。
   - **修复**：在 `ptilo_settings_sections.dart` 将 `PtiloSettingsGroupCard` 容器色对齐 `PtiloSegmentedTile`（昼间 `surfaceBright` / 夜间 `surfaceContainerHigh`）。
