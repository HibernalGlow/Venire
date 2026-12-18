import 'extension_models.dart';

/// Extension ID for the Beidewu (北的屋) album site adapter.
const String kBeidewuExtensionId = 'site.beidewu';

/// Builds the Beidewu (北的屋) album site adapter for the caller-supplied
/// [matches] URL patterns (e.g. GitHub Pages, mirror, or local preview server).
///
/// Behavior aligned with `/Volumes/BOX/1Hub/Wait/Beidewu` (`beidewu_server.py`
/// and `scrape_beidewu.py`):
/// - Matches album pages containing `article.note-body`.
/// - Extracts ordered album images from `.img-container img[src]` (excluding
///   top promo banners) and ordered HLS/MP4 videos from `video source[src]`.
/// - Parses `og:title` (`coser - work #tags [NP]`), cleans promo buttons when
///   `cleanLayout` is enabled, persists preferences via `venireExt.storage.local`
///   (backed by Freya storage), and hands media directly to `VenireBrowser` ->
///   Rossi/Ptilo Reader via `venireExt.media.sendToReader`.
/// - Responds to host `runtime.onMessage` commands: `extractAlbum` and
///   `openInReader`.
VenireBrowserExtension buildBeidewuSiteExtension({
  required List<String> matches,
  bool enabled = true,
}) => VenireBrowserExtension(
  id: kBeidewuExtensionId,
  name: 'Beidewu (北的屋) Album Adapter',
  version: '1.0.0',
  matches: matches,
  runAt: VenireExtensionRunAt.documentIdle,
  css: kBeidewuCleanupCss,
  js: const <String>[kBeidewuAdapterJs],
  enabled: enabled,
);

/// CSS rules injected by the Beidewu adapter for layout cleanup and the
/// floating Reader action pill.
const String kBeidewuCleanupCss = r'''
html[data-venire-beidewu-clean="1"] .btn.btn-hero,
html[data-venire-beidewu-clean="1"] article.note-body .note-content > div > img {
  display: none !important;
}
html[data-venire-beidewu-clean="1"] .img-container {
  margin: 8px auto !important;
  text-align: center !important;
}
html[data-venire-beidewu-clean="1"] .img-container img {
  max-width: 100% !important;
  height: auto !important;
  border-radius: 6px;
}
#venire-beidewu-bar {
  position: fixed;
  right: 16px;
  bottom: 20px;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(20, 22, 26, 0.88);
  color: #f3f4f6;
  font: 500 13px/1.2 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}
#venire-beidewu-bar button {
  appearance: none;
  border: 0;
  border-radius: 999px;
  padding: 6px 12px;
  font: inherit;
  cursor: pointer;
}
#venire-beidewu-bar .vb-read {
  background: #4f8cff;
  color: #fff;
}
#venire-beidewu-bar .vb-toggle {
  background: rgba(255, 255, 255, 0.14);
  color: #e5e7eb;
}
''';

