# [V28-M3-FOLLOWING-R1] `PtiloFollowingPage.tsx` 迁移至 `nsh-m3@0.3.3` Handoff

- **From**: `group-page-following`
- **To**: `coordinator`
- **Status**: `PARTIAL`（源代码已完成真实 `nsh-m3@0.3.3` 迁移；本机沙盒阻断 `/Users/glow/.nsh/bin/nsh` 与 `~/.nsh/nshms/nsh-m3/0.3.3/`，未能在本会话内执行 `nsh check --offline` / `nsh test --offline`）
- **Write Scope Verified**: 仅修改 `nsh/workbench/pages/PtiloFollowingPage.tsx`，并追加本 handoff。未修改 `App.tsx`、其他 `pages/`、`nsh/theme.json`、`nsh/workbench/nsh.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. 已替换为真实 `nsh-m3@0.3.3` 的组件表

全部签名逐字核对自 `nsh/workbench/.nsh/types/nsh-m3.d.ts`：

| 页面区块 / 原手搓实现 | 替换后 `nsh-m3` 导入组件 | 关键 Props / 备注 |
| --- | --- | --- |
| 根主题包装 | `ThemeProvider` | `seed={VENIRE_CALM_SEEDS.ptiloSage}`, `scheme="expressive"`, `colors={FOLLOWING_M3_COLORS}`（双外观 `light`/`dark` 覆写）, `containerColor="surface"` |
| 媒体透镜（全部 / 插画 / 小说） | `ButtonGroup` + `ButtonGroupItem` | `variant="connected"`, `size="extraSmall"`, 保留 `following-lens-{all,illust,novel}` testID |
| 筛选弹层内「关注范围」 | `ButtonGroup` + `ButtonGroupItem` | `variant="connected"`, `size="extraSmall"`, 保留 `following-restrict-{all,public,private}` testID |
| 头部操作 / 返回 / 设置 / 关闭 / 折叠 / 卡片收藏 / 紧凑工具栏图标按钮 | `IconButton` | `accessibilityLabel`, `variant="tonal"`, `size`（`24`/`28`/`30`/`32`/`34`）, `selected` |
| 关注画师头像（`ArtistAvatarCircle`）与移动头部 `PX` | `Avatar` | `src`, `name`, `size`, `tone`, `shape="full"`（薄包装保留领域命名） |
| 移动头部 `99+`、作品左上 `1/NP` / `R-18` / `系列`、时间分组计数 | `Badge` | `inline={true}`, `label`/`count`, `containerColor`, `contentColor` |
| 筛选摘要胶囊、快捷条开关、关注范围 Chip、关注画师横轨、信息流点赞 Chip、快捷栏模式选择 | `Chip` | `variant="filter"`, `label`, `selected`, `leadingIcon`, `trailingIcon`, `onPress` |
| 推荐画师卡片、空状态卡片、按画师分组卡片、社交信息流卡片 | `Card` | `variant="outlined"`, `shape="large" | "extraLarge"`, `containerColor` |
| `+ 关注` / `已关注`、加载更多、筛选面板 `重置`、桌面 `筛选`/`排序`/`信息流`、推荐画师 `N 位 →` | `Button` | `variant`, `size`, `label`, `loading`, `leadingIcon`, `onPress` |
| 筛选面板内三个布尔开关 | `Switch` | `checked`, `icons={true}`, `accessibilityLabel`, `onChange={(e) => ...}` |
| 高级筛选与快捷栏自定义弹窗 | `BottomSheet`（`isCompact()`）+ `Dialog`（桌面） | `open`, `modal`, `showHandle`, `variant="basic"`, `closeOnBackdrop`, `onDismiss` |
| 弹层区块与画师分组卡片分隔线 | `Divider` | 默认水平分隔线 |
| 空列表加载态 | `LoadingIndicator` | `size={40}`, `accessibilityLabel="正在加载关注动态"` |

## 2. 保留的领域逻辑与未完缺口

- **保留领域逻辑**：
  - `extractFollowingActiveArtists`、`groupArtworksByTimeBucket`、`isNovelArtwork`、`artistKeyOf`、`K_FOLLOWING_QUICK_BAR_MODE_KEY`
  - `FollowingArtworkCard` 底部暗色 scrim、`#tag` 胶囊、画师跳转胶囊与 R-18/系列/多页徽章布局
  - 推荐画师双预览卡、按画师分组横向流、按时间分组瀑布流 / 社交信息流切换
  - 全部 `FollowingPage.test.tsx` 依赖的 `testID`（`following-rail-artist-1001`、`following-rail-all`、`following-filter-button`、`following-filter-close-btn`、`following-layout-mode-toggle` 等）
- **图标桥接缺口（待宿主核实）**：
  - 本会话沙盒禁止读取 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts`（`Operation not permitted`），未猜测 `nsh-m3/icons/rounded` 的精确导出名。
  - 当前暂保留 `VenireGlyph` 作为最小图标桥接层；待宿主确认 `rounded.ts` 导出名后，可将通用图标逐个替换为 `Icon` + `nsh-m3/icons/rounded` SVG source。
- **独立验证目录 `nsh/migration/screenshots/group_page_following/nsh.json`**：
  - 该目录当前尚未声明 `"dependencies": { "nsh-m3": "0.3.3" }`（本轮未擅自改写锁文件），宿主跑 `group_page_following` harness 前需确认 `nsh-m3` 依赖解析路径。

## 3. 命令与退出码

- `client:run_command`: `/Users/glow/.nsh/bin/nsh check --offline`（Cwd: `nsh/workbench`）→ **exit_code: `126`**（`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`，沙盒未授权 `~/.nsh/bin`）。
- `client:run_command`: `grep -E ... /Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts` → **exit_code: `2`**（`Operation not permitted`，沙盒未授权 `~/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx`）。
- `client:run_command`: `git status --short` → **exit_code: `0`**（确认专属写域干净）。
- `client:grep_search`: `numberOfLines`、`class={() =>` 均确认 0 命中。

### 宿主建议验证命令

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/.nsh/bin/nsh check --offline
/Users/glow/.nsh/bin/nsh test --offline --target macos --headless
```

验证通过后如需重采 `following_{desktop,mobile}.png` 与 4-panel 对比图，请在 `nsh/migration/screenshots/group_page_following/` 中接入 `nsh-m3` 后执行 `nsh test --offline --target macos --headless`。
