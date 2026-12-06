import 'dart:math' as math;

/// 1:1 移植自 Ptilo `SphericalCapEngine.kt`（纯 Dart 几何求解，零 Flutter 依赖）。
const double kSphericalDegToRad = math.pi / 180.0;
const double kSphericalMaxLonDeg = 54.0;
const double kSphericalMaxLatDeg = 44.0;
const double kSphericalMaxLonRad = kSphericalMaxLonDeg * kSphericalDegToRad;
const double kSphericalMaxLatRad = kSphericalMaxLatDeg * kSphericalDegToRad;

enum SphericalCapPreset {
  artworkFirst('A · 图片优先'),
  infoExplore('B · 信息探索'),
  orbitalStudio('C · 环状均衡');

  const SphericalCapPreset(this.label);
  final String label;
}

enum SphericalNodeId {
  artwork('主图'),
  actions('操作'),
  thumbnails('多图'),
  artist('画师'),
  info('信息'),
  tags('标签'),
  related('推荐'),
  comments('评论');

  const SphericalNodeId(this.label);
  final String label;
}

enum SphericalOrbitSlot {
  top,
  left,
  right,
  actionsBar,
  bottomLeft,
  bottomRight,
  topAux,
}

enum CornerWedgePosition {
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
}

enum SphericalCornerAction {
  backOrCenter('返回/回中'),
  fullscreen('全屏原图'),
  download('下载原图'),
  customizeMore('自定义/更多');

  const SphericalCornerAction(this.label);
  final String label;
}

Map<CornerWedgePosition, SphericalCornerAction>
defaultSphericalCornerAssignment() => const {
  CornerWedgePosition.topLeft: SphericalCornerAction.backOrCenter,
  CornerWedgePosition.topRight: SphericalCornerAction.fullscreen,
  CornerWedgePosition.bottomLeft: SphericalCornerAction.download,
  CornerWedgePosition.bottomRight: SphericalCornerAction.customizeMore,
};

Map<SphericalOrbitSlot, SphericalNodeId> defaultSphericalSlotAssignment() =>
    const {
      SphericalOrbitSlot.top: SphericalNodeId.artist,
      SphericalOrbitSlot.left: SphericalNodeId.related,
      SphericalOrbitSlot.right: SphericalNodeId.tags,
      SphericalOrbitSlot.actionsBar: SphericalNodeId.actions,
      SphericalOrbitSlot.bottomLeft: SphericalNodeId.info,
      SphericalOrbitSlot.bottomRight: SphericalNodeId.comments,
      SphericalOrbitSlot.topAux: SphericalNodeId.thumbnails,
    };

final class ProjectedCornerWedge {
  const ProjectedCornerWedge({
    required this.position,
    required this.x,
    required this.y,
    required this.widthDp,
    required this.heightDp,
    required this.squeeze,
  });

  final CornerWedgePosition position;
  final double x;
  final double y;
  final double widthDp;
  final double heightDp;
  final double squeeze;
}

final class SphericalCoord {
  const SphericalCoord({required this.lonRad, required this.latRad});

  final double lonRad;
  final double latRad;

  double get lonDeg => lonRad / kSphericalDegToRad;
  double get latDeg => latRad / kSphericalDegToRad;
}

final class CornerRadiiDp {
  const CornerRadiiDp({
    required this.topStart,
    required this.topEnd,
    required this.bottomEnd,
    required this.bottomStart,
    required this.innerMediaRadius,
  });

  final double topStart;
  final double topEnd;
  final double bottomEnd;
  final double bottomStart;
  final double innerMediaRadius;
}

final class LiquidDeformationDp {
  const LiquidDeformationDp({
    this.topBow = 0.0,
    this.rightBow = 0.0,
    this.bottomBow = 0.0,
    this.leftBow = 0.0,
  });

  final double topBow;
  final double rightBow;
  final double bottomBow;
  final double leftBow;
}

final class SphericalEdgeClipDp {
  const SphericalEdgeClipDp({
    this.left = 0.0,
    this.top = 0.0,
    this.right = 0.0,
    this.bottom = 0.0,
    this.cornerRadius = 0.0,
    this.active = false,
  });

