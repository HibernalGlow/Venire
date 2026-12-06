import 'package:flutter/material.dart';

/// 1:1 复刻 CMP `SphericalCustomizeOverlay`（点击球冠右下角「⋯」展开）：
/// 支持套索/拖拽灵敏度调节（45%~175%）、柔和/标准/灵敏预设、顺时针轮换四角、恢复默认与跳转全部评论。
class PtiloSphericalCustomizeOverlay extends StatelessWidget {
  const PtiloSphericalCustomizeOverlay({
    super.key,
    required this.sensitivity,
    required this.cornerLabels,
    required this.onSensitivityChange,
    required this.onRotateCorners,
    required this.onResetAll,
    required this.onOpenFullComments,
    required this.onDismiss,
  });

  final double sensitivity;
  final List<String> cornerLabels;
  final ValueChanged<double> onSensitivityChange;
  final VoidCallback onRotateCorners;
  final VoidCallback onResetAll;
  final VoidCallback onOpenFullComments;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    return Material(
      key: const ValueKey('ptilo_spherical_customize_sheet'),
      color: const Color(0xF2151323),
      elevation: 10,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(28),
        side: const BorderSide(color: Color(0xFF47376E), width: 1.5),
      ),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 310),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  const Text(
                    '球冠空间自定义',
                    style: TextStyle(
                      color: Color(0xFFE7DAFF),
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const Spacer(),
                  PtiloCosmicPill(
                    label: '完成',
                    bg: const Color(0xFF4B2038),
                    fg: const Color(0xFFF3B8D4),
                    onTap: onDismiss,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  const Text(
                    '套索 / 拖拽灵敏度',
                    style: TextStyle(
                      color: Color(0xFFB7D6F5),
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    '${(sensitivity * 100).round()}%',
                    style: const TextStyle(
                      color: Color(0xFF8BE2D6),
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ],
              ),
              Slider(
                value: sensitivity.clamp(0.45, 1.75),
                min: 0.45,
                max: 1.75,
                onChanged: onSensitivityChange,
              ),
              Row(
                children: [
                  for (final preset in const [
                    ('柔和', 0.65),
                    ('标准', 1.0),
                    ('灵敏', 1.45),
                  ]) ...[
                    PtiloCosmicPill(
                      label: preset.$1,
                      bg: (sensitivity - preset.$2).abs() < 0.08
                          ? const Color(0xFF8BE2D6)
                          : const Color(0xFF1E3243),
                      fg: (sensitivity - preset.$2).abs() < 0.08
                          ? const Color(0xFF082D2B)
                          : const Color(0xFFB7D6F5),
                      onTap: () => onSensitivityChange(preset.$2),
                    ),
                    const SizedBox(width: 6),
                  ],
                ],
              ),
              const SizedBox(height: 12),
              Text(
                '四角按键：左上 ${cornerLabels[0]} · 右上 ${cornerLabels[1]}',
                style: const TextStyle(color: Color(0xCC8BE2D6), fontSize: 11),
              ),
              const SizedBox(height: 4),
              const Text(
                '拖拽画布转动球面视角 · 双击任意处回正视角',
                style: TextStyle(color: Color(0xB8E7DAFF), fontSize: 11),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  PtiloCosmicPill(
                    label: '顺时针轮换四角',
                    bg: const Color(0xFF103234),
                    fg: const Color(0xFF8BE2D6),
                    onTap: onRotateCorners,
                  ),
                  const SizedBox(width: 8),
                  PtiloCosmicPill(
                    label: '恢复默认',
                    bg: const Color(0xFF342214),
                    fg: const Color(0xFFEBA888),
                    onTap: onResetAll,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Material(
                color: const Color(0xFF47376E),
                shape: const StadiumBorder(),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: onOpenFullComments,
                  child: const Padding(
                    padding: EdgeInsets.symmetric(vertical: 9),
                    child: Center(
                      child: Text(
                        '打开全部评论面板',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class PtiloCosmicIconTile extends StatelessWidget {
  const PtiloCosmicIconTile({
    super.key,
    required this.color,
    required this.icon,
    required this.iconColor,
    required this.onTap,
    this.width = 44,
    this.height = 44,
  });

  final Color color;
  final IconData icon;
  final Color iconColor;
  final VoidCallback onTap;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => Material(
    color: color,
    borderRadius: BorderRadius.circular(16),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: SizedBox(
        width: width,
        height: height,
        child: Icon(icon, size: 18, color: iconColor),
      ),
    ),
  );
}

class PtiloCosmicCircleIcon extends StatelessWidget {
  const PtiloCosmicCircleIcon({
    super.key,
    required this.icon,
    required this.bg,
    required this.fg,
    required this.onTap,
  });

  final IconData icon;
  final Color bg;
  final Color fg;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
    color: bg,
    shape: const CircleBorder(),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: SizedBox(
        width: 26,
        height: 26,
        child: Icon(icon, size: 14, color: fg),
      ),
    ),
  );
}

class PtiloCosmicPill extends StatelessWidget {
  const PtiloCosmicPill({
    super.key,
    required this.label,
    required this.bg,
    required this.fg,
    required this.onTap,
    this.leadingIcon,
    this.trailingIcon,
  });

  final String label;
  final Color bg;
  final Color fg;
  final VoidCallback onTap;
  final IconData? leadingIcon;
  final IconData? trailingIcon;

  @override
  Widget build(BuildContext context) => Material(
    color: bg,
    shape: const StadiumBorder(),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (leadingIcon != null) ...[
              Icon(leadingIcon, size: 12, color: fg),
              const SizedBox(width: 4),
            ],
            Text(
              label,
              style: TextStyle(
                color: fg,
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
            if (trailingIcon != null) ...[
              const SizedBox(width: 2),
              Icon(trailingIcon, size: 13, color: fg),
            ],
          ],
        ),
      ),
    ),
  );
}
