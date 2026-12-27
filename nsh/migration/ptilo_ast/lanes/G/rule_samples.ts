/**
 * Standalone rule functions, input AST samples, and expected NSH TSX outputs
 * delivered by Lane G for the lead integrator to register in `emit.dart` / `bulk_emit.py`.
 *
 * Shared working tree rule compliance:
 * - Does NOT modify `emit.dart`, `bulk_emit.py`, `grouping.dart`, or any `.gen.tsx`.
 * - Covers all 4 Group G feature areas: downloads, quick_review, web_media, gesture.
 */

export interface AstNodeSample {
  readonly file: string;
  readonly id: string;
  readonly sourceLine: number;
  readonly kind: string;
  readonly args: Record<string, string>;
  readonly guards?: readonly string[];
}

export interface StandaloneRuleResult {
  readonly matched: boolean;
  readonly ruleId: string;
  readonly emittedTsx: string;
  readonly requiredImports: readonly string[];
}

/** Rule G-1: Map `PtiloDownloadThumbnail` -> `PtiloDownloadThumbnailAdapter`. */
export function emitPtiloDownloadThumbnailRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloDownloadThumbnail") {
    return { matched: false, ruleId: "G-1", emittedTsx: "", requiredImports: [] };
  }
  const taskExpr = node.args.task ?? "props.task";
  const cacheWidth = node.args.cacheWidth ?? "240";
  const fit = node.args.fit === "BoxFit.contain" ? '"contain"' : '"cover"';
  return {
    matched: true,
    ruleId: "G-1",
    emittedTsx: `<PtiloDownloadThumbnailAdapter task={() => ${taskExpr}} isDark={props.isDark} cacheWidth={${cacheWidth}} fit={${fit}} />`,
    requiredImports: ["./PtiloDownloadThumbnailAdapter"],
  };
}

/** Rule G-2: Map `PtiloSaveWhileReadingSettingsSection` -> `PtiloSaveWhileReadingSettingsSectionAdapter`. */
export function emitSaveWhileReadingRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloSaveWhileReadingSettingsSection") {
    return { matched: false, ruleId: "G-2", emittedTsx: "", requiredImports: [] };
  }
  const extraSites = node.args.siteIds ?? "[]";
  const onToggle = node.args.onToggle ?? "props.onToggle";
  return {
    matched: true,
    ruleId: "G-2",
    emittedTsx: `<PtiloSaveWhileReadingSettingsSectionAdapter isDark={props.isDark} enabledSiteIds={props.enabledSiteIds} extraSiteIds={${extraSites}} onToggle={${onToggle}} />`,
    requiredImports: ["./PtiloSaveWhileReadingAdapter"],
  };
}

/** Rule G-3: Map `M3EProgressIndicator.linear` -> reactive NSH linear progress bar pill. */
export function emitLinearProgressRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "M3EProgressIndicator.linear") {
    return { matched: false, ruleId: "G-3", emittedTsx: "", requiredImports: [] };
  }
  const valueExpr = node.args.value ?? "0";
  return {
    matched: true,
    ruleId: "G-3",
    emittedTsx: `<View style={{ height: 4, borderRadius: 999, overflow: "hidden" }}><View style={{ height: 4, width: \`\${Math.round(clampDownloadProgress(${valueExpr}) * 100)}%\`, borderRadius: 999 }} /></View>`,
    requiredImports: ["./ptilo_download_models"],
  };
}

/** Rule G-4: Map `PtiloQuickReviewControlDial` -> `PtiloQuickReviewControlDialAdapter`. */
export function emitQuickReviewDialRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloQuickReviewControlDial") {
    return { matched: false, ruleId: "G-4", emittedTsx: "", requiredImports: [] };
  }
  const onDispatch = node.args.onDispatchAction ?? "props.onDispatchAction";
  return {
    matched: true,
    ruleId: "G-4",
    emittedTsx: `<PtiloQuickReviewControlDialAdapter isDark={props.isDark} isPhone={props.isPhone} enabled={props.enabled} hasActiveBatch={props.hasActiveBatch} canGoPreviousBatch={props.canGoPreviousBatch} bubbleCount={props.bubbleCount} onDispatchAction={${onDispatch}} />`,
    requiredImports: ["./PtiloQuickReviewChromeAdapter"],
  };
}

