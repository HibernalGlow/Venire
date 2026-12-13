import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:super_clipboard/super_clipboard.dart'
    show
        AsyncValueChanged,
        CustomValueFormat,
        DataFormat,
        DataReader,
        DataReaderFile,
        FileFormat,
        Formats,
        NamedUri,
        PlatformFormat,
        ReadProgress,
        ValueFormat,
        VirtualFileReceiver;
import 'package:venire_native_drag_drop/venire_native_drag_drop.dart';

class _Progress implements ReadProgress {
  @override
  final ValueNotifier<double?> fraction = ValueNotifier(1);
  @override
  final ValueNotifier<bool> cancellable = ValueNotifier(false);
  @override
  void cancel() {}
}

class _File implements DataReaderFile {
  _File(this.bytes);
  final Uint8List bytes;
  @override
  String? get fileName => null;
  @override
  int get fileSize => bytes.length;
  @override
  Stream<Uint8List> getStream() => Stream.value(bytes);
  @override
  void close() {}
  @override
  Future<Uint8List> readAll() async => bytes;
}

class _FakeReader extends DataReader {
  _FakeReader({
    this.text,
    this.html,
    this.link,
    this.fileUri,
    this.tag,
    this.image,
    this.synthesized = const {},
  });

  final String? text;
  final String? html;
  final Uri? link;
  final Uri? fileUri;
  final String? tag;
  final Uint8List? image;
  final Set<DataFormat> synthesized;

  @override
  List<DataFormat> getFormats(List<DataFormat> allFormats) => allFormats;

  @override
  ReadProgress? getValue<T extends Object>(
    ValueFormat<T> format,
    AsyncValueChanged<T?> onValue, {
    ValueChanged<Object>? onError,
  }) {
    Object? value;
    final custom = format is CustomValueFormat
        ? format as CustomValueFormat
        : null;
    if (format == Formats.plainText) {
      value = text;
    } else if (format == Formats.htmlText) {
      value = html;
    } else if (format == Formats.uri) {
      value = link == null ? null : NamedUri(link!);
    } else if (format == Formats.fileUri) {
      value = fileUri;
    } else if (custom?.applicationId == 'net.venire.ptilo.tag') {
      value = tag;
    }
    if (value is! T) return null;
    onValue(value);
    return _Progress();
  }

  @override
  ReadProgress? getFile(
    FileFormat? format,
    AsyncValueChanged<DataReaderFile> onFile, {
    ValueChanged<Object>? onError,
    bool allowVirtualFiles = true,
    bool synthesizeFilesFromURIs = true,
  }) {
    if (format == null || image == null) return null;
    if (format != Formats.png) return null;
    onFile(_File(image!));
    return _Progress();
  }

  @override
  bool isSynthesized(DataFormat format) => synthesized.contains(format);
  @override
  bool isVirtual(DataFormat format) => false;
  @override
  Future<String?> getSuggestedName() async => null;
  @override
  Future<VirtualFileReceiver?> getVirtualFileReceiver({
    FileFormat? format,
  }) async => null;
  @override
  List<PlatformFormat> get platformFormats => const [];
}

class _RecordingSink implements EventSink {
  final bytes = <int>[];
  final errors = <Object>[];
  int? openedSize;
  bool closed = false;

  @override
  void add(dynamic event) {
    if (event is List<int>) bytes.addAll(event);
  }

  @override
  void addError(Object error, [StackTrace? stackTrace]) => errors.add(error);

  @override
  Future<void> close() async => closed = true;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
  tearDownAll(() => debugDefaultTargetPlatformOverride = null);

  group('encodeDrag', () {
    test('one payload produces one drag item', () {
      final item = encodeDrag(
        const DragPayload(text: 'tag', custom: {'net.venire.ptilo.tag': 'tag'}),
      );
      expect(item.suggestedName, isNull);
      expect(item.data, hasLength(2));
      expect(item.localData, isNull);
    });

    test('link payload carries text, link and lazily resolved original', () {
      final item = encodeDrag(
        DragPayload(
          url: Uri.parse('https://www.pixiv.net/artworks/42'),
          name: '42_p0.png',
          provideFile: () async => File('unused'),
        ),
      );
      expect(item.suggestedName, '42_p0.png');
      expect(item.data, hasLength(4));
      expect(item.virtualFileSupported, isTrue);
    });

    test('non image attachment is exported as a plain file', () {
      final item = encodeDrag(DragPayload(file: File('/tmp/a.zip')));
      expect(item.data, hasLength(1));
    });

    test('image without a name defaults to png bytes', () {
      final item = encodeDrag(DragPayload(image: Uint8List.fromList([7, 8])));
      expect(item.data, hasLength(1));
    });
  });

