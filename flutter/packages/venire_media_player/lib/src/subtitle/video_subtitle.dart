/// Subtitle sidecar discovery and SRT / ASS / SSA / MicroDVD -> WebVTT conversion.
library;

import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;

import 'package:venire_media_player/src/model/video_media_kind.dart';

const List<String> subtitleExtensions = <String>[
  'srt',
  'ass',
  'ssa',
  'vtt',
  'sub',
];

class SubtitleCandidate {
  const SubtitleCandidate({
    required this.path,
    required this.label,
    this.language,
    this.format = 'srt',
  });

  final String path;
  final String label;
  final String? language;
  final String format;
}

/// Matches sidecar subtitle filenames sharing [videoName]'s stem.
List<SubtitleCandidate> matchSubtitleNames({
  required String videoName,
  required List<String> entryNames,
  String defaultLabel = '默认',
  String fallbackLabel = '字幕',
}) {
  final stem = p.basenameWithoutExtension(videoName);
  final out = <SubtitleCandidate>[];
  for (final name in entryNames) {
    final ext = extensionLower(name);
    if (ext == null || !subtitleExtensions.contains(ext)) continue;
    final subStem = p.basenameWithoutExtension(name);
    if (subStem == stem) {
      out.add(SubtitleCandidate(path: name, label: defaultLabel, format: ext));
      continue;
    }
    if (!subStem.startsWith(stem)) continue;
    final tail = subStem.substring(stem.length);
    if (!tail.startsWith('.') &&
        !tail.startsWith('_') &&
        !tail.startsWith('-') &&
        !tail.startsWith(' ')) {
      continue;
    }
    final language = tail.substring(1);
    out.add(
      SubtitleCandidate(
        path: name,
        label: language.isEmpty ? fallbackLabel : language,
        language: language.isEmpty ? null : language,
        format: ext,
      ),
    );
  }
  out.sort((a, b) => a.label.compareTo(b.label));
  return out;
}

Future<List<SubtitleCandidate>> discoverSidecarSubtitles(
  String videoPath, {
  String defaultLabel = '默认',
  String fallbackLabel = '字幕',
}) async {
  final dir = Directory(p.dirname(videoPath));
  if (!await dir.exists()) return const <SubtitleCandidate>[];
  final names = <String>[];
  await for (final entity in dir.list()) {
    if (entity is File) names.add(p.basename(entity.path));
  }
  return matchSubtitleNames(
        videoName: p.basename(videoPath),
        entryNames: names,
        defaultLabel: defaultLabel,
        fallbackLabel: fallbackLabel,
      )
      .map(
        (c) => SubtitleCandidate(
          path: p.join(dir.path, c.path),
          label: c.label,
          language: c.language,
          format: c.format,
        ),
      )
      .toList();
}

String _vttTimestamp(Duration d) {
  final ms = d.inMilliseconds;
  String pad(int v, [int w = 2]) => v.toString().padLeft(w, '0');
  return '${pad(ms ~/ 3600000)}:${pad(ms ~/ 60000 % 60)}:'
      '${pad(ms ~/ 1000 % 60)}.${pad(ms % 1000, 3)}';
}

Duration? _parseTime(String raw) {
  final text = raw.trim().replaceAll(',', '.');
  final parts = text.split(':');
  if (parts.isEmpty || parts.length > 3) return null;
  final fractions = <int>[];
  final seconds = <int>[];
  for (final part in parts) {
    final split = part.split('.');
    if (split.length > 2) return null;
    final head = int.tryParse(split[0].trim());
    if (head == null) return null;
    seconds.add(head);
    fractions.add(split.length == 1 ? 0 : _millisOf(split[1]));
  }
  final hours = parts.length == 3 ? seconds[0] : 0;
  final minutes = parts.length == 3
      ? seconds[1]
      : (parts.length == 2 ? seconds[0] : 0);
  final secs = seconds.last;
  final millis = fractions.last;
  return Duration(
    hours: hours,
    minutes: minutes,
    seconds: secs,
    milliseconds: millis,
  );
}

int _millisOf(String fraction) {
  if (fraction.isEmpty) return 0;
  final padded = fraction.padRight(3, '0').substring(0, 3);
  return int.tryParse(padded) ?? 0;
}

