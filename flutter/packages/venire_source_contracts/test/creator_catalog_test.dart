import 'package:test/test.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

void main() {
  test('CreatorRef equality is case-insensitive for service and creatorId', () {
    const a = CreatorRef(
      providerId: 'pawchive',
      service: 'Fanbox',
      creatorId: '12345',
    );
    const b = CreatorRef(
      providerId: 'pawchive',
      service: 'fanbox',
      creatorId: '12345',
    );
    const c = CreatorRef(
      providerId: 'kemono',
      service: 'fanbox',
      creatorId: '12345',
    );

    expect(a, equals(b));
    expect(a.hashCode, equals(b.hashCode));
    expect(a.pairKey, equals('fanbox:12345'));
    expect(a, isNot(equals(c)));
  });

  test('CreatorQuery copyWith preserves unspecified fields', () {
    const base = CreatorQuery(
      query: 'sakura',
      service: CreatorArchiveService.patreon,
      sort: CreatorCatalogSort.updatedDesc,
      page: 2,
      limit: 20,
    );
    final next = base.copyWith(page: 3);
    expect(next.query, 'sakura');
    expect(next.service, CreatorArchiveService.patreon);
    expect(next.sort, CreatorCatalogSort.updatedDesc);
    expect(next.page, 3);
    expect(next.limit, 20);
  });
}
