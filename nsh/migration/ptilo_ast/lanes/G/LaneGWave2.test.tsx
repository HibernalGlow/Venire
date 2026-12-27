import { expect, open, test } from "nsh/test";
import {
  DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
  describePtiloDownloadAutomationSteps,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadAutomationAdapter";
import {
  buildPtiloPathPreview,
  K_PTILO_DEFAULT_PATH_TEMPLATE,
  parsePtiloPathTemplate,
  serializePtiloPathTokens,
} from "../../../../packages/venire-ui/src/components/downloads/PtiloDownloadPathPlannerAdapter";

const opts = { platform: "macos", width: 1024, height: 820 } as const;

test("automation & path planner pure logic: step description, nested-brace parse round-trip, preview prefixes", () => {
  const steps = describePtiloDownloadAutomationSteps({
    ...DEFAULT_DOWNLOAD_AUTOMATION_CONFIG,
    autoBookmark: true,
    autoKeep: true,
    autoReact: true,
    autoReactEmojiIds: ["heart", "fire"],
    autoWatchLater: true,
  });
  expect(steps).toEqual([
    "自动收藏作品",
    "自动加入留存",
    "自动打 Emoji (❤️ 🔥)",
    "自动加入稍后再看",
  ]);

  let uid = 0;
  const tpl = "{source}/{artist}/{id}_{title}{?_p=1:_p{page}}.{ext}";
  const parsed = parsePtiloPathTemplate(tpl, () => ++uid);
  expect(serializePtiloPathTokens(parsed)).toBe(tpl);

  const preview = buildPtiloPathPreview(K_PTILO_DEFAULT_PATH_TEMPLATE, {
    r18DivideSave: true,
    aiDivideSave: true,
    dateGroupingMode: "YEAR_MONTH",
    dateGroupingSource: "CREATED",
    createIllustSubfolder: true,
    padPageNumber: true,
  });
  expect(preview.autoPrefixFolders).toEqual(["R18", "AI", "2026", "11", "123456_夏夜星轨"]);
  expect(preview.templateFolders).toEqual(["pixiv", "白面鸮画师"]);
  expect(preview.fileName).toBe("123456_夏夜星轨_p01.png");
});

test("automation section & path planner card UI: auto-select emoji, empty emoji warning, smart token insert/reorder/apply/rollback", async () => {
  const app = await open("./Wave2App.tsx", opts);
  await app.waitFor("后台下载调度与自动联动");

  // Retry pills & auto-react auto-picks first emoji
  await app.press("id:dl_bg_retries_3");
  expect(app.texts("id:w2-last-event").join("")).toContain("retries=3");
  await app.press("id:dl_auto_react_chip");
  await app.waitFor("已选 1");
  expect(app.texts("id:w2-last-event").join("")).toContain("emojis=heart");

  // Deselecting last emoji surfaces required warning
  await app.press("id:dl_auto_emoji_heart");
  await app.waitFor("请至少选择一个 Emoji；打上 Emoji 也会自动加入留存库。");

  // Path planner preset switch -> unsaved Draft pill -> apply -> rollback
  await app.press("id:path_preset_flat_clean");
  expect(app.texts("id:path_planner_status_pill").join("")).toBe("未应用");
  await app.press("id:path_planner_apply_btn");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:applyTpl:{id}_{title}_p{page}.{ext}");
  expect(app.texts("id:path_planner_status_pill").join("")).toBe("已生效");

  // Smart token insert before .{ext} and move/delete
  await app.press("id:path_var_{artist_id}");
  expect(app.texts("id:path_planner_status_pill").join("")).toBe("未应用");
  await app.press("id:path_token_move_left");
  await app.press("id:path_token_delete");
  await app.press("id:path_planner_rollback_btn");
  expect(app.texts("id:w2-last-event").join("")).toContain("rollbackTpl:");
});

test("storage panel, roots/SAF/nomedia tiles, and migration wizard dry-run & resumable report", async () => {
  const app = await open("./Wave2App.tsx", opts);
  await app.press("id:w2-tab-storage");
  await app.waitFor("可见下载域、多目录切换与相册可见性");

  await app.press("id:dl_delivery_mode_private_with_one_way_publish");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:delivery:private_with_one_way_publish");

  await app.press("id:dl_android_unified_true");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:unified:true");

  await app.press("id:verify_saf_root-saf");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:verifySaf:root-saf");

  await app.press("id:activate_root_root-archive");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:activateRoot:root-archive");

  // Locked app_data shows 已锁定隐藏; editable downloads toggles .nomedia
  expect(app.texts("id:nomedia_entry_app_data").join("")).toContain("已锁定隐藏");
  await app.press("id:nomedia_toggle_downloads");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:nomedia:/virtual/downloads/default:true");

  // Migration wizard: dry-run -> toggle delete source -> execute partial -> button switches to Resume
  await app.press("id:download_open_migration_wizard_btn");
  await app.waitFor("待迁移 12 个文件");
  await app.press("id:migration_delete_source_chip");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:migDelSrc:true");
  await app.press("id:download_migration_execute_btn");
  await app.waitFor("迁移部分完成（可断点续传）");
  expect(app.texts("id:download_migration_execute_btn").join("")).toContain("继续迁移");
  await app.press("id:download_migration_close_btn");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:migClose");
});

test("downloads view composition: tabs, active sub-filter, site filter, template toggle, retry all", async () => {
  const app = await open("./Wave2App.tsx", opts);
  await app.press("id:w2-tab-downloads_view");
  await app.waitFor("下载中心");

  await app.press("id:downloads_retry_all_btn");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:dv:retryAll");

  // Active tab reveals sub-filter because a paused task exists
  await app.press("id:downloads_tab_1");
  await app.waitFor("已暂停");
  await app.press("id:downloads_subfilter_paused");
  expect(app.texts("id:downloads_task_w2-1").join("")).toContain("星夜协奏曲");

  // Switch to History tab
  await app.press("id:downloads_tab_4");
  await app.waitFor("已完成历史记录");

  // Toggle inline path planner
  await app.press("id:downloads_toggle_template_btn");
  await app.waitFor("下载路径规划器");
});

test("quick_review stage, stack playground, page actions, end-batch confirm, and scoped quick review", async () => {
  const app = await open("./Wave2App.tsx", opts);
  await app.press("id:w2-tab-quick_review_full");
  await app.waitFor("松手展开多卡 (72%)");

  // Stage: next -> undo -> expand -> pick card -> bookmark/keep/artist
  await app.press("id:ptilo_quick_review_next_btn");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:stageIdx:1");
  await app.press("id:ptilo_quick_review_undo_btn");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:stageIdx:0");
  await app.press("id:ptilo_quick_review_expand_btn");
  await app.waitFor("多卡展开视图 · 剩余 3 张");
  await app.press("id:ptilo_stack_expanded_card_qr-a3");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:stageIdx:2");
  await app.press("id:ptilo_quick_review_artist_btn");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:stageArtist:ar-3:白色专辑");

  // Playground: next -> undo -> expand -> reset -> stack mode switch
  await app.press("id:playground_next_btn");
  expect(app.texts("id:playground_status_pills").join("")).toContain("当前 2/8");
  await app.press("id:playground_undo_btn");
  expect(app.texts("id:playground_status_pills").join("")).toContain("当前 1/8");
  await app.press("id:playground_expand_btn");
  expect(app.texts("id:playground_phase_pill").join("")).toBe("多卡展开");
  await app.press("id:playground_reset_btn");
  expect(app.texts("id:playground_phase_pill").join("")).toBe("单卡收起");
  await app.press("id:playground_stack_mode_toggle");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:pg:stackMode:true");

  // QuickReviewPage layout cycle + end-batch confirm (cancel keeps batch, confirm ends)
  await app.press("id:quick_review_layout_toggle");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:qrPage:layout:social");
  await app.press("id:qr-dial-extra");
  await app.waitFor("结束当前批次");
  await app.press("id:quick_review_end_batch_confirm-cancel");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:qrPage:layout:social");
  await app.press("id:qr-dial-extra");
  await app.waitFor("结束当前批次");
  await app.press("id:quick_review_end_batch_confirm-confirm");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:qrPage:endConfirmed");

  // Scoped quick review auto-closes when opening detail
  await app.press("id:w2-toggle-scoped");
  await app.waitFor("画师作品限定回顾");
  await app.press("id:qr_feed_item_qr-a1");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:scopedDetail:qr-a1");
});

test("browser bubble: compact fullscreen actions, floating toggle, minimize & close workspaceId arg", async () => {
  const app = await open("./Wave2App.tsx", opts);
  await app.press("id:w2-tab-browser_bubble");
  await app.waitFor("text:https://example.invalid/gallery");

  // Compact fullscreen renders dedicated compact actions container
  expect(app.texts("id:ptilo_browser_compact_fullscreen_actions").join("")).toContain("悬浮窗");
  await app.press("id:browser_bubble_minimize");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:bubbleMinimize");
  await app.press("id:browser_bubble_close");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:bubbleClose:browser-ws-1");
  await app.press("id:browser_bubble_toggle_floating");
  expect(app.texts("id:w2-last-event").join("")).toBe("event:bubbleFloat:true");
});
