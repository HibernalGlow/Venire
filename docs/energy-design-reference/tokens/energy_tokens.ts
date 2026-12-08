/**
 * Venire Energy Design System — Shared Design Tokens (Single Source of Truth)
 * Grounded 100% in Google Design original assets & ffmpeg keyframe extractions:
 *   - Illustrating the Gemini App (gemini-ai-visual-design)
 *   - Designing Google for the AI Era (google-ai-era-visual-identity)
 */
export const venireEnergyTokens = {
  meta: {
    name: 'Venire Energy Design System',
    version: '1.0.0',
    coexistsWith: 'Material 3 Expressive (MD3E)',
  },
  grayscaleFramework: {
    dark: {
      surface: '#000000',
      surfaceLow: '#0D0E10',
      surfaceContainer: '#151619',
      surfaceContainerHigh: '#1E2024',
      surfaceContainerHighest: '#282B30',
      onSurface: '#F2F3F5',
      onSurfaceVariant: '#9A9EA6',
      outline: '#4B4F58',
      outlineVariant: '#26292E',
    },
    light: {
      surface: '#FFFFFF',
      surfaceLow: '#F7F8FA',
      surfaceContainer: '#F0F2F5',
      surfaceContainerHigh: '#E7E9EE',
      surfaceContainerHighest: '#DDE0E7',
      onSurface: '#131518',
      onSurfaceVariant: '#5B606B',
      outline: '#7D838F',
      outlineVariant: '#DFE2E8',
    },
  },
  hueShiftingPairs: {
    blue: {
      base: '#3186FF',
      highlight: '#A6B2FF',
      cyanShift: '#5CC8FF',
      borealisSky: '#1A2968',
      borealisRim: '#C7D2FF',
    },
    red: { base: '#FF443B', highlight: '#FF5E99' },
    yellow: { base: '#FFCA00', highlight: '#FFC4F0' },
    green: { base: '#00B853', highlight: '#6CD4FF' },
  },
  intersectionThirdColors: {
    redPair: { basePlane: '#FFDFF0', topPlane: '#FF293B', ignitionCore: '#FF86C4', ignitionEdge: '#FF438E' },
    bluePair: { basePlane: '#BFE6FF', topPlane: '#007BFF', ignitionCore: '#B5B0FF', ignitionEdge: '#7B8EFF' },
    yellowPair: { basePlane: '#FFE600', topPlane: '#FFA800', ignitionCore: '#FFD4F4', ignitionEdge: '#FF9CE0' },
    greenPair: { basePlane: '#B3F4BA', topPlane: '#00B24A', ignitionCore: '#8CF4FF', ignitionEdge: '#3AD4FF' },
  },
  lightModeUnderGlow: {
    aiModeBlue: '#BBD6FF',
    aiModePeriwinkle: '#D4C6FF',
    aiModeBlush: '#F7C5E8',
    geminiMint: '#C9F5C4',
    geminiSky: '#BCE3FF',
  },
  motion: {
    easing: {
      springSpatial: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
      emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
      emphasizedDecelerate: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
    },
    durationsMs: {
      stateMorph: 320,
      gestureActivate: 420,
      recedeSettle: 480,
      voiceRippleCycle: 1800,
      thinkingShapeStep: 950,
    },
  },
  shapes: {
    cornersPx: { xs: 4, sm: 8, md: 12, lg: 16, xl: 28, full: 9999 },
    thinkingSequence: ['oval', 'roundedPentagon', 'fourPointStar', 'eightPetalScallop', 'roundedTriangle'] as const,
  },
} as const;
