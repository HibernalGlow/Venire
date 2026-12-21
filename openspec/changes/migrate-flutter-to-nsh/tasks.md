# Tasks

本清单待评审，所有任务都尚未执行。对应 [提案](proposal.md) 和 [设计](design.md)。**第一阶段只到第 6 组**。第 3、4 组可并行，第 5 组分别接到真实调用方。后续阶段按平台和入口分批启动，不因某一项通过就替换整套宿主。

桌面 POC-1、POC-2 可提前研究，产品验收按 Android 真机、macOS 同窗排序。POC-3 可沿用原呈现器。POC-4 属于后续独立研究。

**范围外（out of scope）** 包括本轮工程实施、提交、同步主规格、修改设计与迁移账本。后续实施仍不包含完整文件管理器、额外独立应用壳、业务源码副本或插件格式重写。

**验证命令约定**。从 Venire 根运行。现有命令用作回归基线，须在对应任务补齐新行为断言。含变量的命令为实施时的验证模板，变量由当期构建记录给出，无法运行或没有断言不得勾选。

- `$UI` 是待建 NSH 入口目录，`$ENTRY` 是其中实际 TSX 入口。`$IO`、`$PANEL`、`$CANVAS`、`$HOST` 分别指将来的文件适配、桌面面板、画布和目标宿主 Cargo 清单。通用核心不得依赖这些 UI 包。
- `$DEVICE` 为指定 Android 真机序列号，`$TARGET` 为 Rust 目标三元组。`$APK`、`$BIN`、`$APP` 分别为待验 APK、原生二进制和平台产物。`$E2E` 指将来随各任务补入的该平台真实宿主测试入口，按场景名调用，须记录实际执行命令、可见结果和失败退出码。禁止把占位命令当作已有测试。
- 每项按平台保存版本、实际后端、输入、结果与回退，视觉证据使用既有 `docs/parity/reports/` 和 `docs/parity/screenshots/`。每个子仓先维护自己负责的规格、测试和入口，根仓保留装配契约与联测结果。

## 1. 第一阶段准备与可回退的内嵌入口

- [ ] 1.1 在既有测试体系内补充真实宿主用例入口，按平台调用原生输入与断言，记录设备、构建、场景、截图和退出码。用 `"$E2E" --list` 核对已注册用例，执行 `"$E2E" missing-scenario` 应返回失败，不允许空跑通过。Unknown/Needs Verification
- [ ] 1.2 固定 Android 和 macOS 旧版样本，逐项列出 Reader 模式、来源、进度、选图、导入与编辑动作，保存同书数据、两套主题截图和设计第 7 节的评测约定。用 `(cd vendor/rossi && flutter test test/workspace/file_manager_card_test.dart test/local_comic test/comic_read test/reader)` 核对基线并单列既有失败。Unknown/Needs Verification
- [ ] 1.3 在公共契约定义选择、阅读、会话代次、焦点、取消与回执，分别控制文件后端、选择器 UI、Reader 页面和呈现器，初始关闭。用 `flutter test flutter/packages/venire_runtime/test/module_registry_test.dart` 验证懒初始化、并发首用、失败隔离和旧路由回退。Unknown/Needs Verification
- [ ] 1.4 用 `nshm` 组织共享类型、样式和页面导出，记录依赖锁定与跨仓入口，禁止业务横向依赖。分别在独立和聚合调用方执行 `(cd "$UI" && nsh check && nsh build "$ENTRY" --release)`，对比公开导出、主题上下文和模块来源。Unknown/Needs Verification
- [ ] 1.5 先在统一壳挂 Android 内容区。用 `adb -s "$DEVICE" shell getprop ro.product.model` 记录设备并执行 `"$E2E" android-embed`。对照合成方式、滚动、双指、返回、旋转、键盘、恢复与反复挂载。对横屏详情和 Reader 分别记录图像标识、可见范围、截图和采样区，定位历史错图。Unknown/Needs Verification
- [ ] 1.6 再在原 macOS 窗口挂 AppKit 视图。用 `task dev:unified MODE=debug` 与 `"$E2E" macos-embed` 检查缩放、跨屏、拖放、触控板、IME、弹层、读屏、焦点和拆装。两端共有行为通过后才固定公共嵌入接口。Unknown/Needs Verification
- [ ] 1.7 在调试包联调 Dart 与业务 TSX，启动 `(cd "$UI" && nsh dev "$ENTRY" --server-only --port 8790)`，Android 调试机使用 `adb -s "$DEVICE" reverse tcp:8790 tcp:8790`。用 `"$E2E" dual-reload` 分别保存、同时保存、断线重连和强制重挂，核对会话、草稿、订阅数与旧回包，测试后只撤销本次创建的转发。Unknown/Needs Verification

