# Venire 项目细则

## 5. Flutter i18n 规范

- **框架统一为 slang（`slang` + `slang_flutter`，当前 ^4.6.0）**，与 `vendor/rossi` 现有方案一致：`slang.yaml` 配置（base_locale `zh_CN`、`translate_var: t`、`enum_name: AppLocale`），输入 `lib/i18n/*.i18n.json`，`dart run slang` 生成 `strings.g.dart`。严禁引入 flutter_gen、intl arb 或其他第二套 i18n 体系。
- **当前语言范围只做中英**：`zh_CN`（基线）+ `en_US` 两份 JSON。新增语言只允许补 JSON 与重新生成，不得改动业务代码。
- **隔离模块自带翻译表**：`flutter/modules/*` 因四层隔离严禁横向 import 其他模块或 app 的生成物，各模块（如 `module_ptilo`）持有自己的 `slang.yaml` 与 `lib/i18n/*.i18n.json`，key 使用模块命名空间（如 `ptilo.*`）；跨模块复用的通用词在各自翻译表内各自维护，不做跨模块共享生成包。
- **禁止 UI 层硬编码中文**：所有面向用户的字符串（含带插值的，如「稍后 N」）必须走 `context.t.xxx` 占位符语法，不得在 `lib/` 下写中文字面量；测试断言中的中文文本必须跟随 key，不得依赖语言环境假设。
- **外壳接线**：Flutter 分发壳（如 `flutter/apps/unified`）`main.dart` 必须接 `LocaleSettings` 初始化与 `localizationsDelegates`（含 `flutter_localizations` 的 Material/Cupertino 委托），系统 locale 解析复用 rossi 的 ICU4X 方案（`system_locale_service.dart` 模式）。
- **原版对照**：原版 Ptilo（`vendor/ptilo`）带多语言 strings.xml，Venire 侧不强制全量移植；1:1 视觉对账以 `zh_CN` 为基线语言进行。
