/// 可选能力：目录数据在后台刷新完成时发出信号，UI 据此静默重拉。
///
/// 放在模块内而非契约包，避免改动 `venire_source_contracts`。
abstract interface class CreatorCatalogRefreshable {
  Stream<void> get catalogRefreshed;
}
