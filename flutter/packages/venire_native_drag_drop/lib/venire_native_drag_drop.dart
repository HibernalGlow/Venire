import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:super_drag_and_drop/super_drag_and_drop.dart' as native;
import 'package:super_clipboard/super_clipboard.dart' show DataReader;

part 'src/target.dart';

bool get nativeDragSupported =>
    !kIsWeb &&
    (defaultTargetPlatform == TargetPlatform.macOS ||
        defaultTargetPlatform == TargetPlatform.windows);

const _images = {
  'png': native.Formats.png,
  'jpg': native.Formats.jpeg,
  'jpeg': native.Formats.jpeg,
  'gif': native.Formats.gif,
  'webp': native.Formats.webp,
  'bmp': native.Formats.bmp,
  'tiff': native.Formats.tiff,
};

native.CustomValueFormat<String> _custom(String id) =>
    native.CustomValueFormat<String>(applicationId: id);

/// One object, possibly with multiple representations. The provider returns
/// a readable cache file and retains ownership of it.
class DragPayload {
  const DragPayload({
    this.text,
    this.html,
    this.url,
    this.file,
    this.directory,
    this.image,
    this.name,
    this.provideFile,
    this.custom = const {},
  });
  final String? text, html, name;
  final Uri? url;
  final File? file;
  final Directory? directory;
  final Uint8List? image;
  final Future<File> Function()? provideFile;
  final Map<String, String> custom;
}

class NativeDragSource extends StatelessWidget {
  const NativeDragSource({
    super.key,
    required this.payload,
    required this.child,
    this.dragPreview,
  });
  final DragPayload payload;
  final Widget child;
  final Widget? dragPreview;

  @override
  Widget build(BuildContext context) {
    if (!nativeDragSupported) return child;
    final preview = dragPreview;
    return native.DragItemWidget(
      dragItemProvider: (_) => encodeDrag(payload),
      allowedOperations: () => [native.DropOperation.copy],
      dragBuilder: preview == null ? null : (_, _) => preview,
      child: native.DraggableWidget(child: child),
    );
  }
}

@visibleForTesting
native.DragItem encodeDrag(DragPayload data) {
  final item = native.DragItem(suggestedName: data.name);
  final format =
      _images[data.name?.split('.').last.toLowerCase()] ??
      (data.name == null && data.image != null ? native.Formats.png : null);
  if (data.file != null || data.directory != null) {
    item.add(native.Formats.fileUri(data.file?.uri ?? data.directory!.uri));
  }
  if (format != null && data.image != null) {
    item.add(format(data.image!));
  }
  if (format != null && data.provideFile != null) {
    Future<File>? pending;
    Future<File> resolve() => pending ??= data.provideFile!();
    if (item.virtualFileSupported) {
      item.addVirtualFile(
        format: format,
        provider: (sink, progress) {
          unawaited(writeVirtualFile(resolve, sink, progress.onCancel));
        },
      );
    }
    item.add(format.lazy(() async => (await resolve()).readAsBytes()));
  }
  if (data.url != null) {
    item.add(native.Formats.uri(native.NamedUri(data.url!)));
  }
  if (data.html != null) {
    item.add(native.Formats.htmlText(data.html!));
  }
  final plain = data.text ?? data.url?.toString();
  if (plain != null) {
    item.add(native.Formats.plainText(plain));
  }
  for (final entry in data.custom.entries) {
    item.add(_custom(entry.key)(entry.value));
  }
  return item;
}

@visibleForTesting
Future<void> writeVirtualFile(
  Future<File> Function() resolve,
  EventSink Function({required int fileSize}) open,
  Listenable cancellation,
) async {
  EventSink? output;
  var cancelled = false;
  void cancel() => cancelled = true;
  cancellation.addListener(cancel);
  try {
    final file = await resolve();
    if (cancelled) return;
    final size = await file.length();
    if (cancelled) return;
    if (size == 0) throw const FormatException('Empty file');
    output = open(fileSize: size);
    var sent = 0;
    await for (final bytes in file.openRead()) {
      if (cancelled) return;
      sent += bytes.length;
      if (sent > size) throw const FormatException('File changed');
      output.add(bytes);
    }
    if (!cancelled && sent != size)
      throw const FormatException('Incomplete file');
  } catch (error, stack) {
    if (!cancelled) {
      output ??= open(fileSize: 0);
      output.addError(error, stack);
    }
  } finally {
    cancellation.removeListener(cancel);
    output?.close();
  }
}
