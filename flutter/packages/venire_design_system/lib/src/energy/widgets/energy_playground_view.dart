import 'package:flutter/material.dart';

import '../venire_energy_state.dart';
import '../venire_energy_theme.dart';
import '../venire_energy_tokens.dart';
import 'energy_biolum_icon.dart';
import 'energy_canvas_stage.dart';
import 'energy_decorators.dart';
import 'energy_overlap_lab.dart';
import 'energy_pill_input.dart';
import 'energy_region_scan.dart';
import 'energy_thinking_morph.dart';
import 'energy_voice_beacon.dart';

/// Built-in interactive Venire EnergyUI Playground embedded directly in
/// `venire_design_system` so both `venire_studio` and real host apps
/// (Unified / Ptilo / Rossi) can launch it straight from Settings with live
/// theme-style and brightness switching.
class VenireEnergyPlaygroundView extends StatefulWidget {
  const VenireEnergyPlaygroundView({
    super.key,
    required this.brightness,
    this.onToggleBrightness,
    this.isEnergyStyle = true,
    this.onToggleThemeStyle,
    this.trailingAction,
    this.animate = true,
  });

  final Brightness brightness;
  final VoidCallback? onToggleBrightness;
  final bool isEnergyStyle;
  final VoidCallback? onToggleThemeStyle;
  final Widget? trailingAction;

  /// Set to `false` in deterministic Golden tests to freeze phase-based loops.
  final bool animate;

  @override
  State<VenireEnergyPlaygroundView> createState() =>
      _VenireEnergyPlaygroundViewState();
}

