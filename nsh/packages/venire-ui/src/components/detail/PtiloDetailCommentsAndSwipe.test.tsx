import { expect, test } from "nsh/test";
import {
  PtiloDetailCommentsPane,
  PtiloDetailSwipeContainer,
  appendCommentReplies,
  buildLocalCommentEntry,
  resolveKeyboardNavKey,
  resolveSwipeDeltaOutcome,
  toggleCommentExpanded,
  toggleCommentLike,
  type PtiloCommentFloorItem,
} from "./PtiloDetailCommentsAndSwipe";

const sampleComments: PtiloCommentFloorItem[] = [
  {
    id: "c1",
    userId: 101,
    userName: "画师A",
    content: "光影层次非常棒！",
    createdAtLabel: "2 小时前",
    likeCount: 5,
    liked: false,
    replyCount: 1,
    replies: [
      {
        id: "r1",
        userId: 202,
        userName: "读者B",
        content: "同感，配色很舒服。",
        createdAtLabel: "1 小时前",
        likeCount: 2,
        liked: false,
      },
    ],
  },
];

test("resolveSwipeDeltaOutcome handles prev, next, reset, and fast flick", () => {
  expect(
    resolveSwipeDeltaOutcome({ deltaX: 90, currentIndex: 2, itemCount: 5 }),
  ).toEqual({
    action: "prev",
    nextIndex: 1,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  expect(
    resolveSwipeDeltaOutcome({ deltaX: -100, currentIndex: 2, itemCount: 5 }),
  ).toEqual({
    action: "next",
    nextIndex: 3,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  expect(
    resolveSwipeDeltaOutcome({ deltaX: 24, velocityX: 0, currentIndex: 2, itemCount: 5 }),
  ).toEqual({
    action: "reset",
    nextIndex: 2,
    dampedOffset: 0,
    hitBoundary: false,
    boundaryMessage: null,
  });

  expect(
    resolveSwipeDeltaOutcome({ deltaX: -10, velocityX: -500, currentIndex: 1, itemCount: 4 }).action,
  ).toBe("next");
});

test("resolveSwipeDeltaOutcome applies boundary damping and hint messages", () => {
  const start = resolveSwipeDeltaOutcome({
    deltaX: 100,
    currentIndex: 0,
    itemCount: 3,
    boundaryResistance: 0.3,
  });
  expect(start.action).toBe("bounce-start");
  expect(start.hitBoundary).toBe(true);
  expect(start.dampedOffset).toBe(30);
  expect(start.boundaryMessage).toBe("已经是第一项");

  const end = resolveSwipeDeltaOutcome({
    deltaX: -100,
    currentIndex: 2,
    itemCount: 3,
    boundaryResistance: 0.3,
  });
  expect(end.action).toBe("bounce-end");
  expect(end.hitBoundary).toBe(true);
  expect(end.dampedOffset).toBe(-30);
  expect(end.boundaryMessage).toBe("已经是最后一项");
});

test("resolveKeyboardNavKey coordinates ArrowLeft, ArrowRight, and Escape", () => {
  expect(resolveKeyboardNavKey("ArrowLeft", 1, 3)).toEqual({
    action: "prev",
    nextIndex: 0,
    boundaryMessage: null,
  });
  expect(resolveKeyboardNavKey("ArrowLeft", 0, 3).action).toBe("boundary");
  expect(resolveKeyboardNavKey("ArrowRight", 1, 3).nextIndex).toBe(2);
  expect(resolveKeyboardNavKey("ArrowRight", 2, 3).boundaryMessage).toBe("已经是最后一项");
  expect(resolveKeyboardNavKey("Escape", 1, 3).action).toBe("back");
  expect(resolveKeyboardNavKey("KeyA", 1, 3).action).toBe("noop");
});

test("comment helpers toggle likes, expand replies, append deduplicated replies, and create local comment", () => {
  const likedTop = toggleCommentLike(sampleComments, "c1");
  expect(likedTop[0].liked).toBe(true);
  expect(likedTop[0].likeCount).toBe(6);

  const likedReply = toggleCommentLike(likedTop, "r1");
  expect(likedReply[0].replies?.[0].liked).toBe(true);
  expect(likedReply[0].replies?.[0].likeCount).toBe(3);

  const expanded = toggleCommentExpanded([], "c1");
  expect(expanded).toEqual(["c1"]);
  expect(toggleCommentExpanded(expanded, "c1")).toEqual([]);

  const appended = appendCommentReplies(sampleComments, "c1", [
    {
      id: "r1",
      userId: 202,
      userName: "读者B",
      content: "重复项应被去重",
      likeCount: 0,
      liked: false,
    },
    {
      id: "r2",
      userId: 303,
      userName: "读者C",
      content: "赞同楼上！",
      likeCount: 1,
      liked: false,
    },
  ]);
  expect(appended[0].replies?.length).toBe(2);
  expect(appended[0].replyCount).toBe(2);

  const local = buildLocalCommentEntry("  新评论内容  ", 123456);
  expect(local.id).toBe("local_123456");
  expect(local.content).toBe("新评论内容");
  expect(local.createdAtLabel).toBe("刚刚");
});

test("components are exported as functions", () => {
  expect(typeof PtiloDetailCommentsPane).toBe("function");
  expect(typeof PtiloDetailSwipeContainer).toBe("function");
});
