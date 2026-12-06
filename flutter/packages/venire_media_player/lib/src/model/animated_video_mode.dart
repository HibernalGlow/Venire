/// Rules for opening animated images as video player items.
library;

import 'package:venire_media_player/src/model/video_media_kind.dart';

String normalizeAnimatedVideoKeyword(String raw) {
  var text = raw.trim().toLowerCase();
  if (text.startsWith('[') && text.endsWith(']')) {
    text = text.substring(1, text.length - 1).trim();
  }
  return text;
}

bool shouldOpenAnimatedImageAsVideo(
  String name, {
  required bool enabled,
  List<String> keywords = const <String>['[#dyna]'],
  List<String> extraExtensions = const <String>[],
}) {
  if (!enabled) return false;
  final lower = name.toLowerCase();
  for (final raw in keywords) {
    final keyword = normalizeAnimatedVideoKeyword(raw);
    if (keyword.isEmpty) continue;
    if (lower.contains(keyword)) return true;
  }
  final ext = extensionLower(name);
  if (ext == null) return false;
  final resolved = disguisedExtensions[ext] ?? ext;
  if (animatedImageExtensions.contains(resolved)) return true;
  return extraExtensions.map((e) => e.trim().toLowerCase()).contains(resolved);
}

RossiMediaKind motionPageKindOf(String name) =>
    mediaKindOf(name) ?? RossiMediaKind.image;
