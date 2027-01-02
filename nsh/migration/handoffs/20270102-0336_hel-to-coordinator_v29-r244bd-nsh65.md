# [V29-R244BD-HEL-IMP-NSH65] NSH-65 `nsh-i18n` 接入（T1 多文件闭环：消除浏览器局部 `tr` 阴影与 `ptilo_locale_host` 硬编码）

- **From**: `hel` (`[V29-R244BD-HEL-IMP-NSH65]`)
- **To**: `coordinator`
- **Card**: `NSH-65`（`backlog/tasks/nsh-65 - NSH-i18n-接入-统一采用-nsh-i18n.md`）
- **Task Marker**: `[V29-R244BD-HEL-IMP-NSH65]`
- **Status**: **`IMPLEMENTED_T1 / NOT_VERIFIED`**（已完成 T1 5 个文件的真实代码闭环与 `bun test` 3/3 全绿 + 73/73 词条键静态审计；因磁盘处于 `4.8Gi→6.2Gi / 99%` 紧张水位、Zeron IPC `127.0.0.1:27654` 未监听且 `build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 != 0.12.0`，未执行 Cargo / `nsh test` 重建与新四联图采样，严禁标为 `VERIFIED`）
- **Date**: `2027-01-02 03:36 PST`（宿主机时钟 `2027-01-02 19:34:21 CST`）
- **Write Scope**: 仅修改/新增下方 5 个源码/测试文件及本独立交接文件；未修改 `vendor/`、`flutter/`（保留原有 slang 词条）、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、任务卡、系统设置或原生 Telegram/Quill 会话，未删除 `nsh/workbench/target`/`~/Library/Caches`/`~/.cargo`，未执行 `git commit`。

## 1. 环境实测（原样输出）

```text
2027-01-02 19:34:21 CST
Filesystem      Size    Used   Avail Capacity iused ifree %iused  Mounted on
/dev/disk3s5   460Gi   423Gi   4.8Gi    99%    7.4M   51M   13%   /System/Volumes/Data
```
（收尾复测：`423Gi Used / 6.2Gi Avail / 99% Capacity`。）

```text
Data dir: /Users/glow/.zeron
Edge:     https://edge.zeron.sh
Mode:     synced
Auth:     signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)
Engine:   running (pid 82803)
IPC:      not listening on 127.0.0.1:27654
```

## 2. 本轮实际代码变更（T1 多文件闭环）

| 操作 | 文件路径 | 变更内容 |
| --- | --- | --- |
| 新增 | `nsh/packages/venire-ui/src/i18n/dict_browser.ts` | 新增 73 条 100% EN/ZH-CN 对称、符合 `flat_snake_case`（`browser.*` + `locale.context_label`）及 `%{var}` 占位符规范的 `nsh-i18n` 浏览器与语言上下文词典。 |
| 修改 | `nsh/packages/venire-ui/src/i18n/nsh_i18n.ts` | 引入并注册 `DICT_BROWSER_EN` / `DICT_BROWSER_ZH_CN` 至 `VENIRE_I18N_DICTIONARY`（不改动既有词典模块与 `~/.freya/` `ui.language` 优先级逻辑）。 |
| 修改 | `nsh/workbench/src/app/ptilo_locale_host.tsx` | 将硬编码 ``accessibilityLabel={`语言上下文 ${effectiveLocale()}`}`` 替换为 `tr("locale.context_label", { locale: effectiveLocale() })`。 |
| 修改 | `nsh/workbench/src/flutter_parity/venire_browser/browser_host_and_page.tsx` | 移除局部阴影 `const tr = (zh: string, en: string) => (isZh ? zh : en);`，并将 `VenireBrowserExtensionsPage` 与 `VenireBrowser` 全部 72 条浏览器文案/无障碍标签/弹窗/Toast 统一接入 `nshTr`（`nsh_i18n.ts`）。 |
| 新增 | `nsh/workbench/Nsh65BrowserI18n.test.ts` | 新增单测验证 `dict_browser` 键对称性、`flat_snake_case` 格式、零空值与 `%{var}` 占位符一致性。 |

## 3. 本轮验证结果与退出码

| 命令 | 退出码 | 实测结果 |
| --- | ---: | --- |
| `/opt/homebrew/bin/bun test /Users/glow/Base/Code/Freya/Venire/nsh/workbench/Nsh65BrowserI18n.test.ts --timeout 5000` | `0` | **PASS**: `3 pass, 0 fail, 296 expect() calls`（`152.00ms`）。 |
| `python3` 静态键引用审计（`dict_browser.ts` vs `browser_host_and_page.tsx` & `ptilo_locale_host.tsx`） | `0` | `DICT_BROWSER: EN=73 ZH=73 USED=73`、`MISSING_EN=[]`、`MISSING_ZH=[]`、`UNUSED=[]`、`BROWSER_LOCAL_TR_SHADOW=False`、`LOCALE_HOST_HARDCODED_CJK=False`。 |
| `nsh test --target macos --offline` & 新截图四联图 | 未执行 | 宿主机磁盘仅 `4.8Gi→6.2Gi`（`99%`），且 Zeron IPC 未监听、`build/nsh/nsh-latest/bin/nsh` 为 `0.11.1 != 0.12.0`（另已知 `ort-sys` 离线链接缺 `libonnxruntime`），严守磁盘禁令未触发 Cargo 重建、未伪造新截图或 MAE/Match。 |

## 4. 既有截图参考（未重采、未伪造）

- 目录：`nsh/migration/screenshots/r54_nsh65_i18n/`（16 个历史 PNG：`nsh_desktop_{en,zh}.png`、`nsh_mobile_{en,zh}.png` 及历次 `parity_*` 四联图）。
- 任务卡历史实测值：Desktop `MAE=23.38, Match(<=12)=48.3%`；Mobile `MAE=32.34, Match(<=12)=38.9%`（含诊断栏、非全应用外框）。

## 5. 剩余项（不得标为 `VERIFIED`）

1. **T2–T5**：按 `r243z` 清单继续抽取设置页、小说阅读器、Prisma/X 工作区及 Rossi 设置的硬编码 CJK 文案至 `nsh-i18n` 域字典。
2. **T6**：`coordinator` 决策既有 208 项非 `flat_snake_case` 字典键规范（重命名或放宽 `KEY_FORMAT_RE`）。
3. **T7（宿主验证前置）**：磁盘恢复至 `>=10Gi`、使用 `/Users/glow/.local/bin/nsh`（`0.12.0`）并配置离线 `ORT_LIB_PATH` / 恢复 Zeron IPC（`127.0.0.1:27654`）后，补跑 `Nsh65I18n.test.tsx`、`Nsh71I18nSymmetry.test.ts`、`Nsh65I18nKeyAudit.test.tsx` 与真实无诊断栏双端截图四联图（`compare_parity.py`）。
