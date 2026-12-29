# NSH-84 → 85 / 86 / 82，Reader Facade v1

目标契约，验证状态见 NSH-84。由 84 注册 `nsh/workbench/ext/venire-reader` 与 workbench 的 nsh.json 依赖。85 负责 TSX 视口与手势绑定。

```ts
import { Reader } from "venire-reader"
// 同步命令，单个活动阅读器。页码从 0 起。open 只排队，读档和解码在后台。
Reader.open({ kind: "local", path, page: 0 }) // 返回 number session，0 表示描述错误
Reader.open({ kind: "ptilo", artworkId: "123", pages: [{src, thumbnailUrl}], page: 0 })
Reader.goTo(page)
Reader.next()
Reader.prev()
Reader.setMode("paged") // paged | double | vertical
Reader.setDirection("ltr") // ltr | rtl
Reader.setFit("contain") // contain | fit_width | fit_height | original
Reader.zoomTo(2)
Reader.rotate(90) // 增量，90 的整数倍
Reader.close()
const Viewport = gpuView<{
  session: number, panX?: number, panY?: number, scrollY?: number, pinch?: number,
  loupeX?: number, loupeY?: number, loupeSize?: number, transitionMs?: number
}, {
  pageChanged: {session:number, page:number, pageCount:number},
  loadState: {session:number, state:string, page:number, pageCount:number},
  zoomChanged: {session:number, zoom:number},
  error: {session:number, message:string}
}>("venire-reader/viewport", {
  props: ["session","panX","panY","scrollY","pinch","loupeX","loupeY","loupeSize","transitionMs"],
  events: ["pageChanged","loadState","zoomChanged","error"]
})
```

挂载时绑定 open 返回的 session。loadState 取 loading / ready / error。位移与放大镜坐标为视口逻辑点，scrollY 向下为正，pinch 为相对 zoom 的倍率（默认 1），loupeSize 为直径（0 关闭）。连续输入直接绑定 AnimatedNode，禁止每帧调 Reader。86 请在专属交接给出 Rust 在线图源解析接口，src 可传本地缓存路径，不能传数据 URI。82 注意 NSH 0.11.1 公开 on_gpu_done，实际 swapchain present 需宿主观测。
