import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import 'package:test/test.dart';
import 'package:venire_shared_download/venire_shared_download.dart';

void main() {
  test(
    'registers and resolves custom categorized images, Pixiv Ugoira, and videos',
    () async {
      final root = await Directory.systemTemp.createTemp('venire_shared_dl_');
      addTearDown(() async {
        if (await root.exists()) await root.delete(recursive: true);
      });

      final store = FreyaSharedDownloadStore.fromFreyaRoot(
        '${root.path}/.freya',
      );

      final customImg = '${root.path}/Ptilo/Author_1/Cat/42_Title_p1.jpg';
      final customGif = '${root.path}/Ptilo/Ugoira/ugoira_42.gif';
      final customMp4 = '${root.path}/Ptilo/Ugoira/ugoira_42.mp4';
      final booruWebm = '${root.path}/Booru/danbooru/9001.webm';

      await FreyaSharedDownloadStore.atomicWriteBytes(
        Uint8List.fromList([1, 2, 3]),
        finalPath: customImg,
      );
      await FreyaSharedDownloadStore.atomicWriteBytes(
        Uint8List.fromList([71, 73, 70, 56, 57, 97]),
        finalPath: customGif,
      );
      await FreyaSharedDownloadStore.atomicWriteBytes(
        Uint8List.fromList([0, 0, 0, 24, 102, 116, 121, 112]),
        finalPath: customMp4,
      );
      await FreyaSharedDownloadStore.atomicWriteBytes(
        Uint8List.fromList([26, 69, 223, 163]),
        finalPath: booruWebm,
      );

      await store.registerAsset(
        source: 'pixiv',
        workId: '42',
        slot: 'p0',
        variant: 'original',
        kind: SharedMediaKind.image,
        format: 'jpg',
        path: customImg,
      );
      await store.registerAsset(
        source: 'pixiv',
        workId: '42',
        slot: 'ugoira',
        variant: 'gif',
        kind: SharedMediaKind.animation,
        format: 'gif',
        path: customGif,
      );
      await store.registerAsset(
        source: 'pixiv',
        workId: '42',
        slot: 'ugoira',
        variant: 'mp4',
        kind: SharedMediaKind.video,
        format: 'mp4',
        path: customMp4,
      );
      await store.registerAsset(
        source: 'danbooru',
        workId: '9001',
        slot: 'video',
        variant: 'webm',
        kind: SharedMediaKind.video,
        format: 'webm',
        path: booruWebm,
      );

      final img = await store.findAsset(
        source: 'pixiv',
        workId: '42',
        slot: 'p0',
      );
      expect(img?.path, customImg);
      expect(img?.kind, SharedMediaKind.image);

      final mp4 = await store.findAsset(
        source: 'pixiv',
        workId: '42',
        slot: 'ugoira',
        preferredFormats: const ['mp4', 'gif'],
      );
      expect(mp4?.path, customMp4);
      expect(mp4?.kind, SharedMediaKind.video);

      final gif = await store.findAsset(
        source: 'pixiv',
        workId: '42',
        slot: 'ugoira',
        preferredFormats: const ['gif'],
      );
      expect(gif?.path, customGif);
      expect(gif?.kind, SharedMediaKind.animation);

      final video = await store.findAsset(
        source: 'danbooru',
        workId: '9001',
        slot: 'video',
        preferredFormats: const ['mp4', 'webm'],
      );
      expect(video?.path, booruWebm);
      expect(video?.kind, SharedMediaKind.video);

      // Deleted files cleanly miss.
      await File(customGif).delete();
      expect(
        await store.findAsset(
          source: 'pixiv',
          workId: '42',
          slot: 'ugoira',
          preferredFormats: const ['gif'],
        ),
        isNull,
      );
      expect(
        (await store.listWorkAssets(source: 'pixiv', workId: '42')).length,
        2,
      );
    },
  );

  test('transfer coordinator deduplicates concurrent in-process loads', () async {
    final coordinator = SharedDownloadTransferCoordinator();
    final gate = Completer<String?>();
    var calls = 0;

    final f1 = coordinator.resolveOnce('pixiv:42:ugoira:mp4', () {
      calls++;
      return gate.future;
    });
    final f2 = coordinator.resolveOnce('pixiv:42:ugoira:mp4', () {
      calls++;
      return Future.value('/should-not-run');
    });

    expect(coordinator.isInFlight('pixiv:42:ugoira:mp4'), isTrue);
    gate.complete('/tmp/ugoira_42.mp4');
    expect(await Future.wait([f1, f2]), ['/tmp/ugoira_42.mp4', '/tmp/ugoira_42.mp4']);
    expect(calls, 1);
    expect(coordinator.isInFlight('pixiv:42:ugoira:mp4'), isFalse);
  });
}
