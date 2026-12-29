import { expect, test } from "nsh/test";
import {
  PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH,
  PTILO_DETAIL_MIN_BACKGROUND_WIDTH,
  PTILO_DETAIL_SIDEBAR_FORMS,
  PTILO_MEDIA_ORIENTATIONS,
  classifyMediaOrientation,
  clampSidebarWidth,
  computeOrientationYieldSidebarWidth,
  computeResponsiveMediaLayout,
  describeResponsiveMediaLayout,
  needsNarrowSidebarFallback,
  rectsOverlap,
  type PtiloDetailSidebarForm,
  type PtiloMediaOrientation,
} from "./PtiloResponsiveMediaLayout";
import { PtiloResponsiveMediaStage } from "./PtiloResponsiveMediaStage";

const SAMPLE_MEDIA: Record<PtiloMediaOrientation, { width: number; height: number }> = {
  portrait: { width: 1000, height: 1600 },
  landscape: { width: 1920, height: 1080 },
  square: { width: 1200, height: 1200 },
  panorama: { width: 3840, height: 960 },
};

test("classifyMediaOrientation classifies portrait, landscape, square, panorama and handles invalid dims", () => {
  expect(classifyMediaOrientation(1000, 1600).orientation).toBe("portrait");
  expect(classifyMediaOrientation(1920, 1080).orientation).toBe("landscape");
  expect(classifyMediaOrientation(1200, 1200).orientation).toBe("square");
  expect(classifyMediaOrientation(3840, 960).orientation).toBe("panorama");

  // Boundary checks
  expect(classifyMediaOrientation(85, 100).orientation).toBe("square");
  expect(classifyMediaOrientation(84, 100).orientation).toBe("portrait");
  expect(classifyMediaOrientation(115, 100).orientation).toBe("square");
  expect(classifyMediaOrientation(116, 100).orientation).toBe("landscape");
  expect(classifyMediaOrientation(220, 100).orientation).toBe("panorama");

  // Invalid dimensions fall back safely
  expect(classifyMediaOrientation(0, 1000)).toEqual({ orientation: "square", aspectRatio: 1 });
  expect(classifyMediaOrientation(Number.NaN, -5)).toEqual({
    orientation: "square",
    aspectRatio: 1,
  });
});

test("matrix: all 4 orientations × all 4 sidebar forms stay unclipped and non-overlapping", () => {
  const viewportWidth = 1440;
  const viewportHeight = 900;

  for (const orientation of PTILO_MEDIA_ORIENTATIONS) {
    const media = SAMPLE_MEDIA[orientation];
    for (const sidebarForm of PTILO_DETAIL_SIDEBAR_FORMS) {
      const result = computeResponsiveMediaLayout({
        viewportWidth,
        viewportHeight,
        mediaWidth: media.width,
        mediaHeight: media.height,
        sidebarForm,
        sidebarWidth: PTILO_DETAIL_DEFAULT_SIDEBAR_WIDTH,
        gap: 12,
      });

      expect(result.orientation).toBe(orientation);
      expect(result.sidebarForm).toBe(sidebarForm);
      expect(result.effectiveSidebarForm).toBe(sidebarForm);
      expect(result.narrowFallbackApplied).toBe(false);

      // Media frame strictly inside stageRect (zero clipping)
      expect(result.mediaRect.x).toBeGreaterThanOrEqual(result.stageRect.x - 0.01);
      expect(result.mediaRect.y).toBeGreaterThanOrEqual(result.stageRect.y - 0.01);
      expect(result.mediaRect.x + result.mediaRect.width).toBeLessThanOrEqual(
        result.stageRect.x + result.stageRect.width + 0.01,
      );
      expect(result.mediaRect.y + result.mediaRect.height).toBeLessThanOrEqual(
        result.stageRect.y + result.stageRect.height + 0.01,
      );

      // Positive finite scale and coverage
      expect(result.recommendedScale).toBeGreaterThan(0);
      expect(result.stageCoverage).toBeGreaterThan(0);
      expect(result.stageCoverage).toBeLessThanOrEqual(1);

      // Stage must not overlap sidebar for dockedLeft / dockedRight / fullFloating
      if (sidebarForm !== "floatingCenter") {
        expect(rectsOverlap(result.stageRect, result.sidebarRect)).toBe(false);
      }

      // Avoidance offset direction checks
      if (sidebarForm === "dockedLeft") {
        expect(result.avoidanceOffset.x).toBeGreaterThan(0);
      } else if (sidebarForm === "dockedRight" || sidebarForm === "fullFloating") {
        expect(result.avoidanceOffset.x).toBeLessThan(0);
      } else {
        expect(Math.abs(result.avoidanceOffset.x)).toBeLessThanOrEqual(0.01);
      }
    }
  }
});

