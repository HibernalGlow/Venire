/**
 * Atomic 1:1 port of `PtiloSearchSourceScopeStrip` & `PtiloSearchWarningsBanner`
 * (`ptilo_search_scope_controls.dart`).
 */

import { Text, View } from "nsh";
import { PtiloSearchGlyph } from "./PtiloSearchGlyph";
import { PTILO_SEARCH_MOTION } from "./PtiloSearchMotion";

export type PtiloMediaLensId = "all" | "illust" | "manga" | "ugoira" | "novel";

export const PTILO_MEDIA_LENSES: readonly {
  readonly id: PtiloMediaLensId;
  readonly label: string;
}[] = [
  { id: "all", label: "全部" },
  { id: "illust", label: "插画" },
  { id: "manga", label: "漫画" },
  { id: "ugoira", label: "动图" },
  { id: "novel", label: "小说" },
];

export function PtiloSearchSourceScopeStrip(props: {
  sourceLabel: () => string;
  isExternalActive?: () => boolean;
  showMd5Dedupe?: () => boolean;
  md5DedupeSelected?: () => boolean;
  onToggleMd5Dedupe?: () => void;
  selectedMedia: () => PtiloMediaLensId;
  onSelectMedia: (id: PtiloMediaLensId) => void;
  onPressScopeButton?: () => void;
  onPressSourceDropdown?: () => void;
  isDark: () => boolean;
  testID?: string;
}) {
  const secondaryContainer = () => (props.isDark() ? "#252932" : "#E7EBF2");
  const onSecondaryContainer = () => (props.isDark() ? "#E3E6EC" : "#181A1F");
  const primary = () => (props.isDark() ? "#A8C7FA" : "#1A73E8");
  const onPrimary = () => (props.isDark() ? "#062E6F" : "#FFFFFF");
  const pillIdleBg = () => (props.isDark() ? "#1C1F26" : "#F1F3F6");
  const pillIdleFg = () => (props.isDark() ? "#C4C9D4" : "#3E434E");
  const borderIdle = () => (props.isDark() ? "#2E333D" : "#D6DAE3");

  const scopeActive = () =>
    Boolean(props.isExternalActive?.()) || props.selectedMedia() !== "all";

  return (
    <View
      testID={props.testID ?? "ptilo-search-source-scope-strip"}
      style={{
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        columnGap: 6,
        rowGap: 6,
      }}
    >
      {/* Tune / Scope Sheet button */}
      <View
        role="button"
        testID="ptilo-source-scope-expand-btn"
        onPress={() => props.onPressScopeButton?.()}
        style={{
          height: 34,
          paddingHorizontal: 11,
          borderRadius: 999,
          backgroundColor: scopeActive()
            ? props.isDark()
              ? "#1E3A5F"
              : "#D3E3FD"
            : secondaryContainer(),
          flexDirection: "row",
          alignItems: "center",
          columnGap: 5,
          cursor: "pointer",
        }}
      >
        <PtiloSearchGlyph
          name="tune"
          size={15}
          color={() =>
            scopeActive()
              ? props.isDark()
                ? "#D3E3FD"
                : "#041E49"
              : onSecondaryContainer()
          }
        />
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            lineHeight: 16,
            color: scopeActive()
              ? props.isDark()
                ? "#D3E3FD"
                : "#041E49"
              : onSecondaryContainer(),
          }}
        >
          图源
        </Text>
      </View>

      {/* Source dropdown pill */}
      <View
        role="button"
        testID="ptilo-source-selector-dropdown"
        onPress={() => props.onPressSourceDropdown?.()}
        style={{
          height: 34,
          paddingHorizontal: 12,
          borderRadius: 999,
          backgroundColor: secondaryContainer(),
          flexDirection: "row",
          alignItems: "center",
          columnGap: 3,
          cursor: "pointer",
        }}
      >
        <Text
          style={{
            fontSize: 12.5,
            fontWeight: "600",
            lineHeight: 16,
            color: onSecondaryContainer(),
          }}
        >
          {props.sourceLabel()}
        </Text>
        <PtiloSearchGlyph
          name="chevronDown"
          size={15}
          color={onSecondaryContainer}
        />
      </View>

      {/* Optional MD5 dedupe pill (shown when all_prisma is active) */}
      {props.showMd5Dedupe?.() ? (
        <View
          role="button"
          testID="ptilo-search-md5-dedupe-chip"
          onPress={() => props.onToggleMd5Dedupe?.()}
          style={{
            height: 32,
            paddingHorizontal: 10,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: props.md5DedupeSelected?.()
              ? primary()
              : borderIdle(),
            backgroundColor: props.md5DedupeSelected?.()
              ? primary()
              : pillIdleBg(),
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: "600",
              lineHeight: 15,
              color: props.md5DedupeSelected?.() ? onPrimary() : pillIdleFg(),
            }}
          >
            MD5去重
          </Text>
        </View>
      ) : null}

      {/* Media lens pills */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          columnGap: 5,
          marginLeft: 2,
        }}
      >
        {PTILO_MEDIA_LENSES.map((lens) => {
          const isSelected = () => props.selectedMedia() === lens.id;
          return (
            <View
              role="button"
              testID={`ptilo-search-media-${lens.id}`}
              onPress={() => props.onSelectMedia(lens.id)}
              style={{
                height: 32,
                paddingHorizontal: 10,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: isSelected() ? primary() : borderIdle(),
                backgroundColor: isSelected() ? primary() : pillIdleBg(),
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                transitionProperty: "background-color, border-color",
                transitionTimingFunction: PTILO_SEARCH_MOTION.fastSpatial.curve,
              }}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: isSelected() ? "700" : "500",
                  lineHeight: 15,
                  color: isSelected() ? onPrimary() : pillIdleFg(),
                }}
              >
                {lens.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function PtiloSearchWarningsBanner(props: {
  warnings: readonly string[];
  isDark: () => boolean;
  testID?: string;
}) {
  if (props.warnings.length === 0) return null;
  const bg = () => (props.isDark() ? "rgba(37, 41, 50, 0.78)" : "rgba(231, 235, 242, 0.85)");
  const fg = () => (props.isDark() ? "#D4DAE6" : "#2D3340");

  return (
    <View
      testID={props.testID ?? "ptilo-search-warnings-banner"}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderCurve: "continuous",
        backgroundColor: bg(),
        flexDirection: "column",
        rowGap: 2,
      }}
    >
      {props.warnings.slice(0, 3).map((msg) => (
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: "400",
            lineHeight: 15.5,
            color: fg(),
            numberOfLines: 2,
            textOverflow: "ellipsis",
          }}
        >
          {msg}
        </Text>
      ))}
    </View>
  );
}
