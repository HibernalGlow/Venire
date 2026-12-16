# Tasks

## 1. Credential Verification

- [x] 1.1 Route sites with a Rust engine through the Rust API, add a Danbooru routing regression test, and verify the changed Dart files with `dart analyze`.
- [ ] 1.2 Run `flutter test --no-pub --no-test-assets test/external_sites_search_auth_test.dart`. It is blocked by existing merge markers in `vendor/rossi/hook/build.dart` and invalid YAML in `vendor/rossi/pubspec.yaml`. Live in-app credential entry remains **Unknown / Needs Verification**.

## 2. OpenSpec Validation

- [x] 2.1 Run `openspec validate fix-danbooru-auth-verification-routing --strict` and `git diff --check`.

## Out of Scope

- Updating unrelated feature specs or creating other migration-ledger entries.
