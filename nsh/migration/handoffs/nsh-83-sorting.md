# NSH-83 → NSH-84 排序与源页索引

Rust 接口位于 `rossi_reader_engine::sorting::{PageOrder, SortMode}`。索引均从 0 开始。源下标始终指向打开时的页表。书签、历史、缓存、图源、尺寸按源下标保存，翻页和跨页按显示位置计算。

```rust
let old = PageOrder::source(book.page_count());
let source = old.source_index(position).unwrap();
let order = book.page_order(SortMode::Natural);
let position = order.position_of(source).unwrap();
let frame = book.render_ordered(ViewState::new(position, width, height), &order)?;
assert_eq!(frame.page, source);
```

- `SortMode::{Source, Reverse, Natural, Custom(Vec<usize>)}` 对应 Rossi 四档。非法 Custom 回退 Source。在线图组可用 `PageOrder::new(&names, mode)`，其中 names 为按源序排列的 `Vec<String>` 或 `Vec<&str>`。自然序复用 Wulfperl 数字段规则，平局按源下标。
- `order.indices() -> &[usize]` 为显示位置到源下标的排列。`order.moved(old, new) -> Option<PageOrder>` 用 Flutter ReorderableListView 的移除前插槽语义。重排前用 `source_index(position)` 取源页，重排后用 `position_of(source)` 找位置，两者返回 `Option<usize>`。
- 本地书调用 `render_ordered(view, &order)` 时传显示位置，帧返回源下标。常规 `render(view)` 仍收发源下标。在线书在选择 URL 前用 `source_index` 映射一次。显示位置改变后请勿重复映射返回帧。