test("narrow viewport triggers fallback to floatingCenter matching Dart 560dp rule", () => {
  expect(needsNarrowSidebarFallback(979, 420)).toBe(true);
  expect(needsNarrowSidebarFallback(980, 420)).toBe(false);
  expect(PTILO_DETAIL_MIN_BACKGROUND_WIDTH).toBe(560);

  const narrowed = computeResponsiveMediaLayout({
    viewportWidth: 900,
    viewportHeight: 720,
    mediaWidth: 1600,
    mediaHeight: 1200,
    sidebarForm: "dockedRight",
    sidebarWidth: 420,
    autoAdaptNarrowWidth: true,
  });
  expect(narrowed.narrowFallbackApplied).toBe(true);
  expect(narrowed.effectiveSidebarForm).toBe("floatingCenter");

  // Disabling autoAdapt keeps dockedRight
  const forcedDocked = computeResponsiveMediaLayout({
    viewportWidth: 900,
    viewportHeight: 720,
    mediaWidth: 1600,
    mediaHeight: 1200,
    sidebarForm: "dockedRight",
    sidebarWidth: 420,
    autoAdaptNarrowWidth: false,
  });
  expect(forcedDocked.narrowFallbackApplied).toBe(false);
  expect(forcedDocked.effectiveSidebarForm).toBe("dockedRight");
});

test("isPhone forces floatingCenter with zero outer horizontal inset", () => {
  const forms: readonly PtiloDetailSidebarForm[] = [
    "dockedLeft",
    "dockedRight",
    "fullFloating",
  ];
  for (const form of forms) {
    const result = computeResponsiveMediaLayout({
      viewportWidth: 390,
      viewportHeight: 844,
      mediaWidth: 1080,
      mediaHeight: 1920,
      sidebarForm: form,
      isPhone: true,
    });
    expect(result.effectiveSidebarForm).toBe("floatingCenter");
    expect(result.narrowFallbackApplied).toBe(true);
  }
});

test("allowUpscale=false caps recommendedScale at 1.0 for small images", () => {
  const result = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 320,
    mediaHeight: 240,
    sidebarForm: "floatingCenter",
    allowUpscale: false,
  });
  expect(result.recommendedScale).toBe(1);
  expect(result.mediaRect.width).toBe(320);
  expect(result.mediaRect.height).toBe(240);

  const upscaled = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 320,
    mediaHeight: 240,
    sidebarForm: "floatingCenter",
    allowUpscale: true,
    maxScale: 3,
  });
  expect(upscaled.recommendedScale).toBeGreaterThan(1);
  expect(upscaled.recommendedScale).toBeLessThanOrEqual(3);
});

test("panorama triggers horizontal pan hint on tall portrait viewport", () => {
  const result = computeResponsiveMediaLayout({
    viewportWidth: 900,
    viewportHeight: 1000,
    mediaWidth: 4000,
    mediaHeight: 800,
    sidebarForm: "floatingCenter",
  });
  expect(result.orientation).toBe("panorama");
  expect(result.requiresHorizontalPan).toBe(true);
  expect(result.fitMode).toBe("panorama-scroll-x");
});

