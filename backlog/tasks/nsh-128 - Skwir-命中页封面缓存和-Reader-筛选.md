---
id: NSH-128
title: Skwir 命中页封面缓存和 Reader 筛选
status: In Progress
assignee: []
created_date: '2027-01-02T10:40:21Z'
updated_date: '2027-01-02T10:44:09Z'
field_updated_at:
  content: '2027-01-02T10:44:09.679Z'
labels: []
dependencies: []
ordinal: 126000
workflow_history:
  - at: '2027-01-02T10:40:21Z'
    status: In Progress
  - at: '2027-01-02T10:44:09Z'
    checked: {ac: [1, 2]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
复用 Wulfperl/vendor/skwir 的 query、search-pool 与 light-reader。普通搜索和预设按需索引，网格和泳道叠放原图与命中页。视图菜单提供封面、置顶高亮、仅发送命中页三个开关。AppKit 和 GPUI 共用 search_pool.matched_only。core/venire_state_core/src/reader_source/matched.rs 的 filter_matched_indices 供 venire-reader 的 session 和 local_viewport 共用。macOS 嵌入包携带归档和 HEIF 辅助程序。具体符号和验证范围见 Wulfperl 的 fix-skwir-matched-covers。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 未建索引时也可从标签搜索生成命中封面，重复打开复用匹配记录与图片。
- [x] #2 缺失或歧义页名不得扩为整本。独立预览与嵌入 Reader 的模式分别生效。
- [ ] #3 在隔离桌面验证叠放、点击和全屏动效。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2027-01-02 无界面验证通过。Skwir 搜索与轻阅读器插件 249 项，封面、倾斜图像复用与 Rossi 模式菜单 3 项，Reader 路径筛选独立 Rust 测试 2 项，Bun 运行两个打开契约测试文件 17 项。GPUI 宿主 cargo check 通过。build/skwir/matched-pages 下独立调试包签名及嵌入组件签名、架构、ABI 校验通过。未构建完整 Venire 或完整 venire-reader，未启动 GUI。隔离桌面实测待验。
<!-- SECTION:NOTES:END -->
