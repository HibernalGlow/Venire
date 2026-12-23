# Rossi 本地文件标签

## Why

桌面端需要直接使用 Skwir 的本地词典，保持文件原名、标签与注释的可移植性。

## What Changes

- FEATURE / BEHAVIOR / INTEGRATION。在既有文件管理器设置中选择有序词典，读写偏好沿用 Rossi 数据域。原有卡片展示、搜索本地标签。
- VISUAL / BUGFIX。沿用已有标签行、原位详情和主题，修正加载组件的非法尺寸。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `shared-data`。补充 `data.freya.preferences_backend` 下外部词典与应用偏好的边界。模块行为维护于 Rossi 的 file-manager-parity.md。

## Impact

涉及 Rossi 的 Wulfperl、windcore、生成绑定与文件管理器。Out of scope 包括云端收藏标签、Ptilo 词典迁移、外部插件、NSH 和批量生成其他 capability。