  final double left;
  final double top;
  final double right;
  final double bottom;
  final double cornerRadius;
  final bool active;
}

final class SphericalNodeSpec {
  const SphericalNodeSpec({
    required this.id,
    required this.widthDp,
    required this.heightDp,
    required this.paddingDp,
    required this.centerRadii,
    required this.edgeRadii,
    required this.minScale,
  });

  final SphericalNodeId id;
  final double widthDp;
  final double heightDp;
  final double paddingDp;
  final List<double> centerRadii;
  final List<double> edgeRadii;
  final double minScale;
}

final class ProjectedSphericalNode {
  const ProjectedSphericalNode({
    required this.spec,
    required this.slot,
    required this.coord,
    required this.widthDp,
    required this.heightDp,
    required this.centerX,
    required this.centerY,
    required this.scale,
    required this.focus,
    required this.rotationXDeg,
    required this.rotationYDeg,
    required this.alpha,
    required this.zIndex,
    required this.radii,
    required this.deformation,
    required this.edgeClip,
  });

  final SphericalNodeSpec spec;
  final SphericalOrbitSlot? slot;
  final SphericalCoord coord;
  final double widthDp;
  final double heightDp;
  final double centerX;
  final double centerY;
  final double scale;
  final double focus;
  final double rotationXDeg;
  final double rotationYDeg;
  final double alpha;
  final double zIndex;
  final CornerRadiiDp radii;
  final LiquidDeformationDp deformation;
  final SphericalEdgeClipDp edgeClip;

  double get left => centerX - widthDp * 0.5;
  double get top => centerY - heightDp * 0.5;
}

const List<SphericalNodeSpec> kDefaultSphericalNodeSpecs = [
  SphericalNodeSpec(
    id: SphericalNodeId.artwork,
    widthDp: 368,
    heightDp: 446,
    paddingDp: 0,
    centerRadii: [24, 24, 24, 24],
    edgeRadii: [30, 30, 30, 30],
    minScale: 0.78,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.actions,
    widthDp: 300,
    heightDp: 46,
    paddingDp: 4,
    centerRadii: [24, 24, 24, 24],
    edgeRadii: [32, 32, 32, 32],
    minScale: 0.85,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.thumbnails,
    widthDp: 332,
    heightDp: 52,
    paddingDp: 6,
    centerRadii: [26, 26, 26, 26],
    edgeRadii: [34, 34, 34, 34],
    minScale: 0.85,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.artist,
    widthDp: 310,
    heightDp: 54,
    paddingDp: 8,
    centerRadii: [28, 28, 28, 28],
    edgeRadii: [38, 38, 38, 38],
    minScale: 0.85,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.info,
    widthDp: 304,
    heightDp: 140,
    paddingDp: 10,
    centerRadii: [24, 18, 24, 20],
    edgeRadii: [36, 26, 36, 28],
    minScale: 0.85,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.tags,
    widthDp: 296,
    heightDp: 140,
    paddingDp: 10,
    centerRadii: [20, 26, 20, 26],
    edgeRadii: [30, 38, 30, 38],
    minScale: 0.85,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.related,
    widthDp: 302,
    heightDp: 148,
    paddingDp: 10,
    centerRadii: [26, 20, 20, 26],
    edgeRadii: [38, 28, 28, 38],
    minScale: 0.85,
  ),
  SphericalNodeSpec(
    id: SphericalNodeId.comments,
    widthDp: 308,
    heightDp: 140,
    paddingDp: 10,
    centerRadii: [22, 22, 26, 22],
    edgeRadii: [34, 34, 38, 34],
    minScale: 0.85,
  ),
];

SphericalCoord presetCamera(SphericalCapPreset preset) => switch (preset) {
  SphericalCapPreset.artworkFirst => const SphericalCoord(lonRad: 0, latRad: 0),
  SphericalCapPreset.infoExplore => const SphericalCoord(
    lonRad: 24.0 * kSphericalDegToRad,
    latRad: 16.0 * kSphericalDegToRad,
  ),
  SphericalCapPreset.orbitalStudio => const SphericalCoord(
    lonRad: -24.0 * kSphericalDegToRad,
    latRad: 0,
  ),
};