## 2. 第一阶段共用的主题、数据和插件

- [ ] 2.1 盘点两个首期入口实际使用的 VenireDesignSystem 控件，标出 `nsh/base` 行为、语义令牌、差异和责任包。以 `task verify:ui-design-system` 和 `(cd "$UI" && nsh test)` 检查图标、按钮、列表、缩略图、进度、弹层与加载空错态，逐个核对焦点、辅助功能和减少动效。Unknown/Needs Verification
- [ ] 2.2 接入原主题快照、语言与偏好修订。用 `flutter test flutter/apps/unified/test/unified_preferences_test.dart` 和 `"$E2E" theme-switch` 检查两主题深浅色、字体缩放、方向、动态色、切回设定、冷启动与回退。已打开面板同步更新，原图颜色不变。Unknown/Needs Verification
- [ ] 2.3 将 UI 与 Breeze 运行时分开链接。每个目标用 `nm -g "$BIN"` 或对应平台符号工具及 `"$E2E" runtime-isolation` 核对真实入口、两种装载顺序、回调与释放。复现 UI 重建 20 次且插件状态保留，无法隔离则阻止该组合进入发行。Unknown/Needs Verification
- [ ] 2.4 保留 rquickjs 包格式、常驻加载、旧回调、字节码失效回源、更新回退和任务组。用 `cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p breeze-core` 与 `"$E2E" breeze-reader` 验证搜索到章节、CBOR 取图、断网缓存、卸载取消及越权拒绝。Unknown/Needs Verification
- [ ] 2.5 让宿主复用同一 Ptilo 路由与共享状态。用 `flutter test bridges/ptilo_bridge/test/ptilo_backend_router_test.dart` 和 `"$E2E" service-reconnect` 检查 Rust 优先、异步调用、旧前缀兼容、账号隔离、写回丢失对账与重挂不重复提交。Unknown/Needs Verification
- [ ] 2.6 P0 · 在共享层直接使用 `nsh/base` 的工具条、按钮、进度、滑杆、树与可调整面板。用 `(cd "$UI" && nsh check && nsh test)` 和 `"$E2E" nsh-base-controls` 验证 Reader 与选择器的触控、焦点、读屏、双主题与原交互，记录无法直接复用的行为。Unknown/Needs Verification
- [ ] 2.7 P0 · 在桌面公共层按设计第 4 节选用 GPUI Component / Base，核对虚拟列表、地址导航、菜单、拖宽和弹层。用 `cargo tree --manifest-path "$HOST" --target "$TARGET" -e features` 检查 Kit、NSH 与面板只启用同一套 GPUI Fast，再用 `"$E2E" gpui-controls` 核对双主题、快捷键、虚拟化与焦点恢复。Unknown/Needs Verification

## 3. 第一阶段 1A · Skwir 文件核心与选择器

