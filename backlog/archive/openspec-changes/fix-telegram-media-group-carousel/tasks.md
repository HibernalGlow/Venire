# Tasks

- [x] 1.1 Render every grouped photo and video in separate shared carousels in the Telegram message UI.
- [x] 1.2 Add widget coverage for mixed-media groups, separate carousels, all members, and opening the grouped work.
- [x] 1.3 Run focused package tests and strict OpenSpec change validation. Record any environment or runtime evidence still missing.

Validation note: the targeted tests and `openspec validate fix-telegram-media-group-carousel --strict` pass. Repository-wide `openspec validate --specs --strict` reports 9/10 specs passing. The unrelated `ptilo-reader-auto-save` spec emits an existing short-purpose warning and was left untouched.
