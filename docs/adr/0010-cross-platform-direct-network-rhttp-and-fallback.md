# ADR-0010：跨平台免代理直连多通道架构（Rust `rhttp` DoH/ECH/SNI-Bypass + 原版 JVM 回退）

- **状态**：已采纳
- **日期**：2026-12-03
- **关联决策**：[ADR-0002](./0002-core-flutter-separation-and-rust-first.md)、[ADR-0004](./0004-source-contracts-prisma-and-engines.md)

## 背景与动机
1. 原版 Ptilo 通过 JVM 层的 OkHttp + Conscrypt / Cronet 实现 Pixiv 免代理直连（SNI 绕过 / 自定义 DNS）。在迁移到 Flutter 为统一 UI 层的 Venire 后，若所有网络直连都强绑定 JVM Daemon，桌面端内存开销与跨平台（特别是未来 iOS）扩展都会受限。
2. 参考 Flutter 生态成熟开源方案：
   - [PixEz-Flutter (`hoster.dart`)](https://github.com/Notsfsssf/pixez-flutter/blob/master/lib/er/hoster.dart) 与 [Issue #1179](https://github.com/Notsfsssf/pixez-flutter/issues/1179) 已全面采用基于 Rust (`reqwest`/`rustls`) + FRB 的 [rhttp](https://pub.dev/packages/rhttp) 配合 `dio_compatibility_layer`，支持 **DoH 动态解析 + ECH（Encrypted Client Hello）+ SNI Bypass 兼容模式一键切换**；
   - [rhttp `TlsSettings`](https://pub.dev/documentation/rhttp/latest/rhttp/TlsSettings-class.html) 原生暴露 `TlsSettings(sni: false)` 与 `DnsSettings.static(overrides: ...)`；
   - Flutter 版 B 站第三方客户端 [PiliPlus](https://github.com/bggRGjQaUbCoE/PiliPlus/blob/main/README.en.md) 验证了 `dio` 拦截器管线在桌面与移动端高并发流式请求中的稳定性。

## 决策内容
在 `Venire/flutter/packages/venire_network_direct` 建立统一的免代理直连策略层，采用**主备双通道可切换架构**：

1. **主通道（默认，全平台零 JVM）：Rust `rhttp` 直连引擎**
   - 组合 `rhttp`（Rust `reqwest`/`rustls`）+ `dio_compatibility_layer`；
   - 内置 3 种可热切换策略档位：
     - `rhttpEch`：通过 DoH 获取 HTTPS/SVCB 记录启用 ECH；
     - `rhttpSniBypass`：DoH 解析 + 静态回退 IP 池 + `TlsSettings(sni: false)` + 精确 Host 校验（复刻 PixEz-Flutter 兼容模式，覆盖 `app-api.pixiv.net`、`oauth.secure.pixiv.net`、`i.pximg.net`、`s.pximg.net`）；
     - `systemDirect`：直连或系统/用户代理（HTTP/SOCKS5）。
   - 支持用户自定义 DoH 端点（Cloudflare / AliDNS / DNSPod / 自定义 URL）与自定义静态 Host 覆盖，规避部分网络环境 ECH 域名被阻断问题。
2. **备选通道（桌面/Android 回退）：原版 Ptilo JVM 直连引擎**
   - 保留 `core_jvm/ptilo`（OkHttp + Conscrypt / Cronet），在极少数特殊网络环境或调试上游 `pixiv-shaft` 协议差异时可手动切回。

## 架构收益
- 与 Venire **Rust-First**（ADR-0002）完全同构，桌面端日常浏览 Pixiv 与图床加载不再强制拉起 JVM Daemon，显著降低 16 GB Apple M4 Mac 的常驻内存占用；
- 为未来 iOS 平台扩展扫清网络层 JVM 障碍。