/** Rule G-5: Map `PtiloDownloadPathPlannerCard` -> `PtiloDownloadPathPlannerCardAdapter`. */
export function emitDownloadPathPlannerRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloDownloadPathPlannerCard") {
    return { matched: false, ruleId: "G-5", emittedTsx: "", requiredImports: [] };
  }
  const template = node.args.template ?? "props.template";
  const onApply = node.args.onApply ?? "props.onApply";
  return {
    matched: true,
    ruleId: "G-5",
    emittedTsx: `<PtiloDownloadPathPlannerCardAdapter template={${template}} isDark={props.isDark} onApply={${onApply}} />`,
    requiredImports: ["./PtiloDownloadPathPlannerAdapter"],
  };
}

/** Rule G-6: Map `PtiloDownloadStoragePanel` -> `PtiloDownloadStoragePanelAdapter`. */
export function emitDownloadStoragePanelRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloDownloadStoragePanel") {
    return { matched: false, ruleId: "G-6", emittedTsx: "", requiredImports: [] };
  }
  return {
    matched: true,
    ruleId: "G-6",
    emittedTsx: `<PtiloDownloadStoragePanelAdapter snapshot={props.snapshot} nomediaEntries={props.nomediaEntries} isDark={props.isDark} onRefresh={props.onRefresh} onSetDeliveryMode={props.onSetDeliveryMode} onActivateRoot={props.onActivateRoot} onOpenMigrationWizard={props.onOpenMigrationWizard} onToggleNomedia={props.onToggleNomedia} />`,
    requiredImports: ["./PtiloDownloadStorageAdapter"],
  };
}

/** Rule G-7: Map `PtiloSpringStackReviewStage` -> `PtiloSpringStackReviewStageAdapter`. */
export function emitQuickReviewStageRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloSpringStackReviewStage") {
    return { matched: false, ruleId: "G-7", emittedTsx: "", requiredImports: [] };
  }
  return {
    matched: true,
    ruleId: "G-7",
    emittedTsx: `<PtiloSpringStackReviewStageAdapter artworks={props.artworks} currentIndex={props.currentIndex} onAdvanceIndex={props.onAdvanceIndex} isDark={props.isDark} />`,
    requiredImports: ["./PtiloQuickReviewStageAdapter"],
  };
}

/** Rule G-8: Map `PtiloGestureCommandLayer` -> `PtiloGestureCommandLayerAdapter`. */
export function emitGestureCommandLayerRule(node: AstNodeSample): StandaloneRuleResult {
  if (node.kind !== "PtiloGestureCommandLayer") {
    return { matched: false, ruleId: "G-8", emittedTsx: "", requiredImports: [] };
  }
  return {
    matched: true,
    ruleId: "G-8",
    emittedTsx: `<PtiloGestureCommandLayerAdapter isDark={props.isDark} enabled={props.enabled} showLiveHud={props.showLiveHud} onDispatchAction={props.onDispatchAction}>{props.children}</PtiloGestureCommandLayerAdapter>`,
    requiredImports: ["./PtiloGestureCommandsAdapter"],
  };
}

export const LANE_G_RULE_DISPATCHERS = [
  emitPtiloDownloadThumbnailRule,
  emitSaveWhileReadingRule,
  emitLinearProgressRule,
  emitQuickReviewDialRule,
  emitDownloadPathPlannerRule,
  emitDownloadStoragePanelRule,
  emitQuickReviewStageRule,
  emitGestureCommandLayerRule,
] as const;

