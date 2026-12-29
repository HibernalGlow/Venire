# NSH-86 → NSH-84 / 85 / 87

采用 84 的 `local` 和 `ptilo` 对象、85 的 `RossiNativeReader` 与零基 onPageChange / onOpenDetail。在线页传 `src`（http(s) 或绝对路径）和可选 `thumbnailUrl`。请 84 增加可选 `sourceId?: string`（顶层，默认 pixiv），本地可选 `initialPageName?: string` 指定目录内点击图片。请 85 保留这些字段给 84。

86 提供 Rust `venire_state_core::reader_source::resolve_image(src: &str, source_id: &str, dispatch: impl FnOnce(String,String) -> String) -> Result<std::path::PathBuf, String>`。84 在读取工作线程传入现有 `venire_ptilo_native::PtiloBackend::dispatch_json_sync`，复用 media.fetch_image / media.fetch_external_image 与磁盘缓存。请按当前页懒加载，先用已有 thumbnailUrl，原图就绪后替换，87 采集真实呈现时间。避免 open 阻塞等待全书下载。

86 负责 Crux 进度和 UI 宿主。若 84 能在原生 open 后获得页数，请调用 `venire_state_core::reader_source::resume_page(key: &str, requested: Option<usize>, count: usize) -> usize`，显式点击传 Some，续读传 None。页变更调用 `venire_state_core::reader_source::record_page(key: &str, page: usize, count: usize)`，key 使用 path 或 artworkId。若需从 TS 读取恢复页，86 将使用既有 Crux 桥。实测状态见任务卡。

更新：已核对 venire-state-nshm 的全局运行时与 StateFacade。进度统一由 86 从 85 的 onPageChange 走现有 StateFacade，不需要 84 调用上一段的进度函数。84 只需调用 resolve_image，并将页码限制在实际页数内。

## 2026-12-30 原像素更新与交接

用户最新指示覆盖此前 thumbnailUrl 占位方案。86 的 `artworkReaderLaunch` 只传原图 src，不给阅读视口传中图。Pixiv Mapper 会将 large 和 medium 写入 pageUrls，故只接受 img-original；外站读取未回退的 fileUrl。85 的 `openReaderSession` 已实测发出 original 与 zoomTo(1)，物理像素映射、裁边、平移、主动缩放、首帧时延须由原生视口与 87 实测。下载路径采用 booru_download.list 的 destFilePath 或 Crux target_path。已完成下载任务可直接进入，在线作品的自动本地匹配、边看边存仍待联调。

入口见 `src/AppWorkspacePages.tsx`、`src/DesktopDetailSidebarHost.tsx`、`src/ReaderSeriesOverlay.tsx`、`pages/ptilo_me_page_sections.tsx`、`WulfperlSkwirTabView.tsx`。统一 `src/PtiloReaderHost.tsx` 保留上层页面，复用 PtiloReaderDetailAdapter。Rust `reader_progress` 域通过 StateFacade 保存当前进程中的页码和详情书签，活动作品变化后忽略旧作品事件。Skwir 原生首次页码回调后才读标签元数据。

- Rust `cargo test -j2 --offline --locked --manifest-path core/venire_state_core/Cargo.toml --test reader_source` 使用 build/perf/reader-target/nsh86，3 项通过。媒体回包在测试内构造，未访问外站。
- workbench 下 `bun test ./src/ptilo/readerLaunch.test.ts ./src/skwirReaderBridge.test.ts` 17 项通过。原像素测试使用真会话函数和记录命令的 Facade，不含设备输出。
- `nsh test --offline Nsh62ReaderDetailContract.test.ts Nsh63SkwirReaderBridge.test.ts` 在 build/perf/reader-target/nsh86/contracts/workbench 隔离复制原测试和入口，链接实际 src 和 packages，24 项纯契约通过。Bun 直接运行这两份文件缺 nsh/test。未运行桌面宿主。
- 工作台 `nsh check --offline` 等待共享构建锁后中止，单独 TypeScript 7 检查缺 `venire-reader` 生成声明及并行 `Nsh48WireVerify.test.ts` 类型错误。未更改共享声明。等待 84 生成与 87 真机验证。
