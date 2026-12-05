# venire_unified（Venire 聚合壳）

Venire 的全量聚合分发外壳。按 ADR-0001 与 ADR-0007，本目录只做入口装配与平台工程，
不含业务逻辑，业务全部在 `flutter/modules/` 下。

## 应用标识

| 平台 | 标识 |
| --- | --- |
| Android `applicationId` / `namespace` | `com.hibernalglow.venire` |
| macOS `PRODUCT_BUNDLE_IDENTIFIER` | `com.hibernalglow.venire` |

与 `rossi_standalone`（`com.hibernalglow.rossi`）共用 `com.hibernalglow` 前缀。
包名一旦上架即永久不可改，新增平台时沿用同一串，不要再用 `flutter create` 的默认
`org` 生成新值 —— 那会得到 `dev.venire.*` 这类并未持有的域名。

### 三个 buildType 共用包名与签名

`debug` / `profile` / `release` 的 `applicationId` 完全相同，签名也统一指向同一把
key。文件末尾的 `afterEvaluate` 门禁会拦住任何 `applicationIdSuffix`：包名相同而
签名不同会让 debug 包装不到已安装的 release 包上，唯一出路是卸载重装，而卸载会连
`/data/user/0/com.hibernalglow.venire` 整个删掉。

## 应用图标

决策与验收判据见 [ADR-0013](../../../docs/adr/0013-unified-app-icon-and-brand-assets.md)。

- **唯一来源**：`branding/venire_icon.svg`（拱门 + 三个由远及近的形体，取自庄方宜色板；
  SVG 必须用 `tools/branding/gen_venire_icon_svg.py` 生成，不要手改）。
- **重新生成**（需 `rsvg-convert` 与 `magick`）：

  ```bash
  python3 tools/branding/gen_venire_icon_svg.py flutter/apps/unified/branding/venire_icon.svg
  python3 tools/branding/export_venire_icon.py
  ```

- **导出产物**：macOS 7 个尺寸写入 `macos/Runner/Assets.xcassets/AppIcon.appiconset/`；
  Android 旧式 `ic_launcher.png` 5 档与自适应前景/背景层写入 `android/app/src/main/res/`。
- **禁止写入 `asset/`**：`asset` 是指向 `rossi_standalone/asset` 的符号链接，导出脚本
  写进去会覆盖 Rossi 的图标。
- **运行时**：Flutter 侧没有任何界面读取图标位图；`pubspec.yaml` 里的
  `asset/image/app-icon.png` 仍解析到 Rossi 的猫头，新增应用内品牌位图时须另建独立
  资源目录。

## 数据目录

数据根跟随 `applicationId` 走，因此与 `rossi_standalone` **互不相交**：

- Android：`/data/user/0/com.hibernalglow.venire/app_flutter/`
- macOS：`~/Library/Application Support/com.hibernalglow.venire/`

`prepareAppIdentity()` 在移动端传入空的迁移候选列表，桌面端 `legacyDesktopData()`
只认 `com.zephyr.breeze` / `breeze` / `zephyr` 等老 Breeze 目录，**不包含**
`com.hibernalglow.rossi`。也就是说本壳不会自动接手 Rossi 的书库；需要接管时，得在
迁移候选里显式补一条指向 Rossi 数据根的来源。

## 主入口

通过 `--dart-define=VENIRE_ENTRY=rossi|ptilo|prisma` 指定默认主入口，默认 `rossi`。
Fushi 仅作底层能力与 MD3E 主题复用，不设独立顶级 UI 入口（ADR-0007）。

## 当前平台

已有 `android/` 与 `macos/`。ADR-0001 中列为二等平台的 Windows / Linux，以及预留的
iOS，平台工程尚未落地。
