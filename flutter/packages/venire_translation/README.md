# Venire text translation

`TranslationRequest` and `TranslationBackend` are the Flutter-facing ordered
batch contract. `translateTextBatch` verifies shape and does not silently retry
with a different provider. `AppleSystemTranslator` uses the
`rossi/apple_translation` channel already installed by Rossi, unified, and
Ptilo on macOS. The existing native runner needs macOS 26+ and installed language
packs to translate. The adapter accepts an explicit source language.

`RustTextTranslator` encodes the request for a host-supplied generated binding.
In Ptilo this is `PtiloCoreClient.translateTexts`, routed to the generated FRB
transport and the framework-independent `core/venire_translation_core` crate.
The same Rust RPC can be consumed through the existing UniFFI dispatcher.

| Provider | Where text goes | Configuration |
| --- | --- | --- |
| Google web | The same keyless Google web endpoint used by Ptilo CMP | None; external service, with no uptime guarantee |
| Index Translate | Bilibili's public chat-completions endpoint | No key; default `Index-Translate-2B`, availability and quotas are controlled by the provider |
| Baidu Translate | Baidu's general translation endpoint | App ID and secret |
| Microsoft Translator | Azure Translator Text API v3 (global endpoint) | Translator resource key; region for regional/multi-service resources |
| Apple system | The macOS Translation framework | Installed source and target language packs |
| Local model | An OpenAI-compatible service on the device's loopback interface | Base URL (including `/v1`) and an installed model name |

For local inference, start a runner first (for example, llama.cpp on
`http://127.0.0.1:8080/v1` or Ollama on `http://127.0.0.1:11434/v1`), and enter
its actual model identifier. The crate does not install or launch models. Local
requests do not use proxies or follow redirects; neither an unavailable local
model nor a failed Apple request sends text to Google.

Ptilo leaves fetched DTOs and tag/action identifiers unchanged. The translation
control affects only the visible detail metadata, including title, author,
caption, tags and comments. It has no effect on the reading view or on
publishing a comment. Apple currently uses Japanese as the source in this UI.

Ptilo opens its credential prompt from the detail translation engine menu.
The Baidu/Azure credentials are held only in the current detail scope, never
written to settings. On a failed request, it leaves the original visible and
does not send the text to a fallback provider.

Protocol reference: Parfait (`Lopution/Parfait`, revision
`e9ff99974a90d15c38d69f55e899ba6a0cc9cccb`, AGPL-3.0),
`lib/core/translation/translation_service.dart` and
`lib/core/translation/index_translate_translation.dart`. The Venire runtime
implements those HTTP contracts in Rust; it does not bundle Parfait's Dart
files, Flutter settings, or credential store. Microsoft uses Azure's official
Translate API, not browser or text-to-speech tokens.
