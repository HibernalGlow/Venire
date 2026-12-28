// Rewritten from vendor/ptilo/flutter/lib/core/ptilo_async_image.dart
import { Image, type JSX, Text, View } from "nsh";
import { Icon } from "nsh-m3";
import { BROKEN_IMAGE, PERSON } from "nsh-m3/icons/rounded";
import { useVenireExpressiveTheme } from "../components/expressive/expressive_theme";

export interface PtiloAsyncImageProps {
  readonly uri?: () => string | null | undefined;
  readonly thumbnailUri?: () => string | null | undefined;
  readonly width?: () => number | undefined;
  readonly height?: () => number | undefined;
  readonly borderRadius?: number;
  readonly fit?: "cover" | "contain" | "fill";
  readonly alt?: string;
  readonly loading?: () => boolean;
  readonly failed?: () => boolean;
  readonly fadeDurationMs?: number;
  readonly onLoad?: () => void;
  readonly onError?: () => void;
  readonly testID?: string;
}

export function Tree__PtiloAsyncImageState__buildFallback(props: {
  readonly width?: number;
  readonly height?: number;
  readonly borderRadius?: number;
  readonly label?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;

  return (
    <View
      accessibilityLabel={props.label ?? "图片加载失败"}
      class="items-center justify-center overflow-hidden"
      style={{
        width: props.width,
        height: props.height,
        borderRadius: props.borderRadius ?? 8,
        backgroundColor: colors().surfaceContainerHigh,
      }}
    >
      <Icon source={BROKEN_IMAGE} size={20} color={colors().onSurfaceVariant} />
      {props.label ? (
        <Text
          class="text-[11px] mt-[4px] truncate"
          style={{ color: colors().onSurfaceVariant }}
        >
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

export function Tree__PtiloAsyncImageState__buildThumbnailUnderlay(props: {
  readonly thumbnailUri: () => string | null | undefined;
  readonly width?: number;
  readonly height?: number;
  readonly borderRadius?: number;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const thumb = () => props.thumbnailUri();

  return (
    <View
      class="overflow-hidden"
      style={{
        width: props.width,
        height: props.height,
        borderRadius: props.borderRadius ?? 8,
        backgroundColor: colors().surfaceContainer,
      }}
    >
      {thumb() ? (
        <Image
          source={thumb()!}
          style={{ width: props.width, height: props.height, opacity: 0.85 }}
          resizeMode="cover"
        />
      ) : null}
    </View>
  );
}

export function Tree__PtiloAsyncImageState_build_imageForWidth(props: PtiloAsyncImageProps) {
  const src = () => (props.uri ? props.uri() : null);
  const w = () => (props.width ? props.width() : undefined);
  const h = () => (props.height ? props.height() : undefined);

  if (!src()) {
    return (
      <Tree__PtiloAsyncImageState__buildFallback
        width={w()}
        height={h()}
        borderRadius={props.borderRadius}
        label={props.alt}
      />
    );
  }

  return (
    <Image
      testID={props.testID}
      source={src()!}
      accessibilityLabel={props.alt}
      resizeMode={props.fit ?? "cover"}
      style={{
        width: w(),
        height: h(),
        borderRadius: props.borderRadius ?? 8,
      }}
      onLoad={props.onLoad}
      onError={props.onError}
    />
  );
}

export function Tree__PtiloAsyncImageState_build(props: PtiloAsyncImageProps) {
  const isFailed = () => (props.failed ? props.failed() : false);
  const w = () => (props.width ? props.width() : undefined);
  const h = () => (props.height ? props.height() : undefined);

  if (isFailed()) {
    return (
      <Tree__PtiloAsyncImageState__buildFallback
        width={w()}
        height={h()}
        borderRadius={props.borderRadius}
        label={props.alt}
      />
    );
  }

  return (
    <View
      testID={props.testID}
      class="relative overflow-hidden"
      style={{
        width: w(),
        height: h(),
        borderRadius: props.borderRadius ?? 8,
      }}
    >
      {props.thumbnailUri?.() ? (
        <Tree__PtiloAsyncImageState__buildThumbnailUnderlay
          thumbnailUri={props.thumbnailUri}
          width={w()}
          height={h()}
          borderRadius={props.borderRadius}
        />
      ) : null}
      <Tree__PtiloAsyncImageState_build_imageForWidth {...props} />
    </View>
  );
}

export function Tree__PtiloFadeInImageState_build(props: {
  readonly uri: () => string;
  readonly width?: number;
  readonly height?: number;
  readonly revealed?: () => boolean;
  readonly alt?: string;
}) {
  const visible = () => (props.revealed ? props.revealed() : true);
  return (
    <Image
      source={props.uri()}
      accessibilityLabel={props.alt}
      resizeMode="cover"
      style={{
        width: props.width,
        height: props.height,
        opacity: visible() ? 1 : 0,
      }}
    />
  );
}

export function Tree__PtiloUnderlayRevealState_build(props: {
  readonly underlay?: JSX.Element;
  readonly foreground?: JSX.Element;
  readonly revealed?: () => boolean;
}) {
  const showFg = () => (props.revealed ? props.revealed() : true);
  return (
    <View class="relative overflow-hidden">
      {props.underlay ?? null}
      {showFg() ? props.foreground ?? null : null}
    </View>
  );
}

export function Tree_PtiloAvatarImage_build(props: {
  readonly uri?: () => string | null | undefined;
  readonly size?: number;
  readonly alt?: string;
}) {
  const theme = useVenireExpressiveTheme();
  const colors = () => theme().colors;
  const dim = props.size ?? 36;
  const src = () => (props.uri ? props.uri() : null);

  return (
    <View
      accessibilityLabel={props.alt ?? "头像"}
      class="rounded-full items-center justify-center overflow-hidden shrink-0"
      style={{
        width: dim,
        height: dim,
        backgroundColor: colors().primaryContainer,
      }}
    >
      {src() ? (
        <Image
          source={src()!}
          style={{ width: dim, height: dim, borderRadius: dim / 2 }}
          resizeMode="cover"
        />
      ) : (
        <Icon source={PERSON} size={Math.round(dim * 0.56)} color={colors().onPrimaryContainer} />
      )}
    </View>
  );
}
