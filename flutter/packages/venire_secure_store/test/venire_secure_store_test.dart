import 'package:flutter_test/flutter_test.dart';
import 'package:venire_secure_store/venire_secure_store.dart';

void main() {
  test('memory store read/write/delete', () async {
    final s = MemoryVenireSecureStore();
    expect(await s.read('k'), isNull);
    await s.write('k', 'v');
    expect(await s.read('k'), 'v');
    await s.delete('k');
    expect(await s.read('k'), isNull);
  });
}
