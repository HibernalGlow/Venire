# ADR-0013：统一应用图标单一来源与 MD3 Expressive 品牌资产导出

- **状态**：已采纳（2026-12-05）
- **关联**：[ADR-0001](0001-platform-distribution-license.md)（`unified` 主打 macOS+Android）、[ADR-0005](0005-shared-ui-packages-and-fushi-md3e.md)（MD3E 形状系统）

## 背景

`unified` 是 Venire 的正式分发入口，但此前沿用了 `rossi_standalone` 的猫头图标，与产品名和 Ptilo 色板都不对应。图标需要一套可复现的生成链，而不是散落在各平台工程里的位图；同时必须解释 Venire 这个名字（拉丁语 "to come"），不能依赖字母 V 或任何角色形象。

第一次导出时，脚本直接写入了 `flutter/apps/unified/asset/`，而该目录是指向 `rossi_standalone/asset` 的符号链接，结果覆盖了 Rossi 的 `app-icon.png` 与 `app_icon.ico`。现该链接指向 `vendor/rossi/asset`，同样不可写入。该事故决定了导出边界必须写进决策，而不仅是代码注释。

## 架构决策

### 1. 单一来源与可复现生成链

- 几何与色板的唯一来源是 `flutter/apps/unified/branding/venire_icon.svg`，由 `tools/branding/gen_venire_icon_svg.py` 生成，禁止手改 SVG。
- 平台位图统一由 `tools/branding/export_venire_icon.py` 导出，禁止手工替换单个尺寸。
- 生成结果必须是确定性的：重新运行生成器与导出器后 `git diff` 为空，否则视为几何/色板漂移。

### 2. 图形语义（MD3 Expressive）

- 全部元素取自 M3 Expressive 形状库：拱形门洞（Arch）、圆形、8 角 sunny、4 边 cookie、12 边 cookie 背景。
- 三个形体由远及近逐级放大并依次穿出拱门，表达 "to come" 的迎面接近；前排红色 cookie 轻微倾斜并越过门洞下沿。
- 不使用角色特征、不使用字母 V。
- 色板取自庄方宜：墨绿门洞 `#0D1A15`→`#1E4636`、乳白 `#F4F7EE`、玉绿 `#86D3A6`→`#B5E2C3`、强调红 `#E2453A`（暗部 `#9E2522`）、金 `#E8C677`。

### 3. 平台导出规则

- **macOS**：1024² 全量设计裁进圆角瓦片（inset 100、圆角 185）并带投影，输出 16/32/64/128/256/512/1024 七个尺寸，由 `AppIcon.appiconset/Contents.json` 组装。
- **Android 旧式图标**：同一瓦片（inset 40、圆角 190，无投影）输出 mdpi–xxxhdpi 五档。
- **Android 自适应图标**：背景层只保留 `layer-bg`；前景层整体缩放 0.8，确保 12 边背景 cookie（r≈385）落在 66dp 安全圆内；`mipmap-anydpi-v26/ic_launcher.xml` 引用两层。
- **矢量语义分层**：SVG 固定包含 `layer-bg` / `layer-fg` 两组，导出器按组切分，新增平台时复用同一分层，不另建源文件。

### 4. 写入边界（事故防护）

- `flutter/apps/unified/asset` 是共享符号链接，任何导出脚本不得写入其下任何路径。
- 导出器只允许写入 `macos/Runner/Assets.xcassets/`、`android/app/src/main/res/` 与 `unified/branding/`。
- 图标源与产物随主仓提交；`branding/` 不进入 Flutter 资源清单，避免把 1024² 位图打进运行时包。

### 5. 验收门禁

- `python3 tools/branding/gen_venire_icon_svg.py` 与 `export_venire_icon.py` 连续运行两次产物一致。
- `xcrun actool ... --app-icon AppIcon` 能把资产目录编译出 `AppIcon.icns`，且 32px 与 128px 下拱门、三段形体仍可辨认。
- Android 各档位 PNG 尺寸符合 mdpi–xxxhdpi（48/72/96/144/192 与 108/162/216/324/432），`ic_launcher.xml` 通过 XML 校验。

## 未决事项

`unified` 的 `pubspec.yaml` 仍声明 `asset/image/app-icon.png`（解析到 Rossi 的猫头），但当前没有任何界面读取它。若将来需要在应用内展示品牌图，应为 `unified` 建立独立资源目录，而不是复用共享链接或覆盖 Rossi 资产。
