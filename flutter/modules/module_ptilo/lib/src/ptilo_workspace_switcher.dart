import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:module_ptilo/i18n/strings.g.dart';

import 'ptilo_workspace_controller.dart';
import 'ptilo_workspace_switcher_state.dart';

/// 1:1 Flutter port of CMP `PtiloWorkspaceSwitcherAnchor` (`PtiloWorkspaceSwitcherHeader.kt`):
/// - Wraps the top-left Ptilo brand anchor with zero extra tabs/rail items
/// - Tap opens the Arc-style Workspace Switcher menu (ordered by pinned & recency via Rust FRB)
/// - Long-press or secondary-click opens the Workspace Manager Dialog directly
class PtiloWorkspaceSwitcherAnchor extends StatelessWidget {
  const PtiloWorkspaceSwitcherAnchor({
    super.key,
    required this.registry,
    required this.workspaceController,
    required this.child,
    this.onWorkspaceSwitched,
  });

  final PtiloWorkspaceRegistryController registry;
  final PtiloWorkspaceController workspaceController;
  final Widget child;
  final Future<void> Function(PtiloWorkspaceDef active)? onWorkspaceSwitched;

  Future<void> _openPopover(BuildContext context) async {
    if (registry.workspaces.isEmpty) {
      await registry.refresh();
    }
    if (!context.mounted) return;
    final box = context.findRenderObject() as RenderBox?;
    final overlay = Overlay.of(context).context.findRenderObject() as RenderBox?;
    if (box == null || overlay == null) return;
    final pos = RelativeRect.fromRect(
      Rect.fromPoints(
        box.localToGlobal(Offset.zero, ancestor: overlay),
        box.localToGlobal(box.size.bottomRight(Offset.zero), ancestor: overlay),
      ),
      Offset.zero & overlay.size,
    );

    final ordered = registry.orderedWorkspaces.isNotEmpty
        ? registry.orderedWorkspaces
        : registry.workspaces;
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    final selected = await showMenu<String>(
      context: context,
      position: pos,
      constraints: const BoxConstraints(minWidth: 248, maxWidth: 300),
      items: [
        PopupMenuItem<String>(
          enabled: false,
          height: 32,
          child: Text(
            t.ptilo.ws_switch_title,
            style: textTheme.labelMedium?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
        ),
        for (final ws in ordered)
          PopupMenuItem<String>(
            value: 'switch:${ws.id}',
            child: Row(
              children: [
                CircleAvatar(
                  radius: 15,
                  backgroundColor: ws.id == registry.activeWorkspaceId
                      ? scheme.primary
                      : scheme.surfaceContainerHighest,
                  child: Text(
                    ws.icon.substring(0, ws.icon.length.clamp(0, 2)).toUpperCase(),
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: ws.id == registry.activeWorkspaceId
                          ? scheme.onPrimary
                          : scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${ws.name}${ws.pinned ? ' ★' : ''}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.bodyMedium?.copyWith(
                          fontWeight: ws.id == registry.activeWorkspaceId
                              ? FontWeight.w700
                              : FontWeight.w500,
                        ),
                      ),
                      Text(
                        ws.subtitle.isNotEmpty
                            ? ws.subtitle
                            : t.ptilo.ws_provider_count(
                                ph1: ws.enabledInstanceIds.length,
                              ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                if (ws.id == registry.activeWorkspaceId)
                  Text(
                    t.ptilo.ws_current_badge,
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
              ],
            ),
          ),
        const PopupMenuDivider(),
        PopupMenuItem<String>(
          value: '__manage__',
          child: Text(
            t.ptilo.ws_manage_entry,
            style: textTheme.bodyMedium?.copyWith(
              color: scheme.primary,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ],
    );

    if (!context.mounted || selected == null) return;
    if (selected == '__manage__') {
      await showPtiloWorkspaceManagerDialog(
        context,
        registry: registry,
        workspaceController: workspaceController,
      );
      return;
    }
    if (selected.startsWith('switch:')) {
      final targetId = selected.substring('switch:'.length);
      await registry.switchTo(
        targetId,
        currentSessionSnapshot: {
          'searchQuery': workspaceController.searchQuery,
          'activeSearchSourceId': workspaceController.activeSearchSourceId,
        },
      );
      final active = registry.activeWorkspace;
      if (active != null && onWorkspaceSwitched != null) {
        await onWorkspaceSwitched!(active);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      key: const ValueKey('ptilo_workspace_switcher_anchor'),
      behavior: HitTestBehavior.opaque,
      onTap: () => _openPopover(context),
      onLongPress: () {
        HapticFeedback.mediumImpact();
        showPtiloWorkspaceManagerDialog(
          context,
          registry: registry,
          workspaceController: workspaceController,
        );
      },
      onSecondaryTap: () => showPtiloWorkspaceManagerDialog(
        context,
        registry: registry,
        workspaceController: workspaceController,
      ),
      child: child,
    );
  }
}

/// 1:1 Flutter port of CMP `PtiloWorkspaceManagerDialog` backed by FRB `workspace.*`.
Future<void> showPtiloWorkspaceManagerDialog(
  BuildContext context, {
  required PtiloWorkspaceRegistryController registry,
  required PtiloWorkspaceController workspaceController,
}) async {
  if (registry.workspaces.isEmpty) {
    await registry.refresh();
  }
  if (!context.mounted) return;
  await showDialog<void>(
    context: context,
    builder: (dialogCtx) {
      return ListenableBuilder(
        listenable: registry,
        builder: (context, _) {
          final scheme = Theme.of(context).colorScheme;
          final textTheme = Theme.of(context).textTheme;
          return AlertDialog(
            title: Text(t.ptilo.ws_manage_title),
            content: SizedBox(
              width: 440,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t.ptilo.ws_manage_desc,
                      style: textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 12),
                    for (var i = 0; i < registry.workspaces.length; i++) ...[
                      if (i > 0) const SizedBox(height: 8),
                      _WorkspaceManagerRow(
                        ws: registry.workspaces[i],
                        index: i,
                        isActive:
                            registry.workspaces[i].id ==
                            registry.activeWorkspaceId,
                        onMoveUp: i > 0
                            ? () => registry.move(i, i - 1)
                            : null,
                        onTogglePin: () =>
                            registry.togglePin(registry.workspaces[i].id),
                        onEdit: () => showPtiloWorkspaceEditorDialog(
                          context,
                          registry: registry,
                          workspaceController: workspaceController,
                          initial: registry.workspaces[i],
                          isNew: false,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(
                key: const ValueKey('ptilo_ws_create_btn'),
                onPressed: () {
                  final fresh = PtiloWorkspaceDef(
                    id: 'ws_custom_${DateTime.now().millisecondsSinceEpoch}',
                    name: '',
                    icon: 'CS',
                    subtitle: '',
                    providers: const [
                      {
                        'providerId': 'pixiv',
                        'instanceId': 'pixiv',
                        'enabled': true,
                      },
                    ],
                    defaultSearchInstanceId: 'pixiv',
                  );
                  showPtiloWorkspaceEditorDialog(
                    context,
                    registry: registry,
                    workspaceController: workspaceController,
                    initial: fresh,
                    isNew: true,
                  );
                },
                child: Text(t.ptilo.ws_create_new),
              ),
              FilledButton.tonal(
                onPressed: () => Navigator.of(dialogCtx).pop(),
                child: Text(t.ptilo.done),
              ),
            ],
          );
        },
      );
    },
  );
}

class _WorkspaceManagerRow extends StatelessWidget {
  const _WorkspaceManagerRow({
    required this.ws,
    required this.index,
    required this.isActive,
    required this.onMoveUp,
    required this.onTogglePin,
    required this.onEdit,
  });

  final PtiloWorkspaceDef ws;
  final int index;
  final bool isActive;
  final VoidCallback? onMoveUp;
  final VoidCallback onTogglePin;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Material(
      color: isActive
          ? scheme.primaryContainer.withValues(alpha: 0.55)
          : scheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(16),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        child: Row(
          children: [
            CircleAvatar(
              radius: 16,
              backgroundColor: scheme.primaryContainer,
              child: Text(
                ws.icon.substring(0, ws.icon.length.clamp(0, 2)).toUpperCase(),
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: scheme.onPrimaryContainer,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    ws.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.titleSmall,
                  ),
                  Text(
                    '${t.ptilo.ws_provider_count(ph1: ws.enabledInstanceIds.length)}${ws.subtitle.isNotEmpty ? ' · ${ws.subtitle}' : ''}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            if (onMoveUp != null)
              IconButton(
                tooltip: '↑',
                onPressed: onMoveUp,
                icon: const Icon(Icons.arrow_upward_rounded, size: 18),
              ),
            TextButton(
              onPressed: onTogglePin,
              child: Text(ws.pinned ? t.ptilo.ws_unpin : t.ptilo.ws_pin),
            ),
            TextButton(onPressed: onEdit, child: Text(t.ptilo.ws_edit)),
          ],
        ),
      ),
    );
  }
}

/// 1:1 Flutter port of CMP `PtiloWorkspaceEditorDialog`.
Future<void> showPtiloWorkspaceEditorDialog(
  BuildContext context, {
  required PtiloWorkspaceRegistryController registry,
  required PtiloWorkspaceController workspaceController,
  required PtiloWorkspaceDef initial,
  required bool isNew,
}) async {
  final nameCtrl = TextEditingController(text: initial.name);
  final iconCtrl = TextEditingController(text: initial.icon);
  final subtitleCtrl = TextEditingController(text: initial.subtitle);
  final selectedIds = initial.enabledInstanceIds.toSet();
  final available = <({String providerId, String instanceId, String label})>[
    (providerId: 'pixiv', instanceId: 'pixiv', label: 'Pixiv'),
    for (final src in workspaceController.inheritedExternalSources)
      (
        providerId: src.descriptor.id,
        instanceId: src.descriptor.id,
        label: src.descriptor.displayName,
      ),
  ];

  await showDialog<void>(
    context: context,
    builder: (dialogCtx) {
      return StatefulBuilder(
        builder: (context, setState) {
          final canSave =
              nameCtrl.text.trim().isNotEmpty && selectedIds.isNotEmpty;
          return AlertDialog(
            title: Text(
              isNew ? t.ptilo.ws_create_new : '${t.ptilo.ws_edit_title}: ${initial.name}',
            ),
            content: SizedBox(
              width: 420,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: nameCtrl,
                      onChanged: (_) => setState(() {}),
                      decoration: InputDecoration(
                        labelText: t.ptilo.ws_name_label,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          flex: 2,
                          child: TextField(
                            controller: iconCtrl,
                            maxLength: 2,
                            decoration: InputDecoration(
                              labelText: t.ptilo.ws_icon_label,
                              counterText: '',
                              border: const OutlineInputBorder(),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          flex: 5,
                          child: TextField(
                            controller: subtitleCtrl,
                            decoration: InputDecoration(
                              labelText: t.ptilo.ws_subtitle_label,
                              border: const OutlineInputBorder(),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      t.ptilo.ws_bind_providers,
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final p in available)
                          FilterChip(
                            label: Text(p.label),
                            selected: selectedIds.contains(p.instanceId),
                            shape: const StadiumBorder(),
                            onSelected: (checked) => setState(() {
                              if (checked) {
                                selectedIds.add(p.instanceId);
                              } else {
                                selectedIds.remove(p.instanceId);
                              }
                            }),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            actions: [
              if (!initial.builtIn && !isNew)
                TextButton(
                  onPressed: () async {
                    await registry.delete(initial.id);
                    if (dialogCtx.mounted) Navigator.of(dialogCtx).pop();
                  },
                  child: Text(
                    t.ptilo.ws_delete,
                    style: TextStyle(color: Theme.of(context).colorScheme.error),
                  ),
                ),
              TextButton(
                onPressed: () => Navigator.of(dialogCtx).pop(),
                child: Text(t.ptilo.cancel),
              ),
              FilledButton(
                onPressed: !canSave
                    ? null
                    : () async {
                        final bindings = [
                          for (final p in available)
                            if (selectedIds.contains(p.instanceId))
                              {
                                'providerId': p.providerId,
                                'instanceId': p.instanceId,
                                'enabled': true,
                              },
                        ];
                        final saved = PtiloWorkspaceDef(
                          id: initial.id,
                          name: nameCtrl.text.trim(),
                          icon: iconCtrl.text.trim().isEmpty
                              ? nameCtrl.text.trim().substring(
                                  0,
                                  nameCtrl.text.trim().length.clamp(0, 2),
                                )
                              : iconCtrl.text.trim(),
                          subtitle: subtitleCtrl.text.trim(),
                          providers: bindings,
                          features: initial.features,
                          homeTabName: initial.homeTabName,
                          defaultGalleryScope: initial.defaultGalleryScope,
                          defaultSearchInstanceId: bindings.isNotEmpty
                              ? bindings.first['instanceId']?.toString()
                              : null,
                          builtIn: initial.builtIn,
                          pinned: initial.pinned,
                          lastUsedAt: initial.lastUsedAt,
                        );
                        await registry.upsert(saved);
                        if (dialogCtx.mounted) Navigator.of(dialogCtx).pop();
                      },
                child: Text(t.ptilo.ws_save),
              ),
            ],
          );
        },
      );
    },
  );
  nameCtrl.dispose();
  iconCtrl.dispose();
  subtitleCtrl.dispose();
}
