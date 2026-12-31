# NSH-85 阅读器缩略图和全部页面

关联 rossi-41、rossi-60、rossi-64、rossi-67。按用户最新要求，移动端从底部进度区向上滑一次就进入总览，包括缩略图条尚未展开时。桌面点击网格页码按钮直接打开总览。缩略图条仍可独立显隐。总览选页后关闭并复用跳跃历史。

对照 vendor/rossi/lib/page/comic_read/widgets/chrome 下的 reader_page_overview_sheet.dart、bottom_thumbnail_strip.dart 和 controls/slider.dart，以及 workspace/widgets/cards/page_list_card.dart。RossiPageOverview 保留宽屏居中 780 上限和 82% 高度，窄屏底部 84% 高度，提供三种视图、页码和文件名筛选、页码输入、百分比定位、当前页标记和多章节入口。这里只覆盖漫画分页，动图逐帧总览未纳入。

详情页 imageDetail 通过 readerLaunch 传递同一份已解析图片或 Breeze 引用。单章节且正文页数能核对时按位置复用，独立封面不参与编号。有多章或预览条数无法确认时回退当前章节。Rust reader_preview 管理手势、匹配、阅读顺序和定位。venire-reader 的 ReaderPreview 通过同一会话读取本地压缩包、当前帧或远端缓存。底栏、滑动浮窗和总览共用 RossiPageThumbnail。并发上限 3，生成图长边最多 320，单会话保留 96 项。按可见范围挂载，关闭后释放生成的文件，详情缓存由原所有者管理。

无界面验证使用当前工作树。Rust core 4 项、默认和 image-viewport 各 3 项、额外契约和排序 6 项通过。覆盖真实 demo.cbz、55 页合成图片的像素与尺寸、缺失和损坏缩略图、原图保留、缓存路径复用、跨会话隔离、反向排序、中文文件名及原生模块导出。Bun 10 个文件 96 项通过。基于实际生成声明的 Reader 类型检查通过。临时模拟回调验证 995×800 桌面和 393×852 手机布局参数及选页，模拟详情缓存验证有无封面时的 55 页对齐。with-full GPUI 宿主编译成功并已更新 profiles 缓存。需新进程加载。完整工作台类型检查仍有详情 Canvas、事件属性和其他模块错误。

按桌面隔离规则未启动图形应用，未实测原站 55 页、触摸手势冲突、主题截图或 GPU 帧耗时。保留 PARTIAL，reader-feature-ledger 统计 VERIFIED 0 / 105，未改共享账本。
