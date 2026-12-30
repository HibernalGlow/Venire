# V29-R184-HEL-PORT-NET-DIRECT Handoff

- **Task**: Flutter→NSH 1:1 `venire_network_direct` (12/12)
- **Sources**:
  - `flutter/packages/venire_network_direct/lib/src/direct_transport_policy.dart`
  - `flutter/packages/venire_network_direct/lib/src/pixez_direct_adapter.dart`
- **Output**: `nsh/workbench/src/flutter_parity/venire_network_direct.ts` (**439 行**, `<=580`)
- **Hotspots untouched**: `App.tsx`, `theme.json`, `venire-ui/src/index.ts`, `vendor/`, `ledger/`, `done_queue.jsonl`

## 1:1 Exported Enums & Classes
- `direct_transport_policy.dart`:
  - `DirectTransportMode` (+ `DirectTransportModeLabels`, `directTransportModeLabel`, `directTransportModeRequiresJvm`, `directTransportModeUsesRustRhttp`)
  - `DohProviderPreset` (+ `DohProviderPresetLabels`, `DohProviderDefaultEndpoints`, `dohProviderPresetLabel`, `dohProviderDefaultEndpoint`)
  - `DohAnswerRecord` (`isValidIpv4`)
  - `DirectTransportConfig` (`effectiveDohEndpoint`)
  - `DirectRoutePlan`
  - `DirectRouteResolver` (`defaultPixivFallbackPool`, `selectBestDohIps`, `resolve`)
  - `PixivTransportTarget` (+ `PixivTransportTargetSettingsFields`)
  - `PerTargetDirectTransportPolicy` (`configFor`, `withTargetConfig`, `toJson`, `fromJson`)
- `pixez_direct_adapter.dart`:
  - `PixezNetworkConstants`
  - `PixezUrlValidators` (`isValidProxyUrl`, `isValidEchLookupUrl`)
  - `PixezHoster` (`api`, `oauth`, `iPximgNet`, `sPximgNet`, `compatibleIpFor`, `updateFromDohAnswers`, `parseDohJson`, `exportOverrides`)
  - `PixezRhttpClientSpec`
  - `PixezDirectSettingsBuilder` (`forHost`, `forImages`, `compatible`)
  - `DirectProbeResult`
  - `PixezDohClient` (`queryHost` via `fetch` + `AbortController`)

## Verification Commands & Exit Codes
1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0` (Engine running pid 695)
2. `wc -l nsh/workbench/src/flutter_parity/venire_network_direct.ts` → `439` (`exit_code: 0`)
3. `grep -nE 'numberOfLines|accessibilityRole|errorContainer|\boutline\b' ...` → `NO_BANNED_TOKENS` (`exit_code: 0`)
4. `/opt/homebrew/bin/bun -e '<assert suite>'` → `ALL_CHECKS_PASSED` (`exit_code: 0`)
5. Note: `tsc` is not installed in PATH; runtime type/behavior verified with Bun (`ALL_CHECKS_PASSED`). No `cargo` build invoked (pure TS parity module).
