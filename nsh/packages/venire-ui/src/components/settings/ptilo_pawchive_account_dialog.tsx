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

  const subtitle = props.busy
    ? "正在同步账号状态，请稍候…"
    : props.signedIn
      ? "已连接，可更新访问凭证或重新连接"
      : "配置服务地址与访问凭证";

  return (
    <Tree_PtiloExpressiveDialogShell_build
      title="Pawchive 账号设置"
      subtitle={subtitle}
      onClose={props.onClose}
      testID={props.testID ?? "ptilo_pawchive_account_dialog"}
    >
      <Tree__PtiloPawchiveAccountCardState_build
        endpoint={props.endpoint}
        username={props.username}
        signedIn={props.signedIn}
        busy={props.busy}
        onChangeEndpoint={props.onChangeEndpoint}
        onChangeUsername={props.onChangeUsername}
        onSignIn={props.onSignIn}
        onSignOut={props.onSignOut}
      />
    </Tree_PtiloExpressiveDialogShell_build>
  );
}
