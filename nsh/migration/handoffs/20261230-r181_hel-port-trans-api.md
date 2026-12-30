# V29-R181-HEL-PORT-TRANS-API Handoff

- **Goal**: Port 9 public symbols (plus `translateTextBatch` helper from `text_translation.dart`) 1:1 from `flutter/packages/venire_translation/lib/src/` into `nsh/packages/venire-ui/src/components/detail/translation/venire_translation_parity.ts`.
- **Sources read**:
  - `text_translation.dart`
  - `rust_text_translator.dart`
  - `apple_system_translator.dart`
  - `android_mlkit_translator.dart`
- **Output**:
  - `nsh/packages/venire-ui/src/components/detail/translation/venire_translation_parity.ts` (<= 600 lines)
- **Exported Flutter same-name symbols**:
  1. `TranslationRequest` — immutable `texts` list (`Object.freeze`), optional `source`, required `target`, `toJson()`.
  2. `TranslationBackend` — `(request: TranslationRequest) => Promise<string[]>` type alias.
  3. `TranslationFailure` — enum (`unavailable`, `needsLanguagePack`, `unsupported`, `invalidResponse`).
  4. `TranslationException` — `Error` subclass carrying `readonly reason: TranslationFailure`.
  5. `IndexTranslationModel` — enum (`twoB = 'Index-Translate-2B'`, `nineB = 'Index-Translate-9B'`, `thirtyFiveBA3B = 'Index-Translate-35B-A3B'`).
  6. `TranslationRpc` — `(payload: Record<string, unknown>) => Promise<string[]>` type alias.
  7. `RustTextTranslator` — `google`, `baidu`, `indexTranslate`, `microsoft`, `localModel`, `gguf` RPC adapters matching wire payloads verbatim.
  8. `AppleSystemTranslator` — channel `'rossi/apple_translation'`, `isHostSupported`, `zh-Hans`/`zh-Hant` tag normalization, same-language short-circuit, single 300ms retry on `notInstalled`, strict `string[]` validation, `MissingPluginException` / `PlatformException` error mapping.
  9. `AndroidMlKitTranslator` — channel `'venire/mlkit_translation'`, `isHostSupported`, `status`, `download`, `call`, strict `string[]` validation, `needsLanguagePack`/`unsupported`/`unavailable` error mapping.
- **Additional companion export**:
  - `translateTextBatch` — length & blank-output validation throwing `TranslationException(TranslationFailure.invalidResponse)`.
- **Constraints**:
  - Zero `run_command` / `grep_search` / `list_dir` calls.
  - Did not modify `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
  - No build/test/commit executed (delegated to host AGY).
