import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'generated FRB sorts chapters and publishes a merged download',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final bookDir = await Directory.systemTemp.createTemp(
        'ptilo-studio-frb-',
      );
      addTearDown(() => bookDir.delete(recursive: true));
      final client = PtiloCoreClient(transport: transport);
      await client.setSetting('download.desktopDownloadDir', bookDir.path);
      final validation = await transport.invoke('novel.series');
      expect(validation.backend, 'rust-frb-2.12.0');
      expect(validation.error?.message, contains('seriesId'));
      final sort = await client.sortNovelsForMerge(
        items: [
          {'id': '10', 'title': '第10章'},
          {'id': '2', 'title': '第2章'},
        ],
      );
      final items = (sort['items'] as List).cast<Map<String, Object?>>();
      expect(items.map((item) => item['id']), ['2', '10']);
      final data = await client.downloadNovels(
        items: [
          for (final item in items) {...item, 'content': 'Body ${item['id']}'},
        ],
        merge: true,
        format: 'txt',
        bookTitle: 'The book',
      );
      expect(data['completedCount'], 2);
      final output = data['outputPath'] as String;
      expect(output, startsWith(bookDir.path));
      final text = await File(output).readAsString();
      expect(text, contains('The book'));
      expect(text, contains('Body 2'));
      expect(text, contains('Body 10'));
      expect(text.indexOf('Body 2'), lessThan(text.indexOf('Body 10')));
      final tasks = await client.listDownloadTasks();
      expect(tasks.single.outputPath, output);
      expect(tasks.single.status, 'completed');
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
