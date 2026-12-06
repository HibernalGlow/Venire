# 旧 Flutter 路径回查

以下仅是“历史删除行出现过、现有目标生产源码未再匹配同字面 selector”的回归排查线索；改名、移到其他仓、动态键或废弃测试标识都可能触发。不是已丢失功能清单。可用 `git show <提交> -- <路径>` 看移除前后。

| 旧标识 | 含删除行的提交 | 当时文件 |
|---|---|---|
| `booru_edit_${src.descriptor.id}` | `2e04ac8161` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_system.dart` |
| `booru_verify_${src.descriptor.id}` | `2e04ac8161` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_system.dart` |
| `following_artist_rail` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart` |
| `following_rail_artist_$aid` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart` |
| `following_recommended_more_chip` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_following_view.dart` |
| `me_header_subscription_btn` | `9601a2dc11` | `flutter/modules/module_ptilo/lib/src/ptilo_me_page.dart` |
| `mobile:${tab.name}:$selected` | `068245025b` | `flutter/modules/module_ptilo/lib/src/ptilo_navigation_shell.dart` |
| `mute_ctx_${ctx.$1}` | `2e04ac8161` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_system.dart` |
| `net_pixiv_policy_${item.$1}` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_network_settings_pane.dart` |
| `net_transport_${mode.name}` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_network_settings_pane.dart` |
| `ptilo_open_window_${module.descriptor.id}` | `068245025b` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_view.dart` |
| `ptilo_pin_shortcut_${module.descriptor.id}` | `068245025b` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_view.dart` |
| `settings_floating_stage_${item.$1}` | `2e04ac8161` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual.dart` |
| `settings_pane_${section.name}` | `2e04ac8161` | `flutter/modules/module_ptilo/lib/src/ptilo_settings_panes_visual.dart` |
| `sync_conflict_${pol.$1}` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_sync_settings_pane.dart` |
| `sync_provider_${p.$1}` | `5cce9545df` | `flutter/modules/module_ptilo/lib/src/ptilo_sync_settings_pane.dart` |
