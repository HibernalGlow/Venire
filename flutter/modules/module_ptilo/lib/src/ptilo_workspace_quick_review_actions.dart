part of 'ptilo_workspace_controller.dart';

extension PtiloWorkspaceQuickReviewActions on PtiloWorkspaceController {
  int get _activeReviewAccountId =>
      accounts.where((a) => a.isActive).firstOrNull?.userId ?? 0;

  Future<void> syncQuickReviewForActiveAccount() async {
    final accountId = _activeReviewAccountId;
    final generation = ++_quickReviewLoadGeneration;
    unawaited(syncBubblesForActiveAccount());
    // Never write a fresh in-memory snapshot over storage we couldn't read.
    quickReview.onPersistState = null;
    bool isCurrent() =>
        !_disposed &&
        generation == _quickReviewLoadGeneration &&
        accountId == _activeReviewAccountId;
    try {
      await quickReview.pendingPersistence;
      if (!isCurrent()) return;
      final loaded = await client.loadQuickReviewStateRust(
        accountId: accountId,
      );
      if (!isCurrent()) return;
      final rawState = loaded['state'];
      if (loaded['accountId'] != accountId ||
          !loaded.containsKey('state') ||
          (rawState != null && rawState is! Map<String, Object?>)) {
        throw const FormatException('Invalid Quick Review snapshot response');
      }
      quickReview.restoreFromJson(
        rawState as Map<String, Object?>?,
        accountId: accountId,
      );
      if (!isCurrent()) return;
      quickReview.onPersistState = (accountId, state) async {
        await client.saveQuickReviewStateRust(
          accountId: accountId,
          state: state,
        );
      };
      if (loaded['recoveredFromBackup'] == true) {
        lastBackendError = 'Quick Review snapshot recovered from backup';
      }
    } catch (error) {
      if (isCurrent()) lastBackendError = '$error';
    } finally {
      if (isCurrent()) _notifyWorkspaceListeners();
    }
  }
}
