import { expect, test } from "nsh/test";
import {
  VENIRE_PALETTE_PRESETS,
  VenireExpressiveThemeProvider,
  buildVenireM3ThemeOptions,
  resolveVenireM3ThemeSafe,
  resolveVenireThemeColors,
  useVenireExpressiveTheme,
  type VenirePalettePreset,
} from "../expressive/expressive_theme";
import {
  VENIRE_ENERGY_SURFACES,
  VENIRE_EXPRESSIVE_SURFACES,
} from "../../tokens/venire_theme";
import {
  PtiloDetailCommentsPane,
  PtiloDetailSwipeContainer,
  appendCommentReplies,
  buildLocalCommentEntry,
  resolveKeyboardNavKey,
  resolveSwipeDeltaOutcome,
  toggleCommentExpanded,
  toggleCommentLike,
  type PtiloCommentFloorItem,
} from "./PtiloDetailCommentsAndSwipe";

const sampleComments: PtiloCommentFloorItem[] = [
  {
    id: "c1",
    userId: 101,
    userName: "画师A",
    content: "光影层次非常棒！",
    createdAtLabel: "2 小时前",
    likeCount: 5,
    liked: false,
    replyCount: 1,
    replies: [
      {
        id: "r1",
        userId: 202,
        userName: "读者B",
        content: "同感，配色很舒服。",
        createdAtLabel: "1 小时前",
        likeCount: 2,
        liked: false,
      },
    ],
  },
];

function resolveColorsFor(
  preset: VenirePalettePreset,
  appearance: "light" | "dark",
  amoledBlack = false,
) {
  const options = buildVenireM3ThemeOptions({ preset, amoledBlack });
  const theme = resolveVenireM3ThemeSafe(options);
  return {
    options,
    colors: resolveVenireThemeColors(theme, appearance),
  };
}

// ---------------------------------------------------------------------------
// Swipe gesture core & boundary tests
// ---------------------------------------------------------------------------

