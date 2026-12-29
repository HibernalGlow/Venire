# NSH-85 控件回送证据

供总控合并，沿用正式账本编号。位置相对 `nsh/packages/reader-kit/src/rossi/`，原生接口见 `nsh-84-controls.md`。各项均未取得截图、性能或完整迁移验收，未写正式账本。

| 编号 | 生产路径及证据 | 缺口 |
|---|---|---|
| rossi-14 | `RossiNativeReader.tsx` 在 settingsChanged 校验会话后显示 mode、fit、direction、rotation、zoom | 模式跨会话恢复未实测 |
| rossi-15 | `rossi_native_session.ts::receive` 仅在源页变化时向宿主发出 sourcePage。测试 sort retains the original identity | 需跨宿主重开实测 |
| rossi-24 | `readerThumbs` 按 order[显示页] 访问源页，测试 thumbnail rows resolve source indices lazily | 仅四档排序，未接自定义拖动 |
| rossi-29 | `RossiReaderTopBar.tsx` 驻留 3、5、10 秒及停止走 Reader.setSlideshow | 末页策略由 84 停止，未接下一章与循环 |
| rossi-30 | `RossiNativeReader.tsx` 不在 TS 启动下一页计时器，84 tick 等待原图 | 见 84 离屏测试，真实网络待验 |
| rossi-31 | pauseSlideshow(true/false) 接暂停及继续，settingsChanged.paused 和 intervalMs 控制暂停、恢复、停止入口。测试 slideshow dwell, pause, resume and stop | 无连续倒计时进度，未测后台恢复 |
| rossi-32 | `showTop` 与 `showBottom` 分开控制原生透明度和点击区域 | 待真机测遮挡和键盘焦点 |
| rossi-35 | 未开始。现有 ReaderModule 只提供 prev、next、goTo。专属请求见 nsh-85-controls-api.md | 需 Rust 返回历史前进与后退目标、可用状态。未在 TS 建历史栈 |
| rossi-38 | `RossiReaderTopBar.tsx` 以 activePanel 切换排序、幻灯片和变换面板 | 未验证全布局截图 |
| rossi-39 | 栏和计数器使用显示页，宿主回调使用源页。测试 sort retains the original identity | 双页计数待验 |
| rossi-46 | `onSetSort` → Reader.setSort(original/name/name_desc/reverse)，settingsChanged.sort 选中对应按钮 | 排序偏好持久化未接 |
| rossi-47 | 默认 original + 1，Mod+0 和适配回原像素路径不变。测试 explicit fit clears previous zoom | 两端屏幕物理像素待验 |
| rossi-48 | `rotationDeg` 使用原生角度，复位发送当前角度的负值 | 未完成真机方向切换验证 |
| rossi-49 | 双页和条漫由 settingsChanged.mode 显示 | 首页单独与章节边界未接 |
| rossi-50 | 方向由 settingsChanged.direction 显示，List.inverted 镜像缩略图 | RTL 双页实机未验 |
| rossi-52 | `rossi-pin-top` 切换会话内固定顶栏 | 未持久化 |
| rossi-53 | 顶栏更多和移动设置共用 settings，复用 M3 filter Chip | 设置尚未覆盖全功能 |
| rossi-58 | `rossi-pin-bottom` 切换会话内固定底栏 | 未持久化 |
| rossi-60 | `RossiReaderBottomBar.tsx` 本地页数与线上页列表都能切换条带，设置中同步开关 | 需图像资源 |
| rossi-61 | 底栏设置在隐藏顶栏时重新显示设置面板 | 需实测小窗和横屏 |
| rossi-63 | 详情与书签回调均传源索引 | 宿主需要注入书签读写，详情返回跳页需要按源索引定位 |
| rossi-64 | 滑块只在 onChangeEnd 提交显示索引给 goTo。测试 NSH-84 renderer registration | 需设备拖动验证 |
| rossi-67 | List 按需获取源页缩略图地址，按显示位置定位。缺图显示页码，原生条带不取原图。测试 thumbnail rows resolve source indices lazily | 86 当前未提供 thumbnailUrl，本地无原生缩略图查询。Wulfperl FFI 忽略 max_width，故未用其渲染整页 |

后台验证使用真实生成的 venire-reader.d.ts，定向 TypeScript 通过。Bun 在本目录运行 `bun test ./rossi_native_session.test.ts ./rossi_reader_bars_theme_contract.test.ts`。工作台离线检查刷新了原生声明，基础 facade 兼容修复后复查 TypeScript，仍有 HexFixBatch1、Nsh42MobileParity、Nsh46LayoutBounds、Nsh48WireVerify 共 7 处外部测试类型错误。