class _VenireEnergyPlaygroundViewState
    extends State<VenireEnergyPlaygroundView> {
  VenireEnergyScene _scene = VenireEnergyScene.spectrumShiftRibbon;
  double _intensity = 0.85;
  bool _lowPower = false;
  bool _aiMode = true;
  bool _hueShiftEnabled = true;
  bool _monochromeIcons = false;
  VenireEnergyState _aiState = VenireEnergyState.thinking;

  static const _scenes = [
    (VenireEnergyScene.spectrumShiftRibbon, '1. Spectrum Shift', '全光谱锐利光脊'),
    (VenireEnergyScene.concentratedBlueHorizon, '2. Blue Horizon', '集中蓝白语音前沿'),
    (VenireEnergyScene.radialVoiceBeacon, '3. Voice Beacon', '三层径向语音弧+棱镜边'),
    (VenireEnergyScene.borealisNavyDome, '4. Borealis Dome', '深蓝夜空紫蓝穹顶'),
    (VenireEnergyScene.thinkingMorphPolygons, '5. M3E Thinking', '清晰多边形思考变形'),
    (VenireEnergyScene.recededRest, '6. Receded Rest', '完成即退场归还内容'),
  ];

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final cs = Theme.of(context).colorScheme;
    final isDark = widget.brightness == Brightness.dark;
    final isActiveAi = _aiState != VenireEnergyState.completed;

    return Scaffold(
      backgroundColor: cs.surface,
      appBar: AppBar(
        title: Row(
          children: [
            const VenireEnergyOverlapBadge(
              icon: Icons.auto_awesome_rounded,
              family: VenireEnergyAccentFamily.blue,
              size: 28,
            ),
            const SizedBox(width: 10),
            const Flexible(
              child: Text(
                'Venire EnergyUI · 内置光学实验台',
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ),
        actions: [
          if (widget.onToggleThemeStyle != null)
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: OutlinedButton.icon(
                key: const ValueKey('energy_playground_toggle_style'),
                onPressed: widget.onToggleThemeStyle,
                icon: Icon(
                  widget.isEnergyStyle
                      ? Icons.auto_awesome_rounded
                      : Icons.palette_outlined,
                  size: 16,
                ),
                label: Text(
                  widget.isEnergyStyle ? '当前：EnergyUI' : '当前：Expressive',
                ),
              ),
            ),
          if (widget.trailingAction != null) widget.trailingAction!,
          if (widget.onToggleBrightness != null)
            IconButton(
              key: const ValueKey('energy_playground_toggle_brightness'),
              tooltip: isDark ? '切换浅色' : '切换深色',
              onPressed: widget.onToggleBrightness,
              icon: Icon(
                isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
              ),
            ),
          const SizedBox(width: 10),
        ],
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(8),
          child: VenireEnergyHeaderHorizon(height: 2.5),
        ),
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1180),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(24, 20, 24, 64),
            children: [
              // 1. Live GLSL Fragment Shader Stage
              VenireEnergyCanvasStage(
                scene: _scene,
                intensity: _intensity,
                lowPowerMode: _lowPower,
                height: 300,
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final item in _scenes)
                    ChoiceChip(
                      label: Text('${item.$2} · ${item.$3}'),
                      selected: _scene == item.$1,
                      onSelected: (_) => setState(() => _scene = item.$1),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                decoration: BoxDecoration(
                  color: cs.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: cs.outlineVariant),
                ),
                child: Row(
                  children: [
                    Text(
                      'Intensity ${(_intensity * 100).round()}%',
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: cs.onSurface,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Slider(
                        value: _intensity,
                        min: 0.2,
                        max: 1.4,
                        onChanged: (v) => setState(() => _intensity = v),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Text(
                      'Low Power Fallback',
                      style: TextStyle(
                        color: cs.onSurfaceVariant,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Switch(
                      value: _lowPower,
                      onChanged: (v) => setState(() => _lowPower = v),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 26),
              // 2. Utility-First AI Mode Pill Input (Feathered Under-Glow)
              Text(
                'Utility-First · AI Mode 胶囊输入（羽化底晕 × 零硬环）',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 12),
              VenireEnergyPillInput(
                aiModeEnabled: _aiMode,
                onToggleAiMode: () => setState(() => _aiMode = !_aiMode),
              ),

              const SizedBox(height: 26),
              // 3. New Energy Interactive Components: Thinking Morph + Voice Beacon + Region OCR Scan
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'AI 触点组件 · 有机思考变形 × 径向语音弧 × 局部光刃扫描',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Row(
                    children: [
                      Text(
                        isActiveAi ? '激活态（Thinking）' : '完成退场（Receded）',
                        style: TextStyle(
                          color: cs.onSurfaceVariant,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Switch(
                        value: isActiveAi,
                        onChanged: (v) => setState(
                          () => _aiState = v
                              ? VenireEnergyState.thinking
                              : VenireEnergyState.completed,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Thinking Morph 6 canonical organic shapes
                  Expanded(
                    flex: 5,
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: isDark ? const Color(0xFF07080B) : cs.surfaceContainerLow,
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: cs.outlineVariant),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'M3E Thinking Morph（sheet_gemini_05）',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: cs.onSurface,
                            ),
                          ),
                          const SizedBox(height: 12),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              for (var p = 0; p < 6; p++)
                                VenireEnergyThinkingMorph(
                                  size: 46,
                                  state: _aiState,
                                  animate: false,
                                  phase: p.toDouble(),
                                ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          VenireEnergyVoiceBeacon(
                            state: _aiState,
                            height: 92,
                            animate: widget.animate,
                            phase: widget.animate ? null : 0.35,
                            label: 'Voice Beacon · 三层径向语音弧',
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  // Region OCR / Artwork Scan Overlay
                  Expanded(
                    flex: 4,
                    child: VenireEnergyRegionScan(
                      state: _aiState,
                      animate: widget.animate,
                      progress: widget.animate ? null : 0.48,
                      borderRadius: BorderRadius.circular(24),
                      child: Container(
                        height: 196,
                        padding: const EdgeInsets.all(18),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: isDark
                                ? const [Color(0xFF0C1E26), Color(0xFF102A24)]
                                : const [Color(0xFFE6F3F0), Color(0xFFDDEAF7)],
                          ),
                          border: Border.all(color: cs.outlineVariant),
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  Icons.document_scanner_outlined,
                                  size: 18,
                                  color: cs.onSurface,
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  'Rossi OCR / Ptilo 局部光刃扫描',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w700,
                                    color: cs.onSurface,
                                  ),
                                ),
                              ],
                            ),
                            Text(
                              '锐利前沿光刃 + 指数扩散尾迹 + 四角聚焦框；识别完成即在 480ms 内彻底退场归还画面内容。',
                              style: TextStyle(
                                fontSize: 12,
                                height: 1.45,
                                color: cs.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 26),
              // 4. Hue-Shifting 4 Vertical Pills + 1+1=3 Overlap Lab
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Hue-Shifting 色柱 &「1 + 1 = 3」透明交叠',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Row(
                    children: [
                      Text(
                        'Hue-Shifting',
                        style: TextStyle(
                          color: cs.onSurfaceVariant,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Switch(
                        value: _hueShiftEnabled,
                        onChanged: (v) => setState(() => _hueShiftEnabled = v),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.symmetric(
                  vertical: 24,
                  horizontal: 20,
                ),
                decoration: BoxDecoration(
                  color: Colors.black,
                  borderRadius: BorderRadius.circular(28),
                  border: Border.all(color: const Color(0xFF202227)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _HuePill(
                      label: 'Blue',
                      top: VenireEnergyTokens.blueBase,
                      bottom: _hueShiftEnabled
                          ? VenireEnergyTokens.blueHighlight
                          : const Color(0xFF98C2FF),
                    ),
                    _HuePill(
                      label: 'Red',
                      top: VenireEnergyTokens.redBase,
                      bottom: _hueShiftEnabled
                          ? VenireEnergyTokens.redHighlight
                          : const Color(0xFFFFA39E),
                    ),
                    _HuePill(
                      label: 'Yellow',
                      top: VenireEnergyTokens.yellowBase,
                      bottom: _hueShiftEnabled
                          ? VenireEnergyTokens.yellowHighlight
                          : const Color(0xFFFFF0A6),
                    ),
                    _HuePill(
                      label: 'Green',
                      top: VenireEnergyTokens.greenBase,
                      bottom: _hueShiftEnabled
                          ? VenireEnergyTokens.greenHighlight
                          : const Color(0xFF99E8BC),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              const VenireEnergyOverlapLab(height: 200),

              const SizedBox(height: 26),
              // 5. 5-Family Single-Hue Bioluminescent Icons + Monochrome Silhouette Test
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    '单主色生物发光图标（02_img_02 五色家族 × 黑白轮廓校验）',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Row(
                    children: [
                      Text(
                        '黑白轮廓模式',
                        style: TextStyle(
                          color: cs.onSurfaceVariant,
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Switch(
                        value: _monochromeIcons,
                        onChanged: (v) => setState(() => _monochromeIcons = v),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 14,
                runSpacing: 14,
                children: [
                  VenireEnergyBiolumIcon(
                    label: 'Rossi 阅读器',
                    subtitle: 'Blue → Periwinkle',
                    family: VenireEnergyAccentFamily.blue,
                    backSheetColor: VenireEnergyTokens.bluePairBase,
                    frontGradient: energy.blueGradient,
                    ignitionColor: VenireEnergyTokens.bluePairIgnitionCore,
                    icon: Icons.menu_book_rounded,
                    monochromeSilhouette: _monochromeIcons,
                  ),
                  VenireEnergyBiolumIcon(
                    label: 'Ptilo 图库',
                    subtitle: 'Red → Warm Pink',
                    family: VenireEnergyAccentFamily.red,
                    backSheetColor: VenireEnergyTokens.redPairBase,
                    frontGradient: energy.redGradient,
                    ignitionColor: VenireEnergyTokens.redPairIgnitionCore,
                    icon: Icons.photo_library_rounded,
                    monochromeSilhouette: _monochromeIcons,
                  ),
                  VenireEnergyBiolumIcon(
                    label: 'Venire Notes',
                    subtitle: 'Yellow → Pink Bloom',
                    family: VenireEnergyAccentFamily.yellow,
                    backSheetColor: VenireEnergyTokens.yellowPairBase,
                    frontGradient: energy.yellowGradient,
                    ignitionColor: VenireEnergyTokens.yellowPairIgnitionCore,
                    icon: Icons.lightbulb_rounded,
                    monochromeSilhouette: _monochromeIcons,
                  ),
                  VenireEnergyBiolumIcon(
                    label: 'Agent Sync',
                    subtitle: 'Green → Sky Cyan',
                    family: VenireEnergyAccentFamily.green,
                    backSheetColor: VenireEnergyTokens.greenPairBase,
                    frontGradient: energy.greenGradient,
                    ignitionColor: VenireEnergyTokens.greenPairIgnitionCore,
                    icon: Icons.chat_bubble_rounded,
                    monochromeSilhouette: _monochromeIcons,
                  ),
                  VenireEnergyBiolumIcon(
                    label: 'Venire Studio',
                    subtitle: 'Violet → Ice Periwinkle',
                    family: VenireEnergyAccentFamily.violet,
                    backSheetColor: const Color(0xFFC5CEFF),
                    frontGradient: const [Color(0xFF5A5BFF), Color(0xFFAAB8FF)],
                    ignitionColor: const Color(0xFFE6EAFF),
                    icon: Icons.play_arrow_rounded,
                    monochromeSilhouette: _monochromeIcons,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _HuePill extends StatelessWidget {
  const _HuePill({
    required this.label,
    required this.top,
    required this.bottom,
  });

  final String label;
  final Color top;
  final Color bottom;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        AnimatedContainer(
          duration: VenireEnergyTokens.stateMorph,
          width: 72,
          height: 150,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              stops: const [0.0, 0.52, 1.0],
              colors: [top, top, bottom],
            ),
          ),
        ),
        const SizedBox(height: 10),
        Container(
          width: 11,
          height: 11,
          decoration: BoxDecoration(color: bottom, shape: BoxShape.circle),
        ),
        const SizedBox(height: 6),
        Text(
          label,
          style: const TextStyle(
            color: Color(0xFFE2E4E9),
            fontSize: 12,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }
}
