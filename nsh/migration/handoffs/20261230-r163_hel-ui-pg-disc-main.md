# 20261230-r163_hel-ui-pg-disc-main

- 任务：`V29-R163-HEL-UI-PG-DISC-MAIN`
- 状态：已完成代码修改（未执行构建/测试/提交，交由宿主机 AGY 兜底）
- 关联目录：`/Users/glow/Base/Code/Freya/Venire`

## 修改文件

1. `nsh/workbench/pages/PtiloDiscoverPage.tsx`
   - 刷新异常默认中文提示补全为「发现页刷新失败，请检查网络后重试」。
   - 顶部栏（compact 与 desktop）：补充 `accessibilityLabel="发现页顶部栏"` / `"Ptilo 发现主页"`；标题下方补充简洁中文副标题（`p().onSurfaceVariant`）；compact 头像标识补充 `accessibilityLabel="当前 Ptilo 账户标识"` 与 `p().outlineHairline` 1px 描边；compact 设置按钮改为 `"打开发现设置"`。
   - 顶部操作簇透传 `isRefreshing={resolvedLoading}`。
   - 编辑模式横幅：包裹 `testID="discover-edit-banner"`，补充 `accessibilityLabel` 与 `accessibilityState={{ selected: true }}`，`VenireSuperellipseSurface` 增加 `borderColor={p().outlineHairline}` / `borderWidth={1}`，优化中文提示与完成 `Chip` 的 `accessibilityState`。
   - 错误横幅：外层补充 `accessibilityLabel` 与 `accessibilityState={{ busy: resolvedLoading() }}`，内层增加 `borderColor: p().error` 描边，区分标题「发现内容加载失败」（`p().error`）与错误详情（`p().onSurface`）；重试按钮增加 `disabled`、`busy` 状态及「重试中…」/「重试」文案切换。
   - 骨架加载态：补充 `accessibilityLabel="正在加载发现内容，请稍候"`、`accessibilityState={{ busy: true }}`，增加中文加载提示与 `p().outlineHairline` 描边提升浅色模式辨识度。
   - 空态：补充 `accessibilityLabel`、内层 `p().outlineHairline` 描边，副标题按 `props.onRefresh` 是否存在区分文案，刷新按钮补充 `disabled` 与 `accessibilityState`。
   - 契约保持：`PtiloDiscoverPageProps` 与全部 `export` 符号不变，未新增导入。

2. `nsh/workbench/pages/ptilo_discover_page_shared.tsx`
   - `DiscoverActionCluster` 新增可选内部 prop `isRefreshing?: () => boolean`（不影响页面对外 props/export）。
   - 编辑切换按钮：动态 `accessibilityLabel`（完成/定制）+ `accessibilityState={{ selected: props.isEditing() }}`。
   - 搜索按钮：`"搜索发现内容"`；设置按钮：`"打开发现设置"`。
   - 刷新按钮：动态 `accessibilityLabel`（正在刷新/刷新）+ `accessibilityState={{ busy, disabled }}`。
   - 更多按钮：动态 `accessibilityLabel`（收起/展开）+ `accessibilityState={{ expanded: isMoreOpen() }}`。

## 约束核对

- 未调用 `run_command` / `grep_search` / `list_dir`
- 未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`
- 待宿主机 AGY 执行类型检查、测试与提交
