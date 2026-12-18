import 'dart:convert';

import 'extension_models.dart';

/// Unique `InAppWebView` JavaScript handler name for Venire site extensions.
const String kVenireExtensionHandler = 'venireExt';

/// Per-document idempotency flag so `onLoadStop` late-install never runs twice.
const String kVenireExtensionInstalledFlag = '__venireExtHostInstalled';

/// Builds a single IIFE script injected at `AT_DOCUMENT_START` for all enabled
/// [extensions], modeled after Fushi's `buildWebBrowserExtensionBundle`.
///
/// Safety notes (inherited from Fushi):
/// - Runs only in the top-level frame of `http:` / `https:` documents.
/// - Each extension gets its own closure-scoped `venireExt` and MV3-like
///   `chrome` shim (`storage.local`, `runtime.sendMessage`, `runtime.onMessage`,
///   plus `venireExt.media.sendToReader`).
/// - The per-session [secret] prevents accidental page collision, NOT malicious
///   sandbox escape; Dart-side handlers must treat every call as untrusted.
String buildVenireExtensionBundle(
  List<VenireBrowserExtension> extensions, {
  required String secret,
}) {
  final List<VenireBrowserExtension> active = <VenireBrowserExtension>[
    for (final VenireBrowserExtension ext in extensions)
      if (ext.enabled &&
          ext.matches.isNotEmpty &&
          (ext.js.isNotEmpty || ext.css.isNotEmpty))
        ext,
  ];
  if (active.isEmpty) return '';

  final StringBuffer out = StringBuffer()
    ..writeln('(function(){')
    ..writeln('if (window.top !== window.self) return;')
    ..writeln(r'if (!/^https?:$/.test(location.protocol)) return;')
    ..writeln('if (window.$kVenireExtensionInstalledFlag) return;')
    ..writeln(
      'try { Object.defineProperty(window, "$kVenireExtensionInstalledFlag", '
      '{value: true}); } catch (_) { return; }',
    )
    ..writeln('var __secret = ${jsonEncode(secret)};')
    ..writeln('var __handler = ${jsonEncode(kVenireExtensionHandler)};')
    ..writeln(_kRuntimeBootstrapJs);

  for (final VenireBrowserExtension ext in active) {
    final List<Map<String, String>> parsedPatterns = <Map<String, String>>[
      for (final String p in ext.matches)
        if (parseVenireExtensionMatchPattern(p) case final parsed?)
          <String, String>{
            'scheme': parsed.scheme,
            'host': parsed.host,
            'path': parsed.path,
          },
    ];
    if (parsedPatterns.isEmpty) continue;

    final String runner = ext.runAt == VenireExtensionRunAt.documentStart
        ? '(function(fn){ fn(); })'
        : '__whenReady';
    out
      ..writeln('if (__matchesPage(${jsonEncode(parsedPatterns)})) {')
      ..writeln('  (function(){')
      ..writeln('    var __extId = ${jsonEncode(ext.id)};')
      ..writeln('    var venireExt = __createApi(__extId);')
      ..writeln('    var chrome = venireExt.chrome;');
    if (ext.css.isNotEmpty) {
      out.writeln('    __injectCss(__extId, ${jsonEncode(ext.css)});');
    }
    if (ext.js.isNotEmpty) {
      out.writeln('    $runner(function(){');
      for (final String script in ext.js) {
        out
          ..writeln('      try {')
          ..writeln(script)
          ..writeln('      } catch (_) {}');
      }
      out.writeln('    });');
    }
    out
      ..writeln('  })();')
      ..writeln('}');
  }

  out.writeln('})();');
  return out.toString();
}

