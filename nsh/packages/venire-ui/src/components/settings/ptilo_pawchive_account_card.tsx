/**
 * Rewritten from `vendor/ptilo/flutter/lib/features/settings/ptilo_pawchive_account_card.dart`.
 *
 * Pawchive account login fields, action row, and card container.
 */

import { Text, TextInput, View, signal, type JSX } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Divider } from "nsh-m3";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";

export interface PtiloPawchiveAccountCardProps {
  readonly endpoint?: string;
  readonly username?: string;
  readonly cookieMode?: boolean;
  readonly signedIn?: boolean;
  readonly busy?: boolean;
  readonly onChangeEndpoint?: (next: string) => void;
  readonly onChangeUsername?: (next: string) => void;
  readonly onChangeCookieMode?: (cookieMode: boolean) => void;
  readonly onSignIn?: () => void;
  readonly onSignOut?: () => void;
  readonly testID?: string;
}

/** Login form fields for Pawchive account card. */
export function Tree__PtiloPawchiveAccountCardState__loginFields(
  props: PtiloPawchiveAccountCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const isBusy = () => Boolean(props.busy);
  const localCookieMode = signal(props.cookieMode ?? true);
  const cookieMode = () => props.cookieMode ?? localCookieMode();
  const selectMode = (next: boolean) => {
    if (isBusy() || next === cookieMode()) return;
    localCookieMode.set(next);
    props.onChangeCookieMode?.(next);
  };

  return (
    <View style={{ rowGap: 10 }}>
      <ButtonGroup
        testID="ptilo_pawchive_mode_group"
        variant="connected"
        spacing={2}
      >
        <ButtonGroupItem
          testID="ptilo_pawchive_mode_cookie"
          selected={cookieMode()}
          disabled={isBusy()}
          label="Cookie"
          onPress={() => selectMode(true)}
        />
        <ButtonGroupItem
          testID="ptilo_pawchive_mode_password"
          selected={!cookieMode()}
          disabled={isBusy()}
          label="密码"
          onPress={() => selectMode(false)}
        />
      </ButtonGroup>
      <View style={{ rowGap: 4 }}>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          服务地址
        </Text>
        <TextInput
          value={props.endpoint ?? ""}
          placeholder="服务地址（URL）"
          accessibilityLabel="Pawchive 服务地址"
          accessibilityState={{ disabled: isBusy(), busy: isBusy() }}
          onChange={(val) => props.onChangeEndpoint?.(val)}
          style={{
            height: 38,
            paddingHorizontal: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLowest,
            color: theme().colors.onSurface,
            fontSize: 13,
            minWidth: 0,
            flexShrink: 1,
          }}
        />
      </View>
      <View style={{ rowGap: 4 }}>
        <Text
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          {cookieMode() ? "用户名 / Cookie" : "用户名 / 密码"}
        </Text>
        <TextInput
          value={props.username ?? ""}
          placeholder={cookieMode() ? "用户名 / Cookie" : "用户名 / 密码"}
          accessibilityLabel={cookieMode() ? "Pawchive 用户名或 Cookie" : "Pawchive 用户名或密码"}
          accessibilityState={{ disabled: isBusy(), busy: isBusy() }}
          onChange={(val) => props.onChangeUsername?.(val)}
          style={{
            height: 38,
            paddingHorizontal: 10,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme().colors.outlineVariant,
            backgroundColor: theme().colors.surfaceContainerLowest,
            color: theme().colors.onSurface,
            fontSize: 13,
            minWidth: 0,
            flexShrink: 1,
          }}
        />
      </View>
    </View>
  );
}

/** Action buttons row for signing in or out. */
export function Tree__PtiloPawchiveAccountCardState__actions(
  props: PtiloPawchiveAccountCardProps = {},
): JSX.Element {
  const isBusy = () => Boolean(props.busy);

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "flex-end",
        gap: 8,
      }}
    >
      {props.signedIn && props.onSignOut ? (
        <Button
          variant="outlined"
          size="extraSmall"
          shape="round"
          disabled={isBusy()}
          accessibilityLabel={isBusy() ? "正在处理，暂无法退出 Pawchive 登录" : "退出 Pawchive 登录"}
          accessibilityState={{ disabled: isBusy(), busy: isBusy() }}
          onPress={() => props.onSignOut?.()}
        >
          退出登录
        </Button>
      ) : null}
      {props.onSignIn ? (
        <Button
          variant="filled"
          size="extraSmall"
          shape="round"
          disabled={isBusy()}
          accessibilityLabel={
            isBusy()
              ? "正在处理 Pawchive 登录"
              : props.signedIn
                ? "重新连接 Pawchive"
                : "登录 Pawchive"
          }
          accessibilityState={{ disabled: isBusy(), busy: isBusy() }}
          onPress={() => props.onSignIn?.()}
        >
          {isBusy() ? "处理中…" : props.signedIn ? "重新连接" : "登录"}
        </Button>
      ) : null}
    </View>
  );
}

/** Complete Pawchive account card. */
export function Tree__PtiloPawchiveAccountCardState_build(
  props: PtiloPawchiveAccountCardProps = {},
): JSX.Element {
  const theme = useVenireExpressiveTheme();
  const statusLabel = () => (props.busy ? "处理中" : props.signedIn ? "已连接" : "未登录");
  const statusBg = () =>
    props.busy
      ? theme().colors.secondaryContainer
      : props.signedIn
        ? theme().colors.primaryContainer
        : theme().colors.surfaceContainerHighest;
  const statusFg = () =>
    props.busy
      ? theme().colors.onSecondaryContainer
      : props.signedIn
        ? theme().colors.onPrimaryContainer
        : theme().colors.onSurfaceVariant;

  return (
    <View
      testID={props.testID ?? "ptilo_pawchive_account_card"}
      accessibilityLabel={`Pawchive 账号卡片，当前状态：${statusLabel()}`}
      style={{
        padding: 14,
        borderRadius: 18,
        backgroundColor: theme().colors.surfaceContainerLow,
        borderWidth: 1,
        borderColor: theme().colors.outlineVariant,
        rowGap: 10,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "700",
            color: theme().colors.onSurface,
            minWidth: 0,
            flexShrink: 1,
          }}
        >
          Pawchive 账号
        </Text>
        <View
          accessibilityLabel={`账号状态：${statusLabel()}`}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 999,
            backgroundColor: statusBg(),
            flexShrink: 0,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "700",
              color: statusFg(),
            }}
          >
            {statusLabel()}
          </Text>
        </View>
      </View>
      <Divider />
      <Tree__PtiloPawchiveAccountCardState__loginFields {...props} />
      {props.busy ? (
        <Text
          accessibilityLabel="正在连接 Pawchive 服务"
          style={{
            fontSize: 12,
            color: theme().colors.onSurfaceVariant,
            flexShrink: 1,
          }}
        >
          正在连接 Pawchive 服务，请稍候…
        </Text>
      ) : null}
      <Tree__PtiloPawchiveAccountCardState__actions {...props} />
    </View>
  );
}
