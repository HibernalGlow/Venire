import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';

enum PtiloSettingFieldKind {
  toggle,
  integer,
  decimal,
  text,
  choice,
  collection,
}

/// 声明式设置字段契约（对齐原版 `docs/SETTINGS_SCHEMA_PLAN.md` 的 `SettingNode`）。
class PtiloSettingFieldSpec {
  const PtiloSettingFieldSpec({
    required this.key,
    required this.groupKey,
    required this.sectionName,
    required this.fieldName,
    required this.label,
    required this.ktType,
    required this.kind,
    required this.defaultValue,
  });

  final String key;
  final String groupKey;
  final String sectionName;
  final String fieldName;
  final String label;
  final String ktType;
  final PtiloSettingFieldKind kind;
  final String defaultValue;

  bool matchesQuery(String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return false;
    return key.toLowerCase().contains(q) ||
        fieldName.toLowerCase().contains(q) ||
        label.toLowerCase().contains(q) ||
        ktType.toLowerCase().contains(q);
  }
}

/// 声明式设置 Schema 渲染器：
/// 将任意 Kotlin `PtiloSettings` 分组的全部字段渲染为真实可交互 MD3E 控件，
/// 100% 绑定 `PtiloSettingsStore.setValue(spec.key, ...)` → Kotlin Bridge 持久化。
class PtiloSchemaSettingsSection extends StatefulWidget {
  const PtiloSchemaSettingsSection({
    super.key,
    required this.title,
    required this.fields,
    required this.settingsStore,
    this.initiallyExpanded = false,
  });

  final String title;
  final List<PtiloSettingFieldSpec> fields;
  final PtiloSettingsStore settingsStore;
  final bool initiallyExpanded;

  @override
  State<PtiloSchemaSettingsSection> createState() =>
      _PtiloSchemaSettingsSectionState();
}

class _PtiloSchemaSettingsSectionState
    extends State<PtiloSchemaSettingsSection> {
  late bool _expanded;
  String _filter = '';

  @override
  void initState() {
    super.initState();
    _expanded = widget.initiallyExpanded;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.fields.isEmpty) return const SizedBox.shrink();
    final visible = _filter.trim().isEmpty
        ? widget.fields
        : widget.fields
              .where((f) => f.matchesQuery(_filter))
              .toList(growable: false);

    return PtiloSettingsGroupCard(
      title: t.ptilo.widget_title_widget_fields_length_full_fields(
        ph1: widget.title,
        ph2: widget.fields.length,
      ),
      subtitle: t
          .ptilo
          .derived_from_the_kotlin_domain_model_every_change_is_written_back_to_the_kotlin_backend_in_real_time,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              FilledButton.tonalIcon(
                key: ValueKey(
                  'schema_toggle_${widget.fields.first.sectionName}',
                ),
                onPressed: () => setState(() => _expanded = !_expanded),
                icon: Icon(
                  _expanded ? Icons.expand_less_rounded : Icons.tune_rounded,
                  size: 16,
                ),
                label: Text(
                  _expanded
                      ? t.ptilo.collapse_all_widget_fields_length_fields(
                          ph1: widget.fields.length,
                        )
                      : t.ptilo.expand_all_widget_fields_length_fields(
                          ph1: widget.fields.length,
                        ),
                ),
              ),
              if (_expanded) ...[
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    onChanged: (v) => setState(() => _filter = v),
                    decoration: InputDecoration(
                      isDense: true,
                      prefixIcon: Icon(Icons.search_rounded, size: 16),
                      hintText: t.ptilo.filter_field_name_or_type,
                      border: OutlineInputBorder(),
                    ),
                  ),
                ),
              ],
            ],
          ),
          if (_expanded) ...[
            const SizedBox(height: 10),
            for (final spec in visible)
              _SchemaFieldRow(spec: spec, store: widget.settingsStore),
          ],
        ],
      ),
    );
  }
}

class _SchemaFieldRow extends StatelessWidget {
  const _SchemaFieldRow({required this.spec, required this.store});

  final PtiloSettingFieldSpec spec;
  final PtiloSettingsStore store;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    switch (spec.kind) {
      case PtiloSettingFieldKind.toggle:
        final def = spec.defaultValue == 'true';
        final val = store.boolValue(spec.key, def);
        return VenireSwitchListTile(
          key: ValueKey('schema_field_${spec.key}'),
          dense: true,
          contentPadding: EdgeInsets.zero,
          title: Text(spec.label),
          subtitle: Text(
            '${spec.key} · ${spec.ktType}',
            style: Theme.of(context).textTheme.labelSmall
                ?.copyWith(color: scheme.onSurfaceVariant),
          ),
          value: val,
          onChanged: (v) => store.setValue(spec.key, v),
        );

      case PtiloSettingFieldKind.integer:
      case PtiloSettingFieldKind.decimal:
      case PtiloSettingFieldKind.text:
      case PtiloSettingFieldKind.choice:
      case PtiloSettingFieldKind.collection:
        final current = store.stringValue(spec.key, spec.defaultValue);
        return Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: _InlineSchemaTextField(
            fieldKey: ValueKey('schema_field_${spec.key}'),
            label: '${spec.label} (${spec.ktType})',
            helper: spec.key,
            initialValue: current,
            isNumber:
                spec.kind == PtiloSettingFieldKind.integer ||
                spec.kind == PtiloSettingFieldKind.decimal,
            onCommit: (raw) {
              if (spec.kind == PtiloSettingFieldKind.integer) {
                final n = int.tryParse(raw.trim());
                if (n != null) store.setValue(spec.key, n);
              } else if (spec.kind == PtiloSettingFieldKind.decimal) {
                final d = double.tryParse(raw.trim());
                if (d != null) store.setValue(spec.key, d);
              } else {
                store.setValue(spec.key, raw.trim());
              }
            },
          ),
        );
    }
  }
}

class _InlineSchemaTextField extends StatefulWidget {
  const _InlineSchemaTextField({
    required this.fieldKey,
    required this.label,
    required this.helper,
    required this.initialValue,
    required this.isNumber,
    required this.onCommit,
  });

  final Key fieldKey;
  final String label;
  final String helper;
  final String initialValue;
  final bool isNumber;
  final ValueChanged<String> onCommit;

  @override
  State<_InlineSchemaTextField> createState() => _InlineSchemaTextFieldState();
}

class _InlineSchemaTextFieldState extends State<_InlineSchemaTextField> {
  late final TextEditingController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = TextEditingController(text: widget.initialValue);
  }

  @override
  void didUpdateWidget(covariant _InlineSchemaTextField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialValue != widget.initialValue &&
        _ctrl.text != widget.initialValue) {
      _ctrl.text = widget.initialValue;
    }
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(
      key: widget.fieldKey,
      controller: _ctrl,
      keyboardType: widget.isNumber
          ? const TextInputType.numberWithOptions(decimal: true)
          : TextInputType.text,
      onChanged: widget.onCommit,
      onSubmitted: widget.onCommit,
      decoration: InputDecoration(
        isDense: true,
        labelText: widget.label,
        helperText: widget.helper,
        border: const OutlineInputBorder(),
      ),
    );
  }
}
