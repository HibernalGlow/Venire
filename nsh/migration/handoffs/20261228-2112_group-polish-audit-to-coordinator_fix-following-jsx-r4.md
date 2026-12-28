# Handoff: [V28-FIX-FOLLOWING-JSX-R4] 清理 PtiloFollowingPage.tsx 残留 JSX 片段

- **From**: `group-polish-audit`
- **To**: `coordinator`
- **Round**: `V28-FIX-FOLLOWING-JSX-R4`
- **Date**: `2026-12-28`
- **Status**: `PARTIAL`（目标 JSX 残留已精准清除；本机沙箱 `nsh check --offline` 仍受离线 `crates.io` 缺少 `libc` 阻塞，需调度机/宿主环境复跑确认 0 错误）

## 1. 修改文件（严格遵守写域）
- 仅修改：`nsh/workbench/pages/PtiloFollowingPage.tsx`
- 新增只追加 handoff：`nsh/migration/handoffs/20261228-2112_group-polish-audit-to-coordinator_fix-following-jsx-r4.md`
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`
- 未执行：`git commit`

## 2. 变更详情
在 `nsh/workbench/pages/PtiloFollowingPage.tsx` 中，使用精确单次匹配（`MATCH_COUNT=1`）删除了紧跟在自闭合 `<FollowingStreamBentoCard ... />`（现第 1703–1714 行）后的残留旧 JSX 片段（原 `<View>...</View>} cover={...} metrics={[...]} actions={[...]} />`，共 55 行）。

删除后周围结构：
```tsx
1702:                             <View style={{ width: streamCardW }}>
1703:                               <FollowingStreamBentoCard
1704:                                 artwork={art}
1705:                                 bookmarked={isBm}
1706:                                 bucketLabel={bucket.label}
1707:                                 isDark={isDark()}
1708:                                 artistAvatar={props.artistAvatars?.[artistKeyOf(art)]}
1709:                                 onOpenDetail={() => props.onOpenDetail?.(art)}
1710:                                 onToggleBookmark={() => props.onToggleBookmark?.(art.id)}
1711:                                 onOpenArtist={() =>
1712:                                   props.onOpenArtist?.(artistKeyOf(art), art.artistName)
1713:                                 }
1714:                               />
1715:                             </View>
1716:                           );
1717:                         })}
```

关键词复核（总行数 `1808`）：
- `FollowingStreamBentoCard`: `[518, 1703]`（定义与调用各 1 处）
- `cover={`: `[571]`（仅定义内）
- `metrics={[`: `[585]`（仅定义内）
- `actions={[`: `[586]`（仅定义内）

## 3. 验证命令与退出码
1. Python 精准移除与上下文回显：`exit_code = 0`（`MATCH_COUNT=1`，`REMOVED_OK`）
2. 关键词残留核对：`exit_code = 0`
3. `nsh check --offline`（目录 `nsh/workbench`，`CARGO_HOME=/Users/glow/.cargo`、`RUSTUP_HOME=/Users/glow/.rustup`、`RUSTFLAGS=""`、`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`）：
   - `CHECK_RC=1`
   - 阻塞原因（与 TSX 语法无关）：
     `error checking venire-ptilo-native failed`
     `error: no matching package named libc found`（`location searched: crates.io index`）
4. `git diff --stat -- nsh/workbench/pages/PtiloFollowingPage.tsx`：无输出（退出码 `0`）

## 4. 剩余步骤
- 请在宿主/具备完整 `crates.io` 缓存或可联机的环境复跑 `cd nsh/workbench && nsh check --offline`，确认全仓达成 **0 错误**。