Map<SphericalNodeId, SphericalCoord> presetNodeCoords(
  SphericalCapPreset preset,
) {
  SphericalCoord c(double lonDeg, double latDeg) => SphericalCoord(
    lonRad: lonDeg * kSphericalDegToRad,
    latRad: latDeg * kSphericalDegToRad,
  );
  return {
    SphericalNodeId.artwork: c(0, 0),
    SphericalNodeId.actions: c(0, 24),
    SphericalNodeId.thumbnails: c(18, -38),
    SphericalNodeId.artist: c(0, -38),
    SphericalNodeId.related: c(-44, 0),
    SphericalNodeId.tags: c(44, 0),
    SphericalNodeId.info: c(-24, 38),
    SphericalNodeId.comments: c(24, 38),
  };
}

double sphericalLerp(double a, double b, double t) => a + (b - a) * t;

double sphericalSmoothstep(double t) {
  final x = t.clamp(0.0, 1.0).toDouble();
  return x * x * (3.0 - 2.0 * x);
}

final class _PlacedLiquidBox {
  const _PlacedLiquidBox({required this.spec, required this.slot, required this.x, required this.y, required this.w, required this.h});

  final SphericalNodeSpec spec;
  final SphericalOrbitSlot? slot;
  final double x;
  final double y;
  final double w;
  final double h;

  double get cx => x + w * 0.5;
  double get cy => y + h * 0.5;
}

