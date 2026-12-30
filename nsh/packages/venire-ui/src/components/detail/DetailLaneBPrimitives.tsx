import { Canvas, Text, View } from "nsh";
import type { JSX } from "nsh/jsx-runtime";
import {
  type VenireDetailScheme,
  detailAlphaBlend,
  resolveDetailBentoStyle,
} from "./detail_tokens";

export type LaneBGlyphName =
  | "openExternal"
  | "settings"
  | "folder"
  | "close"
  | "globe"
  | "book"
  | "openBook"
  | "download"
  | "chevronForward"
  | "account"
  | "refresh"
  | "arrowUp"
  | "arrowDown"
  | "star"
  | "spinner";

export function LaneBGlyph(props: {
  readonly name: () => LaneBGlyphName;
  readonly size?: number;
  readonly color: () => string;
  readonly filled?: () => boolean;
  /** Semantic override for the filled book spine crease (defaults to subtle dark overlay). */
  readonly spineColor?: () => string;
}) {
  const size = props.size ?? 18;
  return (
    <Canvas
      style={{ width: size, height: size, flexShrink: 0 }}
      draw={(cx, sz) => {
        const u = Math.min(sz.width, sz.height) / 24;
        const color = props.color();
        const filled = Boolean(props.filled?.());
        cx.strokeStyle = color;
        cx.fillStyle = color;
        cx.lineWidth = Math.max(1.5, 2 * u);
        cx.lineCap = "round";
        cx.lineJoin = "round";
        switch (props.name()) {
          case "openExternal":
            cx.beginPath();
            cx.moveTo(14 * u, 4 * u);
            cx.lineTo(20 * u, 4 * u);
            cx.lineTo(20 * u, 10 * u);
            cx.moveTo(20 * u, 4 * u);
            cx.lineTo(10.5 * u, 13.5 * u);
            cx.moveTo(11 * u, 6 * u);
            cx.lineTo(6 * u, 6 * u);
            cx.quadraticCurveTo(4 * u, 6 * u, 4 * u, 8 * u);
            cx.lineTo(4 * u, 18 * u);
            cx.quadraticCurveTo(4 * u, 20 * u, 6 * u, 20 * u);
            cx.lineTo(16 * u, 20 * u);
            cx.quadraticCurveTo(18 * u, 20 * u, 18 * u, 18 * u);
            cx.lineTo(18 * u, 13 * u);
            cx.stroke();
            break;
          case "settings":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 3.2 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 7.2 * u, 0, Math.PI * 2);
            cx.stroke();
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI) / 3;
              cx.beginPath();
              cx.moveTo(12 * u + Math.cos(a) * 7.2 * u, 12 * u + Math.sin(a) * 7.2 * u);
              cx.lineTo(12 * u + Math.cos(a) * 9.5 * u, 12 * u + Math.sin(a) * 9.5 * u);
              cx.stroke();
            }
            break;
          case "folder":
            cx.beginPath();
            cx.moveTo(3.5 * u, 7.5 * u);
            cx.quadraticCurveTo(3.5 * u, 5.5 * u, 5.5 * u, 5.5 * u);
            cx.lineTo(9.5 * u, 5.5 * u);
            cx.lineTo(11.5 * u, 8 * u);
            cx.lineTo(18.5 * u, 8 * u);
            cx.quadraticCurveTo(20.5 * u, 8 * u, 20.5 * u, 10 * u);
            cx.lineTo(20.5 * u, 17.5 * u);
            cx.quadraticCurveTo(20.5 * u, 19.5 * u, 18.5 * u, 19.5 * u);
            cx.lineTo(5.5 * u, 19.5 * u);
            cx.quadraticCurveTo(3.5 * u, 19.5 * u, 3.5 * u, 17.5 * u);
            cx.closePath();
            cx.stroke();
            break;
          case "close":
            cx.beginPath();
            cx.moveTo(6 * u, 6 * u);
            cx.lineTo(18 * u, 18 * u);
            cx.moveTo(18 * u, 6 * u);
            cx.lineTo(6 * u, 18 * u);
            cx.stroke();
            break;
          case "globe":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8.5 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.ellipse(12 * u, 12 * u, 3.8 * u, 8.5 * u, 0, 0, Math.PI * 2);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(3.8 * u, 12 * u);
            cx.lineTo(20.2 * u, 12 * u);
            cx.stroke();
            break;
          case "book":
            cx.beginPath();
            cx.roundRect(5 * u, 3.5 * u, 14 * u, 17 * u, 2.5 * u);
            if (filled) {
              cx.fill();
              cx.save();
              if (props.spineColor) {
                cx.strokeStyle = props.spineColor();
              } else {
                cx.globalCompositeOperation = "destination-out";
                cx.globalAlpha = 0.22;
              }
              cx.beginPath();
              cx.moveTo(8.5 * u, 3.5 * u);
              cx.lineTo(8.5 * u, 20.5 * u);
              cx.stroke();
              cx.restore();
            } else {
              cx.stroke();
              cx.beginPath();
              cx.moveTo(8.5 * u, 3.5 * u);
              cx.lineTo(8.5 * u, 20.5 * u);
              cx.stroke();
            }
            break;
          case "openBook":
            cx.beginPath();
            cx.moveTo(12 * u, 6.5 * u);
            cx.quadraticCurveTo(8 * u, 4.5 * u, 3.5 * u, 6 * u);
            cx.lineTo(3.5 * u, 18 * u);
            cx.quadraticCurveTo(8 * u, 16.5 * u, 12 * u, 19 * u);
            cx.quadraticCurveTo(16 * u, 16.5 * u, 20.5 * u, 18 * u);
            cx.lineTo(20.5 * u, 6 * u);
            cx.quadraticCurveTo(16 * u, 4.5 * u, 12 * u, 6.5 * u);
            cx.closePath();
            if (filled) {
              cx.fill();
            } else {
              cx.stroke();
            }
            cx.beginPath();
            cx.moveTo(12 * u, 6.5 * u);
            cx.lineTo(12 * u, 19 * u);
            cx.stroke();
            break;
          case "download":
            cx.beginPath();
            cx.moveTo(12 * u, 4 * u);
            cx.lineTo(12 * u, 14.5 * u);
            cx.moveTo(7.5 * u, 10.5 * u);
            cx.lineTo(12 * u, 15 * u);
            cx.lineTo(16.5 * u, 10.5 * u);
            cx.moveTo(5 * u, 19 * u);
            cx.lineTo(19 * u, 19 * u);
            cx.stroke();
            break;
          case "chevronForward":
            cx.beginPath();
            cx.moveTo(9.5 * u, 6 * u);
            cx.lineTo(15.5 * u, 12 * u);
            cx.lineTo(9.5 * u, 18 * u);
            cx.stroke();
            break;
          case "account":
            cx.beginPath();
            cx.arc(12 * u, 8.5 * u, 3.5 * u, 0, Math.PI * 2);
            if (filled) cx.fill();
            else cx.stroke();
            cx.beginPath();
            cx.moveTo(5.5 * u, 19.2 * u);
            cx.quadraticCurveTo(5.5 * u, 14.2 * u, 12 * u, 14.2 * u);
            cx.quadraticCurveTo(18.5 * u, 14.2 * u, 18.5 * u, 19.2 * u);
            if (filled) cx.fill();
            else cx.stroke();
            break;
          case "refresh":
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 7.5 * u, -0.4, Math.PI * 1.45);
            cx.stroke();
            cx.beginPath();
            cx.moveTo(18.5 * u, 5.5 * u);
            cx.lineTo(19.2 * u, 10 * u);
            cx.lineTo(14.8 * u, 9.6 * u);
            cx.stroke();
            break;
          case "arrowUp":
            cx.beginPath();
            cx.moveTo(12 * u, 19 * u);
            cx.lineTo(12 * u, 5.5 * u);
            cx.moveTo(7 * u, 10.5 * u);
            cx.lineTo(12 * u, 5.5 * u);
            cx.lineTo(17 * u, 10.5 * u);
            cx.stroke();
            break;
          case "arrowDown":
            cx.beginPath();
            cx.moveTo(12 * u, 5 * u);
            cx.lineTo(12 * u, 18.5 * u);
            cx.moveTo(7 * u, 13.5 * u);
            cx.lineTo(12 * u, 18.5 * u);
            cx.lineTo(17 * u, 13.5 * u);
            cx.stroke();
            break;
          case "star":
            cx.beginPath();
            for (let i = 0; i < 10; i++) {
              const r = i % 2 === 0 ? 9 * u : 4.1 * u;
              const a = -Math.PI / 2 + (i * Math.PI) / 5;
              const x = 12 * u + Math.cos(a) * r;
              const y = 12 * u + Math.sin(a) * r;
              if (i === 0) cx.moveTo(x, y);
              else cx.lineTo(x, y);
            }
            cx.closePath();
            if (filled) cx.fill();
            else cx.stroke();
            break;
          case "spinner":
            cx.beginPath();
            cx.globalAlpha = 0.25;
            cx.arc(12 * u, 12 * u, 8 * u, 0, Math.PI * 2);
            cx.stroke();
            cx.globalAlpha = 1;
            cx.beginPath();
            cx.arc(12 * u, 12 * u, 8 * u, -Math.PI / 2, Math.PI * 0.4);
            cx.stroke();
            break;
        }
      }}
    />
  );
}

