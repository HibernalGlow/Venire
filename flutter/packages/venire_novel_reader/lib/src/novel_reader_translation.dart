import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_translation/venire_translation.dart';

import 'novel_reader_models.dart';

/// 根据段落字符粗略推断源语言，用于离线翻译引擎的默认语言对。
String detectNovelSourceLanguage(String text) {
  final cleaned = stripPixivInlineMarkup(text);
  var hasKana = false;
  var hasHangul = false;
  var hasHan = false;
  for (final rune in cleaned.runes) {
    if ((rune >= 0x3040 && rune <= 0x309F) ||
        (rune >= 0x30A0 && rune <= 0x30FF) ||
        (rune >= 0x31F0 && rune <= 0x31FF)) {
      hasKana = true;
      break;
    }
    if ((rune >= 0xAC00 && rune <= 0xD7AF) ||
        (rune >= 0x1100 && rune <= 0x11FF) ||
        (rune >= 0x3130 && rune <= 0x318F)) {
      hasHangul = true;
      break;
    }
    if ((rune >= 0x4E00 && rune <= 0x9FFF) ||
        (rune >= 0x3400 && rune <= 0x4DBF)) {
      hasHan = true;
    }
  }
  if (hasKana) return 'ja';
  if (hasHangul) return 'ko';
  if (hasHan) return 'zh-Hans';
  return 'en';
}

/// 从当前 Locale 解析默认目标语言标签（对齐 `venire_translation` 约定）。
String defaultNovelTargetLanguage(BuildContext context) {
  final locale = Localizations.maybeLocaleOf(context);
  if (locale == null) return 'zh-Hans';
  final lang = locale.languageCode.toLowerCase();
  if (lang == 'zh') {
    final script = locale.scriptCode?.toLowerCase();
    final country = locale.countryCode?.toLowerCase();
    if (script == 'hant' ||
        country == 'tw' ||
        country == 'hk' ||
        country == 'mo') {
      return 'zh-Hant';
    }
    return 'zh-Hans';
  }
  return lang;
}

/// 返回语言标签的简短中文名称。
String novelLanguageLabel(String tag) => switch (tag.toLowerCase()) {
  'ja' => '日文',
  'ko' => '韩文',
  'en' => '英文',
  'zh-hans' || 'zh-cn' || 'zh' => '简体中文',
  'zh-hant' || 'zh-tw' || 'zh-hk' => '繁体中文',
  _ => tag,
};

/// 选择当前平台可用的默认离线翻译后端；未提供 override 时复用宿主原生通道。
TranslationBackend? resolveDefaultNovelTranslationBackend({
  TranslationBackend? override,
}) {
  if (override != null) return override;
  if (AndroidMlKitTranslator.isHostSupported) {
    return const AndroidMlKitTranslator().call;
  }
  if (AppleSystemTranslator.isHostSupported) {
    return const AppleSystemTranslator().call;
  }
  return null;
}

/// 从正文中提取 [offset] 所在段落并去除 Pixiv 内联标记。
String extractNovelParagraphAroundOffset(String contentText, int offset) {
  if (contentText.isEmpty) return '';
  final clamped = offset.clamp(0, contentText.length);
  var start = clamped;
  while (start > 0 && contentText[start - 1] != '\n') {
    start--;
  }
  var end = clamped;
  while (end < contentText.length && contentText[end] != '\n') {
    end++;
  }
  var slice = stripPixivInlineMarkup(contentText.substring(start, end)).trim();
  if (slice.isEmpty) {
    // 若恰好落在空行上，向后查找最近非空行；再找不到则向前截取。
    var probe = end;
    while (probe < contentText.length && contentText[probe].trim().isEmpty) {
      probe++;
    }
    if (probe < contentText.length) {
      var pEnd = probe;
      while (pEnd < contentText.length && contentText[pEnd] != '\n') {
        pEnd++;
      }
      slice = stripPixivInlineMarkup(contentText.substring(probe, pEnd)).trim();
    } else {
      final fallbackStart = (clamped - 240).clamp(0, contentText.length);
      slice = stripPixivInlineMarkup(
        contentText.substring(fallbackStart, clamped),
      ).trim();
    }
  }
  if (slice.length > 800) {
    return '${slice.substring(0, 800)}…';
  }
  return slice;
}

/// 弹出段落原文与离线/自定义翻译弹窗。
Future<void> showNovelParagraphTranslateDialog(
  BuildContext context, {
  required String text,
  TranslationBackend? backend,
  String? sourceLanguage,
  String? targetLanguage,
}) {
  final clean = stripPixivInlineMarkup(text).trim();
  final resolvedSource = sourceLanguage ?? detectNovelSourceLanguage(clean);
  final resolvedTarget = targetLanguage ?? defaultNovelTargetLanguage(context);
  return showVenireDialog<void>(
    context: context,
    title: '段落翻译',
    icon: Icons.translate_rounded,
    builder: (ctx) => _NovelTranslateDialogBody(
      text: clean,
      backend: resolveDefaultNovelTranslationBackend(override: backend),
      usesMlKit: backend == null && AndroidMlKitTranslator.isHostSupported,
      sourceLanguage: resolvedSource,
      targetLanguage: resolvedTarget,
    ),
    actionsBuilder: (ctx) => [
      TextButton(
        onPressed: () async {
          await Clipboard.setData(ClipboardData(text: clean));
          if (ctx.mounted) Navigator.of(ctx).pop();
        },
        child: const Text('复制原文'),
      ),
      FilledButton(
        onPressed: () => Navigator.of(ctx).pop(),
        child: const Text('关闭'),
      ),
    ],
  );
}

