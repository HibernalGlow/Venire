---
id: NSH-41
title: '[发布打包] 编译最新 Android APK（不含 Skwir）并上传至 GitHub Draft Release'
status: Done
assignee:
  - coordinator
created_date: '2026-12-28T15:06:00Z'
labels:
  - release
  - android
  - apk
priority: high
ordinal: 41000
dependencies: []
---

## Description

按用户要求使用 **NSH 打包管线**（`nsh package --target android --abi arm64-v8a`）编译最新 **NSH 版 Android APK**（不含 Skwir 原生 dylib/worker），并使用 **Infisical** 拉取的正式发布 keystore（`breeze-release`）签名后上传至 GitHub (`HibernalGlow/Venire`) Draft Release 供用户下载。

## Scope

- 从 Infisical（`vendor/rossi`，`env=prod`）拉取 `Breeze-key.keystore` 与 `ANDROID_KEY_ALIAS` / `NSH_KEYSTORE_PASSWORD`。
- 执行 `nsh package --target android --abi arm64-v8a --keystore ... --key-alias ... -o .nsh/out-android`。
- 核验 APK 不含 Skwir 原生库/worker，并通过 `gh release create <draft-tag> --draft ...` 上传草稿发布。

## Acceptance Criteria

- [x] `nsh package --target android --abi arm64-v8a` 退出码 `0`，产出 `16M` `arm64-v8a` APK（`io.github.hibernalglow.venire`，与 3 个 Flutter APK 完全并存）。
- [x] APK 内确认不含 Skwir 原生库/资产（`unzip -l` 无命中，仅 `lib/arm64-v8a/libnsh.so`）。
- [x] Infisical 正式密钥签名验证通过（`CN=Breeze Release, OU=Breeze, O=HibernalGlow, C=US`，SHA-256 `d0e198f57caa454a7e9424cc7595bfb434513f96c93a035c7b5f6d21e47e6ba1`）。
- [x] 已上传至 GitHub Draft Release：`https://github.com/HibernalGlow/Venire/releases/tag/untagged-9b12c13295d74324764c`（APK SHA-256 `797dc0b2c580192d8d3e0b30a38ed2fefaeb31f50244f4161581c13819dd4b19`）。

## Post-Release Verification Command (NSH-42 R41)

`nsh/workbench/scripts/package_android_nsh.sh` 末尾已自动调用只读校验脚本（可通过 `SKIP_VERIFY=1` 跳过）；也可独立执行：

```bash
cd nsh/workbench
# 人类可读 + 严格工具门禁 + adb 只读检查
./scripts/verify_android_nsh_apk.sh .nsh/out-android/Venire.apk --require-tools --adb
# CI / 自动化 JSON 输出模式
./scripts/verify_android_nsh_apk.sh .nsh/out-android/Venire.apk --require-tools --json
```

