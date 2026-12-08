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