class _NovelTranslateDialogBody extends StatefulWidget {
  const _NovelTranslateDialogBody({
    required this.text,
    required this.backend,
    required this.usesMlKit,
    required this.sourceLanguage,
    required this.targetLanguage,
  });

  final String text;
  final TranslationBackend? backend;
  final bool usesMlKit;
  final String sourceLanguage;
  final String targetLanguage;

  @override
  State<_NovelTranslateDialogBody> createState() =>
      _NovelTranslateDialogBodyState();
}

class _NovelTranslateDialogBodyState extends State<_NovelTranslateDialogBody> {
  bool _loading = false;
  bool _downloadingPack = false;
  String? _translated;
  String? _errorMessage;
  bool _needsPack = false;

  @override
  void initState() {
    super.initState();
    _runTranslate();
  }

  TranslationRequest get _request => TranslationRequest(
    texts: [widget.text],
    source: widget.sourceLanguage,
    target: widget.targetLanguage,
  );

  bool get _isSameLanguage =>
      widget.sourceLanguage.toLowerCase() ==
      widget.targetLanguage.toLowerCase();

  Future<void> _runTranslate() async {
    final backend = widget.backend;
    if (widget.text.isEmpty) {
      setState(() {
        _loading = false;
        _errorMessage = '当前位置没有可翻译的正文';
      });
      return;
    }
    if (backend == null) {
      setState(() {
        _loading = false;
        _errorMessage = '当前平台暂未提供离线翻译后端';
      });
      return;
    }
    if (_isSameLanguage) {
      setState(() {
        _loading = false;
        _translated = null;
        _errorMessage =
            '原文与目标语言相同（${novelLanguageLabel(widget.sourceLanguage)}），无需翻译';
      });
      return;
    }
    setState(() {
      _loading = true;
      _errorMessage = null;
      _needsPack = false;
    });
    try {
      final results = await translateTextBatch(backend, _request);
      if (!mounted) return;
      setState(() {
        _loading = false;
        _translated = results.isNotEmpty ? results.first : '';
      });
    } on TranslationException catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _needsPack = e.reason == TranslationFailure.needsLanguagePack;
        _errorMessage = switch (e.reason) {
          TranslationFailure.needsLanguagePack =>
            widget.usesMlKit
                ? '缺少 ${novelLanguageLabel(widget.sourceLanguage)} → ${novelLanguageLabel(widget.targetLanguage)} 离线语言包'
                : '系统缺少对应离线语言包，请在系统设置中下载后重试',
          TranslationFailure.unsupported => '当前语言对暂不支持离线翻译',
          TranslationFailure.invalidResponse => '翻译引擎返回结果无效',
          TranslationFailure.unavailable => '当前设备翻译服务不可用',
        };
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _errorMessage = '翻译失败，请稍后重试';
      });
    }
  }

  Future<void> _downloadLanguagePack() async {
    setState(() {
      _downloadingPack = true;
      _errorMessage = null;
    });
    try {
      await const AndroidMlKitTranslator().download(_request);
      if (!mounted) return;
      setState(() {
        _downloadingPack = false;
        _needsPack = false;
      });
      await _runTranslate();
    } on TranslationException {
      if (!mounted) return;
      setState(() {
        _downloadingPack = false;
        _errorMessage = '离线语言包下载失败，请检查网络后重试';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return ConstrainedBox(
      constraints: const BoxConstraints(maxHeight: 380, minWidth: 260),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                Chip(
                  visualDensity: VisualDensity.compact,
                  label: Text(
                    '${novelLanguageLabel(widget.sourceLanguage)} → ${novelLanguageLabel(widget.targetLanguage)}',
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              '原文',
              style: tt.labelSmall?.copyWith(color: scheme.onSurfaceVariant),
            ),
            const SizedBox(height: 4),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: scheme.surfaceContainerHighest.withValues(alpha: 0.45),
                borderRadius: BorderRadius.circular(12),
              ),
              child: SelectableText(widget.text, style: tt.bodyMedium),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Text(
                  '译文',
                  style: tt.labelSmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const Spacer(),
                if (_translated != null && _translated!.isNotEmpty)
                  TextButton.icon(
                    onPressed: () =>
                        Clipboard.setData(ClipboardData(text: _translated!)),
                    icon: const Icon(Icons.copy_rounded, size: 15),
                    label: const Text('复制译文'),
                  ),
              ],
            ),
            const SizedBox(height: 4),
            if (_loading || _downloadingPack)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 16,
                ),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    const M3ELoadingIndicator(size: 18),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        _downloadingPack ? '正在下载离线语言包…' : '正在翻译…',
                        style: tt.bodySmall,
                      ),
                    ),
                  ],
                ),
              )
            else if (_translated != null)
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.primaryContainer.withValues(alpha: 0.45),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: SelectableText(
                  _translated!,
                  style: tt.bodyMedium?.copyWith(color: scheme.onSurface),
                ),
              )
            else if (_errorMessage != null)
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainer,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _errorMessage!,
                      style: tt.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        if (_needsPack && widget.usesMlKit)
                          FilledButton.tonal(
                            onPressed: _downloadLanguagePack,
                            child: const Text('下载离线语言包'),
                          ),
                        if (widget.backend != null && !_isSameLanguage)
                          OutlinedButton(
                            onPressed: _runTranslate,
                            child: const Text('重试'),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
