// 原版 Dart 源码参考：vendor/ptilo/flutter/lib/features/detail/ptilo_detail_tag_auto_pack.dart

import { Canvas, computed, fontScale, OffscreenCanvas, signal, Text, View, type JSX } from "nsh";
import { Chip } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloDashedDividerProps {
  readonly axis?: "horizontal" | "vertical";
  readonly strokeWidth?: number;
  readonly extent?: number;
}

export function PtiloDashedDivider(props: PtiloDashedDividerProps) {
  const theme = useVenireExpressiveTheme();
  const isHorizontal = (props.axis ?? "horizontal") === "horizontal";
  const stroke = props.strokeWidth ?? 1.4;

  return (
    <Canvas testID={isHorizontal ? "detail-tag-dash-horizontal" : "detail-tag-dash-vertical"}
      style={{alignSelf:"stretch", flexShrink:0, opacity:0.78,
        width: isHorizontal ? props.extent : stroke,
        height: isHorizontal ? stroke : props.extent}}
      draw={(ctx, size) => {
        ctx.strokeStyle = theme().colors.outlineVariant;
        ctx.lineWidth = stroke;
        ctx.lineCap = "round";
        ctx.setLineDash([4.5, 3.5]);
        ctx.beginPath();
        if (isHorizontal) {
          ctx.moveTo(0,size.height/2);
          ctx.lineTo(size.width,size.height/2);
        } else {
          ctx.moveTo(size.width/2,0);
          ctx.lineTo(size.width/2,size.height);
        }
        ctx.stroke();
      }}
    />
  );
}

export interface TagMetrics {
  header: number;
  chips: number[];
}
export type TagBands = {indices: number[]; width: number}[][];
export type PlanTagLayout = (width:number, selectable:boolean, items:TagMetrics[]) => TagBands | undefined;

export interface TagAutoPackSection {
  readonly token: string;
  readonly headerLabel: string;
  readonly count: number;
  readonly labels: readonly string[];
  readonly origins?: readonly boolean[];
  readonly collapsed?: boolean;
}

export interface TagAutoPackProps {
  readonly plan?: PlanTagLayout;
  readonly selectable?: boolean;
  readonly renderSection?: (index:number) => JSX.Element;
  readonly sections?: readonly TagAutoPackSection[];
  readonly section?: TagAutoPackSection;
  readonly columns?: readonly (readonly TagAutoPackSection[])[];
  readonly onTapTag?: (tag: string, sectionToken: string) => void;
}

export function TagAutoPackSectionBlock(props: {
  readonly section?: TagAutoPackSection;
  readonly onTapTag?: (tag: string, sectionToken: string) => void;
}) {
  const theme = useVenireExpressiveTheme();
  const section = props.section;
  if (!section) return null;

  return (
    <View style={{ flexDirection: "column", gap: 5 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: "700", color: theme().colors.onSurfaceVariant }}>
          {section.headerLabel}
        </Text>
        <Text style={{ fontSize: 11, color: theme().colors.onSurfaceVariant }}>
          {String(section.count)}
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {section.labels.map((label) => (
            <Chip
              variant="assist"
              label={label}
              onPress={() => props.onTapTag?.(label, section.token)}
            />
          ))}
      </View>
    </View>
  );
}

export function TagAutoPackColumnContent(props: {
  readonly items?: readonly TagAutoPackSection[];
  readonly onTapTag?: (tag: string, sectionToken: string) => void;
}) {
  const items = props.items ?? [];
  return (
    <View style={{ flex: 1, flexDirection: "column", gap: 6 }}>
      {items.map((sec, idx) => (
          <View style={{ flexDirection: "column", gap: 6 }}>
            {idx > 0 ? <PtiloDashedDivider axis="horizontal" /> : null}
            <TagAutoPackSectionBlock section={sec} onTapTag={props.onTapTag} />
          </View>
        ))}
    </View>
  );
}

export function PtiloDetailTagCategoryAutoPack(props: TagAutoPackProps) {
  const width = signal(0);
  // Use the native text engine without mounting hidden copies of chips. The
  // context only measures. It never renders a texture or encodes an image.
  let context: ReturnType<OffscreenCanvas["getContext"]> | undefined;
  const metrics = computed(() => {
    const scale = fontScale();
    const ctx = context ??= new OffscreenCanvas(1,1).getContext("2d");
    const measure = (label:string, weight:number) => {
      ctx.font = weight + " " + 11 * scale + "px system-ui";
      return ctx.measureText(label).width;
    };
    return (props.sections ?? []).map(section => ({
      header: 25 + measure(section.headerLabel,700) + measure(String(section.count),400),
      chips: section.collapsed ? [] : section.labels.map((label,i) =>
        38 + measure(label,600) + (section.origins?.[i] ? 18 : 0) + (props.selectable ? 18 : 0)),
    }));
  });
  const bands = computed(() => {
    const w = width();
    if (w >= 1 && props.plan) {
      const plan = props.plan(w,!!props.selectable,metrics());
      if (plan) return plan;
    }
    return (props.sections ?? []).map((_,i) => [{indices:[i],width:w}]);
  });
  const render = (index:number) => props.renderSection ? props.renderSection(index)
    : <TagAutoPackSectionBlock section={props.sections?.[index]} onTapTag={props.onTapTag}/>;
  return (
    <View testID="ptilo_detail_tags_auto_pack" style={{rowGap:10,alignSelf:"stretch",minWidth:0}}
      onLayout={e => {
        const w = e.bounds.size.width;
        if (w >= 1 && w !== width()) width.set(w);
      }}>
      {bands().map(columns => (
        <View style={{flexDirection:"row",alignItems:"stretch", minWidth:0}}>
          {columns.map((column,col) => (
            <>
              {col > 0 ? (
                <View style={{width:17,alignSelf:"stretch",paddingVertical:2,alignItems:"center",flexDirection:"row",justifyContent:"center",flexShrink:0}}>
                  <PtiloDashedDivider axis="vertical" />
                </View>
              ) : null}
              <View style={{width:column.width || "100%",minWidth:0}}>
                {column.indices.map((index,row) => (
                  <>
                    {row > 0 ? (
                      <View style={{height:14,justifyContent:"center"}}><PtiloDashedDivider axis="horizontal" /></View>
                    ) : null}
                    {render(index)}
                  </>
                ))}
              </View>
            </>
          ))}
        </View>
      ))}
    </View>
  );
}

export function Tree_PtiloDashedDivider_build(props: PtiloDashedDividerProps) {
  return <PtiloDashedDivider {...props} />;
}

export function Tree_PtiloDetailTagCategoryAutoPack__buildSectionBlock(props: TagAutoPackProps) {
  return <TagAutoPackSectionBlock section={props.section} onTapTag={props.onTapTag} />;
}

export function Tree_PtiloDetailTagCategoryAutoPack__buildColumnContent(props: TagAutoPackProps) {
  return (
    <TagAutoPackColumnContent
      items={props.columns?.[0] ?? props.sections}
      onTapTag={props.onTapTag}
    />
  );
}

export function Tree_PtiloDetailTagCategoryAutoPack_build(props: TagAutoPackProps) {
  return <PtiloDetailTagCategoryAutoPack {...props} />;
}
