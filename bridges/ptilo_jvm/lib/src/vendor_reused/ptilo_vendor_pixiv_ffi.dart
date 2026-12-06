import 'dart:convert';
import 'dart:ffi' as ffi;
import 'dart:io';

import '../ptilo_core_transport.dart';

typedef _DispatchNative =
    ffi.Pointer<ffi.Char> Function(
      ffi.Pointer<ffi.Char> method,
      ffi.Pointer<ffi.Char> paramsJson,
    );
typedef _DispatchDart =
    ffi.Pointer<ffi.Char> Function(
      ffi.Pointer<ffi.Char> method,
      ffi.Pointer<ffi.Char> paramsJson,
    );

typedef _FreeNative = ffi.Void Function(ffi.Pointer<ffi.Char> ptr);
typedef _FreeDart = void Function(ffi.Pointer<ffi.Char> ptr);

/// Pure `dart:ffi` binding to `libptilo_vendor_pixiv` (`core/ptilo_vendor_pixiv`),
/// which directly wraps `vendor/pixiv-api` (`pixiv-client v2.0.0`) and
/// `vendor/freepiv`'s pure-Rust Ugoira ZIP/GIF pipeline.
///
/// Plug directly into [PtiloRustFrbTransport] via [asDispatcher].
final class PtiloVendorPixivFfi {
  PtiloVendorPixivFfi._(this._dispatch, this._free);

  final _DispatchDart _dispatch;
  final _FreeDart _free;

  /// Loads the unified `libptilo_uniffi` single-Rust library (shared by both
  /// Venire Flutter and Ptilo CMP) from [libraryPath] or platform default name.
  factory PtiloVendorPixivFfi.open({String? libraryPath}) {
    final resolvedPath = libraryPath ?? defaultLibraryName();
    final dylib = ffi.DynamicLibrary.open(resolvedPath);
    final dispatch = dylib.lookupFunction<_DispatchNative, _DispatchDart>(
      'ptilo_uniffi_c_dispatch_json',
    );
    final free = dylib.lookupFunction<_FreeNative, _FreeDart>(
      'ptilo_uniffi_c_free_string',
    );
    return PtiloVendorPixivFfi._(dispatch, free);
  }

  static String defaultLibraryName() {
    if (Platform.isMacOS || Platform.isIOS) {
      return 'libptilo_uniffi.dylib';
    }
    if (Platform.isWindows) {
      return 'ptilo_uniffi.dll';
    }
    return 'libptilo_uniffi.so';
  }

  /// Synchronously invokes the Rust C-ABI JSON dispatcher and frees native memory.
  String dispatchJsonSync(String method, String paramsJson) {
    final methodPtr = _toNativeUtf8(method);
    final paramsPtr = _toNativeUtf8(paramsJson);
    try {
      final outPtr = _dispatch(methodPtr, paramsPtr);
      if (outPtr == ffi.nullptr) {
        return '{"ok":false,"error":{"code":"FFI_NULL","message":"null response"}}';
      }
      try {
        return _fromNativeUtf8(outPtr);
      } finally {
        _free(outPtr);
      }
    } finally {
      _freeDartBuffer(methodPtr);
      _freeDartBuffer(paramsPtr);
    }
  }

  /// Returns a [PtiloVendorPixivDispatcher] ready to pass into [PtiloRustFrbTransport].
  PtiloVendorPixivDispatcher asDispatcher() =>
      (String method, String paramsJson) async =>
          dispatchJsonSync(method, paramsJson);

  static final Map<int, ffi.Pointer<ffi.Uint8>> _allocs = {};

  static ffi.Pointer<ffi.Char> _toNativeUtf8(String value) {
    final bytes = utf8.encode(value);
    final raw = _malloc(bytes.length + 1);
    final view = raw.asTypedList(bytes.length + 1);
    view.setAll(0, bytes);
    view[bytes.length] = 0;
    _allocs[raw.address] = raw;
    return raw.cast<ffi.Char>();
  }

  static void _freeDartBuffer(ffi.Pointer<ffi.Char> ptr) {
    final raw = _allocs.remove(ptr.address);
    if (raw != null) {
      _libcFree(raw.cast<ffi.Void>());
    }
  }

  static String _fromNativeUtf8(ffi.Pointer<ffi.Char> ptr) {
    final bytes = ptr.cast<ffi.Uint8>();
    var len = 0;
    while (bytes[len] != 0) {
      len++;
    }
    return utf8.decode(bytes.asTypedList(len));
  }

  static final ffi.DynamicLibrary _process = ffi.DynamicLibrary.process();
  static final ffi.Pointer<ffi.Uint8> Function(int) _malloc = _process
      .lookupFunction<
        ffi.Pointer<ffi.Uint8> Function(ffi.Size),
        ffi.Pointer<ffi.Uint8> Function(int)
      >('malloc');
  static final void Function(ffi.Pointer<ffi.Void>) _libcFree = _process
      .lookupFunction<
        ffi.Void Function(ffi.Pointer<ffi.Void>),
        void Function(ffi.Pointer<ffi.Void>)
      >('free');
}
