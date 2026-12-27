## Why

Android 发布包曾在创建 ML Kit 翻译器时失败。修复后，Ptilo 内嵌阅读器仍出现预翻译完成而当前页没有译文的反馈。需要分别确认模型、翻译返回值与页面显示。

## What Changes

BUGFIX / INTEGRATION。统一宿主负责原生翻译服务和错误回传，Rossi 负责当前页显示与缓存复用。通过既有阅读器和翻译通道接入。

## Capabilities

- module-integration → behavior.module_integration.reader_translation

## Impact

涉及 Android unified、Ptilo 调起的 Rossi 图片阅读器和本地阅读器。范围外（out of scope）包括更换翻译模型、修改漫画文件、重做面板外观及批量生成其他 capability。
