# V29-R173-HEL-SET-NET-RTY｜网络设置闭环包（5文件）

- **时间**：2026-12-29T21:03:54-08:00
- **范围**：`nsh/packages/venire-ui/src/components/settings/` 下 5 个网络设置组件
- **执行模式**：零编译、仅 `view_file` / `replace_file_content` / `write_to_file`；测试/构建/提交由宿主机 AGY 兜底

## 实质性改动清单

1. **`ptilo_network_mode_settings.tsx`**
   - 新增 `normalizeModeId`（`trim().toLowerCase()`），修复大小写不一致导致的传输模式标签回退失效与选中态漏高亮问题。
   - 补齐关闭按钮 `accessibilityState={{ disabled: false }}`，将切换按钮无障碍标签改为随展开态动态切换的字符串（非箭头函数）。
   - 为空态文案、当前模式标题/副标题及选项容器补齐 `flexShrink: 1` / `minWidth: 0`，防止窄宽裁切。

2. **`ptilo_network_probe_card.tsx`**
   - 扩展 `PROBE_STATUS_LABELS`（覆盖 `ready`、`connecting`、`retrying`、`canceled`/`cancelled`、`skipped`、`blocked`、`dns_error`、`tls_error`/`ssl_error`）。
   - 收口 `formatProbeStatus`：未命中映射的纯 ASCII 英文枚举统一回退为 `"异常状态"`，消除英文枚举泄漏（保留非 ASCII 中文自定义文案）。
   - 扩展 `resolveProbeStatusTone` 对应语义色映射（全部使用 `VenireResolvedColors` 已定义 token：`error` / `tertiary` / `primary` / `onSurfaceVariant`）。
   - 校验 `latencyMs` 须为非负有限数并取整为 `"{n} 毫秒"`；为空态提示补齐 `flexShrink: 1`。

3. **`ptilo_network_proxy_bypass_tile.tsx`**
   - 为标题与副标题 `Text` 补齐 `flexShrink: 1`，保持 `Switch` 的 `accessibilityLabel` 与 `accessibilityState={{ checked, disabled }}` 完整。

4. **`ptilo_network_settings_pane.tsx`**
   - 为 `imageTimeoutSeconds` 增加正有限数校验（异常值回退 `20` 秒）。
   - 统一中文标点：`安全 DNS (DoH)` → `安全 DNS（DoH）`，同步更新 `Switch` `accessibilityLabel` 并补齐 `accessibilityState={{ checked, disabled: false }}`。
   - 为 DoH 容器补齐 `borderWidth: 1` + `theme().colors.outlineVariant` 边框以对齐其余卡片，并为标题/副标题补齐 `flexShrink: 1`。

5. **`ptilo_network_settings_proxy_part.tsx`**
   - 端口非法（`portInvalid()`）时联动禁用「保存代理」按钮（`disabled`、`accessibilityState={{ disabled: portInvalid() }}`、`accessibilityLabel` 动态提示与 `onPress` 守卫）。
   - 为代理主机/端口输入行增加 `flexWrap: "wrap"`、`rowGap: 8` 及主机 `minWidth: 140`，窄屏下自动换行防裁切；标题与错误提示补齐 `flexShrink: 1`。

## 约束自检

- **硬编码色值**：5 文件均无硬编码 Hex / 固定黑白 / 橄榄绿 / 青色，全部使用 `useVenireExpressiveTheme().colors` 已确认 token。
- **NSH TSX 类型硬规**：无 `() => ...` 箭头函数用于 `style` / `accessibilityLabel` / `accessibilityState`；无 `numberOfLines` / `accessibilityRole`。
- **边界遵守**：未改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`。
- **验证交接**：待宿主机 AGY 执行类型检查、测试与提交。
