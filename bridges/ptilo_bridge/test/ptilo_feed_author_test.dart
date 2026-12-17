import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  test('feed summaries distinguish followed, unfollowed and unknown', () {
    for (final followed in [true, false, null]) {
      final wire = <String, Object?>{
        'id': 123,
        'authorId': 42,
        'tagDetails': [
          {'name': '夜', 'translatedName': 'night'},
        ],
        if (followed != null) 'authorFollowed': followed,
      };
      expect(PtiloIllustSummary.fromJson(wire).authorFollowed, followed);
      expect(PtiloNovelSummary.fromJson(wire).authorFollowed, followed);
      expect(
        PtiloNovelSummary.fromJson(wire).tagDetails.single.translatedName,
        'night',
      );
    }
  });
}
