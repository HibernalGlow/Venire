import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_ai_compare_viewer.dart';
import 'ptilo_booru_and_filter_dialogs.dart';
import 'ptilo_feature_dialogs.dart';
import 'ptilo_network_settings_pane.dart';
import 'ptilo_settings_schema_catalog.dart';
import 'ptilo_settings_schema_model.dart';
import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_sync_settings_pane.dart';
import 'ptilo_workspace_controller.dart';

/// 网络、图源、手势、AI、屏蔽、同步备份、下载与关于 8 个系统级设置详情面板
/// （全部直连 Kotlin Bridge `system.diagnostics` / `gesture.recognize` / `mute.*` / `settings.export/import`）。
class PtiloSystemSettingsDetailPane extends StatefulWidget {
  const PtiloSystemSettingsDetailPane({
    super.key,
    required this.section,
    required this.controller,
    required this.settingsStore,
    this.onBack,
    this.onSelectSection,
  });

  final PtiloSettingSection section;
  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final VoidCallback? onBack;
  final ValueChanged<PtiloSettingSection>? onSelectSection;

  @override
  State<PtiloSystemSettingsDetailPane> createState() =>
      _PtiloSystemSettingsDetailPaneState();
}

class _PtiloSystemSettingsDetailPaneState
    extends State<PtiloSystemSettingsDetailPane> {
  final TextEditingController _muteTagCtrl = TextEditingController();
  final TextEditingController _templateCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _templateCtrl.text = widget.controller.downloadPathTemplate;
  }

  @override
  void dispose() {
    _muteTagCtrl.dispose();
    _templateCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.section == PtiloSettingSection.network) {
      return PtiloNetworkSettingsPane(
        controller: widget.controller,
        settingsStore: widget.settingsStore,
        onBack: widget.onBack,
        onOpenBooruSources: widget.onSelectSection == null
            ? null
            : () => widget.onSelectSection!(PtiloSettingSection.booruSources),
      );
    }
    if (widget.section == PtiloSettingSection.backup) {
      return PtiloSyncSettingsPane(
        controller: widget.controller,
        settingsStore: widget.settingsStore,
        onBack: widget.onBack,
      );
    }
    final children = switch (widget.section) {
      PtiloSettingSection.booruSources => _buildBooruPane(context),
      PtiloSettingSection.gestureCommands => _buildGesturePane(context),
      PtiloSettingSection.aiTranslate => _buildAiTranslatePane(context),
      PtiloSettingSection.mute => _buildMutePane(context),
      PtiloSettingSection.download => _buildDownloadPane(context),
      PtiloSettingSection.about => _buildAboutPane(context),
      _ => const <Widget>[],
    };

    return ListView(
      key: ValueKey('settings_pane_${widget.section.name}'),
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 110),
      children: [
        PtiloSettingsPaneHeader(section: widget.section, onBack: widget.onBack),
        for (final w in children) ...[w, const SizedBox(height: 14)],
        PtiloSchemaSettingsSection(
          title: t.ptilo.widget_section_title_full_advanced_fields(
            ph1: widget.section.titleT,
          ),
          fields: ptiloSettingFieldsForSection(widget.section.name),
          settingsStore: widget.settingsStore,
        ),
      ],
    );
  }

  List<Widget> _buildBooruPane(BuildContext context) {
    final sources = widget.controller.inheritedExternalSources;
    return [
      PtiloSettingsGroupCard(
        title: t.ptilo
            .prisma_extension_sites_multi_source_adapters_sources_length_sites_inherited(
              ph1: sources.length,
            ),
        subtitle: t
            .ptilo
            .zero_coupling_inheritance_via_venire_source_contracts_all_requests_go_through_the_proxy_free_direct_channel,
        child: sources.isEmpty
            ? Text(
                t
                    .ptilo
                    .no_external_extension_sources_loaded_launch_venire_unified_to_load_all_13_prisma_sites,
              )
            : Column(
                children: [
                  for (final src in sources)
                    Row(
                      children: [
                        Expanded(
                          child: VenireSwitchListTile(
                            dense: true,
                            contentPadding: EdgeInsets.zero,
                            value: widget.controller.sourceRegistry
                                .credentialsFor(src.descriptor.id)
                                .enabled,
                            onChanged: (v) => widget.controller
                                .toggleExternalSiteEnabled(
                                  src.descriptor.id,
                                  v,
                                ),
                            title: Text(
                              '${src.descriptor.displayName}（${src.descriptor.category.label}）',
                            ),
                            subtitle: Text(
                              src.descriptor.description,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ),
                        IconButton(
                          key: ValueKey('booru_edit_${src.descriptor.id}'),
                          tooltip: '编辑站点配置',
                          icon: const Icon(Icons.edit_outlined, size: 18),
                          onPressed: () => showPtiloBooruSiteEditorDialog(
                            context,
                            siteId: src.descriptor.id,
                            siteName: src.descriptor.displayName,
                            store: widget.settingsStore,
                          ),
                        ),
                        IconButton(
                          key: ValueKey('booru_verify_${src.descriptor.id}'),
                          tooltip: '导入过盾 Cookie',
                          icon: const Icon(Icons.shield_outlined, size: 18),
                          onPressed: () => showPtiloBooruWebVerifyDialog(
                            context,
                            siteId: src.descriptor.id,
                            siteName: src.descriptor.displayName,
                            store: widget.settingsStore,
                          ),
                        ),
                      ],
                    ),
                ],
              ),
      ),
    ];
  }

  List<Widget> _buildGesturePane(BuildContext context) {
    final rec = widget.controller.lastGestureResult;
    final enabled = widget.settingsStore.boolValue('gesture.enabled', true);
    return [
      PtiloSettingsGroupCard(
        title: t
            .ptilo
            .single_stroke_gesture_command_pure_kotlin_gesture_engine_core,
        subtitle: t
            .ptilo
            .triggered_by_right_drag_on_desktop_short_press_passes_through_the_context_menu_single_double_finger_configurable_on_mobile,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                t.ptilo.enable_global_single_stroke_gesture_command,
              ),
              value: enabled,
              onChanged: (v) =>
                  widget.settingsStore.setValue('gesture.enabled', v),
            ),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final entry in widget.controller.gestureBindings.entries)
                  Chip(label: Text('${entry.key} → ${entry.value}')),
              ],
            ),
            const SizedBox(height: 8),
            for (final entry in widget.controller.gestureBindings.entries)
              PtiloBindingRecordWidget(
                actionLabel: entry.value,
                currentBinding: entry.key,
                onSaveBinding: (val) => widget.settingsStore.setValue(
                  'gesture.binding.${entry.value}',
                  val,
                ),
              ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 12,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                FilledButton.tonal(
                  key: const ValueKey('ptilo_gesture_test_btn'),
                  onPressed: widget.controller.testSampleCircleGesture,
                  child: Text(t.ptilo.test_gesture_recognition),
                ),
                if (rec != null)
                  Text(
                    rec.matched
                        ? t.ptilo
                              .recognized_rec_symbol_rec_displayname_confidence_rec_score_100_tostringasfixed_0(
                                ph1: rec.symbol ?? '',
                                ph2: rec.displayName ?? '',
                                ph3: (rec.score * 100).toStringAsFixed(0),
                              )
                        : t.ptilo.not_recognized_rec_rejectionreason(
                            ph1: rec.rejectionReason ?? '',
                          ),
                  ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildAiTranslatePane(BuildContext context) {
    final excludeAi = widget.settingsStore.boolValue(
      'aiTranslate.hideAiWorks',
      false,
    );
    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.on_device_translation_bilingual_style,
        subtitle: t
            .ptilo
            .for_artwork_titles_artist_names_tags_and_comments_supports_direct_replacement_or_bilingual_comparison,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                t.ptilo.enable_lightweight_on_device_translation,
              ),
              value: widget.controller.translationEnabled,
              onChanged: (v) {
                widget.controller.toggleTranslationEnabled(v);
                widget.settingsStore.setValue('aiTranslate.enabled', v);
              },
            ),
            Wrap(
              spacing: 8,
              children: [
                for (final style in PtiloTranslationDisplayStyle.values)
                  ChoiceChip(
                    label: Text(style.label),
                    selected: widget.controller.translationStyle == style,
                    onSelected: (_) {
                      widget.controller.setTranslationStyle(style);
                      widget.settingsStore.setValue(
                        'aiTranslate.displayStyle',
                        style.name,
                      );
                    },
                  ),
              ],
            ),
            const Divider(height: 22),
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(t.ptilo.filter_ai_generated_artworks_in_place),
              value: excludeAi,
              onChanged: (v) =>
                  widget.settingsStore.setValue('aiTranslate.hideAiWorks', v),
            ),
            const SizedBox(height: 10),
            FilledButton.tonalIcon(
              key: const ValueKey('settings_open_ai_compare_preview'),
              onPressed: () {
                final pool = widget.controller.knownArtworksPool;
                final sample = pool.isNotEmpty
                    ? pool.first
                    : PtiloWorkspaceController.catalog.first;
                showPtiloAiCompareDialog(
                  context,
                  title: sample.displayTitle(
                    widget.controller.translationStyle,
                    widget.controller.translationEnabled,
                  ),
                  originalUrl: sample.previewUrl,
                  enhancedUrl: sample.previewUrl,
                  client: widget.controller.client,
                  fallbackTopColor: sample.topColor,
                  fallbackBottomColor: sample.bottomColor,
                );
              },
              icon: const Icon(Icons.compare_rounded, size: 16),
              label: const Text('AI 分屏对比预览'),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildMutePane(BuildContext context) {
    final store = widget.settingsStore;
    final contextFilterEnabled = store.boolValue('browsing.enabled', true);
    const browseContexts = <(String, String, bool)>[
      ('discover', '发现与推荐', true),
      ('following', '关注动态', true),
      ('search', '搜索结果', true),
      ('localRanking', '排行榜 / 本地排行', true),
      ('quickReview', '快速浏览', true),
      ('related', '相关作品', true),
      ('artistWorks', '画师作品', false),
      ('library', '收藏库', false),
    ];

    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.tag_mute_rules_direct_kotlin_mute_tag_add_remove,
        subtitle: t
            .ptilo
            .adding_or_removing_muted_tags_syncs_to_the_kotlin_backend_and_all_feeds_in_real_time,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: TextField(
                    key: const ValueKey('ptilo_settings_mute_input'),
                    controller: _muteTagCtrl,
                    decoration: InputDecoration(
                      isDense: true,
                      hintText: t.ptilo.enter_the_tag_name_to_mute,
                      border: OutlineInputBorder(),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () async {
                    final tag = _muteTagCtrl.text.trim();
                    if (tag.isEmpty) return;
                    await widget.controller.addMuteTag(tag);
                    _muteTagCtrl.clear();
                  },
                  child: Text(t.ptilo.add),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (widget.controller.mutedTags.isEmpty)
              Text(t.ptilo.no_muted_tags_yet)
            else
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final tag in widget.controller.mutedTags)
                    InputChip(
                      label: Text('#$tag'),
                      onDeleted: () => widget.controller.removeMuteTag(tag),
                    ),
                ],
              ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '按浏览上下文独立屏蔽过滤',
        subtitle: '对齐原版 fa5096a28：分别控制 8 个页面上下文是否启用屏蔽规则过滤',
        child: VenireSettingsToggleList(
          toggles: [
            VenireSettingToggle(
              key: const ValueKey('mute_ctx_master_enabled'),
              title: '启用浏览上下文屏蔽过滤总开关',
              value: contextFilterEnabled,
              onChanged: (v) => store.setValue('browsing.enabled', v),
            ),
            for (final ctx in browseContexts)
              VenireSettingToggle(
                key: ValueKey('mute_ctx_${ctx.$1}'),
                title: ctx.$2,
                value: store.boolValue('browsing.${ctx.$1}', ctx.$3),
                onChanged: (v) => store.setValue('browsing.${ctx.$1}', v),
              ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildDownloadPane(BuildContext context) {
    final store = widget.settingsStore;
    final concurrent = store.intValue('download.concurrent', 3);
    final r18Split = store.boolValue('download.r18DivideSave', false);
    final aiSplit = store.boolValue('download.aiDivideSave', false);
    final ugoiraFmt = store.stringValue('download.ugoiraSaveFormat', 'GIF');

    return [
      PtiloSettingsGroupCard(
        title:
            t.ptilo.downloadpathplanner_naming_templates_reversible_migration,
        subtitle: t
            .ptilo
            .custom_path_templates_with_one_click_rollback_to_the_previous_template,
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _templateCtrl,
                decoration: const InputDecoration(
                  isDense: true,
                  border: OutlineInputBorder(),
                ),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton.tonal(
              onPressed: () {
                widget.controller.updateDownloadPathTemplate(
                  _templateCtrl.text,
                );
                store.setValue('download.pathTemplate', _templateCtrl.text);
              },
              child: Text(t.ptilo.apply),
            ),
            if (widget.controller.previousPathTemplate != null) ...[
              const SizedBox(width: 6),
              OutlinedButton(
                onPressed: () {
                  widget.controller.rollbackDownloadPathTemplate();
                  _templateCtrl.text = widget.controller.downloadPathTemplate;
                },
                child: Text(t.ptilo.rollback),
              ),
            ],
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: t.ptilo.concurrent_threads_animated_format_category_routing,
        subtitle: t
            .ptilo
            .writes_to_kotlin_download_concurrent_and_routing_rules_in_sync,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(t.ptilo.max_concurrent_downloads),
                Expanded(
                  child: M3ESlider(
                    value: concurrent.toDouble().clamp(1, 8),
                    min: 1,
                    max: 8,
                    divisions: 7,
                    onChanged: (v) =>
                        store.setValue('download.concurrent', v.round()),
                  ),
                ),
                Text('$concurrent'),
              ],
            ),
            Wrap(
              spacing: 8,
              children: [
                for (final fmt in const ['GIF', 'WebP', 'ZIP'])
                  ChoiceChip(
                    label: Text(fmt),
                    selected: ugoiraFmt == fmt,
                    onSelected: (_) =>
                        store.setValue('download.ugoiraSaveFormat', fmt),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title: t.ptilo.save_r_18_artworks_in_a_separate_directory,
                  value: r18Split,
                  onChanged: (v) => store.setValue('download.r18DivideSave', v),
                ),
                VenireSettingToggle(
                  title: t.ptilo.save_ai_artworks_in_a_separate_directory,
                  value: aiSplit,
                  onChanged: (v) => store.setValue('download.aiDivideSave', v),
                ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildAboutPane(BuildContext context) {
    final shell = VenireShellScope.maybeOf(context);
    final scheme = Theme.of(context).colorScheme;
    return [
      if (shell != null)
        PtiloSettingsGroupCard(
          title: t.ptilo.venire_workspace_switch,
          subtitle: t
              .ptilo
              .switch_rossi_ptilo_inside_the_unified_shell_1_2_on_macos_too,
          child: Column(
            children: [
              for (final module in shell.modules)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    key: ValueKey(
                      'ptilo_settings_switch_${module.descriptor.id}',
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                    tileColor: module.descriptor.id == shell.activeModuleId
                        ? scheme.primaryContainer
                        : scheme.surfaceContainerHigh,
                    leading: Icon(module.icon),
                    title: Text(module.descriptor.displayName),
                    subtitle: Text(
                      module.descriptor.summary,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    trailing: module.descriptor.id == shell.activeModuleId
                        ? Chip(label: Text(t.ptilo.current))
                        : FilledButton.tonal(
                            onPressed: () =>
                                shell.switchToModule(module.descriptor.id),
                            child: Text(t.ptilo.s_switch),
                          ),
                  ),
                ),
            ],
          ),
        ),
      PtiloSettingsGroupCard(
        title: 'Ptilo on Venire · GPL-3.0',
        subtitle: t
            .ptilo
            .pure_kotlin_cmp_core_engine_flutter_md3e_cross_platform_frontend,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              "Runtime engine: ${widget.controller.capabilities?.backendEngine ?? 'ptilo-pure-kotlin-cmp'}\n"
              'Strangler Fig Rust FRB 2.12.0: gesture.recognize · ranking.secondary_filter · booru.plan_query · storage.inspect\n'
              'Transport: ${widget.controller.client.transport.transportName}\n'
              'Credits: Tomato · Pixiv-Shaft · PiPixiv · Rossi · Prisma',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 10),
            FilledButton.tonalIcon(
              key: const ValueKey('about_open_subscription_center'),
              onPressed: () => showPtiloSubscriptionCenterDialog(
                context,
                widget.controller,
              ),
              icon: const Icon(Icons.subscriptions_rounded, size: 16),
              label: const Text('订阅中心与关注画师导出'),
            ),
          ],
        ),
      ),
    ];
  }
}
