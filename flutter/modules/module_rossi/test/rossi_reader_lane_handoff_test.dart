import 'package:flutter_test/flutter_test.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:zephyr/service/reader/external_reader_chapters.dart';
import 'package:zephyr/service/reader/external_reader_media.dart';
import 'package:zephyr/workspace/workspace.dart';

final class _TestPlaybackSurface implements ReaderPlaybackSurface {
  _TestPlaybackSurface(this.mediaIdentity);

  @override
  final String mediaIdentity;

  @override
  bool isAvailable = true;

  @override
  bool isReaderOwned = false;

  @override
  bool claimForReader() {
    isReaderOwned = true;
    return true;
  }

  @override
  Future<void> releaseFromReader() async {
    isReaderOwned = false;
  }
}

void main() {
  test(
    'webpage Reader handoff preserves per-media headers and video type',
    () async {
      final rossi = RossiModule();
      final workspace = WorkspaceCubit()..activateLane(LaneId.right);
      final open = workspace.openReader;
      WorkspaceNavigationBridge.instance.attachReader(open);
      const imageUrl = 'https://image-cdn.example.test/page';
      const videoUrl = 'https://video-cdn.example.test/live?id=1';
      var resolvedUrl = '';
      var closed = false;
      addTearDown(() async {
        WorkspaceNavigationBridge.instance.detachReader(open);
        await workspace.close();
        await rossi.dispose();
      });

      final request = OpenMediaRequest(
        sourceId: 'webpage',
        uri: 'ptilo://illust/web_44',
        title: 'Browser selection',
        pageUrls: const [imageUrl, videoUrl],
        videoUrls: const {videoUrl},
        mediaHeadersResolver: (url) {
          resolvedUrl = url;
          return const {
            'User-Agent': 'Browser UA',
            'Referer': 'https://example.test/article',
            'Cookie': 'session=video-only',
          };
        },
        sessionDelegate: ReaderSessionDelegate(
          onReaderClosed: () => closed = true,
        ),
      );

      expect((await rossi.handleCapability(request)).success, isTrue);
      final entry = ExternalReaderMediaRegistry.instance.lookup(
        'webpage',
        'web_44',
      )!;
      expect(entry.pageUrls, [imageUrl, videoUrl]);
      expect(entry.videoUrls, {videoUrl});
      expect(entry.onDownload, isNotNull);
      final headers = await entry.resolveHeadersFor(videoUrl);
      expect(resolvedUrl, videoUrl);
      expect(headers['Cookie'], 'session=video-only');
      expect(headers['Referer'], 'https://example.test/article');
      final launch = ExternalReaderMediaRegistry.instance.buildReadLaunch(
        entry,
      );
      expect(launch.snapshot.chapter.pages[1].extern['isVideo'], isTrue);
      expect(launch.snapshot.chapter.pages[1].name, endsWith('.mp4'));
      await entry.onReaderClosed!.call();
      expect(closed, isTrue);
      expect(await entry.onDownload!(), isFalse);
    },
  );

  test('Ptilo media reaches the real Rossi reader lane and preserves page identity', () async {
    final rossi = RossiModule();
    final workspace = WorkspaceCubit()..activateLane(LaneId.right);
    final bridge = WorkspaceNavigationBridge.instance;
    final open = workspace.openReader;
    bridge.attachReader(open);
    addTearDown(() async {
      bridge.detachReader(open);
      await workspace.close();
      await rossi.dispose();
    });

    const urls = [
      'https://example.invalid/first.png',
      'https://example.invalid/second.png',
    ];
    OpenMediaRequest request(int page, {MediaReaderCollection? collection}) =>
        OpenMediaRequest(
          sourceId: 'pixiv',
          uri: 'ptilo://illust/5314',
          title: 'Work',
          pageUrls: urls,
          initialPage: page,
          collection: collection,
        );
    expect((await rossi.handleCapability(request(0))).success, isTrue);
    final first = workspace.state.readerTarget!;
    expect(workspace.state.activeLaneId, LaneId.reader);
    expect(first.comicId, '5314');
    expect(
      ExternalReaderMediaRegistry.instance.lookup('pixiv', '5314')?.pageUrls,
      urls,
    );

    final group = MediaReaderCollection(
      title: 'Group',
      chapters: [
        MediaReaderChapter(
          key: 'pixiv/5314',
          title: 'Work',
          resolve: () async => request(0),
        ),
        MediaReaderChapter(
          key: 'pixiv/5315',
          title: 'Another work',
          resolve: () async => const OpenMediaRequest(
            sourceId: 'pixiv',
            uri: 'ptilo://illust/5315',
            pageUrls: ['https://example.invalid/other.png'],
          ),
        ),
      ],
      loadFailedLabel: 'Failed',
    );
    expect(
      (await rossi.handleCapability(request(1, collection: group))).success,
      isTrue,
    );
    final second = workspace.state.readerTarget!;
    expect(second.identityKey, isNot(first.identityKey));
    expect(second.chapterExtern[ExternalReaderMediaRegistry.initialPageKey], 1);
    expect(second.displayTitle, 'Group');
    final collection = second.comicInfo as ExternalReaderChapterCollection;
    final session = ExternalReaderChapterSession(collection);
    addTearDown(session.dispose);
    expect(session.entry.initialPage, 1);
    expect(session.launch.snapshot.chapter.pages, hasLength(2));
    await session.openAdjacent(previous: false);
    expect(session.launch.snapshot.chapter.pages, hasLength(1));
    expect(session.entry.comicId, '5315');
    expect(workspace.state.readerTarget, same(second));
    expect(workspace.state.activeLaneId, LaneId.reader);
  });

  test('external video entry carries the one-shot playback handoff', () async {
    final rossi = RossiModule();
    final workspace = WorkspaceCubit()..activateLane(LaneId.right);
    final open = workspace.openReader;
    WorkspaceNavigationBridge.instance.attachReader(open);
    var released = 0;
    final playbackHandoff = ReaderPlaybackHandoff(
      mediaIdentity: 'https://example.invalid/clip.mp4',
      payload: Object(),
      onRelease: (_) => released++,
    );
    addTearDown(() async {
      WorkspaceNavigationBridge.instance.detachReader(open);
      await workspace.close();
      await rossi.dispose();
      await playbackHandoff.release();
    });

    final request = OpenMediaRequest(
      sourceId: 'prisma',
      uri: 'prisma://work/42',
      pageUrls: const [
        'https://example.invalid/cover.jpg',
        'https://example.invalid/clip.mp4',
      ],
      initialPage: 1,
      playbackHandoff: playbackHandoff,
    );
    expect((await rossi.handleCapability(request)).success, isTrue);
    final entry = ExternalReaderMediaRegistry.instance.lookup('prisma', '42');
    expect(entry?.playbackHandoff, same(playbackHandoff));
    expect(entry?.initialPage, 1);
    expect(entry?.pageUrls.last, 'https://example.invalid/clip.mp4');
    expect(released, 0);
  });

  test(
    'external video entry retains the exact Reader playback surface',
    () async {
      final rossi = RossiModule();
      final workspace = WorkspaceCubit()..activateLane(LaneId.right);
      final open = workspace.openReader;
      WorkspaceNavigationBridge.instance.attachReader(open);
      const videoUrl = 'https://example.invalid/clip.mp4';
      final playbackSurface = _TestPlaybackSurface(videoUrl);
      addTearDown(() async {
        WorkspaceNavigationBridge.instance.detachReader(open);
        await workspace.close();
        await rossi.dispose();
      });

      final request = OpenMediaRequest(
        sourceId: 'telegram',
        uri: 'ptilo://illust/reader-surface-fixture',
        pageUrls: const ['https://example.invalid/cover.jpg', videoUrl],
        videoUrls: const {videoUrl},
        initialPage: 1,
        playbackSurface: playbackSurface,
      );
      expect((await rossi.handleCapability(request)).success, isTrue);

      final entry = ExternalReaderMediaRegistry.instance.lookup(
        'telegram',
        'reader-surface-fixture',
      );
      expect(entry?.playbackSurface, same(playbackSurface));
      expect(entry?.videoUrls, {videoUrl});
      expect(entry?.initialPage, 1);
    },
  );

  test(
    'external reader entry retains the source session close callback',
    () async {
      final rossi = RossiModule();
      final workspace = WorkspaceCubit()..activateLane(LaneId.right);
      final open = workspace.openReader;
      WorkspaceNavigationBridge.instance.attachReader(open);
      var closed = 0;
      addTearDown(() async {
        WorkspaceNavigationBridge.instance.detachReader(open);
        await workspace.close();
        await rossi.dispose();
      });

      final request = OpenMediaRequest(
        sourceId: 'telegram',
        uri: 'ptilo://illust/reader-close-fixture',
        pageUrls: const ['telegram-image://42/12.jpg'],
        sessionDelegate: ReaderSessionDelegate(
          onReaderClosed: () async => closed++,
        ),
      );
      expect((await rossi.handleCapability(request)).success, isTrue);
      final entry = ExternalReaderMediaRegistry.instance.lookup(
        'telegram',
        'reader-close-fixture',
      );
      expect(entry?.onReaderClosed, isNotNull);
      await entry!.onReaderClosed!.call();
      expect(closed, 1);
    },
  );
}
