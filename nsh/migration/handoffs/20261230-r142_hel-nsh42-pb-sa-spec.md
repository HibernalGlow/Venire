# 20261230-r142_hel-nsh42-pb-sa-spec — NSH-42 PB-1/2/3 与 SA-1/2/3 最小测试规格

## 1. 核对范围与约束确认

- 任务：`[V29-R142-HEL-NSH42-PB-SA-SPEC]`
- 已读取核对文件：
  - `nsh/migration/handoffs/20261230-r140_hel-nsh42-gaps.md`
  - `nsh/workbench/src/appMobileShell.test.ts`（全文，共 218 行）
  - `nsh/workbench/src/appMobileShell.ts`（核对导出与生命周期实现）
  - `nsh/workbench/src/predictiveBackPolicy.ts`（核对 `createPredictiveBackDispatcher` 冷却逻辑）
  - `nsh/packages/venire-ui/src/components/mobile/mobileDockLayout.ts`（核对 `resolveMobileBottomPadding` 签名与默认值）
  - `nsh/workbench/PredictiveBackShowcase.test.tsx`（核对已有 `resolvePredictiveBackStep` / 防抖覆盖）
- 约束确认：
  - 严禁且未调用 `run_command`，仅使用文件读写工具。
  - 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
  - 未直接修改现有测试文件；以下为可直接追加到 `nsh/workbench/src/appMobileShell.test.ts` 的最小 `nsh/test` 代码块，由宿主机 AGY 追加并执行 `nsh test` / `nsh check`。

## 2. 6 个案例核对总表

| 编号 | 用例主题 | 现有覆盖状态 | 处置结论 | 建议追加位置 |
| --- | --- | --- | --- | --- |
| `PB-1` | 页面重建与重复挂载防双绑 | `appMobileShell.test.ts` 仅覆盖单次挂载 + 两次 `dispose()` 幂等，未覆盖「卸载旧绑定后再挂载新绑定」的多监听器断言 | **需追加** | `nsh/workbench/src/appMobileShell.test.ts` |
| `PB-2` | 冷却期异常时钟与边界恢复 | `PredictiveBackShowcase.test.tsx` 仅测试内联 `dispatchDebouncedBack(120)`，未调用真实 `createPredictiveBackDispatcher`，未测 `+Infinity` 与时钟回拨 | **需追加** | `nsh/workbench/src/appMobileShell.test.ts`（需补充 import） |
| `PB-3` | 详情态与可回退子 Tab 混合仲裁 | `settings` + `activeDetailId` 三次返回链已在 `appMobileShell.test.ts` 覆盖；`wulfperl` 未覆盖 | **部分跳过（跳过 `settings`，补 `wulfperl`）** | `nsh/workbench/src/appMobileShell.test.ts` |
| `SA-1` | 横竖屏动态翻转边值清零 | 已有竖屏→三键栏→横屏，缺少**横屏→竖屏**回切并断言 `safeLeft`/`safeRight` 归零 | **需追加** | `nsh/workbench/src/appMobileShell.test.ts` |
| `SA-2` | IME 弹出期间 safeArea 变更后再收起 | 已有 IME 弹起/收起，未覆盖弹出期间 `safeBottom: 24 -> 48` 变更 | **需追加** | `nsh/workbench/src/appMobileShell.test.ts` |
| `SA-3` | 沉浸态与正 inset 往返切换及零基准 | 仅验证初始 `0` 与正值，未覆盖 `0 -> 24 -> 0` 回落及 `resolveMobileBottomPadding(..., { base: 0 })` | **需追加** | `nsh/workbench/src/appMobileShell.test.ts`（需补充 import） |

## 3. 最小补充 import（追加至 `appMobileShell.test.ts` 顶部）

```ts
import { resolveMobileBottomPadding } from "../../packages/venire-ui/src/components/mobile/mobileDockLayout";
import { createPredictiveBackDispatcher } from "./predictiveBackPolicy";
```

## 4. 可直接追加的 `nsh/test` 最小代码块

### 4.1 `PB-1` 页面重建与重复挂载防双绑

> 说明：`bindAppRootBackHandler` 当前不会跨实例全局抢占，防双绑依赖挂载前/重建时 `cleanup`/`dispose()` 卸载旧监听。该测试使用支持多监听器的 `BackHandlerLike` 假对象验证「卸载旧绑定 → 挂载新绑定」后仅最新绑定响应一次，且各 `dispose()` 幂等。

