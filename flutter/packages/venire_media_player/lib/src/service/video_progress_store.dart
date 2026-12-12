/// Coalesced per-item resume store and ordered playback history ledger.
library;

import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:venire_media_player/src/controller/reader_video_controller.dart';

class VideoProgressEntry {
  const VideoProgressEntry({
    required this.position,
    required this.duration,
    required this.completed,
    required this.updatedAt,
  });

  final Duration position;
  final Duration duration;
  final bool completed;
  final DateTime updatedAt;

  bool get isFinished =>
      completed ||
      VideoPlaybackProgress.isCompletedAt(
        position: position,
        duration: duration,
      );

  Duration? get resumeAt => VideoPlaybackProgress.restorePosition(
    position: position,
    duration: duration,
    completed: completed,
  );

  Map<String, dynamic> toJson() => <String, dynamic>{
    'p': position.inMilliseconds,
    'd': duration.inMilliseconds,
    'c': completed,
    't': updatedAt.millisecondsSinceEpoch,
  };

  static VideoProgressEntry? fromJson(Object? json) {
    if (json is! Map) return null;
    final p = json['p'];
    final d = json['d'];
    if (p is! int || d is! int) return null;
    return VideoProgressEntry(
      position: Duration(milliseconds: p),
      duration: Duration(milliseconds: d),
      completed: json['c'] == true,
      updatedAt: DateTime.fromMillisecondsSinceEpoch(
        json['t'] is int ? json['t'] as int : 0,
      ),
    );
  }
}

abstract interface class VideoProgressStore {
  Future<VideoProgressEntry?> load(String key);
  Future<void> save(VideoProgressEntry entry, {required String key});
  Future<void> remove(String key);
}

class SharedPreferencesVideoProgressStore implements VideoProgressStore {
  SharedPreferencesVideoProgressStore({
    this.namespace = 'venire.video.progress',
    this.writeDebounce = const Duration(seconds: 2),
  });

  static const int _maxEntries = 400;
  final String namespace;
  final Duration writeDebounce;
  final Map<String, VideoProgressEntry> _cache = <String, VideoProgressEntry>{};
  Timer? _coalesce;
  bool _loading = false;
  bool _loaded = false;

  Future<void> _ensureLoaded() async {
    if (_loaded || _loading) return;
    _loading = true;
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(namespace);
      if (raw != null) {
        final decoded = jsonDecode(raw);
        if (decoded is Map) {
          for (final entry in decoded.entries) {
            final value = VideoProgressEntry.fromJson(entry.value);
            if (value != null) _cache[entry.key] = value;
          }
        }
      }
      _loaded = true;
    } finally {
      _loading = false;
    }
  }

  @override
  Future<VideoProgressEntry?> load(String key) async {
    await _ensureLoaded();
    return _cache[key];
  }

  @override
  Future<void> save(VideoProgressEntry entry, {required String key}) async {
    await _ensureLoaded();
    _cache[key] = entry;
    if (_cache.length > _maxEntries) _trim();
    _coalesce?.cancel();
    _coalesce = Timer(writeDebounce, _write);
  }

  void _trim() {
    final sorted = _cache.entries.toList(growable: false)
      ..sort((a, b) => b.value.updatedAt.compareTo(a.value.updatedAt));
    _cache
      ..clear()
      ..addEntries(sorted.take(_maxEntries));
  }

  @override
  Future<void> remove(String key) async {
    await _ensureLoaded();
    _cache.remove(key);
    await _write();
  }

  Future<void> flush() async {
    _coalesce?.cancel();
    await _write();
  }

  Future<void> _write() async {
    final prefs = await SharedPreferences.getInstance();
    final payload = <String, dynamic>{
      for (final e in _cache.entries) e.key: e.value.toJson(),
    };
    await prefs.setString(namespace, jsonEncode(payload));
  }
}

/// Recent-playback record surfaced by player history lists and resume prompts.
@immutable
class MediaPlaybackHistoryEntry {
  const MediaPlaybackHistoryEntry({
    required this.key,
    required this.title,
    required this.source,
    required this.position,
    required this.duration,
    required this.completed,
    required this.updatedAt,
    this.subtitle,
  });

  final String key;
  final String title;
  final String source;
  final String? subtitle;
  final Duration position;
  final Duration duration;
  final bool completed;
  final DateTime updatedAt;

