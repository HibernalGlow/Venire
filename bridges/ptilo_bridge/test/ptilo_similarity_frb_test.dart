import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

const sample =
    'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgBAAAAAACA8XlAAAAWElEQVRYw+3TMQoAIRBDUU8r7IUEb7uFqQLBOvinShhembHPrXnuWgcA0AMUP72uFQAoAop5AFYBgCKgmAdgFQAoAop5AFYBgCKgmAdgFQAoAop5AFafBD8Vw/rZtqHlhgAAAABJRU5ErkJggg==';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'Czkawka via generated FRB retains local-only decisions',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      final client = PtiloCoreClient(transport: transport);
      addTearDown(transport.disconnect);
      const scope = 'synthetic-frb';
      expect(
        PtiloBackendRoutingConfig.singleRustFirst.isRustOnly(
          'bookmark_similarity.index',
        ),
        isTrue,
      );
      final first = await transport.invoke('bookmark_similarity.index', {
        'scope': scope,
        'source': 'pixiv',
        'work': 'a',
        'page': 0,
        'image': sample,
      });
      expect(first.backend, 'rust-frb-2.13.0');
      expect(first.ok, isTrue);
      final second = await client.bookmarkSimilarity(
        'index',
        scope: scope,
        params: {'source': 'gelbooru', 'work': 'b', 'page': 1, 'image': sample},
      );
      expect(second['matches'], 1);
      final data = await client.bookmarkSimilarity('list', scope: scope);
      final pair = (data['items'] as List).single as Map;
      await client.bookmarkSimilarity(
        'decide',
        scope: scope,
        params: {'a': pair['a'], 'b': pair['b'], 'decision': 'right'},
      );
      final result = await client.bookmarkSimilarity(
        'list',
        scope: scope,
        params: {'mode': 'library'},
      );
      expect((result['items'] as List).single['work'], 'b');
      expect(result['pending'], 0);
      expect(result['indexed'], 2);
    },
    skip:
        library == null ||
            database == null ||
            !database.endsWith('similarity-test.db')
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH ending in similarity-test.db'
        : false,
  );
}
