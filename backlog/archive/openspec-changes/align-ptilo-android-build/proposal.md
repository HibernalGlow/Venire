## Why
本地 Ptilo APK 仍使用子模块初始版本，且构建依赖另一份 checkout 和宿主 Rust 的安装顺序。

## What Changes
- BUGFIX / INTEGRATION。Ptilo APK 跟随 Venire 版本，保留既有产品标签。
- 本地与云端复用同一份经过校验的 Android arm64 dav1d，选择项目指定的 Rust 编译器。

## Capabilities
### Modified Capabilities
- `distribution` 的 `contract.distribution.abi` 发布门禁。

## Impact
影响 Android 构建入口与发布版本计算。Out of scope 包括 Rossi 版本、UI、签名、历史附件和其他 capability。
