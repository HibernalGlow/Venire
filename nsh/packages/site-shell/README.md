# @venire/site-shell (`nsh/packages/site-shell`)

承接 Rossi + Ptilo 融合后的多站点并发、多标签保活、分屏泳道与顶部聚合搜索（`all_prisma` + Breeze 漫画插件）。

## 核心职责
- **6 大站点原型矩阵（Anchored Popover）**：沿用 Ptilo `PtiloSiteArchetype` 分组（`pixiv`、`creator_archive`、`booru`、`comic`、`social`、`custom_multi`），通过顶部 `+ 新开站点` 唤起，避免 20–50+ 站点塞爆左侧栏。
- **Keep-Alive 多标签与同站多开**：每个标签拥有独立 `tabUid`，支持同一站点并发打开多个流并按 LRU 保活。
- **分屏双泳道（Split-to-Lane）**：允许将两个站点标签并排钉选，触发 Reader 自动退让为「霹雳悬浮迷你条」。
- **聚合搜索**：支持通过顶部站点范围浮层勾选并发源，结果页支持「按站泳道」与「混合流」切换。
