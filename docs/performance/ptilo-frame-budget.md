# Ptilo 帧预算与省电验收

设置路径：**设置 → 外观 → 性能模式**。默认偏好为 120 Hz。当前屏幕报告 60 Hz 或更低（含 59.94 Hz），或 Android 开启系统省电时，自动启用 60 Hz 档的帧预算和缩略图/头像解码策略。自动降档不会写入设置；屏幕恢复高刷且 Android 退出系统省电后，自动恢复已保存的流畅档。手动选 60 Hz 则保持省电档。切换不会影响详情或阅读器解码，也不会重设全局 Flutter 图片缓存。

Android 只请求当前窗口、同一物理分辨率下不超过保存偏好的刷新率。系统省电期间或切走 Ptilo 后，释放窗口请求，由系统决定刷新率。观测到 60 Hz 不会反向锁定 Android 窗口为 60 Hz。macOS 等其他平台不修改系统刷新率，按当前 Flutter View 所在屏幕应用策略。

## 真机 A/B

在支持 60/120 Hz 的 Android 真机上使用相同账号、亮度、网络、内容和初始缓存；每档先预热，再依次测试发现/推荐瀑布流连续滚动、多图轮播、详情打开和关闭。不要在 Debug 构建上比较。记录系统省电档、温度和屏幕实际模式：

```sh
cd flutter/apps/unified
flutter run --profile -d <device> --dart-define=VENIRE_ENTRY=ptilo \
  --dart-define=PTILO_FRAME_TRACE=true
```

另一个终端按场景记录：

```sh
adb logcat -v brief -s flutter | grep PtiloFrame
adb shell dumpsys display | grep -E 'mActiveModeId|renderFrameRate'
adb shell dumpsys meminfo com.hibernalglow.venire
```

- `PtiloFrame` 每 120 个 Flutter 帧输出窗口的 build/raster/total P95 和任一阶段超过目标预算的帧数。切档后先舍弃过渡窗口。120 Hz 预算为每阶段约 8.33 ms；60 Hz 为约 16.67 ms。`totalSpan` 作为延迟单独观察。
- 刷新率不等于应用呈现帧率。持续滚动时用系统 FrameTimeline/SurfaceFlinger 实测呈现间隔，再确认 120/60 Hz 档的帧率与丢帧；静止时不应为维持数字而主动出帧。
- 重复相同滚动路径，记录稳态和峰值内存；功耗与温控另作等长运行比较。缩略图解码上限是实现约束，不是整机 RSS 或续航结果。
- 检查双向切档、重启恢复、后台恢复、切至 Rossi 后恢复系统策略，以及不支持 120 Hz 的屏幕不切分辨率。未取得真机呈现证据前，不标记持续 120 FPS 达标。
- 保持偏好为 120 Hz，开启/关闭 Android 系统省电，或在 macOS 上把窗口移到 60 Hz 屏再移回高刷屏。检查设置选项未变、自动省电提示和帧预算同步切换。再手动选 60 Hz 并重复，确认省电档始终生效。