/** Exact port of `DetailMiniPill` (`bento_surfaces.dart:293-368`). */
export function LaneBMiniPill(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly label: () => string;
  readonly highlighted?: () => boolean;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label()}
      accessibilityState={props.highlighted ? { selected: Boolean(props.highlighted()) } : undefined}
      style={{
        paddingHorizontal: 9,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: props.highlighted?.()
          ? props.scheme().primaryContainer
          : props.scheme().surfaceContainerHigh,
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        minWidth: 0,
      }}
    >
      <Text
        style={{
          textOverflow: "ellipsis",
          flexShrink: 1,
          minWidth: 0,
          fontSize: 11,
          lineHeight: 14,
          fontWeight: props.highlighted?.() ? "700" : "600",
          color: props.highlighted?.()
            ? props.scheme().onPrimaryContainer
            : props.scheme().onSurfaceVariant,
        }}
      >
        {props.label()}
      </Text>
    </View>
  );
}

/** Exact port of `DetailBentoSectionHeader` (`bento_surfaces.dart:192-290`). */
export function LaneBSectionHeader(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly title: () => string;
  readonly countText?: () => string | null;
  readonly accentColor?: () => string;
  readonly trailing?: JSX.Element;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          minWidth: 0,
        }}
      >
        <View
          style={{
            width: 4,
            height: 14,
            borderRadius: 999,
            backgroundColor: props.accentColor?.() ?? props.scheme().primary,
            flexShrink: 0,
          }}
        />
        <View style={{ width: 7 }} />
        <Text
          style={{
            textOverflow: "ellipsis",
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "800",
            color: props.scheme().onSurface,
            flexShrink: 1,
            minWidth: 0,
          }}
        >
          {props.title()}
        </Text>
        {props.countText?.() != null ? (
          <>
            <View style={{ width: 6 }} />
            <View
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: props.scheme().surfaceContainerHigh,
                flexShrink: 0,
              }}
            >
              <Text
                style={{
                  textOverflow: "ellipsis",
                  fontSize: 11,
                  lineHeight: 16,
                  fontWeight: "700",
                  color: props.scheme().onSurfaceVariant,
                }}
              >
                {props.countText?.() ?? ""}
              </Text>
            </View>
          </>
        ) : null}
      </View>
      {props.trailing != null ? (
        <>
          <View style={{ width: 6 }} />
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 5, flexShrink: 0 }}>
            {props.trailing}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Exact port of `VenireShapedBox` fallback (`venire_shaped_widgets.dart:10-58`). */