List<ProjectedSphericalNode> projectSphericalCapLayout({
  List<SphericalNodeSpec> specs = kDefaultSphericalNodeSpecs,
  Map<SphericalNodeId, SphericalCoord>? coords,
  double viewLonRad = 0.0,
  double viewLatRad = 0.0,
  required double viewportWidthDp,
  required double viewportHeightDp,
  required bool isPhone,
  double illustAspectRatio = 0.75,
  bool hasMultiPage = false,
  Map<SphericalOrbitSlot, SphericalNodeId>? slotAssignment,
}) {
  final vw = math.max(280.0, viewportWidthDp);
  final vh = math.max(360.0, viewportHeightDp);
  const pad = 5.0;
  const gap = 5.0;
  final usableW = math.max(240.0, vw - pad * 2.0);
  final usableH = math.max(300.0, vh - pad * 2.0);
  final aspect = illustAspectRatio.clamp(0.45, 1.90).toDouble();
  final isCompact = isPhone || vw < 620.0;

  final specById = {for (final s in specs) s.id: s};
  final heroSpec = specById[SphericalNodeId.artwork];
  if (heroSpec == null) return const [];

  final resolvedCoords = coords ?? presetNodeCoords(SphericalCapPreset.artworkFirst);
  final resolvedSlots = slotAssignment ?? defaultSphericalSlotAssignment();

  final nx = (viewLonRad / kSphericalMaxLonRad).clamp(-1.0, 1.0).toDouble();
  final ny = (viewLatRad / kSphericalMaxLatRad).clamp(-1.0, 1.0).toDouble();
  final leftPull = (-nx).clamp(0.0, 1.0).toDouble();
  final rightPull = nx.clamp(0.0, 1.0).toDouble();
  final topPull = (-ny).clamp(0.0, 1.0).toDouble();
  final botPull = ny.clamp(0.0, 1.0).toDouble();

  final restSideW = isCompact ? 30.0 : 54.0;
  final minSideW = isCompact ? 22.0 : 36.0;
  final maxExpandedSideW = usableW * (isCompact ? 0.62 : 0.52);

  var leftW = leftPull > 0
      ? sphericalLerp(restSideW, maxExpandedSideW, sphericalSmoothstep(leftPull))
      : rightPull > 0
      ? sphericalLerp(restSideW, minSideW, sphericalSmoothstep(rightPull))
      : restSideW;
  var rightW = rightPull > 0
      ? sphericalLerp(restSideW, maxExpandedSideW, sphericalSmoothstep(rightPull))
      : leftPull > 0
      ? sphericalLerp(restSideW, minSideW, sphericalSmoothstep(leftPull))
      : restSideW;
  final minHeroW = usableW * 0.26;
  var heroW = math.max(minHeroW, usableW - leftW - rightW - gap * 2.0);
  final overW = (leftW + heroW + rightW + gap * 2.0) - usableW;
  if (overW > 0) {
    final sideSum = math.max(1.0, leftW + rightW);
    leftW = math.max(minSideW, leftW - overW * (leftW / sideSum));
    rightW = math.max(minSideW, rightW - overW * (rightW / sideSum));
    heroW = math.max(minHeroW, usableW - leftW - rightW - gap * 2.0);
  }

  const restTopH = 44.0;
  const minTopH = 34.0;
  final maxTopH = usableH * 0.44;
  const restActionsH = 44.0;
  const minActionsH = 36.0;
  const maxActionsH = 56.0;
  const restBotH = 54.0;
  const minBotH = 38.0;
  final maxBotH = usableH * 0.54;

  var topH = topPull > 0
      ? sphericalLerp(restTopH, maxTopH, sphericalSmoothstep(topPull))
      : botPull > 0
      ? sphericalLerp(restTopH, minTopH, sphericalSmoothstep(botPull))
      : restTopH;
  final actionsH = botPull > 0
      ? sphericalLerp(
          restActionsH,
          maxActionsH,
          sphericalSmoothstep((botPull * 1.3).clamp(0.0, 1.0).toDouble()),
        )
      : topPull > 0
      ? sphericalLerp(restActionsH, minActionsH, sphericalSmoothstep(topPull))
      : restActionsH;
  var botH = botPull > 0
      ? sphericalLerp(restBotH, maxBotH, sphericalSmoothstep(botPull))
      : topPull > 0
      ? sphericalLerp(restBotH, minBotH, sphericalSmoothstep(topPull))
      : restBotH;

  final availMidH = math.max(110.0, usableH - topH - actionsH - botH - gap * 3.0);
  final naturalHeroH = heroW / aspect;
  final double midH;
  if (naturalHeroH < availMidH * 0.96) {
    midH = naturalHeroH.clamp(108.0, availMidH).toDouble();
    final freedV = math.max(0.0, availMidH - midH);
    final topWeight = (0.36 + topPull * 0.28 - botPull * 0.16).clamp(0.20, 0.72).toDouble();
    topH += freedV * topWeight;
    botH += freedV * (1.0 - topWeight);
  } else if (naturalHeroH > availMidH * 1.04) {
    midH = availMidH;
    final fitHeroW = (midH * aspect).clamp(minHeroW, heroW).toDouble();
    final freedW = math.max(0.0, heroW - fitHeroW);
    heroW = fitHeroW;
    final leftShare = (0.50 + (leftPull - rightPull) * 0.32).clamp(0.18, 0.82).toDouble();
    leftW += freedW * leftShare;
    rightW += freedW * (1.0 - leftShare);
  } else {
    midH = availMidH;
  }

  final sumV = topH + midH + actionsH + botH + gap * 3.0;
  if ((sumV - usableH).abs() > 0.5) {
    botH = math.max(minBotH, botH + (usableH - sumV));
  }

  final heroX = pad + leftW + gap;
  final heroY = pad + topH + gap;
  final rightX = heroX + heroW + gap;
  final actionsY = heroY + midH + gap;
  final botY = actionsY + actionsH + gap;

  final cornerW = isCompact ? 42.0 : 52.0;
  final poleX = pad + cornerW + gap;
  final poleW = math.max(160.0, usableW - (cornerW + gap) * 2.0);

  final placed = <_PlacedLiquidBox>[];
  placed.add(_PlacedLiquidBox(spec: heroSpec, slot: null, x: heroX, y: heroY, w: heroW, h: midH));

  final topId = resolvedSlots[SphericalOrbitSlot.top] ?? SphericalNodeId.artist;
  final auxId = resolvedSlots[SphericalOrbitSlot.topAux] ?? SphericalNodeId.thumbnails;
  if (hasMultiPage && auxId != topId) {
    final auxW = (poleW * 0.36).clamp(88.0, 180.0).toDouble();
    final mainTopW = math.max(96.0, poleW - auxW - gap);
    final topSpec = specById[topId];
    final auxSpec = specById[auxId];
    if (topSpec != null) {
      placed.add(_PlacedLiquidBox(spec: topSpec, slot: SphericalOrbitSlot.top, x: poleX, y: pad, w: mainTopW, h: topH));
    }
    if (auxSpec != null) {
      placed.add(_PlacedLiquidBox(spec: auxSpec, slot: SphericalOrbitSlot.topAux, x: poleX + mainTopW + gap, y: pad, w: auxW, h: topH));
    }
  } else {
    final topSpec = specById[topId];
    if (topSpec != null) {
      placed.add(_PlacedLiquidBox(spec: topSpec, slot: SphericalOrbitSlot.top, x: poleX, y: pad, w: poleW, h: topH));
    }
  }

  final leftSpec = specById[resolvedSlots[SphericalOrbitSlot.left] ?? SphericalNodeId.related];
  if (leftSpec != null) {
    placed.add(_PlacedLiquidBox(spec: leftSpec, slot: SphericalOrbitSlot.left, x: pad, y: heroY, w: leftW, h: midH));
  }

  final rightSpec = specById[resolvedSlots[SphericalOrbitSlot.right] ?? SphericalNodeId.tags];
  if (rightSpec != null) {
    placed.add(_PlacedLiquidBox(spec: rightSpec, slot: SphericalOrbitSlot.right, x: rightX, y: heroY, w: rightW, h: midH));
  }

  final actionsSpec = specById[resolvedSlots[SphericalOrbitSlot.actionsBar] ?? SphericalNodeId.actions];
  if (actionsSpec != null) {
    placed.add(_PlacedLiquidBox(spec: actionsSpec, slot: SphericalOrbitSlot.actionsBar, x: pad, y: actionsY, w: usableW, h: actionsH));
  }

  final botSplit = (0.50 - nx * 0.24).clamp(0.28, 0.72).toDouble();
  final botLeftW = math.max(68.0, (poleW - gap) * botSplit);
  final botRightW = math.max(68.0, poleW - gap - botLeftW);
  final botLeftSpec = specById[resolvedSlots[SphericalOrbitSlot.bottomLeft] ?? SphericalNodeId.info];
  final botRightSpec = specById[resolvedSlots[SphericalOrbitSlot.bottomRight] ?? SphericalNodeId.comments];
  if (botLeftSpec != null) {
    placed.add(_PlacedLiquidBox(spec: botLeftSpec, slot: SphericalOrbitSlot.bottomLeft, x: poleX, y: botY, w: botLeftW, h: botH));
  }
  if (botRightSpec != null) {
    placed.add(_PlacedLiquidBox(spec: botRightSpec, slot: SphericalOrbitSlot.bottomRight, x: poleX + botLeftW + gap, y: botY, w: botRightW, h: botH));
  }

  final cx = vw * 0.5;
  final cy = vh * 0.5;
  final heroLeft = heroX;
  final heroRight = heroX + heroW;
  final heroTop = heroY;
  final heroBottom = heroY + midH;
  final heroFocusWeight = (1.0 - math.max(nx.abs(), ny.abs())).clamp(0.0, 1.0).toDouble();

  return placed.map((box) {
    final normLon = ((box.cx - cx) / (vw * 0.5)).clamp(-1.0, 1.0).toDouble() * kSphericalMaxLonRad;
    final normLat = ((box.cy - cy) / (vh * 0.5)).clamp(-1.0, 1.0).toDouble() * kSphericalMaxLatRad;
    final coord = resolvedCoords[box.spec.id] ?? SphericalCoord(lonRad: normLon, latRad: normLat);

    final rlon = normLon - viewLonRad;
    final rlat = normLat - viewLatRad;
    final z3 = (math.cos(rlon) * math.cos(rlat)).clamp(-1.0, 1.0).toDouble();
    final angDist = math.acos(z3);
    final rawFocus = (1.0 - angDist / 1.08).clamp(0.0, 1.0).toDouble();
    final isHero = box.spec.id == SphericalNodeId.artwork;
    final focus = isHero && heroFocusWeight > 0.75 ? math.max(rawFocus, 0.95) : rawFocus;
    final squeeze = (1.0 - focus).clamp(0.0, 1.0).toDouble();

    final touchesOuterL = box.x <= pad + 2.0;
    final touchesOuterR = (box.x + box.w) >= vw - pad - 2.0;
    final touchesOuterT = box.y <= pad + 2.0;
    final touchesOuterB = (box.y + box.h) >= vh - pad - 2.0;

    final facesHeroR = !isHero && ((box.x + box.w) - heroLeft).abs() <= gap + 8.0 && box.y < heroBottom && (box.y + box.h) > heroTop;
    final facesHeroL = !isHero && (box.x - heroRight).abs() <= gap + 8.0 && box.y < heroBottom && (box.y + box.h) > heroTop;
    final facesHeroB = !isHero && ((box.y + box.h) - heroTop).abs() <= gap + 8.0 && box.x < heroRight && (box.x + box.w) > heroLeft;
    final facesHeroT = !isHero && (box.y - heroBottom).abs() <= gap + 8.0 && box.x < heroRight && (box.x + box.w) > heroLeft;

    final rimCorner = sphericalLerp(26.0, 40.0, squeeze);
    final innerCorner = sphericalLerp(16.0, 11.0, squeeze);
    final tl = isHero ? 24.0 : (touchesOuterL && touchesOuterT) ? rimCorner + 4.0 : (touchesOuterL || touchesOuterT) ? rimCorner : innerCorner;
    final tr = isHero ? 24.0 : (touchesOuterR && touchesOuterT) ? rimCorner + 4.0 : (touchesOuterR || touchesOuterT) ? rimCorner : innerCorner;
    final br = isHero ? 24.0 : (touchesOuterR && touchesOuterB) ? rimCorner + 4.0 : (touchesOuterR || touchesOuterB) ? rimCorner : innerCorner;
    final bl = isHero ? 24.0 : (touchesOuterL && touchesOuterB) ? rimCorner + 4.0 : (touchesOuterL || touchesOuterB) ? rimCorner : innerCorner;

    final maxRadius = math.min(box.w, box.h) * 0.48;
    final radii = CornerRadiiDp(
      topStart: math.min(tl, maxRadius),
      topEnd: math.min(tr, maxRadius),
      bottomEnd: math.min(br, maxRadius),
      bottomStart: math.min(bl, maxRadius),
      innerMediaRadius: isHero ? 22.0 : 12.0,
    );

    final maxBowX = math.min(box.w * 0.16, 13.0);
    final maxBowY = math.min(box.h * 0.16, 12.0);
    final squeezeBoost = 0.45 + squeeze * 0.55;
    final deformation = isHero
        ? const LiquidDeformationDp()
        : LiquidDeformationDp(
            topBow: facesHeroT ? -(maxBowY * 0.82 * squeezeBoost) : touchesOuterT ? (maxBowY * 0.46 * squeezeBoost) : 0.0,
            rightBow: facesHeroR ? -(maxBowX * 0.88 * squeezeBoost) : touchesOuterR ? (maxBowX * 0.48 * squeezeBoost) : 0.0,
            bottomBow: facesHeroB ? -(maxBowY * 0.82 * squeezeBoost) : touchesOuterB ? (maxBowY * 0.46 * squeezeBoost) : 0.0,
            leftBow: facesHeroL ? -(maxBowX * 0.88 * squeezeBoost) : touchesOuterL ? (maxBowX * 0.48 * squeezeBoost) : 0.0,
          );

    final rotY = ((rlon / kSphericalDegToRad) * (isHero ? 0.10 : 0.22)).clamp(-14.0, 14.0).toDouble();
    final rotX = (-(rlat / kSphericalDegToRad) * (isHero ? 0.08 : 0.20)).clamp(-12.0, 12.0).toDouble();
    final alpha = (0.82 + focus * 0.18).clamp(0.78, 1.0).toDouble();
    final zIndex = isHero ? 120.0 : focus * 100.0;

    return ProjectedSphericalNode(
      spec: box.spec,
      slot: box.slot,
      coord: coord,
      widthDp: box.w,
      heightDp: box.h,
      centerX: box.cx,
      centerY: box.cy,
      scale: 1.0,
      focus: focus,
      rotationXDeg: rotX,
      rotationYDeg: rotY,
      alpha: alpha,
      zIndex: zIndex,
      radii: radii,
      deformation: deformation,
      edgeClip: const SphericalEdgeClipDp(),
    );
  }).toList(growable: false);
}