const String _kRuntimeBootstrapJs = r'''
var __messageListeners = Object.create(null);
var __storageListeners = Object.create(null);

function __callHost(extId, op, extra) {
  var bridge = window.flutter_inappwebview;
  if (!bridge || typeof bridge.callHandler !== 'function') {
    return Promise.resolve(null);
  }
  var payload = Object.assign({ secret: __secret, extensionId: extId, op: op }, extra || {});
  try {
    return Promise.resolve(bridge.callHandler(__handler, payload));
  } catch (_) {
    return Promise.resolve(null);
  }
}

function __whenReady(fn) {
  if (document.readyState === 'interactive' || document.readyState === 'complete') {
    fn();
    return;
  }
  document.addEventListener('DOMContentLoaded', fn, { once: true });
}

function __injectCss(extId, cssText) {
  if (!cssText) return;
  var apply = function() {
    var root = document.head || document.documentElement;
    if (!root) return;
    var el = document.createElement('style');
    el.setAttribute('data-venire-ext', extId);
    el.textContent = cssText;
    root.appendChild(el);
  };
  if (document.head || document.documentElement) apply();
  else __whenReady(apply);
}

function __escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function __matchesPage(patterns) {
  var scheme = String(location.protocol || '').replace(/:$/, '').toLowerCase();
  var host = String(location.hostname || '').toLowerCase().replace(/\.$/, '');
  var path = String(location.pathname || '/');
  for (var i = 0; i < patterns.length; i++) {
    var p = patterns[i];
    if (p.scheme !== '*' && p.scheme !== scheme) continue;
    var hostOk = false;
    if (p.host === '*') hostOk = true;
    else if (p.host.indexOf('*.') === 0) {
      var base = p.host.slice(2);
      hostOk = host === base || host.slice(-(base.length + 1)) === '.' + base;
    } else hostOk = host === p.host;
    if (!hostOk) continue;
    if (p.path === '/*' || p.path === '*') return true;
    var re = new RegExp('^' + p.path.split('*').map(__escapeRegex).join('.*') + '$');
    if (re.test(path)) return true;
  }
  return false;
}

function __createApi(extId) {
  var msgList = __messageListeners[extId] || (__messageListeners[extId] = []);
  var stgList = __storageListeners[extId] || (__storageListeners[extId] = []);
  var storageLocal = {
    get: function(keys, cb) {
      var list = keys == null ? null : (Array.isArray(keys) ? keys : (typeof keys === 'string' ? [keys] : Object.keys(keys)));
      var p = __callHost(extId, 'storageGet', { keys: list }).then(function(res) {
        var out = (res && typeof res === 'object') ? res : {};
        if (keys && typeof keys === 'object' && !Array.isArray(keys)) {
          out = Object.assign({}, keys, out);
        }
        if (typeof cb === 'function') cb(out);
        return out;
      });
      return p;
    },
    set: function(items, cb) {
      return __callHost(extId, 'storageSet', { items: items || {} }).then(function(ok) {
        if (typeof cb === 'function') cb(ok);
        return ok;
      });
    },
    remove: function(keys, cb) {
      var list = Array.isArray(keys) ? keys : [String(keys)];
      return __callHost(extId, 'storageRemove', { keys: list }).then(function() {
        if (typeof cb === 'function') cb();
      });
    }
  };
  var runtime = {
    id: extId,
    sendMessage: function(message, cb) {
      return __callHost(extId, 'message', { message: message }).then(function(res) {
        if (typeof cb === 'function') cb(res);
        return res;
      });
    },
    onMessage: {
      addListener: function(fn) { if (typeof fn === 'function') msgList.push(fn); },
      removeListener: function(fn) {
        var idx = msgList.indexOf(fn);
        if (idx >= 0) msgList.splice(idx, 1);
      }
    }
  };
  var storage = {
    local: storageLocal,
    onChanged: {
      addListener: function(fn) { if (typeof fn === 'function') stgList.push(fn); },
      removeListener: function(fn) {
        var idx = stgList.indexOf(fn);
        if (idx >= 0) stgList.splice(idx, 1);
      }
    }
  };
  var media = {
    sendToReader: function(payload) {
      return __callHost(extId, 'sendMedia', { payload: payload || {} });
    }
  };
  return {
    id: extId,
    runtime: runtime,
    storage: storage,
    media: media,
    chrome: { runtime: runtime, storage: storage }
  };
}

try {
  Object.defineProperty(window, '__venireExtHost', {
    configurable: false,
    enumerable: false,
    value: Object.freeze({
      dispatch: function(sec, extId, reqId, message) {
        if (sec !== __secret) return;
        var list = __messageListeners[extId] || [];
        var replied = false;
        var sendResponse = function(resp) {
          if (replied) return;
          replied = true;
          __callHost(extId, 'reply', { id: reqId, response: resp });
        };
        var asyncPending = false;
        for (var i = 0; i < list.length; i++) {
          try {
            var r = list[i](message, { id: extId }, sendResponse);
            if (r === true) asyncPending = true;
            else if (r && typeof r.then === 'function') {
              asyncPending = true;
              r.then(sendResponse, function() { sendResponse(null); });
            }
          } catch (_) {}
        }
        if (!asyncPending && !replied) sendResponse(null);
      },
      storageChanged: function(sec, extId, changes) {
        if (sec !== __secret) return;
        var list = __storageListeners[extId] || [];
        for (var i = 0; i < list.length; i++) {
          try { list[i](changes, 'local'); } catch (_) {}
        }
      }
    })
  });
} catch (_) {}
''';
