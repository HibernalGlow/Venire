// vendor/ptilo/flutter/lib/features/reader/ptilo_reader_handoff.dart
// Rewritten from AST stub into a real typed NSH component ([V28-GEN-REWRITE-READER-APP-R44]).

import { context, Text, View } from "nsh";
import { Button, Card, Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../../../venire-ui/src/components/expressive/expressive_theme";

export interface PtiloReaderHandoffHandlers {
  readonly openIllustInRossi?: (req: PtiloIllustHandoffRequest) => void;
  readonly openNovelInFushi?: (req: PtiloNovelHandoffRequest) => void;
}

export interface PtiloIllustHandoffRequest {
  readonly workId: string;
  readonly title: string;
  readonly pageUrls?: readonly string[];
  readonly initialPage?: number;
  readonly sourceSite?: string;
}

export interface PtiloNovelHandoffRequest {
  readonly novelId: string;
  readonly title: string;
  readonly author?: string;
  readonly chapterCount?: number;
  readonly sourceSite?: string;
}

export interface PtiloRossiHandoffScopeProps {
  handlers?: PtiloReaderHandoffHandlers;
  children?: unknown;
}

export interface PtiloHandoffHostProps {
  request?: PtiloIllustHandoffRequest | PtiloNovelHandoffRequest;
  title?: string;
  subtitle?: string;
  hostLabel?: string;
  onBack?: () => void;
  onOpenHost?: () => void;
  children?: unknown;
}

export const PtiloRossiHandoffContext = context<PtiloReaderHandoffHandlers>({});

export function usePtiloRossiHandoff(): PtiloReaderHandoffHandlers {
  return PtiloRossiHandoffContext();
}

/**
 * Provides or resolves the Rossi/Fushi reader handoff scope (`PtiloRossiHandoffScope.maybeOf`).
 */
export function Tree_PtiloRossiHandoffScope_maybeOf(
  props: PtiloRossiHandoffScopeProps = {},
) {
  const existing = PtiloRossiHandoffContext();
  const value = props.handlers ?? existing;
  return (
    <PtiloRossiHandoffContext.Provider value={value}>
      <View class="w-full h-full">{props.children as any}</View>
    </PtiloRossiHandoffContext.Provider>
  );
}

/**
 * Hands off an illustration/manga work to the Rossi image reader host (`handoffIllustToRossi`).
 */
export function Tree_handoffIllustToRossi(props: PtiloHandoffHostProps = {}) {
  const theme = useVenireExpressiveTheme();
  const req = props.request as PtiloIllustHandoffRequest | undefined;
  const title = props.title ?? req?.title ?? "未命名插画作品";
  const pageCount = req?.pageUrls?.length ?? 0;

  return (
    <View
      testID="ptilo-handoff-illust-rossi"
      accessibilityLabel={`交接插画至 Rossi 阅读器 ${title}`}
      class="w-full h-full items-center justify-center p-[20px]"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {props.children ? (
        (props.children as any)
      ) : (
        <Card
          variant="outlined"
          radius={20}
          containerColor="surfaceContainerLow"
          style={{ width: "100%", maxWidth: 440 }}
        >
          <View class="p-[18px] gap-[10px]">
            <View class="flex-row items-center justify-between gap-[8px]">
              <Text
                class="text-[15px] font-bold truncate"
                style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}
              >
                {title}
              </Text>
              <Chip variant="assist" label={props.hostLabel ?? "Rossi 阅读器"} />
            </View>
            <Text
              class="text-[12px]"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {props.subtitle ??
                (pageCount > 0 ? `共 ${pageCount} 页 · 等待交接宿主渲染` : "等待交接图像阅读器宿主渲染")}
            </Text>
            <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
              {props.onBack ? (
                <Button variant="text" size="small" label="返回" onPress={props.onBack} />
              ) : null}
              {props.onOpenHost ? (
                <Button variant="filled" size="small" label="在 Rossi 打开" onPress={props.onOpenHost} />
              ) : null}
            </View>
          </View>
        </Card>
      )}
    </View>
  );
}

/**
 * Hands off a novel work to the Fushi novel reader host (`handoffNovelToFushi`).
 */
export function Tree_handoffNovelToFushi(props: PtiloHandoffHostProps = {}) {
  const theme = useVenireExpressiveTheme();
  const req = props.request as PtiloNovelHandoffRequest | undefined;
  const title = props.title ?? req?.title ?? "未命名小说作品";
  const chapterCount = req?.chapterCount ?? 0;

  return (
    <View
      testID="ptilo-handoff-novel-fushi"
      accessibilityLabel={`交接小说至 Fushi 阅读器 ${title}`}
      class="w-full h-full items-center justify-center p-[20px]"
      style={{ backgroundColor: theme().colors.surface }}
    >
      {props.children ? (
        (props.children as any)
      ) : (
        <Card
          variant="outlined"
          radius={20}
          containerColor="surfaceContainerLow"
          style={{ width: "100%", maxWidth: 440 }}
        >
          <View class="p-[18px] gap-[10px]">
            <View class="flex-row items-center justify-between gap-[8px]">
              <Text
                class="text-[15px] font-bold truncate"
                style={{ color: theme().colors.onSurface, flex: 1, minWidth: 0 }}
              >
                {title}
              </Text>
              <Chip variant="assist" label={props.hostLabel ?? "Fushi 阅读器"} />
            </View>
            <Text
              class="text-[12px]"
              style={{ color: theme().colors.onSurfaceVariant }}
            >
              {props.subtitle ??
                (chapterCount > 0 ? `共 ${chapterCount} 章 · 等待交接宿主渲染` : "等待交接小说阅读器宿主渲染")}
            </Text>
            <View class="flex-row items-center justify-end gap-[8px] pt-[4px]">
              {props.onBack ? (
                <Button variant="text" size="small" label="返回" onPress={props.onBack} />
              ) : null}
              {props.onOpenHost ? (
                <Button variant="filled" size="small" label="在 Fushi 打开" onPress={props.onOpenHost} />
              ) : null}
            </View>
          </View>
        </Card>
      )}
    </View>
  );
}