export const LANE_G_RULE_SAMPLES: readonly {
  readonly sample: AstNodeSample;
  readonly expected: StandaloneRuleResult;
}[] = [
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart",
      id: "PtiloDownloadHistoryTile.build/.../PtiloDownloadThumbnail[0]",
      sourceLine: 595,
      kind: "PtiloDownloadThumbnail",
      args: { task: "item.toTaskSummary()", cacheWidth: "240", fit: "BoxFit.cover" },
    },
    expected: {
      matched: true,
      ruleId: "G-1",
      emittedTsx: '<PtiloDownloadThumbnailAdapter task={() => item.toTaskSummary()} isDark={props.isDark} cacheWidth={240} fit={"cover"} />',
      requiredImports: ["./PtiloDownloadThumbnailAdapter"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/downloads/ptilo_save_while_reading.dart",
      id: "PtiloSaveWhileReadingSettingsSection.build/root:Column[0]",
      sourceLine: 99,
      kind: "PtiloSaveWhileReadingSettingsSection",
      args: { siteIds: "props.siteIds", onToggle: "props.onToggle" },
    },
    expected: {
      matched: true,
      ruleId: "G-2",
      emittedTsx: "<PtiloSaveWhileReadingSettingsSectionAdapter isDark={props.isDark} enabledSiteIds={props.enabledSiteIds} extraSiteIds={props.siteIds} onToggle={props.onToggle} />",
      requiredImports: ["./PtiloSaveWhileReadingAdapter"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_chrome.dart",
      id: "_QuickReviewExpressiveHeader.build/.../M3EProgressIndicator.linear[0]",
      sourceLine: 215,
      kind: "M3EProgressIndicator.linear",
      args: { value: "progress" },
    },
    expected: {
      matched: true,
      ruleId: "G-3",
      emittedTsx: '<View style={{ height: 4, borderRadius: 999, overflow: "hidden" }}><View style={{ height: 4, width: `${Math.round(clampDownloadProgress(progress) * 100)}%`, borderRadius: 999 }} /></View>',
      requiredImports: ["./ptilo_download_models"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart",
      id: "PtiloQuickReviewControlDial.build/root:VenireControlDial[0]",
      sourceLine: 419,
      kind: "PtiloQuickReviewControlDial",
      args: { onDispatchAction: "props.onDispatchAction" },
    },
    expected: {
      matched: true,
      ruleId: "G-4",
      emittedTsx: "<PtiloQuickReviewControlDialAdapter isDark={props.isDark} isPhone={props.isPhone} enabled={props.enabled} hasActiveBatch={props.hasActiveBatch} canGoPreviousBatch={props.canGoPreviousBatch} bubbleCount={props.bubbleCount} onDispatchAction={props.onDispatchAction} />",
      requiredImports: ["./PtiloQuickReviewChromeAdapter"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart",
      id: "_PtiloDownloadsViewState._buildContent/.../PtiloDownloadPathPlannerCard[0]",
      sourceLine: 724,
      kind: "PtiloDownloadPathPlannerCard",
      args: { template: "props.pathTemplate", onApply: "props.onApplyPathTemplate" },
    },
    expected: {
      matched: true,
      ruleId: "G-5",
      emittedTsx: "<PtiloDownloadPathPlannerCardAdapter template={props.pathTemplate} isDark={props.isDark} onApply={props.onApplyPathTemplate} />",
      requiredImports: ["./PtiloDownloadPathPlannerAdapter"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/downloads/ptilo_download_storage_panel.dart",
      id: "_PtiloDownloadStoragePanelState.build/root:LayoutBuilder[0]",
      sourceLine: 412,
      kind: "PtiloDownloadStoragePanel",
      args: {},
    },
    expected: {
      matched: true,
      ruleId: "G-6",
      emittedTsx: "<PtiloDownloadStoragePanelAdapter snapshot={props.snapshot} nomediaEntries={props.nomediaEntries} isDark={props.isDark} onRefresh={props.onRefresh} onSetDeliveryMode={props.onSetDeliveryMode} onActivateRoot={props.onActivateRoot} onOpenMigrationWizard={props.onOpenMigrationWizard} onToggleNomedia={props.onToggleNomedia} />",
      requiredImports: ["./PtiloDownloadStorageAdapter"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_stage.dart",
      id: "_PtiloSpringStackReviewStageState.build/root:LayoutBuilder[0]",
      sourceLine: 100,
      kind: "PtiloSpringStackReviewStage",
      args: {},
    },
    expected: {
      matched: true,
      ruleId: "G-7",
      emittedTsx: "<PtiloSpringStackReviewStageAdapter artworks={props.artworks} currentIndex={props.currentIndex} onAdvanceIndex={props.onAdvanceIndex} isDark={props.isDark} />",
      requiredImports: ["./PtiloQuickReviewStageAdapter"],
    },
  },
  {
    sample: {
      file: "vendor/ptilo/flutter/lib/features/gesture/ptilo_gesture_commands.dart",
      id: "PtiloGestureCommandLayer.build/root:ListenableBuilder[0]",
      sourceLine: 368,
      kind: "PtiloGestureCommandLayer",
      args: {},
    },
    expected: {
      matched: true,
      ruleId: "G-8",
      emittedTsx: "<PtiloGestureCommandLayerAdapter isDark={props.isDark} enabled={props.enabled} showLiveHud={props.showLiveHud} onDispatchAction={props.onDispatchAction}>{props.children}</PtiloGestureCommandLayerAdapter>",
      requiredImports: ["./PtiloGestureCommandsAdapter"],
    },
  },
];
