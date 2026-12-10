import 'dart:async';
import 'dart:convert';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  group('VenireStateStore & Revisioned deduplication', () {
    test('deduplicates stale or equal revisions and applies newer snapshots', () async {
      final pushController = StreamController<String>();
      final store = VenireStateStore(
        dispatchEventFn: (_) async => const VenireStateSnapshot(revision: 3),
        fetchViewFn: () async => const VenireStateSnapshot(revision: 0),
        pushJsonStream: pushController.stream,
      );

      final emitted = <int>[];
      final sub = store.stream.listen((s) => emitted.add(s.revision));

      await store.hydrate();
      expect(store.revision, 0);

      pushController.add(
        jsonEncode({
          'revision': 2,
          'data': {
            'account_sync': {'active_account_id': 'u1', 'accounts': []},
            'library_guard': {
              'account_id': 'u1',
              'kept_keys': ['pixiv:100'],
              'bookmarked_ids': ['100'],
              'muted_tags': ['r-18g'],
              'muted_pixiv_user_ids': ['999'],
              'muted_pixiv_work_ids': ['12345'],
              'muted_external_keys': ['gelbooru:555'],
            },
            'downloads': {
              'summary': {'total': 1, 'running': 1, 'overall_progress': 0.5},
              'tasks': [
                {
                  'task_id': 't1',
                  'source': 'pixiv',
                  'title': 'Art',
                  'target_path': '/tmp/t1.png',
                  'status': 'running',
                  'progress': 0.5,
                  'bytes_downloaded': 500,
                  'total_bytes': 1000,
                  'attempt': 1,
                },
              ],
            },
          },
        }),
      );
      await Future<void>.delayed(Duration.zero);
      expect(store.revision, 2);
      expect(store.current.libraryGuard.keptKeys, {'pixiv:100'});
      expect(store.current.downloads.tasks.single.status, VenireDownloadStatus.running);

      // Stale revision 1 or duplicate revision 2 must be ignored.
      expect(store.applySnapshot(const VenireStateSnapshot(revision: 1)), isFalse);
      expect(store.applySnapshot(const VenireStateSnapshot(revision: 2)), isFalse);
      expect(store.revision, 2);

      // Forward revision 3 via dispatch applies cleanly.
      await store.dispatch({'domain': 'download', 'payload': {'type': 'clear_finished'}});
      expect(store.revision, 3);
      await Future<void>.delayed(Duration.zero);
      expect(emitted, [0, 2, 3]);

      await sub.cancel();
      await pushController.close();
      await store.dispose();
    });

    test('VenireLibraryGuardView preserves Pixiv vs external mute isolation', () {
      const guard = VenireLibraryGuardView(
        accountId: 'u1',
        mutedTags: {'r-18g'},
        mutedPixivUserIds: {'999'},
        mutedPixivWorkIds: {'12345'},
        mutedExternalKeys: {'gelbooru:555'},
      );

      expect(guard.isArtworkMuted(source: 'pixiv', workId: '12345'), isTrue);
      expect(guard.isArtworkMuted(source: 'pixiv', workId: '1', userId: '999'), isTrue);
      // Colliding numeric IDs on external sites MUST NOT be muted by Pixiv rules.
      expect(
        guard.isArtworkMuted(source: 'gelbooru', workId: '12345', userId: '999'),
        isFalse,
      );
      expect(guard.isArtworkMuted(source: 'Gelbooru', workId: '555'), isTrue);
      expect(guard.isArtworkMuted(source: 'danbooru', workId: '555'), isFalse);
      expect(
        guard.isArtworkMuted(source: 'danbooru', workId: '777', tags: ['  R-18G ']),
        isTrue,
      );
    });

    test('VenireShadowComparator detects exact diffs and passes on parity', () {
      final snap = VenireStateSnapshot.fromJson({
        'revision': 5,
        'data': {
          'library_guard': {
            'account_id': 'u1',
            'kept_keys': ['pixiv:100'],
            'bookmarked_ids': ['100', '200'],
            'muted_tags': ['r-18g'],
            'muted_pixiv_user_ids': ['999'],
            'muted_pixiv_work_ids': ['12345'],
          },
          'downloads': {
            'tasks': [
              {'task_id': 't1', 'status': 'completed'},
            ],
          },
        },
      });

      final clean = VenireShadowComparator.compare(
        rustSnapshot: snap,
        legacyKeptKeys: {'pixiv:100'},
        legacyBookmarkedIds: {'100', '200'},
        legacyMutedTags: ['  R-18G '],
        legacyMutedUserIds: {999},
        legacyMutedWorkIds: {12345},
        legacyDownloadStatuses: {'t1': VenireDownloadStatus.completed},
      );
      expect(clean, isEmpty);

      final dirty = VenireShadowComparator.compare(
        rustSnapshot: snap,
        legacyKeptKeys: {'pixiv:100', 'pixiv:999'},
        legacyBookmarkedIds: {'100'},
        legacyMutedTags: ['R-18G'],
        legacyMutedUserIds: {999},
        legacyMutedWorkIds: {12345},
        legacyDownloadStatuses: {'t1': VenireDownloadStatus.running},
      );
      expect(dirty.map((d) => d.field), [
        'kept_keys',
        'bookmarked_ids',
        'download_statuses',
      ]);
    });

    test('parses M3 novel_progress and artist_workspace projections', () {
      final snap = VenireStateSnapshot.fromJson({
        'revision': 8,
        'data': {
          'novel_progress': {
            'last_read_novel_id': 'novel:42',
            'total_tracked': 1,
            'finished_count': 1,
            'entries': [
              {
                'novel_id': 'novel:42',
                'chapter_index': 3,
                'char_offset': 1024,
                'total_chars': 1024,
                'progress': 1.0,
                'finished': true,
              },
            ],
          },
          'artist_workspace': {
            'active': {
              'source_id': 'danbooru',
              'artist_id': 'ptilopsis',
              'display_name': 'Ptilopsis',
              'active_tab': 'bookmarks',
              'tag_filter': 'arknights',
              'is_following': true,
            },
            'followed_artist_keys': ['danbooru:ptilopsis'],
            'recent_artist_keys': ['danbooru:ptilopsis'],
          },
        },
      });

      expect(snap.novelProgress.lastReadNovelId, 'novel:42');
      expect(snap.novelProgress.finishedCount, 1);
      expect(snap.novelProgress.entries.single.finished, isTrue);
      expect(snap.artistWorkspace.active?.sourceId, 'danbooru');
      expect(snap.artistWorkspace.active?.activeTab, 'bookmarks');
      expect(snap.artistWorkspace.active?.isFollowing, isTrue);
      expect(
        snap.artistWorkspace.followedArtistKeys,
        {'danbooru:ptilopsis'},
      );
    });

    test('dispatches download and artist workspace events with expected payloads', () async {
      final recorded = <Map<String, Object?>>[];
      var nextRev = 1;
      final store = VenireStateStore(
        dispatchEventFn: (event) async {
          recorded.add(event);
          return VenireStateSnapshot(revision: nextRev++);
        },
        fetchViewFn: () async => const VenireStateSnapshot(revision: 0),
      );

      await store.enqueueDownload(
        taskId: 'pixiv:101',
        source: 'pixiv',
        title: 'Test Art',
        targetPath: '/tmp/101.png',
      );
      await store.pauseDownload('pixiv:101');
      await store.resumeDownload('pixiv:101');
      await store.cancelDownload('pixiv:101');
      await store.clearFinishedDownloads();
      await store.openArtist(
        sourceId: 'danbooru',
        artistId: 'ptilopsis',
        displayName: 'Ptilopsis',
      );
      await store.selectArtistTab('bookmarks');
      await store.setArtistTagFilter('arknights');
      await store.closeArtist();

      expect(recorded.length, 9);
      expect(recorded[0]['domain'], 'download');
      expect((recorded[0]['payload']! as Map)['type'], 'enqueue');
      expect((recorded[1]['payload']! as Map)['type'], 'pause');
      expect((recorded[2]['payload']! as Map)['type'], 'resume');
      expect((recorded[3]['payload']! as Map)['type'], 'cancel');
      expect((recorded[4]['payload']! as Map)['type'], 'clear_finished');
      expect(recorded[5]['domain'], 'artist_workspace');
      expect((recorded[5]['payload']! as Map)['type'], 'open_artist');
      expect((recorded[6]['payload']! as Map)['type'], 'select_tab');
      expect((recorded[7]['payload']! as Map)['type'], 'set_tag_filter');
      expect((recorded[8]['payload']! as Map)['type'], 'close_artist');

      await store.dispose();
    });
  });
}
