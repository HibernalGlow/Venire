## 1. 宿主接入
- [x] 1.1 接入 Skwir 原生视图、主题与阅读回调
- [x] 1.2 将本地库和归档工作进程纳入 macOS 构建
- [x] 1.3 延迟创建、隐藏释放与失败回退

## 2. 验证
- [x] 2.1 测试生命周期、路由与回退
- [x] 2.2 验证原生构建和实际资源变化，记录探针的测量局限
- [x] 2.3 解耦补丁实现 TagSpaces 评分（顶层 `rating` 1–5 星 / 0.5 步进）与 `tsi.json` `meta.tags` 支持，并同步至 `Wulfperl/embed/patches/tagspaces_rating.patch`
- [x] 2.4 解耦补丁修复新标签页打开搜索结果后关闭导致原搜索重置的问题，并同步至 `Wulfperl/embed/patches/search_tab_preserve.patch`
- [x] 2.5 解耦补丁实现 `path:` / `-path:` / `NOT path:` 路径关键词匹配与排除，并同步至 `Wulfperl/embed/patches/query_path_exclude.patch`
- [x] 2.6 解耦补丁实现跨文件夹通用搜索预设（`query.save_preset` / `query.apply_preset` / 侧边栏 `Presets`），并同步至 `Wulfperl/embed/patches/query_presets.patch`
- [ ] 2.7 在统一应用验收输入法、拖放、标签编辑、视觉和两种模式的资源对照

## 范围外（out of scope）
Windows 和 iOS 宿主实现、NSH 迁移和 Ptilo 迁移账本。