List<ProjectedCornerWedge> projectSphericalCornerWedges({
  required List<ProjectedSphericalNode> projected,
  required double viewportWidthDp,
  required double viewportHeightDp,
  required bool isPhone,
}) {
  final vw = math.max(280.0, viewportWidthDp);
  final vh = math.max(360.0, viewportHeightDp);
  const pad = 5.0;
  final isCompact = isPhone || vw < 620.0;
  final cornerW = isCompact ? 42.0 : 52.0;

  ProjectedSphericalNode? topNode;
  ProjectedSphericalNode? botNode;
  for (final n in projected) {
    if (topNode == null && n.slot == SphericalOrbitSlot.top) topNode = n;
    if (botNode == null && (n.slot == SphericalOrbitSlot.bottomLeft || n.slot == SphericalOrbitSlot.bottomRight)) {
      botNode = n;
    }
  }

  final topY = topNode != null ? topNode.centerY - topNode.heightDp * 0.5 : pad;
  final topH = math.max(32.0, topNode?.heightDp ?? 44.0);
  final botY = botNode != null ? botNode.centerY - botNode.heightDp * 0.5 : (vh - pad - 56.0);
  final botH = math.max(38.0, botNode?.heightDp ?? 56.0);
  final topSqueeze = 1.0 - (topH / 160.0).clamp(0.0, 1.0).toDouble();
  final botSqueeze = 1.0 - (botH / 180.0).clamp(0.0, 1.0).toDouble();

  return [
    ProjectedCornerWedge(position: CornerWedgePosition.topLeft, x: pad, y: topY, widthDp: cornerW, heightDp: topH, squeeze: topSqueeze),
    ProjectedCornerWedge(position: CornerWedgePosition.topRight, x: vw - pad - cornerW, y: topY, widthDp: cornerW, heightDp: topH, squeeze: topSqueeze),
    ProjectedCornerWedge(position: CornerWedgePosition.bottomLeft, x: pad, y: botY, widthDp: cornerW, heightDp: botH, squeeze: botSqueeze),
    ProjectedCornerWedge(position: CornerWedgePosition.bottomRight, x: vw - pad - cornerW, y: botY, widthDp: cornerW, heightDp: botH, squeeze: botSqueeze),
  ];
}