test("resolveSwipeDeltaOutcome handles prev, next, reset, and fast flick", () => {
  expect(
    resolveSwipeDeltaOutcome({ deltaX: 90, currentIndex: 2, itemCount: 5 }),
  ).toEqual({
    action: "prev",
    nextIndex: 1,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  expect(
    resolveSwipeDeltaOutcome({ deltaX: -100, currentIndex: 2, itemCount: 5 }),
  ).toEqual({
    action: "next",
    nextIndex: 3,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  expect(
    resolveSwipeDeltaOutcome({ deltaX: 24, velocityX: 0, currentIndex: 2, itemCount: 5 }),
  ).toEqual({
    action: "reset",
    nextIndex: 2,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  expect(
    resolveSwipeDeltaOutcome({ deltaX: -10, velocityX: -500, currentIndex: 1, itemCount: 4 }).action,
  ).toBe("next");
});

test("resolveSwipeDeltaOutcome respects exact distance and velocity thresholds", () => {
  // Default distance threshold = 72px
  expect(resolveSwipeDeltaOutcome({ deltaX: 72, currentIndex: 1, itemCount: 3 }).action).toBe("prev");
  expect(resolveSwipeDeltaOutcome({ deltaX: 71.9, currentIndex: 1, itemCount: 3 }).action).toBe("reset");
  expect(resolveSwipeDeltaOutcome({ deltaX: -72, currentIndex: 1, itemCount: 3 }).action).toBe("next");
  expect(resolveSwipeDeltaOutcome({ deltaX: -71.9, currentIndex: 1, itemCount: 3 }).action).toBe("reset");

  // Default velocity threshold = 420px/s
  expect(resolveSwipeDeltaOutcome({ deltaX: 0, velocityX: 420, currentIndex: 1, itemCount: 3 }).action).toBe("prev");
  expect(resolveSwipeDeltaOutcome({ deltaX: 0, velocityX: 419, currentIndex: 1, itemCount: 3 }).action).toBe("reset");
  expect(resolveSwipeDeltaOutcome({ deltaX: 0, velocityX: -420, currentIndex: 1, itemCount: 3 }).action).toBe("next");
  expect(resolveSwipeDeltaOutcome({ deltaX: 0, velocityX: -419, currentIndex: 1, itemCount: 3 }).action).toBe("reset");

  // Custom thresholds
  expect(
    resolveSwipeDeltaOutcome({ deltaX: 45, thresholdPx: 40, currentIndex: 2, itemCount: 4 }).action,
  ).toBe("prev");
  expect(
    resolveSwipeDeltaOutcome({ deltaX: -90, thresholdPx: 120, currentIndex: 1, itemCount: 4 }).action,
  ).toBe("reset");
  expect(
    resolveSwipeDeltaOutcome({
      deltaX: 0,
      velocityX: -260,
      velocityThreshold: 250,
      currentIndex: 0,
      itemCount: 3,
    }).action,
  ).toBe("next");
});

test("resolveSwipeDeltaOutcome handles opposing deltaX/velocityX with prev precedence", () => {
  // When both wantsPrev and wantsNext are true, implementation checks wantsPrev first
  const opposing = resolveSwipeDeltaOutcome({
    deltaX: -100,
    velocityX: 500,
    currentIndex: 2,
    itemCount: 5,
  });
  expect(opposing.action).toBe("prev");
  expect(opposing.nextIndex).toBe(1);

  const flickPrev = resolveSwipeDeltaOutcome({
    deltaX: 8,
    velocityX: 480,
    currentIndex: 1,
    itemCount: 4,
  });
  expect(flickPrev.action).toBe("prev");
  expect(flickPrev.nextIndex).toBe(0);
});

test("resolveSwipeDeltaOutcome applies boundary damping and hint messages", () => {
  const start = resolveSwipeDeltaOutcome({
    deltaX: 100,
    currentIndex: 0,
    itemCount: 3,
    boundaryResistance: 0.3,
  });
  expect(start.action).toBe("bounce-start");
  expect(start.hitBoundary).toBe(true);
  expect(start.dampedOffset).toBe(30);
  expect(start.boundaryMessage).toBe("已经是第一项");

  const end = resolveSwipeDeltaOutcome({
    deltaX: -100,
    currentIndex: 2,
    itemCount: 3,
    boundaryResistance: 0.3,
  });
  expect(end.action).toBe("bounce-end");
  expect(end.hitBoundary).toBe(true);
  expect(end.dampedOffset).toBe(-30);
  expect(end.boundaryMessage).toBe("已经是最后一项");
});

test("resolveSwipeDeltaOutcome guards empty, negative, single-item, and non-finite inputs", () => {
  // Empty and negative itemCount
  expect(resolveSwipeDeltaOutcome({ deltaX: 50, currentIndex: 0, itemCount: 0 })).toEqual({
    action: "bounce-start",
    nextIndex: 0,
    dampedOffset: 16,
    hitBoundary: true,
    boundaryMessage: "已经是第一项",
  });
  expect(resolveSwipeDeltaOutcome({ deltaX: -50, currentIndex: 0, itemCount: -2 })).toEqual({
    action: "bounce-end",
    nextIndex: 0,
    dampedOffset: -16,
    hitBoundary: true,
    boundaryMessage: "已经是最后一项",
  });
  expect(resolveSwipeDeltaOutcome({ deltaX: 0, currentIndex: 0, itemCount: 0 })).toEqual({
    action: "reset",
    nextIndex: 0,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  // Single item
  expect(resolveSwipeDeltaOutcome({ deltaX: 10, currentIndex: 0, itemCount: 1 }).action).toBe("bounce-start");
  expect(resolveSwipeDeltaOutcome({ deltaX: -10, currentIndex: 0, itemCount: 1 }).action).toBe("bounce-end");
  expect(resolveSwipeDeltaOutcome({ deltaX: 0, currentIndex: 0, itemCount: 1 }).hitBoundary).toBe(false);

  // Out-of-bounds currentIndex clamping
  expect(resolveSwipeDeltaOutcome({ deltaX: 90, currentIndex: -5, itemCount: 4 }).action).toBe("bounce-start");
  expect(resolveSwipeDeltaOutcome({ deltaX: -90, currentIndex: 99, itemCount: 4 }).action).toBe("bounce-end");
  expect(resolveSwipeDeltaOutcome({ deltaX: -90, currentIndex: 99, itemCount: 4 }).nextIndex).toBe(3);

  // Fractional itemCount is floored (3.9 -> 3, max index = 2)
  expect(resolveSwipeDeltaOutcome({ deltaX: -90, currentIndex: 2, itemCount: 3.9 }).action).toBe("bounce-end");

  // Non-finite deltaX / velocityX are treated safely as 0
  expect(
    resolveSwipeDeltaOutcome({ deltaX: Number.NaN, velocityX: Number.POSITIVE_INFINITY, currentIndex: 1, itemCount: 4 }),
  ).toEqual({
    action: "reset",
    nextIndex: 1,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });
  expect(
    resolveSwipeDeltaOutcome({ deltaX: Number.NEGATIVE_INFINITY, currentIndex: 1, itemCount: 4 }).action,
  ).toBe("reset");

  // boundaryResistance clamps into [0.05, 1]
  expect(
    resolveSwipeDeltaOutcome({ deltaX: 100, currentIndex: 0, itemCount: 3, boundaryResistance: 0.001 }).dampedOffset,
  ).toBe(5);
  expect(
    resolveSwipeDeltaOutcome({ deltaX: 100, currentIndex: 0, itemCount: 3, boundaryResistance: 2.5 }).dampedOffset,
  ).toBe(100);
});

// ---------------------------------------------------------------------------
// Keyboard navigation core & boundary tests
// ---------------------------------------------------------------------------

test("resolveKeyboardNavKey coordinates ArrowLeft, ArrowRight, and Escape", () => {
  expect(resolveKeyboardNavKey("ArrowLeft", 1, 3)).toEqual({
    action: "prev",
    nextIndex: 0,
    boundaryMessage: null,
  });
  expect(resolveKeyboardNavKey("ArrowLeft", 0, 3)).toEqual({
    action: "boundary",
    nextIndex: 0,
    boundaryMessage: "已经是第一项",
  });
  expect(resolveKeyboardNavKey("ArrowRight", 1, 3)).toEqual({
    action: "next",
    nextIndex: 2,
    boundaryMessage: null,
  });
  expect(resolveKeyboardNavKey("ArrowRight", 2, 3)).toEqual({
    action: "boundary",
    nextIndex: 2,
    boundaryMessage: "已经是最后一项",
  });
  expect(resolveKeyboardNavKey("Escape", 1, 3)).toEqual({
    action: "back",
    nextIndex: 1,
    boundaryMessage: null,
  });
  expect(resolveKeyboardNavKey("KeyA", 1, 3).action).toBe("noop");
});

test("resolveKeyboardNavKey guards empty, single-item, clamped index, and unknown keys", () => {
  // Empty and negative itemCount
  expect(resolveKeyboardNavKey("ArrowLeft", 0, 0)).toEqual({
    action: "boundary",
    nextIndex: 0,
    boundaryMessage: "已经是第一项",
  });
  expect(resolveKeyboardNavKey("ArrowRight", 0, 0)).toEqual({
    action: "boundary",
    nextIndex: 0,
    boundaryMessage: "已经是最后一项",
  });
  expect(resolveKeyboardNavKey("ArrowRight", 2, -1)).toEqual({
    action: "boundary",
    nextIndex: 0,
    boundaryMessage: "已经是最后一项",
  });
  expect(resolveKeyboardNavKey("Escape", 0, 0)).toEqual({
    action: "back",
    nextIndex: 0,
    boundaryMessage: null,
  });

  // Single item
  expect(resolveKeyboardNavKey("ArrowLeft", 0, 1).action).toBe("boundary");
  expect(resolveKeyboardNavKey("ArrowRight", 0, 1).action).toBe("boundary");

  // Out-of-bounds currentIndex clamped before stepping
  expect(resolveKeyboardNavKey("ArrowLeft", -4, 3)).toEqual({
    action: "boundary",
    nextIndex: 0,
    boundaryMessage: "已经是第一项",
  });
  expect(resolveKeyboardNavKey("ArrowRight", 12, 3)).toEqual({
    action: "boundary",
    nextIndex: 2,
    boundaryMessage: "已经是最后一项",
  });

  // Fractional itemCount is floored (2.8 -> 2, max index = 1)
  expect(resolveKeyboardNavKey("ArrowRight", 1, 2.8)).toEqual({
    action: "boundary",
    nextIndex: 1,
    boundaryMessage: "已经是最后一项",
  });

  // Unknown or wrong-case keys return noop with clamped index
  for (const key of ["arrowleft", "ArrowUp", "ArrowDown", "Enter", " ", ""]) {
    expect(resolveKeyboardNavKey(key, 9, 3)).toEqual({
      action: "noop",
      nextIndex: 2,
      boundaryMessage: null,
    });
  }
});

// ---------------------------------------------------------------------------
// useVenireExpressiveTheme() Dark / Light / Energy / AMOLED theme assertions
// ---------------------------------------------------------------------------

test("useVenireExpressiveTheme() default context state provides dark expressive semantic tokens", () => {
  const accessor = useVenireExpressiveTheme();
  const state = accessor();

  expect(state.preset).toBe("ptiloSage");
  expect(state.appearance).toBe("dark");
  expect(state.isDark).toBe(true);
  expect(state.isEnergy).toBe(false);
  expect(state.amoledBlack).toBe(false);
  expect(state.seed).toBe(VENIRE_PALETTE_PRESETS.ptiloSage.seed);
  expect(state.colors.surface).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.canvas);
  expect(state.colors.onSurface).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.onSurface);
  expect(state.colors.onSurfaceVariant).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.onSurfaceVariant);
  expect(state.colors.outlineVariant).toBe(VENIRE_EXPRESSIVE_SURFACES.dark.borderHex);
  expect(typeof VenireExpressiveThemeProvider).toBe("function");
});

test("expressive theme resolves distinct semantic colors for dark, light, Energy, and AMOLED modes", () => {
  const sageDark = resolveColorsFor("ptiloSage", "dark", false);
  const sageLight = resolveColorsFor("ptiloSage", "light", false);
  const energyDark = resolveColorsFor("energy", "dark", false);
  const energyLight = resolveColorsFor("energy", "light", false);
  const amoledDark = resolveColorsFor("ptiloSage", "dark", true);
  const amoledLight = resolveColorsFor("ptiloSage", "light", true);

  // Dark vs Light differ across surface and ink tokens
  expect(sageDark.colors.surface).not.toBe(sageLight.colors.surface);
  expect(sageDark.colors.onSurface).not.toBe(sageLight.colors.onSurface);
  expect(sageDark.colors.onSurfaceVariant).not.toBe(sageLight.colors.onSurfaceVariant);

  // EnergyUI applies neutral grayscale overrides for both dark & light
  expect(energyDark.colors.surface).toBe(VENIRE_ENERGY_SURFACES.dark.canvas);
  expect(energyDark.colors.surfaceContainerLow).toBe(VENIRE_ENERGY_SURFACES.dark.surfaceLow);
  expect(energyDark.colors.surfaceContainer).toBe(VENIRE_ENERGY_SURFACES.dark.surfaceContainer);
  expect(energyDark.colors.surfaceContainerHigh).toBe(VENIRE_ENERGY_SURFACES.dark.surfaceHigh);
  expect(energyDark.colors.outlineVariant).toBe(VENIRE_ENERGY_SURFACES.dark.outlineHairline);
  expect(energyDark.colors.primary).toBe(VENIRE_ENERGY_SURFACES.dark.neutralInk);

  expect(energyLight.colors.surface).toBe(VENIRE_ENERGY_SURFACES.light.canvas);
  expect(energyLight.colors.surfaceContainerLow).toBe(VENIRE_ENERGY_SURFACES.light.surfaceLow);
  expect(energyLight.colors.surfaceContainer).toBe(VENIRE_ENERGY_SURFACES.light.surfaceContainer);
  expect(energyLight.colors.surfaceContainerHigh).toBe(VENIRE_ENERGY_SURFACES.light.surfaceHigh);
  expect(energyLight.colors.outlineVariant).toBe(VENIRE_ENERGY_SURFACES.light.outlineHairline);
  expect(energyLight.colors.primary).toBe(VENIRE_ENERGY_SURFACES.light.neutralInk);

  // AMOLED forces pure black dark surfaces without corrupting light mode
  expect(amoledDark.colors.surface).toBe("#000000");
  expect(amoledDark.colors.surfaceContainerLowest).toBe("#000000");
  expect(amoledDark.colors.surfaceContainerLow).toBe("#0A0C0E");
  expect(amoledLight.colors.surface).toBe(sageLight.colors.surface);
  expect(amoledLight.colors.surface).not.toBe("#000000");

  // All theme overrides preserve required semantic tokens consumed by swipe & comments UI
  for (const resolved of [sageDark, sageLight, energyDark, energyLight, amoledDark, amoledLight]) {
    expect(resolved.colors.surface.startsWith("#")).toBe(true);
    expect(resolved.colors.onSurface.startsWith("#")).toBe(true);
    expect(resolved.colors.onSurfaceVariant.startsWith("#")).toBe(true);
    expect(resolved.colors.outlineVariant.startsWith("#")).toBe(true);
    expect(resolved.colors.error.startsWith("#")).toBe(true);
  }
});

// ---------------------------------------------------------------------------
// Comment helpers & export contracts
// ---------------------------------------------------------------------------

test("comment helpers toggle likes, expand replies, append deduplicated replies, and create local comment", () => {
  const likedTop = toggleCommentLike(sampleComments, "c1");
  expect(likedTop[0].liked).toBe(true);
  expect(likedTop[0].likeCount).toBe(6);

  const likedReply = toggleCommentLike(likedTop, "r1");
  expect(likedReply[0].replies?.[0].liked).toBe(true);
  expect(likedReply[0].replies?.[0].likeCount).toBe(3);

  const expanded = toggleCommentExpanded([], "c1");
  expect(expanded).toEqual(["c1"]);
  expect(toggleCommentExpanded(expanded, "c1")).toEqual([]);

  const appended = appendCommentReplies(sampleComments, "c1", [
    {
      id: "r1",
      userId: 202,
      userName: "读者B",
      content: "重复项应被去重",
      likeCount: 0,
      liked: false,
    },
    {
      id: "r2",
      userId: 303,
      userName: "读者C",
      content: "赞同楼上！",
      likeCount: 1,
      liked: false,
    },
  ]);
  expect(appended[0].replies?.length).toBe(2);
  expect(appended[0].replyCount).toBe(2);

  const local = buildLocalCommentEntry("  新评论内容  ", 123456);
  expect(local.id).toBe("local_123456");
  expect(local.content).toBe("新评论内容");
  expect(local.createdAtLabel).toBe("刚刚");
});

test("components are exported as functions without numberOfLines or inline svg", () => {
  for (const fn of [PtiloDetailCommentsPane, PtiloDetailSwipeContainer]) {
    expect(typeof fn).toBe("function");
    const src = fn.toString();
    expect(src).not.toContain("numberOfLines");
    expect(src).not.toContain("<svg");
  }
});