- [ ] 3.1 固定 Skwir 版本、许可和补丁清单。提取最小读取、身份、监听及调度依赖，剥离桌面回收站、完整工作区和无关功能。以 `cargo tree --manifest-path "$IO" --target "$TARGET"` 及 `cargo check --manifest-path "$IO" --target "$TARGET"` 分别核对 Android、macOS 与 iOS，记录每端结果和依赖差异，移动图中不得有 GPUI。Unknown/Needs Verification
- [ ] 3.2 对接位置与读取契约。用 `cargo test --manifest-path "$IO"` 覆盖首批增量、可见项补全、事件积压、改名、硬链接、卷离线、同名替换、超时和取消。已关闭列表不得接收旧结果。Unknown/Needs Verification
- [ ] 3.3 对接 Freya 已有根和平台授权。用 `cargo test --manifest-path core/freya_download_core/Cargo.toml` 与 `"$E2E" scoped-files` 检查普通路径、SAF、MediaStore、无随机读、授权撤销与重新授权。验证访问范围、空间不足、临时文件清理和历史根可重解析。Unknown/Needs Verification
- [ ] 3.4 提取无窗口的选择会话，沿用 Skwir 请求、过滤、选中、命令准入与一次答复语义。用 `cargo test --manifest-path "$IO"` 加入单选、目录、多图顺序、非法类型、取消竞态及快捷键绕过隐藏操作的负例。Unknown/Needs Verification
- [ ] 3.5 优先移植原地址栏和列表到同一 GPUI Fast 依赖，清点上游补丁。用 `cargo tree --manifest-path "$PANEL"` 与 `cargo test --manifest-path "$PANEL"` 核对单套类型、事件循环与组件来源。在 GPUI 宿主同窗检查裁剪、预览、焦点和释放，记录可复用边界。Unknown/Needs Verification
- [ ] 3.6 用 `"$E2E" macos-picker-host` 单独判断原面板能否作为 Flutter 现有窗口的子视图。确认取消不能关闭主窗，反复挂载后窗口、焦点和监听数恢复。若需第二主循环或只能另开窗口，记录阻断点并选择 TSX 适配，不标为原 UI 已嵌入。Unknown/Needs Verification
- [ ] 3.7 为 Android 和需适配的平台制作同一 Skwir 选择模型的 TSX 视图。用 `(cd "$UI" && nsh test)` 与 `"$E2E" picker-touch` 核对窄屏位置导航、筛选、虚拟列表、网格、预览、触控、键盘、取消与权限恢复，和原组件路径对照相同的选择结果。Unknown/Needs Verification
- [ ] 3.8 在 Rossi 文件卡片接入选择并先交给旧 Reader。用 `(cd vendor/rossi && flutter test test/workspace/file_manager_card_test.dart test/workspace/file_manager_tab_session_store_test.dart)` 与 `"$E2E" picker-old-reader` 检查穿透与强制进目录、指定图片、归档、相邻书、重复点击和原位置恢复。Unknown/Needs Verification
- [ ] 3.9 在书架和编辑页接入归档、目录与指定章节多图导入。用 `(cd vendor/rossi && flutter test test/local_comic)` 和 `"$E2E" picker-import` 检查选中顺序、单次导入、取消无副作用、兼容缓存清理与备份导出不变。Unknown/Needs Verification

## 4. 第一阶段 1B · NSH Reader

保留原任务编号。4.9–4.11 的抽取与缓存试验先对照 4.3 基线，再用 4.6 回放。桌面呈现按 4.5 → 4.12 → 4.13 验证。各候选完成适用的恢复测试后，统一在 4.8 判定是否切换。

