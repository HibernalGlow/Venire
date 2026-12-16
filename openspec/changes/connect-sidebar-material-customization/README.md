# connect-sidebar-material-customization

补齐统一应用窗口材质宿主与侧栏外观配置

## Verification

- `openspec validate connect-sidebar-material-customization --strict` passed.
- `flutter analyze --no-pub lib/shell/ptilo_navigation_shell.dart lib/workspace/ptilo_workspace_frame.dart` passed in `vendor/ptilo/flutter`.
- The focused Ptilo sidebar widget test reached Dart compilation after the macOS native-assets hook completed. Loading then failed at the concurrent workspace change in `venire_connected_button_group.dart:658`, where a nested record has a type mismatch.
- Unified entry analysis reports two unresolved `installFreyaPreferencesBackendAsync` references in startup code.
- No Windows target compilation or real desktop screenshot verification was run.
