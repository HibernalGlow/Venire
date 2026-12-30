/**
 * Konachan (Moebooru) site preset grounded 1:1 in:
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_archetype.dart` (lines 308-317)
 * - `vendor/ptilo/flutter/lib/workspace/ptilo_qjs_konachan.dart` (`konachanQjsManifest`)
 * - `vendor/ptilo/flutter/lib/shell/ptilo_site_logo.dart` (line 47)
 *
 * Kept inside `group_konachan/` to avoid touching shared hotspot files
 * (`nsh/packages/venire-ui/src/components/sites/*`).
 */

import type { SitePresetConfig } from "../../../packages/venire-ui/src/components/sites";

export const KONACHAN_SITE_PRESET: SitePresetConfig = {
  canonicalKey: "konachan",
  instanceId: "booru.konachan",
  providerId: "moebooru",
  name: "Konachan",
  iconText: "KC",
  subtitle: "高清壁纸 · Moebooru",
  archetype: "booru",
  archetypeBadge: "Booru",
  topBarPageId: "booruHome",
  defaultHomeTabName: "SEARCH",
  // Exact accent from `ptilo_site_archetype.dart:315` (`0xFF8B4F9E`)
  accentColor: "#8B4F9E",
  // Exact `konachanQjsManifest.navigation[0].views` order
  homeFeeds: ["latest", "day", "week", "month"],
  // Exact `konachanQjsManifest.sorts` (no `updated_desc` / `fav_desc`, unlike Danbooru)
  sorts: ["date_desc", "date_asc", "score_desc", "random"],
  // Exact `konachanQjsManifest.contentTypes` (illustration / wallpaper only)
  contentTypes: ["illustration"],
  booruTitleMode: "SEMANTIC",
  defaultMaxRating: "SENSITIVE",
};
