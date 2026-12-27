## Context

切到发现时原生文件视图被销毁，返回只能恢复地址。首次访问排序更靠前的面板还会改变已访问面板的下标。

## Decisions

behavior.skwir.retained_search。venire.DESIGN 的 patterns.retained_workspace_switch 和 ADR-0009 要求切换不丢状态。flutter/packages/venire_design_system/lib/src/venire_prism_motion.dart 的 VenireRetainedTabSwitcher 按稳定身份保留页面。Rossi 的 FileManagerSurface 负责首次可见挂载。Skwir 的 crates/plugins/query/src/{lib,field,provider,recent_results}.rs 负责普通历史结果恢复，细则见 Wulfperl 同名变更。

## Risks / Trade-offs

保留会话占用内存，关闭卡片时释放。快照可能陈旧，重新打开时仍需核对。
