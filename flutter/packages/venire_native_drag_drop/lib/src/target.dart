part of '../venire_native_drag_drop.dart';

class NativeDropTarget extends StatelessWidget {
  const NativeDropTarget({
    super.key,
    required this.child,
    required this.onDrop,
    this.customIds = const [],
    this.onEnter,
    this.onExit,
    this.onOver,
  });
  final Widget child;
  final List<String> customIds;
  final FutureOr<void> Function(List<DragPayload>) onDrop;
  final VoidCallback? onEnter, onExit;
  final ValueChanged<bool>? onOver;

  @override
  Widget build(BuildContext context) {
    if (!nativeDragSupported) {
      return child;
    }
    final formats = <native.DataFormat>[
      ...customIds.map(_custom),
      native.Formats.fileUri,
      ..._images.values.toSet(),
      native.Formats.uri,
      native.Formats.plainText,
      native.Formats.htmlText,
    ];
    return native.DropRegion(
      formats: formats,
      onDropEnter: (_) => onEnter?.call(),
      onDropLeave: (_) => onExit?.call(),
      onDropEnded: (_) => onExit?.call(),
      onDropOver: (event) {
        final accepted =
            event.session.allowedOperations.contains(
              native.DropOperation.copy,
            ) &&
            event.session.items.any((item) => formats.any(item.canProvide));
        onOver?.call(accepted);
        return accepted ? native.DropOperation.copy : native.DropOperation.none;
      },
      onPerformDrop: (event) async {
        final values = await Future.wait(
          event.session.items.map(
            (item) => decodeDrop(item.dataReader, customIds),
          ),
        );
        final items = values.whereType<DragPayload>().toList();
        if (context.mounted && items.isNotEmpty) await onDrop(items);
      },
      child: child,
    );
  }
}

Future<T?> _read<T extends Object>(
  DataReader reader,
  native.ValueFormat<T> format,
) {
  final result = Completer<T?>();
  if (!reader.canProvide(format)) return Future.value();
  final progress = reader.getValue<T>(
    format,
    result.complete,
    onError: (_) => result.complete(null),
  );
  if (progress == null && !result.isCompleted) result.complete(null);
  return result.future;
}

Future<Uint8List?> _image(DataReader reader, native.FileFormat format) {
  final result = Completer<Uint8List?>();
  final progress = reader.getFile(
    format,
    (file) async {
      try {
        result.complete(await file.readAll());
      } catch (_) {
        result.complete(null);
      }
    },
    onError: (_) => result.complete(null),
    synthesizeFilesFromURIs: false,
  );
  if (progress == null && !result.isCompleted) result.complete(null);
  return result.future;
}

@visibleForTesting
Future<DragPayload?> decodeDrop(
  DataReader? reader,
  List<String> customIds,
) async {
  if (reader == null) return null;
  for (final id in customIds) {
    final value = await _read(reader, _custom(id));
    if (value != null) return DragPayload(custom: {id: value});
  }
  final uri = await _read(reader, native.Formats.fileUri);
  if (uri != null && uri.scheme == 'file') {
    try {
      final path = uri.toFilePath();
      final type = await FileSystemEntity.type(path);
      if (type == FileSystemEntityType.directory) {
        return DragPayload(directory: Directory(path));
      }
      if (type == FileSystemEntityType.file) {
        return DragPayload(file: File(path));
      }
    } on ArgumentError {
      // A malformed URI can still have a usable text representation.
    } on UnsupportedError {
      // The URI does not represent a path on this platform.
    }
  }
  for (final format in _images.values.toSet()) {
    if (!reader.canProvide(format) || reader.isSynthesized(format)) continue;
    final bytes = await _image(reader, format);
    if (bytes != null && bytes.isNotEmpty) return DragPayload(image: bytes);
  }
  final link = await _read(reader, native.Formats.uri);
  if (link != null && link.uri.hasScheme) return DragPayload(url: link.uri);
  final text = await _read(reader, native.Formats.plainText);
  if (text != null) return DragPayload(text: text);
  final html = await _read(reader, native.Formats.htmlText);
  return html == null ? null : DragPayload(html: html);
}
