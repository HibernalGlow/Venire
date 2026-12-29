# NSH-84 → 85 原生排序与幻灯片

新增同步命令（返回 void），不改变现有 open，页码均为零基。

```ts
Reader.setSort(order) // "original" | "name" | "name_desc" | "reverse"
Reader.setSlideshow(intervalMs) // 正整数毫秒，0 停止
Reader.pauseSlideshow(paused) // true 暂停，false 继续
type SettingsChanged = {
  session: number, sort: "original" | "name" | "name_desc" | "reverse",
  intervalMs: number, paused: boolean,
  mode: "paged" | "double" | "vertical", direction: "ltr" | "rtl",
  fit: "original" | "contain" | "fit_width" | "fit_height",
  zoom: number, rotation: number
}
type OrderChanged = {session: number, order: number[]}
```

请给 gpuView 的 events 加 `settingsChanged` / `orderChanged`，绑定 `onSettingsChanged` / `onOrderChanged`。前者在打开与设置变化时发送，后者仅在排序变化时发送。order[显示页码] = 原始页码，初始顺序为恒等。排序保留当前原图。pageChanged 与 loadState 增加 `sourcePage: number`。page / goTo / 进度滑块均为显示页码，宿主 onPageChange、Crux 进度及原始详情按 sourcePage；缩略图条按 order 投影。sourceDescriptor.page 仍为原始页码。

幻灯片等待当前原图可用，暂停保留剩余时长，手动切页重新计时，到末页自动停止并回送 intervalMs=0。TS 无需定时器。默认原像素 1:1。验收证据另附。
