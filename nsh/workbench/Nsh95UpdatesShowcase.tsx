/**
 * Isolated NSH-95 visual verification showcase for Rossi Updates & Follow Cards.
 * Covers unread card (3px left accent bar + +diff badge), read card, failed check
 * card (tap-to-retry), and unfollow confirmation state in Expressive Dark/Light.
 */

import { Text, View } from "nsh";
import { Button, ButtonGroup, ButtonGroupItem, Card } from "nsh-m3";
import { RossiFollowCard } from "../packages/venire-ui/src/components/rossi/RossiFollowCard";
import { useVenireExpressiveTheme } from "../packages/venire-ui/src/components/expressive/expressive_theme";

export interface Nsh95UpdatesShowcaseProps {
  readonly compact?: boolean;
}

export function Nsh95UpdatesShowcase(props: Nsh95UpdatesShowcaseProps = {}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  return (
    <View
      testID="nsh95-updates-showcase"
      class="flex-1 flex-col"
      style={{
        backgroundColor: c().surface,
        padding: props.compact ? 12 : 20,
        rowGap: 10,
      }}
    >
      <Card variant="filled" shape="large" containerColor="surfaceContainerLow">
        <View
          testID="rossi-updates-summary"
          class="flex-row items-center justify-between px-[14px] py-[10px]"
        >
          <View class="flex-col" style={{ rowGap: 2 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: c().onSurface }}>
              2 本漫画有更新
            </Text>
            <Text style={{ fontSize: 11, color: c().onSurfaceVariant }}>
              上次检查：22:05
            </Text>
          </View>
          <Button variant="tonal" size="extraSmall" label="全部已读" onPress={() => {}} />
        </View>
      </Card>

      <View class="flex-row items-center justify-between" style={{ columnGap: 8 }}>
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          <ButtonGroupItem label="全部" selected onPress={() => {}} />
          <ButtonGroupItem label="未读 (2)" onPress={() => {}} />
        </ButtonGroup>
        <ButtonGroup variant="connected" size="extraSmall" spacing={2}>
          <ButtonGroupItem label="最后阅读" selected onPress={() => {}} />
          <ButtonGroupItem label="最近更新" onPress={() => {}} />
        </ButtonGroup>
      </View>

      <RossiFollowCard
        testID="nsh95-card-unread"
        title="迷宫饭 完全版"
        sourceLabel="WNACG"
        creatorLabel="九井谅子"
        hasUnreadUpdate
        unreadChapterDiff={4}
        progressRatio={0.62}
        progressLabel="进度 15 / 24"
        latestLabel="共 24 话 · 最新：第 24 话 宴会"
        readingLabel="上次读到：第 15 话 地下城"
        relativeUpdateLabel="更新于 12 分钟前"
        relativeReadLabel="阅读于 2 小时前"
        lastCheckFailed={false}
        onOpenDetail={() => {}}
        onRequestUnfollow={() => {}}
      />

      <RossiFollowCard
        testID="nsh95-card-failed"
        title="葬送的芙莉莲"
        sourceLabel="Bika"
        creatorLabel="山田钟人"
        hasUnreadUpdate
        unreadChapterDiff={1}
        progressRatio={0.95}
        progressLabel="进度 120 / 126"
        latestLabel="检查失败，点击重试"
        readingLabel="上次读到：第 120 话"
        relativeUpdateLabel="更新于 3 小时前"
        relativeReadLabel="阅读于 1 天前"
        lastCheckFailed
        onOpenDetail={() => {}}
        onRetry={() => {}}
        onRequestUnfollow={() => {}}
      />

      <RossiFollowCard
        testID="nsh95-card-read"
        title="虫师 爱藏版"
        sourceLabel="JM"
        creatorLabel="漆原友纪"
        hasUnreadUpdate={false}
        unreadChapterDiff={0}
        progressRatio={1}
        progressLabel="进度 50 / 50"
        latestLabel="共 50 话 · 最新：终章"
        readingLabel="上次读到：终章"
        relativeUpdateLabel="更新于 5 天前"
        relativeReadLabel="阅读于 3 天前"
        lastCheckFailed={false}
        confirmUnfollow
        onOpenDetail={() => {}}
        onConfirmUnfollow={() => {}}
        onCancelUnfollow={() => {}}
      />
    </View>
  );
}
