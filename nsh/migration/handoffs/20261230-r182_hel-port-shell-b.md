# V29-R182-HEL-PORT-SHELL-B — venire_shell_ui 1:1 Parity Receipt

- Status: DONE (no build/test/commit executed; left for host AGY)
- Target: `nsh/workbench/src/flutter_parity/venire_shell_ui/host_shell_parity.tsx`
- Sources read (`client:view_file`):
  - `flutter/packages/venire_shell_ui/lib/src/venire_shell_controller.dart`
  - `flutter/packages/venire_shell_ui/lib/src/venire_host_settings.dart`
  - `flutter/packages/venire_shell_ui/lib/src/venire_host_themes.dart`
  - `flutter/packages/venire_shell_ui/lib/src/venire_host_shell.dart`
  - `flutter/packages/venire_shell_ui/lib/src/ui_module.dart`
  - Supporting refs: `venire_window_target.dart`, `venire_window_service.dart`

## Replicated Same-Named Symbols
1. `VenireShellController` — full listener/state controller (`modules`, `registeredModules`, `activeModuleId`, `themeMode`, `preset`, `themePackId`, `amoledBlack`, `useDynamicColor`, `motionTier`, `refreshStyle`, `isDarkMode`, `windowService`, `dispatcher`, `statusOf`, `lastErrorOf`, `switchToModule`, `ensureModuleInitialized`, `switchToNextModule`, `setThemeMode`, `toggleThemeMode`, `setPreset`, `setThemePackId`, `setAmoledBlack`, `setUseDynamicColor`, `setMotionTier`, `setRefreshStyle`, `cyclePreset`, `syncState`)
2. `VenireShellScope` — NSH `context` provider + `maybeOf` / `of`
3. `VenireHostSettings` — NSH `context` provider + `maybeBuild`
4. `VenireHostThemes` — `resolve` (Expressive/Energy palettes, system scheme passthrough, AMOLED black override), `light`, `dark`, `colors`
5. `VenireApp` — signal-backed root shell with `energy` -> `system`/`ptiloSage` fallback rules on theme pack / dynamic color changes
6. `VenireHostShell` — owned/external registry & controller lifecycle, dormant/initializing/failed/ready module slots with retry action
7. `VenireWindowPane` — multi-window pane supporting `VenireWindowedUiModule.buildWindowWorkspace` when `instanceId` is present
8. `VenireEmbeddedModuleHost` — lazy `ensureModuleInitialized` on dormant modules, supports `VenireEmbeddedPanelModule.buildEmbeddedPanel`
9. `VenireSharedWebDavCredentials` — credential snapshot class with `isConfigured` getter
10. Companion contracts & runtime types: `VenireUiModule`, `VenireWindowedUiModule`, `VenireEmbeddedPanelModule`, `VenireEmbeddedImageReaderProvider`, `VenireEmbeddedNovelReaderProvider`, `VenireWebDavAccountProvider`, `VenireModuleRegistry`, `VenireWindowService`, `VenireWindowTarget`, `VenirePalettePreset`, `ModuleStatus`, `ThemeMode`, `VenireMotionTier`, `VenireRefreshStyle`, `VenireWindowMode`, `CapabilityRequest`, `CapabilityResult`, `CapabilityDispatcher`

## Hard Rules Check
- Tools used: only `client:connect_folders`, `client:view_file`, `client:write_to_file` (zero `run_command`/`grep_search`/`list_dir`)
- NSH TSX rules: no arrow-function `style`/`accessibilityLabel`/`accessibilityState`, no `numberOfLines`/`accessibilityRole`, only valid tokens from `.nsh/types/nsh/tokens.d.ts` (`background`, `foreground`, `muted-foreground`, `primary`, `primary-foreground`, `radius`), `role="button"` carries Chinese `accessibilityLabel="重试加载"`
- File size: under 600 lines
- Untouched: `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`