```ts
test("PB-1: remounting bindAppRootBackHandler disposes old binding so press fires latest once", () => {
  const listeners = new Set<() => boolean | void>();
  let unsubCount = 0;
  const fakeBackHandler: BackHandlerLike = {
    on(event, listener) {
      expect(event).toBe("press");
      listeners.add(listener);
      return () => {
        if (listeners.delete(listener)) unsubCount += 1;
      };
    },
  };

  let mount1Hits = 0;
  let mount2Hits = 0;

  const first = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId: () => "illust:1",
      selectedNav: () => "recommend",
      onCloseTopCustomizer: () => {},
      onCloseSwitcher: () => {},
      onCloseDetail: () => {
        mount1Hits += 1;
      },
      onReturnRecommend: () => {},
    },
    { backHandler: fakeBackHandler, registerCleanup: null },
  );
  first.dispose();

  const second = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId: () => "illust:2",
      selectedNav: () => "recommend",
      onCloseTopCustomizer: () => {},
      onCloseSwitcher: () => {},
      onCloseDetail: () => {
        mount2Hits += 1;
      },
      onReturnRecommend: () => {},
    },
    { backHandler: fakeBackHandler, registerCleanup: null },
  );

  expect(listeners.size).toBe(1);
  for (const fn of listeners) {
    expect(fn()).toBe(true);
  }
  expect(mount1Hits).toBe(0);
  expect(mount2Hits).toBe(1);

  first.dispose();
  second.dispose();
  second.dispose();
  expect(unsubCount).toBe(2);
  expect(listeners.size).toBe(0);
});
```

### 4.2 `PB-2` 冷却期异常时钟与边界恢复

> 源码行为核对（`predictiveBackPolicy.ts`）：
> - `safeCooldown = Number.isFinite(cooldownMs) ? Math.max(0, cooldownMs) : 0`，因此 `+Infinity` 会被清洗为 `0`（禁用冷却，不会锁死返回链）。
> - 当前判定为 `nowMs - lastBackAtMs < safeCooldown`，若发生时钟回拨（`nowMs = 500 < lastBackAtMs = 1000`），该次触发会被视作 `debounced: true`；当时间前进至 `lastBackAtMs + 250`（`1250`）时恢复正常消费。若后续需「回拨立即放行」，可在源码另行开任务修改。

```ts
test("PB-2: createPredictiveBackDispatcher sanitizes +Infinity cooldown and recovers at +250ms after clock rollback", () => {
  const baseState = {
    switcherOpen: false,
    activeDetailId: "illust:900",
    selectedNav: "search" as const,
  };

  // +Infinity cooldown is sanitized to 0 (never locks the back chain)
  const infDispatch = createPredictiveBackDispatcher(Number.POSITIVE_INFINITY);
  const inf1 = infDispatch(baseState, 1000);
  expect(inf1.debounced).toBe(false);
  expect(inf1.action).toBe("close_detail");
  const inf2 = infDispatch(inf1.next, 1001);
  expect(inf2.debounced).toBe(false);
  expect(inf2.action).toBe("return_recommend");

  // 250ms cooldown: clock rollback is debounced under current subtraction guard, then recovers at +250ms
  const dispatch = createPredictiveBackDispatcher(250);
  const first = dispatch(baseState, 1000);
  expect(first.consumed).toBe(true);
  expect(first.debounced).toBe(false);
  expect(first.action).toBe("close_detail");

  const rolledBack = dispatch(first.next, 500);
  expect(rolledBack.consumed).toBe(true);
  expect(rolledBack.debounced).toBe(true);
  expect(rolledBack.action).toBe("debounced");
  expect(rolledBack.next.selectedNav).toBe("search");

  const recovered = dispatch(first.next, 1250);
  expect(recovered.consumed).toBe(true);
  expect(recovered.debounced).toBe(false);
  expect(recovered.action).toBe("return_recommend");
  expect(recovered.next.selectedNav).toBe("recommend");
});
```

### 4.3 `PB-3` 详情态与可回退子 Tab 混合仲裁

> 跳过说明：`settings` + `activeDetailId` 的消费顺序已在 `appMobileShell.test.ts` 第 106–198 行等价覆盖（跳过重复断言），此处仅补齐 `wulfperl` 分支。