export function LaneBShapedBox(props: {
  readonly width: number;
  readonly height: number;
  readonly color: () => string;
  readonly fallbackRadius?: number;
  readonly testID?: string;
  readonly children?: JSX.Element;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        width: props.width,
        height: props.height,
        borderRadius: props.fallbackRadius ?? 12,
        backgroundColor: props.color(),
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {props.children}
    </View>
  );
}

/** Exact port of `DetailBentoSurface` standard variant (`bento_surfaces.dart:100-188`). */
export function LaneBBentoSurface(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly padding?: number;
  readonly radius?: number;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
  readonly children?: JSX.Element;
}) {
  const pad = props.padding ?? 14;
  const rad = props.radius ?? 20;
  const bentoStyle = () => resolveDetailBentoStyle("standard", props.scheme(), rad);
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        padding: pad,
        borderRadius: rad,
        borderWidth: 1,
        borderColor: bentoStyle().borderColor,
        backgroundColor: bentoStyle().bg,
        flexDirection: "column",
        alignItems: "stretch",
        minWidth: 0,
      }}
    >
      {props.children}
    </View>
  );
}

/** Accessible empty/error/missing-cover notice card aligned with Detail Bento tokens. */
export function LaneBStatusNotice(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly tone: () => "neutral" | "error";
  readonly glyph?: () => LaneBGlyphName;
  readonly title: () => string;
  readonly message?: () => string | null;
  readonly actionLabel?: () => string | null;
  readonly onAction?: () => void;
  readonly dismissLabel?: () => string | null;
  readonly onDismiss?: () => void;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}) {
  const isError = () => props.tone() === "error";
  const fg = () =>
    isError() ? props.scheme().error : props.scheme().onSurfaceVariant;
  const bg = () =>
    isError()
      ? detailAlphaBlend(
          props.scheme().error,
          props.scheme().isDark ? 0.24 : 0.14,
          props.scheme().surfaceContainerHigh,
        )
      : props.scheme().surfaceContainerLow;
  const borderColor = () =>
    isError() ? props.scheme().error : props.scheme().outlineVariant;

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.title()}
      style={{
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: borderColor(),
        backgroundColor: bg(),
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 6,
      }}
    >
      <View
        style={{
          width: "100%",
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        }}
      >
        <LaneBGlyph
          name={() => props.glyph?.() ?? (isError() ? "refresh" : "openBook")}
          size={16}
          color={fg}
        />
        <Text
          style={{
            flex: 1,
            fontSize: 12,
            lineHeight: 16,
            fontWeight: "700",
            textOverflow: "ellipsis",
            flexShrink: 1,
            minWidth: 0,
            color: isError()
              ? props.scheme().isDark
                ? props.scheme().error
                : props.scheme().onSurface
              : props.scheme().onSurface,
          }}
        >
          {props.title()}
        </Text>
        {props.onDismiss != null ? (
          <View
            accessibilityLabel={formatLaneBDismissA11yLabel(
              props.dismissLabel?.() ?? "关闭",
              props.title(),
            )}
            accessibilityState={{ disabled: false }}
            onClick={props.onDismiss}
            style={{
              width: 24,
              height: 24,
              borderRadius: 999,
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              cursor: "pointer",
            }}
          >
            <LaneBGlyph
              name={() => "close"}
              size={14}
              color={() =>
                isError()
                  ? props.scheme().isDark
                    ? props.scheme().error
                    : props.scheme().onSurface
                  : props.scheme().onSurfaceVariant
              }
            />
          </View>
        ) : null}
      </View>
      {props.message?.() != null && (props.message?.() ?? "").length > 0 ? (
        <Text
          style={{
            width: "100%",
            flexShrink: 1,
            fontSize: 11,
            lineHeight: 16,
            color: isError()
              ? props.scheme().isDark
                ? props.scheme().error
                : props.scheme().onSurface
              : props.scheme().onSurfaceVariant,
          }}
        >
          {props.message?.() ?? ""}
        </Text>
      ) : null}
      {props.onAction != null &&
      props.actionLabel?.() != null &&
      (props.actionLabel?.() ?? "").length > 0 ? (
        <View
          accessibilityLabel={formatLaneBRetryA11yLabel(props.actionLabel?.() ?? "重试", props.title())}
          accessibilityState={{ disabled: false }}
          onClick={props.onAction}
          style={{
            marginTop: 2,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            borderWidth: isError() ? 1 : 0,
            borderColor: isError() ? props.scheme().error : "transparent",
            backgroundColor: isError()
              ? props.scheme().surfaceContainerLowest
              : props.scheme().primaryContainer,
            flexShrink: 1,
            maxWidth: "100%",
            cursor: "pointer",
          }}
        >
          <Text
            style={{
              fontSize: 11,
              lineHeight: 14,
              fontWeight: "700",
              textOverflow: "ellipsis",
              flexShrink: 1,
              color: isError()
                ? props.scheme().error
                : props.scheme().onPrimaryContainer,
            }}
          >
            {props.actionLabel?.() ?? "重试"}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Build a descriptive screen-reader label for retry/action buttons in status notices and error placeholders. */
export function formatLaneBRetryA11yLabel(
  actionLabel: string,
  contextTitle?: string | null,
): string {
  const cleanAction = actionLabel.trim() || "重试";
  const cleanTitle = (contextTitle ?? "").trim();
  if (!cleanTitle) return cleanAction;
  return `${cleanAction}：${cleanTitle}`;
}

/** Build a descriptive screen-reader label for dismiss buttons on error/status banners. */
export function formatLaneBDismissA11yLabel(
  dismissLabel = "关闭",
  contextTitle?: string | null,
): string {
  const cleanAction = dismissLabel.trim() || "关闭";
  const cleanTitle = (contextTitle ?? "").trim();
  if (!cleanTitle) return cleanAction;
  return `${cleanAction}：${cleanTitle}`;
}

/** Placeholder card for a failed multi-page artwork item with narrow-screen truncation and retry a11y. */
export function LaneBFailedPagePlaceholder(props: {
  readonly scheme: () => VenireDetailScheme;
  readonly pageIndex: () => number;
  readonly totalPages: () => number;
  readonly message?: () => string | null;
  readonly onRetry?: () => void;
  readonly onDismiss?: () => void;
  readonly testID?: string;
}) {
  const safeTotal = () => Math.max(1, Math.floor(props.totalPages()));
  const safeIndex = () =>
    Math.min(Math.max(0, Math.floor(props.pageIndex())), safeTotal() - 1);
  const title = () =>
    safeTotal() > 1
      ? `第 ${safeIndex() + 1} / ${safeTotal()} 页加载失败`
      : "图片加载失败";
  return (
    <LaneBStatusNotice
      testID={props.testID ?? `detail-failed-page-${safeIndex() + 1}`}
      scheme={props.scheme}
      tone={() => "error"}
      glyph={() => "refresh"}
      title={title}
      message={() => props.message?.() ?? "请检查网络后重试"}
      actionLabel={() => (props.onRetry ? "重试" : null)}
      onAction={props.onRetry}
      onDismiss={props.onDismiss}
      accessibilityLabel={title()}
    />
  );
}