- [ ] 4.1 固定旧来源及单一阅读会话，接入 NSH 页面、工具栏、进度、抽屉、偏好和可见画布。用 `(cd vendor/rossi && flutter test test/reader/embedded_reader_navigator_test.dart test/comic_read/comic_read_preference_test.dart)` 与 `"$E2E" old-picker-new-reader` 验证原路由接管、六种模式与返回。仅替换工具栏不得通过。Unknown/Needs Verification
- [ ] 4.2 继续由 Wulfperl 生成页序并解码。用 `cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl` 与 `cargo test --manifest-path "$IO"` 对照散图、混合媒体、目录递归、超限报错、符号链接、CBZ/CBR、损坏文件、页表、字节、像素和断点。Unknown/Needs Verification
- [ ] 4.3 对现有 A 路径记录实际命中。用 `"$E2E" reader-baseline` 输出同机冷暖数据、帧轨迹和截图。区分 Metal 输出命中、源复用、分块、灰度和 wgpu 回读，分别报告源上传、同步等待、GPU 完成、合成与显示时间，标出代理指标。Unknown/Needs Verification
- [ ] 4.4 在 B 路径注册原生 NSH 画布，测 Flutter 内嵌和独立根。用 `cargo test --manifest-path "$CANVAS"` 与 `"$E2E" reader-native` 检查 4K、5K/6K 输出像素、透明边缘、色彩、遮挡、旋转和尺寸变化，记录真实渲染目标。Unknown/Needs Verification
- [ ] 4.5 POC-1 · 先用 `"$E2E" reader-gpui` 在 C 路径验证单张 4K 的常驻与复用。核对 32BGRA 与 420f 限制，macOS 优先验证原生视图合成。Linux 核对同设备写入，Windows 核对平台合成，两者单测视口回读。用 `cargo tree --manifest-path "$CANVAS" --target "$TARGET"` 核对 wgpu 版本边界。仅能逐帧重传原图时停止对应候选并记录原因。Unknown/Needs Verification
- [ ] 4.6 POC-3 · 复用 Wulfperl 和现有调度器，在 16 GB 设备用 `"$E2E" reader-stress` 回放至少 100 页的 CBZ、AVIF、JXL 样本 30 分钟。覆盖快翻、反向、跳页、连续缩放、长图、双页、OCR、翻译、超分、调整与隐藏恢复。对比预热后各轮 RSS、GPU 驻留、在途字节和命中率，要求预算内无持续增长、无同键重复并发解码、旧帧覆盖或隐藏空转。Unknown/Needs Verification
- [ ] 4.7 注入设备丢失、首帧超时、后台重建和黑帧。用 `"$E2E" reader-resume` 检查最多一次重建、恢复同页方向与缩放中心、旧引用单次关闭，无法内页回退时原路由仍可读。Unknown/Needs Verification
- [ ] 4.8 在相同发行条件执行 `"$E2E" reader-compare`。按设计第 7 节分组对比首帧、翻页、输入的 P50/P95/P99、超帧、耗电、温升、内存、复制字节和画质，单列缺失证据。未通过预定阈值保留原默认。Unknown/Needs Verification
- [ ] 4.9 P0 · 固定设计第 7.4 节的 Lumia 提交、MIT 声明和来源清单，先尝试抽取可见块、层级与裁剪纯函数。用 `cargo tree --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl` 和 `cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl` 对照 1025 × 769、旋转、双页、条漫、非整数缩放与滤波留边。核对末行末列无漏绘、共边无重复，记录取舍与补丁，不引入 UI 或整图栅格落盘。Unknown/Needs Verification
- [ ] 4.10 P0 · 在原任务许可和预取策略上试验 Lumia 的在途字节许可、代次取消及预览保留。用 `cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl -p rossi_gpu_present` 回放超预算、错误退出、反向拖动和同源重挂。验证许可归还、可见块优先、仍需工作不重复、热点与淘汰顺序、GPU 完成前不复用。Unknown/Needs Verification
- [ ] 4.11 P0 · 对图标与缩略图直接使用或扩展 GPUI `ImageCache`。用 `cargo test --manifest-path "$PANEL"` 与 `"$E2E" image-cache` 检查 Resource 命中、其他来源绕行、同名替换、并发取消、滚动淘汰与 `cx.drop_image`。关联 Reader 解码计数，证明同键合并、不同变体隔离，CPU、在途和 GPU 分开计量。Unknown/Needs Verification
- [ ] 4.12 POC-1 · 4.5 通过后执行 `"$E2E" reader-gpu-limits`。测 10000 × 8000、4000 × 20000、单边 16384 / 16385 和奇数尺寸，检查整图与分块画质、透明、色彩、接缝、设备恢复、复制字节及峰值。120 Hz 连续平移缩放时按设计记录源驻留且输出未命中的提交至 GPU 完成 P95，目标 < 3 ms。实际显示另报，缺证不放行对应快路径。Unknown/Needs Verification
- [ ] 4.13 POC-2 · 在通过呈现验证的桌面画布上经 `AppView::register_component` 挂载 `NativeComponent`。用 `"$E2E" reader-overlay` 核查 TSX 工具条与侧栏、空白穿透、按钮、拖出边界、滚轮、分屏裁剪、焦点、重挂和无背景模糊的显示效果。每个手势由预期区域处理一次，失败回退并复查同页状态。Unknown/Needs Verification
- [ ] 4.14 P1 · 以 `"$E2E" reader-compare` 的相同样本对照 SimpleImageViewer 的 Tiles 与重试、sriv 的纹理驻留、ComicRD 的进度与来源、ViewSkater 的预取窗口和上传节流。逐项记录差异及是否值得采纳。P2 仅记录 mcomix-rs 的阅读业务与 tpt-view 分块内核，Tileink 保持观察。对照项目不作为发行依赖或放行前提。Unknown/Needs Verification

