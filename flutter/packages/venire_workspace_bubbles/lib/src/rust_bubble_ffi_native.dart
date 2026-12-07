import 'dart:convert';
import 'dart:ffi' as ffi;
import 'dart:io';

typedef _EngineNewNative = ffi.Pointer<ffi.Void> Function(ffi.Pointer<ffi.Char>);
typedef _EngineNewDart = ffi.Pointer<ffi.Void> Function(ffi.Pointer<ffi.Char>);

typedef _EngineFreeNative = ffi.Void Function(ffi.Pointer<ffi.Void>);
typedef _EngineFreeDart = void Function(ffi.Pointer<ffi.Void>);

typedef _EngineDispatchNative =
    ffi.Pointer<ffi.Char> Function(
      ffi.Pointer<ffi.Void>,
      ffi.Pointer<ffi.Char>,
    );
typedef _EngineDispatchDart =
    ffi.Pointer<ffi.Char> Function(
      ffi.Pointer<ffi.Void>,
      ffi.Pointer<ffi.Char>,
    );

typedef _EngineSnapshotNative =
    ffi.Pointer<ffi.Char> Function(ffi.Pointer<ffi.Void>);
typedef _EngineSnapshotDart =
    ffi.Pointer<ffi.Char> Function(ffi.Pointer<ffi.Void>);

typedef _ResolvePlacementNative =
    ffi.Pointer<ffi.Char> Function(ffi.Pointer<ffi.Char>);
typedef _ResolvePlacementDart =
    ffi.Pointer<ffi.Char> Function(ffi.Pointer<ffi.Char>);

typedef _EstimateBytesNative = ffi.Int64 Function(ffi.Pointer<ffi.Char>);
typedef _EstimateBytesDart = int Function(ffi.Pointer<ffi.Char>);

typedef _StringFreeNative = ffi.Void Function(ffi.Pointer<ffi.Char>);
typedef _StringFreeDart = void Function(ffi.Pointer<ffi.Char>);

typedef _AllocNative = ffi.Pointer<ffi.Uint8> Function(ffi.Size);
typedef _AllocDart = ffi.Pointer<ffi.Uint8> Function(int);

typedef _DeallocNative = ffi.Void Function(ffi.Pointer<ffi.Uint8>, ffi.Size);
typedef _DeallocDart = void Function(ffi.Pointer<ffi.Uint8>, int);

final class _RustBubbleLibrary {
  _RustBubbleLibrary(ffi.DynamicLibrary lib)
    : engineNew = lib.lookupFunction<_EngineNewNative, _EngineNewDart>(
        'venire_bubbles_engine_new',
      ),
      engineFree = lib.lookupFunction<_EngineFreeNative, _EngineFreeDart>(
        'venire_bubbles_engine_free',
      ),
      engineDispatch =
          lib.lookupFunction<_EngineDispatchNative, _EngineDispatchDart>(
            'venire_bubbles_engine_dispatch',
          ),
      engineSnapshot =
          lib.lookupFunction<_EngineSnapshotNative, _EngineSnapshotDart>(
            'venire_bubbles_engine_snapshot',
          ),
      resolvePlacement =
          lib.lookupFunction<_ResolvePlacementNative, _ResolvePlacementDart>(
            'venire_bubbles_resolve_placement',
          ),
      estimateBytes =
          lib.lookupFunction<_EstimateBytesNative, _EstimateBytesDart>(
            'venire_bubbles_estimate_bytes',
          ),
      stringFree = lib.lookupFunction<_StringFreeNative, _StringFreeDart>(
        'venire_bubbles_string_free',
      ),
      alloc = lib.lookupFunction<_AllocNative, _AllocDart>(
        'venire_bubbles_alloc',
      ),
      dealloc = lib.lookupFunction<_DeallocNative, _DeallocDart>(
        'venire_bubbles_dealloc',
      );

  final _EngineNewDart engineNew;
  final _EngineFreeDart engineFree;
  final _EngineDispatchDart engineDispatch;
  final _EngineSnapshotDart engineSnapshot;
  final _ResolvePlacementDart resolvePlacement;
  final _EstimateBytesDart estimateBytes;
  final _StringFreeDart stringFree;
  final _AllocDart alloc;
  final _DeallocDart dealloc;

  static _RustBubbleLibrary? _cached;
  static bool _attempted = false;

  static _RustBubbleLibrary? tryLoad() {
    if (_attempted) return _cached;
    _attempted = true;

    final candidates = _candidateLibraryPaths();
    for (final path in candidates) {
      if (path.contains(Platform.pathSeparator) && !File(path).existsSync()) {
        continue;
      }
      try {
        final dylib = ffi.DynamicLibrary.open(path);
        _cached = _RustBubbleLibrary(dylib);
        return _cached;
      } catch (_) {
        // 尝试下一个候选路径
      }
    }

    // 静态链接场景（如 iOS / 单体可执行文件）尝试从当前进程符号表加载
    try {
      final proc = ffi.DynamicLibrary.process();
      _cached = _RustBubbleLibrary(proc);
      return _cached;
    } catch (_) {
      return null;
    }
  }