  group('writeVirtualFile', () {
    test('cancel while resolving skips the file', () async {
      final cancellation = ValueNotifier<bool>(false);
      final resolved = Completer<File>();
      var requested = false;
      _RecordingSink? opened;
      final write = writeVirtualFile(
        () {
          requested = true;
          return resolved.future;
        },
        ({required int fileSize}) => opened ??= _RecordingSink(),
        cancellation,
      );
      cancellation.value = true;
      resolved.complete(File('cancelled'));
      await write;
      expect(requested, isTrue);
      expect(opened, isNull);
    });

    test('streams exact file contents once', () async {
      final file = File(
        '${Directory.systemTemp.createTempSync('ptilo-drag-').path}/a.png',
      );
      addTearDown(() => file.parent.delete(recursive: true));
      await file.writeAsBytes([1, 2, 3, 4]);
      final sink = _RecordingSink();
      await writeVirtualFile(() async => file, ({required int fileSize}) {
        sink.openedSize = fileSize;
        return sink;
      }, ValueNotifier<bool>(false));
      expect(sink.openedSize, 4);
      expect(sink.bytes, [1, 2, 3, 4]);
      expect(sink.errors, isEmpty);
      expect(sink.closed, isTrue);
    });

    test('failed provider reports an error sink', () async {
      final sink = _RecordingSink();
      await writeVirtualFile(
        () async => throw const FileSystemException('offline'),
        ({required int fileSize}) {
          sink.openedSize = fileSize;
          return sink;
        },
        ValueNotifier<bool>(false),
      );
      expect(sink.openedSize, 0);
      expect(sink.errors.single, isA<FileSystemException>());
      expect(sink.closed, isTrue);
    });
  });

  group('decodeDrop', () {
    const tagId = 'net.venire.ptilo.tag';

    test('application tag wins over text', () async {
      final payload = await decodeDrop(
        _FakeReader(tag: 'blue sky', text: 'ignored'),
        const [tagId],
      );
      expect(payload!.custom, {tagId: 'blue sky'});
      expect(payload.text, isNull);
    });

    test('existing file and directory keep their paths', () async {
      final dir = await Directory.systemTemp.createTemp('ptilo-drop-');
      addTearDown(() => dir.delete(recursive: true));
      final file = File('${dir.path}/a.png');
      await file.writeAsBytes([1]);
      final filePayload = await decodeDrop(
        _FakeReader(fileUri: file.uri),
        const [],
      );
      expect(filePayload!.file?.path, file.path);
      final dirPayload = await decodeDrop(
        _FakeReader(fileUri: dir.uri),
        const [],
      );
      expect(
        dirPayload!.directory!.resolveSymbolicLinksSync(),
        dir.resolveSymbolicLinksSync(),
      );
    });

    test('image bytes without a path become an image payload', () async {
      final payload = await decodeDrop(
        _FakeReader(image: Uint8List.fromList([9, 8, 7])),
        const [],
      );
      expect(payload!.image, [9, 8, 7]);
    });

    test('synthesized images are skipped in favour of the link', () async {
      final payload = await decodeDrop(
        _FakeReader(
          image: Uint8List.fromList([1]),
          link: Uri.parse('https://example.com/a'),
          synthesized: {Formats.png},
        ),
        const [],
      );
      expect(payload!.image, isNull);
      expect(payload.url, Uri.parse('https://example.com/a'));
    });

    test('link, text and html fall back in order', () async {
      final link = await decodeDrop(
        _FakeReader(link: Uri.parse('https://a.b/c'), text: 'text'),
        const [],
      );
      expect(link!.url, Uri.parse('https://a.b/c'));
      final text = await decodeDrop(_FakeReader(text: 'text'), const []);
      expect(text!.text, 'text');
      final html = await decodeDrop(_FakeReader(html: '<b>x</b>'), const []);
      expect(html!.html, '<b>x</b>');
      expect(await decodeDrop(_FakeReader(), const []), isNull);
    });
  });
}