## 5. 第一阶段 1C · 两项联测

- [ ] 5.1 执行 `"$E2E" picker-reader-matrix`，对同一数据回放四种新旧组合。指定散图打开、目录或归档续读、翻页缩放、返回原筛选与焦点、重启后重开。分别关闭选择器、读取后端、页面及画布开关，验证引用可恢复、进度不丢、导入不重复。Unknown/Needs Verification
- [ ] 5.2 验证 Ptilo 手机原位与桌面中央阅读区。用 `flutter test flutter/modules/module_rossi/test/rossi_reader_lane_handoff_test.dart flutter/modules/module_rossi/test/reader_profile_origin_test.dart` 和 `"$E2E" source-handoff` 检查来源委托、历史分账、Keep、收藏、下载优先和成功接管才按站点保存一次。Unknown/Needs Verification
- [ ] 5.3 保留 Flutter 泳道与气泡，执行 `task test:swimlane`、`task test:bubbles-rust` 和 `"$E2E" retained-workspaces`。从搜索中段打开画师及作品，变换泳道和气泡后逐层返回。双热更新、后台和隐藏期间确保单一焦点与一次返回。Unknown/Needs Verification
- [ ] 5.4 用 `(cd "$UI" && nsh test --target web && nsh package --target web)` 验证相同 TSX 页面在浏览器中的尺寸、主题、导航和空错态。明确标注 GPUI、GPU、授权与插件替身，防止生产读写。保留原 Flutter Web 入口。Unknown/Needs Verification

## 6. 第一阶段发布判定

- [ ] 6.1 在 `"$E2E" visual-pairs` 中为两页、两套主题、深浅色与关键尺寸形成真实对照。核对 `venire.DESIGN` 的字体、形状、动画、焦点和辅助功能，记录每组 added、removed、modified 和 regression。单列原 GPUI 组件与 TSX 移植，不把预览当真机。Unknown/Needs Verification
- [ ] 6.2 为受影响的迁移项补齐后端、桥接、UI 覆盖和新宿主识别的负例。以 `task verify:migration` 核查源码、真后端、行为报告和成对截图，保留 CMP 与 Flutter 对照并附 NSH 证据。工具未覆盖 TSX 时保持未验证，按实际 VERIFIED / TOTAL 汇报。Unknown/Needs Verification
- [ ] 6.3 执行 `task build:apk`、`unzip -l "$APK"` 与 `task build:macos`，核对版本、目标 ABI、R8、原生依赖及资源。用 `"$E2E" release-offline` 复测两端真实包内双运行时、离线打开、无开发服务和回退，逐端给出启用或保留原默认的结论。Unknown/Needs Verification

## 7. 第二阶段 · 扩展业务页面与文件服务