  static List<String> _candidateLibraryPaths() {
    final fileName = switch (Platform.operatingSystem) {
      'macos' || 'ios' => 'libvenire_bubbles_core.dylib',
      'windows' => 'venire_bubbles_core.dll',
      _ => 'libvenire_bubbles_core.so',
    };
    final out = <String>[];
    final envPath = Platform.environment['VENIRE_BUBBLES_LIB_PATH'];
    if (envPath != null && envPath.trim().isNotEmpty) {
      out.add(envPath.trim());
    }

    // 应用包内（macOS Frameworks / 可执行文件同目录）
    final exeDir = File(Platform.resolvedExecutable).parent.path;
    out.add('$exeDir/$fileName');
    if (Platform.isMacOS) {
      out.add('$exeDir/../Frameworks/$fileName');
    }

    // Venire 统一 Rust target 缓存（Taskfile.yml 默认 /Volumes/BOX/rossi-target）
    final cargoTarget = Platform.environment['CARGO_TARGET_DIR'];
    if (cargoTarget != null && cargoTarget.trim().isNotEmpty) {
      out.add('${cargoTarget.trim()}/release/$fileName');
      out.add('${cargoTarget.trim()}/debug/$fileName');
    }
    out.add('/Volumes/BOX/rossi-target/release/$fileName');
    out.add('/Volumes/BOX/rossi-target/debug/$fileName');

    // 向上探测 Venire 仓库内 core/venire_bubbles_core/target
    var dir = Directory.current;
    for (var depth = 0; depth < 6; depth++) {
      out.add('${dir.path}/core/venire_bubbles_core/target/release/$fileName');
      out.add('${dir.path}/core/venire_bubbles_core/target/debug/$fileName');
      final parent = dir.parent;
      if (parent.path == dir.path) break;
      dir = parent;
    }

    // 系统动态库搜索路径
    out.add(fileName);
    return out;
  }

  T withCString<T>(String value, T Function(ffi.Pointer<ffi.Char> ptr) body) {
    final bytes = utf8.encode(value);
    final cap = bytes.length + 1;
    final raw = alloc(cap);
    try {
      final view = raw.asTypedList(cap);
      view.setAll(0, bytes);
      view[bytes.length] = 0;
      return body(raw.cast<ffi.Char>());
    } finally {
      dealloc(raw, cap);
    }
  }

  String readAndFreeCString(ffi.Pointer<ffi.Char> ptr) {
    if (ptr == ffi.nullptr) return '';
    try {
      final bytes = <int>[];
      final u8 = ptr.cast<ffi.Uint8>();
      var offset = 0;
      while (true) {
        final b = (u8 + offset).value;
        if (b == 0) break;
        bytes.add(b);
        offset++;
      }
      return utf8.decode(bytes, allowMalformed: true);
    } finally {
      stringFree(ptr);
    }
  }
}

/// 薄型 Rust 气泡状态机 FFI 句柄：所有状态迁移、LRU 休眠、摆位裁决与序列化均在 Rust 中执行。
final class RustBubbleEngineHandle {
  RustBubbleEngineHandle._(this._lib, this._ptr);

  final _RustBubbleLibrary _lib;
  ffi.Pointer<ffi.Void> _ptr;

  static bool get isLibraryAvailable => _RustBubbleLibrary.tryLoad() != null;

  static RustBubbleEngineHandle? tryCreate(Map<String, Object?> initPayload) {
    final lib = _RustBubbleLibrary.tryLoad();
    if (lib == null) return null;
    final encoded = jsonEncode(initPayload);
    final ptr = lib.withCString(encoded, lib.engineNew);
    if (ptr == ffi.nullptr) return null;
    return RustBubbleEngineHandle._(lib, ptr);
  }

  static Map<String, Object?>? resolvePlacement(Map<String, Object?> input) {
    final lib = _RustBubbleLibrary.tryLoad();
    if (lib == null) return null;
    final raw = lib.withCString(
      jsonEncode(input),
      (ptr) => lib.readAndFreeCString(lib.resolvePlacement(ptr)),
    );
    if (raw.isEmpty) return null;
    final decoded = jsonDecode(raw);
    return decoded is Map<String, Object?>
        ? decoded
        : (decoded is Map ? Map<String, Object?>.from(decoded) : null);
  }

  static int? estimateBytes(Map<String, Object?> input) {
    final lib = _RustBubbleLibrary.tryLoad();
    if (lib == null) return null;
    return lib.withCString(jsonEncode(input), lib.estimateBytes);
  }

  Map<String, Object?>? dispatch(Map<String, Object?> command) {
    if (_ptr == ffi.nullptr) return null;
    final raw = _lib.withCString(
      jsonEncode(command),
      (ptr) => _lib.readAndFreeCString(_lib.engineDispatch(_ptr, ptr)),
    );
    if (raw.isEmpty) return null;
    final decoded = jsonDecode(raw);
    if (decoded is Map) {
      return Map<String, Object?>.from(decoded);
    }
    return null;
  }

  Map<String, Object?>? snapshot() {
    if (_ptr == ffi.nullptr) return null;
    final raw = _lib.readAndFreeCString(_lib.engineSnapshot(_ptr));
    if (raw.isEmpty) return null;
    final decoded = jsonDecode(raw);
    if (decoded is Map) {
      return Map<String, Object?>.from(decoded);
    }
    return null;
  }

  void dispose() {
    if (_ptr != ffi.nullptr) {
      _lib.engineFree(_ptr);
      _ptr = ffi.nullptr;
    }
  }
}
