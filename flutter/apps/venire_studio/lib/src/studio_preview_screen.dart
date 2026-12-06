import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'studio_models.dart';

/// 通用组件预览与调试工作台：
/// - 宽屏（`>= 840dp`）：左侧真实场景预览 + 右侧 5 标签检查器（Controls / State / Theme / Slot / Code）；
/// - 窄屏（`< 840dp`）：全屏真实场景预览 + 底部栏一键拉起全高 Bottom Sheet 检查器。
class VenireStudioPreviewScreen<T> extends StatefulWidget {
  const VenireStudioPreviewScreen({
    super.key,
    required this.definition,
    required this.themeState,
    required this.onThemeChanged,
  });

  final VenirePlaygroundDefinition<T> definition;
  final VenireStudioThemeState themeState;
  final ValueChanged<VenireStudioThemeState> onThemeChanged;

  @override
  State<VenireStudioPreviewScreen<T>> createState() =>
      _VenireStudioPreviewScreenState<T>();
}

class _VenireStudioPreviewScreenState<T>
    extends State<VenireStudioPreviewScreen<T>> {
  late T _config;
  VenireInteractionState _interactionState = VenireInteractionState.normal;
  VenireCompositionPreset _composition = VenireCompositionPreset.full;

  @override
  void initState() {
    super.initState();
    _config = widget.definition.initialConfig;
  }

  @override
  void didUpdateWidget(covariant VenireStudioPreviewScreen<T> oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.definition.id != widget.definition.id) {
      _config = widget.definition.initialConfig;
      _interactionState = VenireInteractionState.normal;
      _composition = VenireCompositionPreset.full;
    }
  }

  void _updateConfig(T next) => setState(() => _config = next);

  void _openMobileInspectorSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) => FractionallySizedBox(
        heightFactor: 0.86,
        child: StatefulBuilder(
          builder: (ctx, setSheetState) => _buildInspectorTabs(
            onMutate: (fn) {
              setState(fn);
              setSheetState(() {});
            },
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isWide = width >= 840;
    final scheme = Theme.of(context).colorScheme;

    final previewCanvas = _buildRealSceneCanvas(context);

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.definition.name),
            Text(
              widget.definition.subtitle,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: '重置参数',
            onPressed: () => setState(() {
              _config = widget.definition.initialConfig;
              _interactionState = VenireInteractionState.normal;
              _composition = VenireCompositionPreset.full;
            }),
            icon: const Icon(Icons.restart_alt_rounded),
          ),
        ],
      ),
      body: isWide
          ? Row(
              children: [
                Expanded(child: previewCanvas),
                SizedBox(
                  width: 390,
                  child: Material(
                    color: scheme.surfaceContainerLow,
                    child: _buildInspectorTabs(onMutate: setState),
                  ),
                ),
              ],
            )
          : Column(
              children: [
                Expanded(child: previewCanvas),
                SafeArea(
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                    child: M3EButton(
                      style: M3EButtonStyle.tonal,
                      shape: M3EButtonShape.round,
                      size: M3EButtonSize.md,
                      onPressed: _openMobileInspectorSheet,
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.tune_rounded, size: 18),
                          SizedBox(width: 8),
                          Text('展开 Controls / State / Theme / Code'),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
    );
  }

  Widget _buildRealSceneCanvas(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final component = widget.definition.buildPreview(
      context,
      _config,
      _updateConfig,
      _interactionState,
      _composition,
    );

    final staged = switch (widget.definition.previewSlot) {
      VenirePreviewSlot.bottomNav => Stack(
        children: [
          Positioned.fill(
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 108),
              itemCount: 4,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, idx) => M3ECard(
                variant: M3ECardVariant.filled,
                borderRadius: BorderRadius.circular(20),
                padding: const EdgeInsets.all(16),
                child: Text('真实页面背景内容卡片 #${idx + 1}（验证底部悬浮胶囊透叠效果）'),
              ),
            ),
          ),
          Positioned(left: 0, right: 0, bottom: 0, child: component),
        ],
      ),
      VenirePreviewSlot.listSurface => Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: M3ECard(
            variant: M3ECardVariant.filled,
            borderRadius: BorderRadius.circular(24),
            padding: const EdgeInsets.all(16),
            child: component,
          ),
        ),
      ),
      VenirePreviewSlot.topBar => Align(
        alignment: Alignment.topCenter,
        child: component,
      ),
      VenirePreviewSlot.fabCorner => Align(
        alignment: Alignment.bottomRight,
        child: Padding(padding: const EdgeInsets.all(24), child: component),
      ),
      VenirePreviewSlot.center => Center(
        child: Padding(padding: const EdgeInsets.all(24), child: component),
      ),
    };

    final constrained = widget.themeState.viewportWidth != null
        ? Center(
            child: Container(
              width: widget.themeState.viewportWidth,
              decoration: BoxDecoration(
                color: scheme.surface,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: scheme.outlineVariant),
              ),
              clipBehavior: Clip.antiAlias,
              child: staged,
            ),
          )
        : staged;

    return ColoredBox(
      color: scheme.surfaceContainerLowest,
      child: MediaQuery(
        data: MediaQuery.of(context).copyWith(
          textScaler: TextScaler.linear(widget.themeState.textScale),
        ),
        child: constrained,
      ),
    );
  }

  Widget _buildInspectorTabs({required void Function(VoidCallback) onMutate}) {
    final controls = widget.definition.controlsFor(_config);
    final generatedCode = widget.definition.generateCode(
      _config,
      _interactionState,
      _composition,
    );

    return DefaultTabController(
      length: 5,
      child: Column(
        children: [
          const TabBar(
            isScrollable: true,
            tabAlignment: TabAlignment.start,
            tabs: [
              Tab(text: 'Controls'),
              Tab(text: 'State'),
              Tab(text: 'Theme'),
              Tab(text: 'Slots'),
              Tab(text: 'Code'),
            ],
          ),
          Expanded(
            child: TabBarView(
              children: [
                // 1. Controls
                ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    for (final control in controls) ...[
                      _buildControlWidget(control, onMutate),
                      const SizedBox(height: 14),
                    ],
                  ],
                ),
                // 2. State Inspector
                ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      'State Inspector',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final st in VenireInteractionState.values)
                          ChoiceChip(
                            label: Text(st.label),
                            selected: _interactionState == st,
                            onSelected: (_) =>
                                onMutate(() => _interactionState = st),
                          ),
                      ],
                    ),
                  ],
                ),
                // 3. Theme Inspector
                _buildThemeInspector(context, onMutate),
                // 4. Composition Inspector
                ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      'Composition Inspector（槽位组合）',
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final preset in VenireCompositionPreset.values)
                          ChoiceChip(
                            label: Text(preset.label),
                            selected: _composition == preset,
                            onSelected: (_) =>
                                onMutate(() => _composition = preset),
                          ),
                      ],
                    ),
                  ],
                ),
                // 5. Generated Dart Code
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Align(
                        alignment: Alignment.centerRight,
                        child: M3EButton(
                          style: M3EButtonStyle.tonal,
                          size: M3EButtonSize.sm,
                          onPressed: () {
                            Clipboard.setData(
                              ClipboardData(text: generatedCode),
                            );
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('已复制 Dart 代码')),
                            );
                          },
                          child: const Text('复制代码'),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: Theme.of(
                              context,
                            ).colorScheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: SingleChildScrollView(
                            child: SelectableText(
                              generatedCode,
                              style: const TextStyle(
                                fontFamily: 'monospace',
                                fontSize: 12.5,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildControlWidget(
    VenireControl<T> control,
    void Function(VoidCallback) onMutate,
  ) {
    return switch (control) {
      VenireBoolControl<T>() => VenireSwitchListTile(
        contentPadding: EdgeInsets.zero,
        title: Text(control.label),
        subtitle: control.description != null
            ? Text(control.description!)
            : null,
        value: control.getValue(_config),
        onChanged: (v) => onMutate(() => _config = control.setValue(_config, v)),
        semanticLabel: control.label,
      ),
      VenireChoiceControl<T, dynamic>() => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            control.label,
            style: Theme.of(
              context,
            ).textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final opt in control.options)
                ChoiceChip(
                  label: Text(opt.label),
                  selected: control.getValue(_config) == opt.value,
                  onSelected: (_) => onMutate(
                    () => _config = control.setValue(_config, opt.value),
                  ),
                ),
            ],
          ),
        ],
      ),
      VenireSliderControl<T>() => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  control.label,
                  style: Theme.of(
                    context,
                  ).textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
                ),
              ),
              Text(
                control.formatValue?.call(control.getValue(_config)) ??
                    control.getValue(_config).toStringAsFixed(2),
              ),
            ],
          ),
          M3ESlider(
            value: control.getValue(_config),
            min: control.min,
            max: control.max,
            divisions: control.divisions,
            onChanged: (v) =>
                onMutate(() => _config = control.setValue(_config, v)),
          ),
        ],
      ),
    };
  }

  Widget _buildThemeInspector(
    BuildContext context,
    void Function(VoidCallback) onMutate,
  ) {
    final tState = widget.themeState;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          '调色板预设',
          style: Theme.of(
            context,
          ).textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final p in VenirePalettePreset.values)
              ChoiceChip(
                label: Text(p.label),
                selected: tState.preset == p,
                onSelected: (_) {
                  widget.onThemeChanged(tState.copyWith(preset: p));
                  onMutate(() {});
                },
              ),
          ],
        ),
        const SizedBox(height: 14),
        VenireSwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('深色模式'),
          value: tState.brightness == Brightness.dark,
          onChanged: (dark) {
            widget.onThemeChanged(
              tState.copyWith(
                brightness: dark ? Brightness.dark : Brightness.light,
              ),
            );
            onMutate(() {});
          },
          semanticLabel: '深色模式',
        ),
        VenireSwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('AMOLED 纯黑表面'),
          value: tState.amoledBlack,
          onChanged: (v) {
            widget.onThemeChanged(tState.copyWith(amoledBlack: v));
            onMutate(() {});
          },
          semanticLabel: 'AMOLED 纯黑表面',
        ),
        const SizedBox(height: 10),
        Text(
          '视口模拟宽度',
          style: Theme.of(
            context,
          ).textTheme.labelLarge?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final vp in <(String, double?)>[
              ('自适应', null),
              ('手机 390', 390),
              ('平板 768', 768),
            ])
              ChoiceChip(
                label: Text(vp.$1),
                selected: tState.viewportWidth == vp.$2,
                onSelected: (_) {
                  widget.onThemeChanged(
                    vp.$2 == null
                        ? tState.copyWith(clearViewportWidth: true)
                        : tState.copyWith(viewportWidth: vp.$2),
                  );
                  onMutate(() {});
                },
              ),
          ],
        ),
      ],
    );
  }
}