- [ ] 7.1 迁移外观设置与真实偏好写回。用 `task test:expressive-settings` 和 `"$E2E" appearance` 检查跨工作区同步、错误还原、重启与退回旧页。Unknown/Needs Verification
- [ ] 7.2 按单个路由依次适配标签、插件管理、站点与详情，每次用 `(cd "$UI" && nsh test)` 和 `"$E2E" route-parity` 核对真实读写、账号、插件更新、异常恢复、截图与退回。未验收路由沿用原入口。Unknown/Needs Verification
- [ ] 7.3 将剩余书架、下载和历史定位消费者逐个切至同一文件服务。用 `cargo test --manifest-path core/freya_download_core/Cargo.toml` 与 `"$E2E" download-roots` 验证原根、双交付策略和可见性，禁止复制注册表。Unknown/Needs Verification
- [ ] 7.4 每次只迁一类文件写操作。用 `cargo test --manifest-path "$IO"` 和 `"$E2E" file-conflicts` 核对只读限制、身份复核、同名冲突、跨卷失败、撤销和结果对账。未支持回收站时不得永久删除。Unknown/Needs Verification
- [ ] 7.5 逐项清点旧目录树、命令与文件操作调用者。用 `rg 'file_manager|file_tree|folder_tree|file_ops' vendor/rossi/rust vendor/rossi/lib` 配合 `cargo test --manifest-path vendor/rossi/rust/Cargo.toml -p wulfperl` 确认两种宿主均不再依赖后才移除冗余逻辑。Unknown/Needs Verification
- [ ] 7.6 POC-4 · 在 10 万项隔离图库上用 `"$E2E" freya-index` 测 Freya 现有 SQLite 与 Roaring 位图，核对 Danbooru 交并、排除和蕴含查询的结果集。记录建库、冷启动、热态解析至结果 ID 集的 P95（目标 < 10 ms），对照全量重扫验证改名、跨卷移动、同名替换及 Sidecar 双向同步与冲突。结果不一致或丢失修改则保留现有实现，不阻塞首期。Unknown/Needs Verification

## 8. 第三阶段 · 工作区

- [ ] 8.1 在 NSH 接管布局前对照泳道纯算法。用 `task test:swimlane` 与 `"$E2E" lane-layout` 回放相同输入，比较调序、拖宽、独占、恢复、驻留和焦点，切换后只保留一个布局计算者。Unknown/Needs Verification
- [ ] 8.2 复用气泡核心接入 TSX。用 `task test:bubbles-rust` 和 `"$E2E" bubbles` 验证轻点与拖动、吸附、关闭、返回和撤销。Unknown/Needs Verification
- [ ] 8.3 迁移保活导航和多窗口装配。用 `"$E2E" workspace-shell` 核对两工作区、Ptilo 13 个 Tab、三类尺寸与不同泳道宽度。注册异常不得影响另一模块，独立版和嵌入版使用同一业务入口。Unknown/Needs Verification

## 9. 第四、五阶段 · 平台宿主与退役

- [ ] 9.1 每次选择一个实际发行目标，用 `cargo check --manifest-path "$HOST" --target "$TARGET"` 与 `"$E2E" platform-host` 验证设计第 3 节的窗口、消息循环、输入、签名、权限和无障碍。iOS 另测真机，Windows 验证 DPI 与子窗，Linux 分别记录 Wayland 和 X11。Unknown/Needs Verification
- [ ] 9.2 逐个转交深链、文件关联、通知、系统 UI、后台任务和旧插件回调。用 `"$E2E" host-services` 验证无 Dart 环境下的读取、写入、取消、共享播放器和小说进度。Unknown/Needs Verification
- [ ] 9.3 用 `"$E2E" upgrade-rollback` 在隔离数据副本上验证旧签名包升级、冷启、退回和再升级。核对偏好、阅读进度、下载队列和插件仍可用，缺少回退证据时禁止移除旧壳。Unknown/Needs Verification
- [ ] 9.4 用 `"$E2E" inspect-package "$APP"` 检查候选包不含 Flutter Engine 和切换前的页面绑定，再跑 `"$E2E" all-routes`。逐端记录发行决定与未覆盖事项，保留其他平台及子仓所需依赖。Unknown/Needs Verification