String _assToVttText(String text) => text
    .replaceAll(RegExp(r'\\N'), '\n')
    .replaceAll(RegExp(r'\\n'), '\n')
    .replaceAll(RegExp(r'\{[^}]*\}'), '');

String convertSubtitlesToWebVtt(
  String source, {
  required String format,
  double fps = 23.976,
}) {
  if (format == 'vtt') {
    return source.trimLeft().startsWith('WEBVTT')
        ? source
        : 'WEBVTT\n\n$source';
  }
  if (format == 'sub') {
    return _convertMicroDvd(source, fps: fps);
  }
  if (format == 'ass' || format == 'ssa') {
    return _convertAss(source);
  }
  return _convertSrt(source);
}

String _convertMicroDvd(String source, {required double fps}) {
  final rate = fps <= 0 ? 23.976 : fps;
  final out = StringBuffer('WEBVTT\n\n');
  final cue = RegExp(r'^\{(\d+)\}\{(\d+)\}(.*)$');
  for (final raw in source.replaceAll('\r\n', '\n').split('\n')) {
    final line = raw.trim();
    if (line.isEmpty || line.startsWith('#')) continue;
    final match = cue.firstMatch(line);
    if (match == null) continue;
    final startFrames = int.tryParse(match.group(1)!) ?? 0;
    final endFrames = int.tryParse(match.group(2)!) ?? 0;
    if (endFrames <= startFrames) continue;
    var text = match.group(3) ?? '';
    text = text.replaceFirst(RegExp(r'^\{[^}]*\}'), '');
    text = text.split('|').map((s) => s.trim()).join('\n');
    if (text.trim().isEmpty) continue;
    final start = Duration(milliseconds: (startFrames * 1000 / rate).round());
    final end = Duration(milliseconds: (endFrames * 1000 / rate).round());
    out
      ..write('${_vttTimestamp(start)} --> ${_vttTimestamp(end)}\n')
      ..write('${text.trim()}\n\n');
  }
  return out.toString();
}

Future<String?> convertSubtitleFileForEngine(
  String path, {
  required String format,
  double fps = 23.976,
}) async {
  if (format != 'sub') return path;
  try {
    final source = await File(path).readAsString();
    final vtt = convertSubtitlesToWebVtt(source, format: format, fps: fps);
    if (!vtt.contains('-->')) return null;
    final dir = Directory.systemTemp.createTempSync('venire-sub');
    final target = File('${dir.path}/${p.basenameWithoutExtension(path)}.vtt');
    await target.writeAsBytes(utf8.encode(vtt), flush: true);
    return target.path;
  } catch (_) {
    return null;
  }
}

String _convertSrt(String source) {
  final out = StringBuffer('WEBVTT\n\n');
  final lines = source.replaceAll('\r\n', '\n').split('\n');
  var i = 0;
  final cuePattern = RegExp(
    r'(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{1,3})',
  );
  while (i < lines.length) {
    final match = cuePattern.firstMatch(lines[i].trim());
    if (match == null) {
      i++;
      continue;
    }
    final start = _parseTime(match.group(1)!);
    final end = _parseTime(match.group(2)!);
    if (start != null && end != null) {
      out.write('${_vttTimestamp(start)} --> ${_vttTimestamp(end)}\n');
    }
    i++;
    final text = <String>[];
    while (i < lines.length && lines[i].trim().isNotEmpty) {
      text.add(lines[i].trim());
      i++;
    }
    if (text.isNotEmpty) out.write('${text.join('\n')}\n\n');
  }
  return out.toString();
}

String _convertAss(String source) {
  final out = StringBuffer('WEBVTT\n\n');
  for (final raw in source.replaceAll('\r\n', '\n').split('\n')) {
    if (!raw.startsWith('Dialogue:')) continue;
    final parts = raw.substring('Dialogue:'.length).split(',');
    if (parts.length < 10) continue;
    final start = _parseTime(parts[1]);
    final end = _parseTime(parts[2]);
    if (start == null || end == null) continue;
    final text = parts.sublist(9).join(',');
    final cleaned = _assToVttText(text).trim();
    if (cleaned.isEmpty) continue;
    out
      ..write('${_vttTimestamp(start)} --> ${_vttTimestamp(end)}\n')
      ..write('$cleaned\n\n');
  }
  return out.toString();
}
