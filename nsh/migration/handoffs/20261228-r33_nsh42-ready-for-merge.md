# NSH-42 上线验收手册与真机测试清单（R25–R33 收口汇总）

- **时间**: 2026-12-28
- **任务**: `V28-BIG-NSH42-DOC-SYNC-R33`（汇总 R25–R32 全部 `NSH-42` 成果）
- **状态**: **Ready for Coordinator Merge**（代码/契约/补丁/单测/打包防漏审均已就绪；`App.tsx` 合入与含 `nsh` CLI 实跑验证待 coordinator 执行）
- **规范核对**: `.agents/skills/nsh-mobile-adaptation/SKILL.md`（61 行，完整包含 5 章：`平台能力裁剪` / `Freya 数据目录与登录态` / `预测性返回` / `Safe Area` / `验证要求`）

---

## 1. R25–R32 成果汇总

| 维度 | 核心文件与交付 | 状态与待合入项 |
|---|---|---|
| **1. 隐藏 Skwir / `wulfperl` Tab** | `nsh/workbench/src/freyaSharedStore.ts`（`resolveMobileDockTabs` 默认 `includeWulfperl = false`）、`FreyaSharedStore.test.tsx`、`Nsh42ShellContract.test.tsx` | 已完成单测与过滤守卫；待按 R29 补丁在 `App.tsx` 显式传入 `skwirEnabled()` 并对历史 `"wulfperl"` 会话回退 `"recommend"`（因 `resolveDesktopDestinations` 默认仍为 `true` 且 `workspaceAllowsTab(ws, "wulfperl")` 恒 `true`） |
| **2. Android `FREYA_HOME` / SAF 登录态迁移** | `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（`init_android_paths` / `build_android_freya_env_plan` / 4 条 Rust 单测）、`nsh/workbench/src/freyaAuthMigration.ts`（`freya.auth.bundle` v1 校验与 `redactSecret` 脱敏） | 已完成私有 `filesDir` 兜底与合规 SAF/凭证包契约，0 Skwir 引用；待确认 Android 宿主在首次 `dispatch_json` 前调用 `init_android_paths` |
| **3. Predictive Back 四级返回链** | R25/R26 补齐 8 个组件无破坏可选 `onDismiss?` / `onCancel?` / `onBackPress?: () => boolean`：`PtiloImageDetailPage`、`PtiloSettingsPage`、`VenireWorkspaceSwitcherPopover`、`PtiloSearchBar`、`PtiloSearchSourceScopeSheetAdapter`、`PtiloSearchTypeSwitcher`、`PtiloSearchSourceScopeStrip`、`PtiloSearchPresetAdapters`；新增 `PredictiveBackShowcase.{tsx,test.tsx}` | 四级顺序：`searchOverlay/Popover -> activeDetail -> settingsSubPage/subTab(回 recommend) -> root(false)`；待按 R29 补丁在 `App.tsx` 接入 `handleRootBackPress` 与 `pop_on_back(false)` + `on_dismiss` |
| **4. `safeAreaBottom` 避让** | `nsh/workbench/Nsh42SafeArea.test.tsx`（`0/24/34/negative/undefined/reactive` 与 `platform: "android"` `safeArea` 渲染验证）、`Nsh42ShellContract.test.tsx`（Android 四合一端到端回归用例） | 计算契约：手势条 `bottom=24` → Dock 偏移 `32`、页面避让 `108`；待按 R29 补丁替换 `App.tsx` 9 处 `pb-[88px]` 与 `bottomInset={20}` |
| **5. Android 打包防漏审** | `nsh/workbench/scripts/package_android_nsh.sh`（`bash -n` 通过、`arm64-v8a`、`zip -u -0`、`grep -iq 'skwir'`、0 明文密钥、Infisical 签名）、`nsh/workbench/nsh.json` | 打包脚本 PASS；**WARN**：`nsh.json` 仍无条件声明 `venire-skwir-native` / `venire-wulfperl-native`，建议按 target/profile 隔离 |

### 关键 Handoff 索引（均位于 `nsh/migration/handoffs/`）
- `20261228-1625_mobile-adaptation-to-coordinator_v28-mob-nsh42-skwir-r25.md`
- `20261228-1725_worker-to-coordinator_mob-nsh42-back-r25.md`
- `20261228-1735_worker-to-coordinator_big-nsh42-back-impl-r26.md`
- `20261228-r29_app-tsx-integration-patch.md`（**直接逐块应用的 `App.tsx` 合入补丁**）
- `20261228-1755_worker-to-coordinator_big-nsh42-app-shell-r30.md`
- `20261228-1805_worker-to-coordinator_big-nsh42-android-pack-r32.md`
- `20261228-0022_group-mobile-to-coordinator_nsh42-safearea-r25.md` / `20261228-0030_group-mobile-to-coordinator_nsh42-safearea-impl-r26.md`
- `20261228-0022_group-mobile-to-coordinator_v28-mob-nsh42-authui-r25.md` / `20261228-0022_group-page-me-to-coordinator_v28-mob-nsh42-freya-r25.md`
- `20261228-0026_group-page-me-to-coordinator_v28-big-nsh42-native-r26.md` / `20261228-0030_group-page-me-to-coordinator_v28-big-nsh42-saf-r27.md`

---

## 2. Coordinator 合入顺序与命令行验收

1. 按 `20261228-r29_app-tsx-integration-patch.md` 逐块合入 `nsh/workbench/App.tsx`（Block 0–4）。
2. 在 Android 宿主启动入口确保 `init_android_paths(filesDir, sharedRoot, hasStoragePermission)` 在首次 `dispatch_json` 前执行一次。
3. （推荐）将 `nsh/workbench/nsh.json` 中 `venire-skwir-native` / `venire-wulfperl-native` 按桌面 target/profile 条件隔离。
4. 在具备 `nsh` CLI 的环境运行全套检查与回归单测：
   ```bash
   cd nsh/workbench
   nsh check --offline --format json
   nsh test --offline Nsh42ShellContract.test.tsx Nsh42SafeArea.test.tsx PredictiveBackShowcase.test.tsx FreyaSharedStore.test.tsx
   ```
5. 打包 Android APK（确保 `--abi arm64-v8a` 且无 Skwir 产物）：
   ```bash
   bash nsh/workbench/scripts/package_android_nsh.sh
   unzip -l nsh/workbench/.nsh/out-android/Venire.apk | grep -i skwir && exit 1 || echo "OK: zero skwir"
   ```
6. 全部通过后再将 `backlog/tasks/nsh-42*.md` AC #1–#5 勾选为完成并推进状态。

---

## 3. Android 真机测试清单

- **冷启动与无 Skwir Tab**
  - [ ] 安装 `io.github.hibernalglow.venire`（`arm64-v8a`）冷启动无闪退、无 `UnsatisfiedLinkError`。
  - [ ] 底部 Dock 与导航菜单均不出现 `Wulfperl` / `Skwir` Tab。
  - [ ] 将历史会话 `activeTab` 设为 `"wulfperl"` 后重启，自动静默回退到 `推荐`（`recommend`）首页。
- **数据目录与登录态**
  - [ ] 未授权共享存储时，SQLite 与配置正常落入 `/data/user/0/io.github.hibernalglow.venire/files/`，无权限崩溃。
  - [ ] 导入合法 `freya.auth.bundle` v1 后仅展示脱敏摘要，不回显明文 Token/Cookie。
  - [ ] 过期或无效凭证包准确提示错误，不以空白列表掩盖。
- **Predictive Back 四级返回手势**
  - [ ] 依次打开「搜索 Tab → 详情页 → 工作区切换 Popover」，逐次触发系统侧滑返回：
    1. 第 1 次：关闭 Popover（详情页仍在）；
    2. 第 2 次：关闭详情页（仍在搜索 Tab）；
    3. 第 3 次：从搜索 Tab 回到 `推荐` 根 Tab；
    4. 第 4 次：在 `推荐` 根状态播放系统预测性返回动画并退回桌面。
- **Safe Area / 手势条避让**
  - [ ] 全面屏手势导航（`safeArea.bottom > 0`）下，`VenireEnergyFloatingDock` 悬浮于手势条上方，不遮挡。
  - [ ] `推荐 / 发现 / 动态 / 搜索 / 收藏` 5 个页面滑到底部后，末行卡片/按钮完全位于 Dock 之上，无截断。
  - [ ] 详情页与顶栏定制器顶部不被状态栏/挖孔屏遮挡。

### 推荐 `adb logcat` 诊断命令与关键字

```bash
adb logcat -v time | grep -E "ptilo_uniffi|venire-ptilo-native|FREYA_HOME|BACKEND_UNAVAILABLE|BLOCKING_JOIN_ERROR|skwir|OnBackInvoked|PredictiveBack|tag_limit|UnsatisfiedLinkError"
```

| 关键字 | 期望表现 |
|---|---|
| `UnsatisfiedLinkError` / `BACKEND_UNAVAILABLE` | **0 次出现**（说明 `libptilo_uniffi.so` 正常加载） |
| `skwir` | **0 次出现**（说明无 Skwir 运行时泄漏） |
| `FREYA_HOME` / `filesDir` | 指向 `/data/user/0/io.github.hibernalglow.venire/files` |
| `OnBackInvoked` / `PredictiveBack` | 根页返回 `false` 时交由系统触发退出动画，子层消费无报错 |
| `BLOCKING_JOIN_ERROR` | **0 次出现** |