test("clampSidebarWidth honors floating and docked bounds", () => {
  expect(clampSidebarWidth(100, 1440, "fullFloating")).toBe(320);
  expect(clampSidebarWidth(900, 1440, "fullFloating")).toBe(480);
  expect(clampSidebarWidth(100, 1440, "dockedLeft")).toBe(280);
  expect(clampSidebarWidth(1200, 1440, "dockedRight")).toBe(820);
});

test("safeInsets and chrome offsets shrink available stage rectangle cleanly", () => {
  const base = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1600,
    mediaHeight: 900,
    sidebarForm: "dockedRight",
  });
  const inset = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1600,
    mediaHeight: 900,
    sidebarForm: "dockedRight",
    safeInsets: { top: 44, bottom: 34, left: 16, right: 16 },
    chromeTopOffset: 48,
    chromeBottomOffset: 24,
  });
  expect(inset.stageRect.y).toBeGreaterThan(base.stageRect.y);
  expect(inset.stageRect.height).toBeLessThan(base.stageRect.height);
  expect(inset.safeMargins.top).toBeGreaterThan(base.safeMargins.top);
  expect(inset.safeMargins.bottom).toBeGreaterThan(base.safeMargins.bottom);
});

test("describeResponsiveMediaLayout and stage component hygiene checks", () => {
  const result = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1000,
    mediaHeight: 1600,
    sidebarForm: "dockedLeft",
  });
  const label = describeResponsiveMediaLayout(result);
  expect(label).toContain("纵图");
  expect(label).toContain("dockedLeft");

  expect(typeof PtiloResponsiveMediaStage).toBe("function");
  const src = PtiloResponsiveMediaStage.toString();
  expect(src).not.toContain("numberOfLines");
  expect(src).not.toContain("<svg");
});

test("autoYieldByOrientation gives landscape/panorama wider stage and portrait comfortable sidebar", () => {
  const portrait = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1000,
    mediaHeight: 1600,
    sidebarForm: "dockedRight",
    sidebarWidth: 440,
    autoYieldByOrientation: true,
  });
  const landscape = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1920,
    mediaHeight: 1080,
    sidebarForm: "dockedRight",
    sidebarWidth: 440,
    autoYieldByOrientation: true,
  });
  const panorama = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 3840,
    mediaHeight: 960,
    sidebarForm: "dockedRight",
    sidebarWidth: 440,
    autoYieldByOrientation: true,
  });

  expect(portrait.sidebarRect.width).toBeGreaterThan(landscape.sidebarRect.width);
  expect(landscape.sidebarRect.width).toBeGreaterThanOrEqual(panorama.sidebarRect.width);
  expect(landscape.stageRect.width).toBeGreaterThan(portrait.stageRect.width);
  expect(panorama.stageRect.width).toBeGreaterThanOrEqual(landscape.stageRect.width);
  expect(computeOrientationYieldSidebarWidth("panorama", 1440, 460, "dockedRight")).toBeLessThanOrEqual(350);
});

test("fullFloating supports floatingAnchor left vs right with zero overlap and opposite avoidance", () => {
  const leftFloat = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1600,
    mediaHeight: 1000,
    sidebarForm: "fullFloating",
    floatingAnchor: "left",
    sidebarWidth: 400,
  });
  const rightFloat = computeResponsiveMediaLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    mediaWidth: 1600,
    mediaHeight: 1000,
    sidebarForm: "fullFloating",
    floatingAnchor: "right",
    sidebarWidth: 400,
  });

  expect(rectsOverlap(leftFloat.stageRect, leftFloat.sidebarRect)).toBe(false);
  expect(rectsOverlap(rightFloat.stageRect, rightFloat.sidebarRect)).toBe(false);
  expect(leftFloat.avoidanceOffset.x).toBeGreaterThan(0);
  expect(rightFloat.avoidanceOffset.x).toBeLessThan(0);
  expect(leftFloat.sidebarRect.x).toBeLessThan(leftFloat.stageRect.x);
  expect(rightFloat.sidebarRect.x).toBeGreaterThan(rightFloat.stageRect.x);
});
