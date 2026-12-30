/**
 * PtiloDownloadMigrationWizardDialog — rewritten NSH TSX component
 * Grounded in `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_migration_wizard_dialog.dart`.
 */

import { If, Overlay, Text, View } from "nsh";
import { Card } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive";
import {
  MigrationPlanPreview,
  MigrationReportSummary,
  MigrationTargetSelector,
  MigrationWizardFooter,
  MigrationWizardHeader,
} from "./ptilo_download_migration_wizard_parts";
import type {
  MigrationPlanSnapshot,
  MigrationReportSnapshot,
  MigrationRootOption,
} from "./ptilo_download_migration_wizard_parts";

export type {
  MigrationPlanSnapshot,
  MigrationReportSnapshot,
  MigrationRootOption,
};

export {
  MigrationPlanPreview,
  MigrationReportSummary,
  MigrationTargetSelector,
  MigrationWizardFooter,
  MigrationWizardHeader,
} from "./ptilo_download_migration_wizard_parts";

export interface PtiloDownloadMigrationWizardDialogProps {
  readonly open: () => boolean;
  readonly roots: () => readonly MigrationRootOption[];
  readonly selectedTargetRootId: () => string;
  readonly deleteSourceAfterVerify: () => boolean;
  readonly loadingPlan?: () => boolean;
  readonly executing?: () => boolean;
  readonly error?: () => string | null;
  readonly plan?: () => MigrationPlanSnapshot | null;
  readonly report?: () => MigrationReportSnapshot | null;
  readonly locale?: "zh" | "en";
  readonly onSelectTargetRoot: (rootId: string) => void;
  readonly onToggleDeleteSource: (next: boolean) => void;
  readonly onRescan: () => void;
  readonly onExecute: () => void;
  readonly onClose: () => void;
  readonly testID?: string;
}

/**
 * Dialog body matching `_PtiloDownloadMigrationWizardDialogState.build`.
 */
export function Tree__PtiloDownloadMigrationWizardDialogState_build(
  props: PtiloDownloadMigrationWizardDialogProps,
) {
  const theme = useVenireExpressiveTheme();
  const isEn = () => props.locale === "en";
  const eligibleTargets = () =>
    props.roots().filter((r) => r.kind === "fsPath" && r.permissionOk);
  const busy = () => Boolean(props.executing?.());
  const scanning = () => Boolean(props.loadingPlan?.());
  const plan = () => props.plan?.() ?? null;
  const report = () => props.report?.() ?? null;
  const errorText = () => props.error?.() ?? null;
  const canExecute = () => !busy() && !scanning() && (plan()?.fileCount ?? 0) > 0;

  return (
    <Card variant="filled" radius={24} containerColor="surfaceContainerHigh">
      <View
        testID={props.testID ?? "download_migration_wizard_dialog"}
        style={{ padding: 20, rowGap: 14, maxWidth: 520, width: "100%" }}
      >
        <MigrationWizardHeader isEn={isEn} />

        <If when={eligibleTargets().length === 0}>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 19,
              flexShrink: 1,
              color: theme().colors.error,
            }}
          >
            {isEn()
              ? "Register at least one filesystem download root before migrating."
              : "请先注册至少一个文件系统下载根目录后再执行迁移。"}
          </Text>
        </If>

        <If when={eligibleTargets().length > 0}>
          <View style={{ rowGap: 10 }}>
            <MigrationTargetSelector
              isEn={isEn}
              eligibleTargets={eligibleTargets}
              selectedTargetRootId={props.selectedTargetRootId}
              deleteSourceAfterVerify={props.deleteSourceAfterVerify}
              busy={busy}
              scanning={scanning}
              onSelectTargetRoot={props.onSelectTargetRoot}
              onToggleDeleteSource={props.onToggleDeleteSource}
              onRescan={props.onRescan}
            />
            <MigrationPlanPreview
              isEn={isEn}
              scanning={scanning}
              errorText={errorText}
              plan={plan}
            />
            <MigrationReportSummary isEn={isEn} report={report} />
          </View>
        </If>

        <MigrationWizardFooter
          isEn={isEn}
          busy={busy}
          canExecute={canExecute}
          report={report}
          onExecute={props.onExecute}
          onClose={props.onClose}
        />
      </View>
    </Card>
  );
}

/**
 * Overlay wrapper matching `showPtiloDownloadMigrationWizardDialog`.
 */
export function Tree_showPtiloDownloadMigrationWizardDialog(
  props: PtiloDownloadMigrationWizardDialogProps,
) {
  return (
    <Overlay open={props.open()} onDismiss={() => { if (!props.executing?.()) props.onClose(); }}>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <Tree__PtiloDownloadMigrationWizardDialogState_build {...props} />
      </View>
    </Overlay>
  );
}
