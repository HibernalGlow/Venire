import 'package:flutter/material.dart';
import 'package:venire_shapes/venire_shapes.dart';

/// Semantic avatar shape kind following Pingogram's M3 Expressive `AvatarShape`.
enum VenireAvatarKind {
  /// People and bots: classic circle.
  person,

  /// Groups: 9-sided expressive cookie.
  group,

  /// Channels: 6-petal flower / scalloped cookie.
  channel,

  /// Forums / topic supergroups: rounded superellipse square (`large` 16dp).
  forum,

  /// Saved Messages / personal bookmarks: 4-leaf clover.
  savedMessages,
}

/// Material 3 Expressive avatar with semantic chat-kind silhouettes,
/// deterministic vibrant harmonized placeholder colors (Pingogram palette),
/// selected-row contrast inversion, and optional harmonized-green online dot.
class VenireExpressiveAvatar extends StatelessWidget {
  const VenireExpressiveAvatar({
    super.key,
    required this.label,
    this.kind = VenireAvatarKind.person,
    this.size = 48,
    this.seed = 0,
    this.selected = false,
    this.online = false,
    this.checked = false,
    this.icon,
    this.image,
    this.overrideShape,
    this.followGlobalShape = true,
    this.applyGlobalShapeToPerson = false,
  });

  final String label;
  final VenireAvatarKind kind;
  final double size;
  final int seed;
  final bool selected;
  final bool online;
  final bool checked;
  final IconData? icon;
  final Widget? image;

  /// Optional explicit shape override; when null, resolves through
  /// [VenireShapeConfig.of] using [kind]'s default preset as base offset.
  final M3EShapeKind? overrideShape;

  /// Whether this avatar participates in Venire's global random/periodic shape
  /// system ([VenireShapeConfig] / [VenireShapeScope]). Defaults to `true`.
  final bool followGlobalShape;

  /// Whether [VenireAvatarKind.person] also morphs through the global shape
  /// system instead of staying circular by default.
  final bool applyGlobalShapeToPerson;

  /// Pingogram-inspired vibrant harmonized category palette for avatar
  /// placeholders (coral, mint-teal, sky-blue, lavender, sunny-gold, indigo,
  /// peach, sage).
  static (Color bg, Color fg) resolvePlaceholderColors(
    ColorScheme scheme, {
    required int seed,
    required bool selected,
    required VenireAvatarKind kind,
  }) {
    if (selected) return (scheme.primary, scheme.onPrimary);
    final isDark = scheme.brightness == Brightness.dark;
    if (kind == VenireAvatarKind.savedMessages) {
      final bg = HSLColor.fromAHSL(
        1.0,
        8,
        isDark ? 0.56 : 0.84,
        isDark ? 0.68 : 0.72,
      ).toColor();
      final fg = HSLColor.fromAHSL(
        1.0,
        8,
        0.72,
        isDark ? 0.12 : 0.16,
      ).toColor();
      return (bg, fg);
    }
    const hues = <double>[164, 206, 266, 44, 224, 26, 8, 134];
    final hue = hues[seed.abs() % hues.length];
    final bg = HSLColor.fromAHSL(
      1.0,
      hue,
      isDark ? 0.48 : 0.76,
      isDark ? 0.68 : 0.78,
    ).toColor();
    final fg = HSLColor.fromAHSL(
      1.0,
      hue,
      0.55,
      isDark ? 0.12 : 0.16,
    ).toColor();
    return (bg, fg);
  }

  static String initialsFor(String label) {
    final trimmed = label.trim();
    if (trimmed.isEmpty) return '?';
    final parts = trimmed
        .split(RegExp(r'\s+'))
        .where((p) => p.isNotEmpty)
        .toList();
    if (parts.length >= 2) {
      return '${parts[0].characters.first}${parts[1].characters.first}'
          .toUpperCase();
    }
    final chars = trimmed.characters.take(2).toString();
    return chars.toUpperCase();
  }

  static VenireShapePreset defaultPresetForKind(VenireAvatarKind kind) =>
      switch (kind) {
        VenireAvatarKind.group => VenireShapePreset.cookie9Sided,
        VenireAvatarKind.channel => VenireShapePreset.flower,
        VenireAvatarKind.savedMessages => VenireShapePreset.clover4Leaf,
        VenireAvatarKind.forum => VenireShapePreset.cookie12Sided,
        VenireAvatarKind.person => VenireShapePreset.sunny,
      };

  M3EShapeKind? _resolveShapeKind(BuildContext context) {
    if (overrideShape != null) return overrideShape;
    if (checked) return M3EShapeKind.softBurst;
    if (kind == VenireAvatarKind.person && !applyGlobalShapeToPerson) {
      return null;
    }
    final defaultPreset = defaultPresetForKind(kind);
    if (!followGlobalShape) return defaultPreset.kind;
    final config = VenireShapeConfig.of(context);
    if (!config.isSurfaceEnabled(VenireShapeSurface.avatar)) {
      return null;
    }
    const pool = VenireShapePreset.values;
    final baseOffset =
        (defaultPreset.index - config.fixedHeroPreset.index + pool.length) %
        pool.length;
    final effectiveSalt = config.randomTrigger == VenireShapeRandomTrigger.fixed
        ? baseOffset
        : baseOffset + (seed.abs() % pool.length);
    return config.resolveKind(
      VenireShapeSurface.avatar,
      salt: effectiveSalt,
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final (bg, fg) = checked
        ? (scheme.primary, scheme.onPrimary)
        : resolvePlaceholderColors(
            scheme,
            seed: seed,
            selected: selected,
            kind: kind,
          );

    final inner = checked
        ? Center(
            child: Icon(Icons.check_rounded, size: size * 0.5, color: fg),
          )
        : (image ??
            Center(
              child: icon != null
                  ? Icon(icon, size: size * 0.46, color: fg)
                  : Text(
                      initialsFor(label),
                      maxLines: 1,
                      style: (size >= 44
                              ? textTheme.titleSmall
                              : textTheme.labelMedium)
                          ?.copyWith(
                            color: fg,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.2,
                          ),
                    ),
            ));

    final expressiveKind = _resolveShapeKind(context);
    Widget avatar;
    if (expressiveKind != null) {
      avatar = M3EShapeContainer(
        kind: expressiveKind,
        width: size,
        height: size,
        color: bg,
        child: inner,
      );
    } else if (kind != VenireAvatarKind.person) {
      avatar = Container(
        width: size,
        height: size,
        decoration: ShapeDecoration(
          color: bg,
          shape: VenireShapeTokens.all(size * 0.30),
        ),
        clipBehavior: Clip.antiAlias,
        child: inner,
      );
    } else {
      avatar = Container(
        width: size,
        height: size,
        decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
        clipBehavior: Clip.antiAlias,
        child: inner,
      );
    }

    if (!online || checked) return avatar;

    final dotSize = (size * 0.28).clamp(11.0, 15.0);
    final isDark = scheme.brightness == Brightness.dark;
    final onlineColor = isDark
        ? const Color(0xFF4ADE80)
        : const Color(0xFF15803D);
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          avatar,
          PositionedDirectional(
            end: -1,
            bottom: -1,
            child: Container(
              width: dotSize,
              height: dotSize,
              decoration: BoxDecoration(
                color: onlineColor,
                shape: BoxShape.circle,
                border: Border.all(
                  color: selected ? scheme.secondaryContainer : scheme.surface,
                  width: 2.2,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
