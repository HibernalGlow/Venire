# Design

## 分层

```
Layer 1 (public, read-only)      Layer 2 (derived)        runtime
pixiv release   ──┐
danbooru release ─┼─→ cross_links release ──→ tags.correspond
danbooru_wiki    ─┘        (evidence + confidence)
  └─ wiki_other_names
```

- `danbooru_wiki` 是独立发布版：Wiki 刷新不会重建 34 万行标签词典，也不会污染其 revision/回滚历史。

- 两份源词典各自独立发布、可直接回滚；映射层是第三个发布版，重建不影响源数据。
- `tags.correspond` 只读，离线可用，不发网络请求。

## 匹配键与置信度

| 证据 | 置信度 | 说明 |
| --- | --- | --- |
| `name` | 0.95 | Pixiv `en_name` / raw_tag / canonical 与 Danbooru 名称或英文名归一化后相等 |
| `alias` | 0.85 | 命中 Danbooru `tag_aliases`（别名） |
| `other_name` | 0.80 | 命中 Danbooru Wiki `Other names`（日文/中文跨站写法，如 `黒タイツ`） |

归一化：拉丁标签转小写并把空白/连字符/点折叠为 `_`；CJK 标签保留原样小写，用于 `other_names` 精确匹配。同一 `(source, target)` 只保留最高置信度证据。

## 为什么不能直接把 Danbooru 词条写成 Pixiv 词条

- `en_name` 相同不代表语义相同（存在同名不同义），因此只作为候选，最终以对方词卡的分类/别名/other names 作为可解释证据展示给用户。
- 反向映射绝不写回 Pixiv 原生标签或远端提交，保持「召回别名 / 展示译名 / 映射关系」三者分离。

## 失败与边界

- 源或目标词典未导入 → 明确报错，不产出空映射。
- CreatorArchive（pawchive/kemono/coomer）不参与跨站映射。
- 映射为 0 条时不写入新发布版（避免无意义版本）。
- 旧发布版没有 `dict_other_names` 表 → 查询侧探测表存在性，降级为仅名称/别名匹配。