```ts
test("PB-3: wulfperl tab with active detail closes detail -> returns recommend -> yields false", () => {
  const activeDetailId = signal<string | null>("wulfperl:doc-42");
  const selectedNav = signal<string>("wulfperl");
  const binding = bindAppRootBackHandler(
    {
      topCustomizerOpen: () => false,
      switcherOpen: () => false,
      activeDetailId,
      selectedNav,
      onCloseTopCustomizer: () => {},
      onCloseSwitcher: () => {},
      onCloseDetail: () => activeDetailId.set(null),
      onReturnRecommend: () => selectedNav.set("recommend"),
    },
    { backHandler: null, registerCleanup: null },
  );

  expect(toPredictiveBackNavId("wulfperl")).toBe("search");
  expect(binding.handleBackPress()).toBe(true);
  expect(activeDetailId()).toBeNull();
  expect(selectedNav()).toBe("wulfperl");

  expect(binding.handleBackPress()).toBe(true);
  expect(selectedNav()).toBe("recommend");

  expect(binding.handleBackPress()).toBe(false);
  binding.dispose();
});
```

### 4.4 `SA-1` 横竖屏动态翻转边值清零

```ts
test("SA-1: flipping landscape cutout back to portrait clears safeLeft and safeRight", () => {
  const insets = signal<Edges>({ top: 0, right: 0, bottom: 21, left: 44 });
  const shell = createAppMobileSafeArea({
    readSafeArea: insets,
    readKeyboardFrame: () => ({ height: 0, duration: 0 }),
  });

  expect(shell.safeLeft()).toBe(44);
  expect(shell.safeRight()).toBe(0);
  expect(shell.safeBottom()).toBe(21);

  insets.set({ top: 28, right: 0, bottom: 24, left: 0 });
  expect(shell.safeTop()).toBe(28);
  expect(shell.safeBottom()).toBe(24);
  expect(shell.safeLeft()).toBe(0);
  expect(shell.safeRight()).toBe(0);
});
```

### 4.5 `SA-2` IME 弹出期间 safeArea 变更后再收起

```ts
test("SA-2: safeBottom updated while IME is open applies after keyboard closes", () => {
  const insets = signal<Edges>({ top: 28, right: 0, bottom: 24, left: 0 });
  const ime = signal({ height: 0, duration: 0 });
  const shell = createAppMobileSafeArea({
    readSafeArea: insets,
    readKeyboardFrame: ime,
  });

  expect(shell.dockBottomOffset()).toBe(32);
  expect(shell.contentBottomPadding()).toBe(108);

  ime.set({ height: 280, duration: 250 });
  expect(shell.dockVisible()).toBe(false);
  expect(shell.contentBottomPadding()).toBe(304);

  // Switch gesture bar (24) -> 3-button nav bar (48) while keyboard is open
  insets.set({ top: 28, right: 0, bottom: 48, left: 0 });
  expect(shell.dockVisible()).toBe(false);
  expect(shell.safeBottom()).toBe(48);
  expect(shell.contentBottomPadding()).toBe(304);

  // After keyboard closes, dock restores using latest 48px safeBottom (not stale 24px)
  ime.set({ height: 0, duration: 200 });
  expect(shell.dockVisible()).toBe(true);
  expect(shell.dockBottomOffset()).toBe(56);
  expect(shell.contentBottomPadding()).toBe(132);
});
```

### 4.6 `SA-3` 沉浸态与正 inset 往返切换及零基准

```ts
test("SA-3: immersive <-> positive inset round-trip leaves no residue and supports base=0", () => {
  const insets = signal<Edges>({ top: 0, right: 0, bottom: 0, left: 0 });
  const shell = createAppMobileSafeArea({
    readSafeArea: insets,
    readKeyboardFrame: () => ({ height: 0, duration: 0 }),
  });

  expect(shell.safeBottom()).toBe(0);
  expect(shell.dockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  insets.set({ top: 0, right: 0, bottom: 24, left: 0 });
  expect(shell.safeBottom()).toBe(24);
  expect(shell.dockBottomOffset()).toBe(32);
  expect(shell.contentBottomPadding()).toBe(108);

  insets.set({ top: 0, right: 0, bottom: 0, left: 0 });
  expect(shell.safeBottom()).toBe(0);
  expect(shell.dockBottomOffset()).toBe(MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX);
  expect(shell.contentBottomPadding()).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);

  // Direct resolveMobileBottomPadding with base=0 has no hardcoded 32/20 fallback
  expect(resolveMobileBottomPadding(0, { base: 0 })).toBe(MOBILE_DOCK_MAX_CLEARANCE_PX);
  expect(resolveMobileBottomPadding(0, { base: 0, fallback: 0 })).toBe(0);
  expect(resolveMobileBottomPadding(24, { base: 0 })).toBe(24);
});
```
