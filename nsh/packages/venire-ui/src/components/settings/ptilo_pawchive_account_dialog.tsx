/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_pawchive_account_dialog.dart`.
 *
 * Modal dialog wrapper hosting the Pawchive account configuration card.
 */

import { type JSX } from "nsh";
import { Tree_PtiloExpressiveDialogShell_build } from "./ptilo_expressive_dialog_shell";
import {
  Tree__PtiloPawchiveAccountCardState_build,
  type PtiloPawchiveAccountCardProps,
} from "./ptilo_pawchive_account_card";

export interface PtiloPawchiveAccountDialogProps extends PtiloPawchiveAccountCardProps {
  readonly open?: boolean;
  readonly onClose?: () => void;
}

/** Shows the Pawchive account dialog when `open` is true. */
export function Tree_showPtiloPawchiveAccountDialog(
  props: PtiloPawchiveAccountDialogProps = {},
): JSX.Element | null {
  if (!props.open) return null;

  return (
    <Tree_PtiloExpressiveDialogShell_build
      title="Pawchive 账号设置"
      subtitle="配置服务地址与访问凭证"
      onClose={props.onClose}
      testID={props.testID ?? "ptilo_pawchive_account_dialog"}
    >
      <Tree__PtiloPawchiveAccountCardState_build {...props} />
    </Tree_PtiloExpressiveDialogShell_build>
  );
}