List<double> stepSphericalCameraInertia({
  required double lonRad,
  required double latRad,
  required double velLon,
  required double velLat,
  required double dtMs,
}) {
  final dtFactor = (dtMs / 16.667).clamp(0.2, 2.5).toDouble();
  var nextLon = lonRad + velLon * dtFactor;
  var nextLat = latRad + velLat * dtFactor;
  final decay = math.pow(0.915, dtFactor).toDouble();
  var nextVelLon = velLon * decay;
  var nextVelLat = velLat * decay;
  final elastic = 1.0 - math.pow(0.76, dtFactor).toDouble();

  if (nextLon.abs() > kSphericalMaxLonRad) {
    final excess = nextLon - nextLon.sign * kSphericalMaxLonRad;
    nextLon -= excess * elastic;
    nextVelLon *= 0.6;
  }
  if (nextLat.abs() > kSphericalMaxLatRad) {
    final excess = nextLat - nextLat.sign * kSphericalMaxLatRad;
    nextLat -= excess * elastic;
    nextVelLat *= 0.6;
  }
  if (nextVelLon.abs() < 0.00008) nextVelLon = 0.0;
  if (nextVelLat.abs() < 0.00008) nextVelLat = 0.0;
  return [nextLon, nextLat, nextVelLon, nextVelLat];
}

List<double> stepSphericalJellySpring({
  required double current,
  required double target,
  required double velocity,
  required double dtSec,
  double stiffness = 54.0,
  double damping = 13.5,
}) {
  final dt = dtSec.clamp(0.004, 0.040).toDouble();
  final accel = (target - current) * stiffness - velocity * damping;
  final nextVel = velocity + accel * dt;
  final nextVal = current + nextVel * dt;
  if ((target - nextVal).abs() < 0.0005 && nextVel.abs() < 0.0006) {
    return [target, 0.0];
  }
  return [nextVal, nextVel];
}