/// Content script for Beidewu (北的屋) album pages.
const String kBeidewuAdapterJs = r'''
(function() {
  var bodyEl = document.querySelector('article.note-body');
  if (!bodyEl) return;

  function absUrl(raw) {
    if (!raw) return '';
    try {
      var u = new URL(String(raw).trim(), location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      if (u.username || u.password) return '';
      return u.href;
    } catch (_) {
      return '';
    }
  }

  function extractTitle() {
    var og = document.querySelector('meta[property="og:title"]');
    var t = og && og.getAttribute('content') ? og.getAttribute('content').trim() : '';
    if (t) return t;
    return (document.title || location.hostname || 'Beidewu').trim();
  }

  function parseMeta(title) {
    var cleaned = title.replace(/\[[^\]]*\]/g, '').trim();
    var parts = cleaned.split(/\s+[-–—]\s+/);
    var head = (parts[0] || '').trim();
    var headTags = head.match(/#([^\s#)）\]】]+)/g) || [];
    var coser = headTags.length ? headTags[0].slice(1) : head;
    var rest = parts.length > 1 ? parts.slice(1).join(' - ') : parts[0] || '';
    var work = rest.split(/\s*#/)[0].trim() || '未命名';
    var allTags = title.match(/#[^\s#\[\]]+/g) || [];
    return {
      title: title,
      coser: coser,
      work: work,
      tags: allTags.filter(function(x) { return x.slice(1) !== coser; })
    };
  }

  function extractAlbum() {
    var title = extractTitle();
    var meta = parseMeta(title);
    var items = [];
    var seen = Object.create(null);

    function pushItem(url, type, mimeType) {
      var normalized = absUrl(url);
      if (!normalized || seen[normalized]) return;
      seen[normalized] = true;
      var entry = { url: normalized, type: type };
      if (mimeType) entry.mimeType = mimeType;
      items.push(entry);
    }

    // 1) Ordered album images from .img-container (matches beidewu_server.py)
    var containers = bodyEl.querySelectorAll('.img-container img[src]');
    for (var i = 0; i < containers.length; i++) {
      pushItem(containers[i].getAttribute('src'), 'image');
    }
    // Fallback for older pages without .img-container: album images inside note-body
    if (items.length === 0) {
      var imgs = bodyEl.querySelectorAll('img[src]');
      for (var j = 0; j < imgs.length; j++) {
        var src = imgs[j].getAttribute('src') || '';
        if (/\.(?:jpe?g|png|gif|webp)(\?|$)/i.test(src)) {
          pushItem(src, 'image');
        }
      }
    }

    // 2) Ordered videos from <video><source src="...m3u8|mp4"> or <video src>
    var sources = bodyEl.querySelectorAll('video source[src], video[src]');
    var videoCount = 0;
    for (var k = 0; k < sources.length; k++) {
      var vsrc = sources[k].getAttribute('src') || '';
      var vtype = sources[k].getAttribute('type') || '';
      if (!vtype && /\.m3u8(\?|$)/i.test(vsrc)) {
        vtype = 'application/vnd.apple.mpegurl';
      }
      var before = items.length;
      pushItem(vsrc, 'video', vtype);
      if (items.length > before) videoCount++;
    }

    var photoCount = items.length - videoCount;
    return {
      pageUrl: location.href,
      pageTitle: title,
      referer: location.href,
      coser: meta.coser,
      work: meta.work,
      tags: meta.tags,
      photos: photoCount,
      videos: videoCount,
      items: items
    };
  }

  var album = extractAlbum();
  if (album.items.length === 0) return;

  function applyCleanLayout(enabled) {
    document.documentElement.setAttribute(
      'data-venire-beidewu-clean',
      enabled ? '1' : '0'
    );
  }

  // Persist user's clean-layout preference & recent album path in Freya storage.
  venireExt.storage.local.get({ cleanLayout: true }).then(function(cfg) {
    var cleanOn = cfg.cleanLayout !== false;
    applyCleanLayout(cleanOn);

    if (document.getElementById('venire-beidewu-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'venire-beidewu-bar';

    var summary = document.createElement('span');
    summary.textContent =
      '北的屋 · ' +
      album.photos +
      'P' +
      (album.videos > 0 ? ' ' + album.videos + 'V' : '');

    var readBtn = document.createElement('button');
    readBtn.className = 'vb-read';
    readBtn.textContent = '阅读器打开';
    readBtn.addEventListener('click', function() {
      var fresh = extractAlbum();
      venireExt.media.sendToReader({
        pageUrl: fresh.pageUrl,
        pageTitle: fresh.pageTitle,
        referer: fresh.referer,
        items: fresh.items
      });
      venireExt.storage.local.set({
        lastOpenedPath: location.pathname,
        lastOpenedTitle: fresh.pageTitle
      });
    });

    var toggleBtn = document.createElement('button');
    toggleBtn.className = 'vb-toggle';
    toggleBtn.textContent = cleanOn ? '净化:开' : '净化:关';
    toggleBtn.addEventListener('click', function() {
      cleanOn = !cleanOn;
      applyCleanLayout(cleanOn);
      toggleBtn.textContent = cleanOn ? '净化:开' : '净化:关';
      venireExt.storage.local.set({ cleanLayout: cleanOn });
    });

    bar.appendChild(summary);
    bar.appendChild(readBtn);
    bar.appendChild(toggleBtn);
    if (document.body) document.body.appendChild(bar);
  });

  // Allow host Dart code to query parsed album metadata or trigger Reader handoff.
  venireExt.runtime.onMessage.addListener(function(msg, _sender, sendResponse) {
    if (!msg || typeof msg !== 'object') return false;
    if (msg.cmd === 'extractAlbum') {
      sendResponse(extractAlbum());
      return false;
    }
    if (msg.cmd === 'openInReader') {
      var fresh = extractAlbum();
      venireExt.media.sendToReader({
        pageUrl: fresh.pageUrl,
        pageTitle: fresh.pageTitle,
        referer: fresh.referer,
        items: fresh.items
      });
      sendResponse({ ok: fresh.items.length > 0, count: fresh.items.length });
      return false;
    }
    return false;
  });
})();
''';