  Duration? get resumeAt => VideoPlaybackProgress.restorePosition(
    position: position,
    duration: duration,
    completed: completed,
  );

  Map<String, dynamic> toJson() => <String, dynamic>{
    'k': key,
    'n': title,
    's': source,
    if (subtitle != null) 'sub': subtitle,
    'p': position.inMilliseconds,
    'd': duration.inMilliseconds,
    'c': completed,
    't': updatedAt.millisecondsSinceEpoch,
  };

  static MediaPlaybackHistoryEntry? fromJson(Object? json) {
    if (json is! Map) return null;
    final key = json['k'];
    final title = json['n'];
    final source = json['s'];
    final p = json['p'];
    final d = json['d'];
    if (key is! String ||
        title is! String ||
        source is! String ||
        p is! int ||
        d is! int) {
      return null;
    }
    return MediaPlaybackHistoryEntry(
      key: key,
      title: title,
      source: source,
      subtitle: json['sub'] is String ? json['sub'] as String : null,
      position: Duration(milliseconds: p),
      duration: Duration(milliseconds: d),
      completed: json['c'] == true,
      updatedAt: DateTime.fromMillisecondsSinceEpoch(
        json['t'] is int ? json['t'] as int : 0,
      ),
    );
  }
}

abstract interface class MediaPlaybackHistoryStore {
  Future<List<MediaPlaybackHistoryEntry>> listRecent({int limit = 100});
  Future<void> record(MediaPlaybackHistoryEntry entry);
  Future<void> remove(String key);
  Future<void> clear();
}

class SharedPreferencesMediaPlaybackHistoryStore
    implements MediaPlaybackHistoryStore {
  SharedPreferencesMediaPlaybackHistoryStore({
    this.namespace = 'venire.video.history',
    this.maxEntries = 100,
    this.writeDebounce = const Duration(seconds: 2),
  });

  final String namespace;
  final int maxEntries;
  final Duration writeDebounce;
  List<MediaPlaybackHistoryEntry>? _items;
  Timer? _coalesce;

  Future<List<MediaPlaybackHistoryEntry>> _loadAll() async {
    if (_items != null) return _items!;
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(namespace);
    final loaded = <MediaPlaybackHistoryEntry>[];
    if (raw != null) {
      final decoded = jsonDecode(raw);
      if (decoded is List) {
        for (final entry in decoded) {
          final parsed = MediaPlaybackHistoryEntry.fromJson(entry);
          if (parsed != null) loaded.add(parsed);
        }
      }
    }
    loaded.sort((a, b) => b.updatedAt.compareTo(a.updatedAt));
    _items = loaded;
    return loaded;
  }

  @override
  Future<List<MediaPlaybackHistoryEntry>> listRecent({int limit = 100}) async {
    final all = await _loadAll();
    return List<MediaPlaybackHistoryEntry>.unmodifiable(all.take(limit));
  }

  @override
  Future<void> record(MediaPlaybackHistoryEntry entry) async {
    final all = await _loadAll();
    all.removeWhere((e) => e.key == entry.key);
    all.insert(0, entry);
    if (all.length > maxEntries) {
      all.removeRange(maxEntries, all.length);
    }
    _coalesce?.cancel();
    _coalesce = Timer(writeDebounce, () {
      final current = _items;
      if (current != null) unawaited(_persist(current));
    });
  }

  Future<void> flush() async {
    _coalesce?.cancel();
    _coalesce = null;
    final current = _items;
    if (current != null) {
      await _persist(current);
    }
  }

  @override
  Future<void> remove(String key) async {
    final all = await _loadAll();
    all.removeWhere((e) => e.key == key);
    _coalesce?.cancel();
    _coalesce = null;
    await _persist(all);
  }

  @override
  Future<void> clear() async {
    _items = <MediaPlaybackHistoryEntry>[];
    _coalesce?.cancel();
    _coalesce = null;
    await _persist(_items!);
  }

  Future<void> _persist(List<MediaPlaybackHistoryEntry> items) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      namespace,
      jsonEncode(<dynamic>[for (final e in items) e.toJson()]),
    );
  }
}

String videoProgressKey({
  required String comicId,
  required String chapterId,
  required int pageIndex,
}) => '$comicId|$chapterId|$pageIndex';
