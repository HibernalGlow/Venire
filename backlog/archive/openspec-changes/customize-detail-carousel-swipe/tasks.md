# 详情轮播滑动灵敏度与自定义设置

## 1. 共享轮播物理与包间透传
- [x] 1.1 在 `venire_design_system` 新增 `VenireCarouselSwipeConfig`、`VenireCarouselDragSession` 与 `VenireCarouselScrollPhysics` 并接入 `VenireExpressiveCarousel`（包含 `applyTo` 去重与子滚动隔离）。`swipeConfig` 仅在宿主显式传入时启用归一化物理，未接入的发现页/书架轮播保持原物理。
- [x] 1.2 在 `venire_bento_detail`（`CenteredMediaCarousel`）与 `venire_side_detail`（`VenireSideDetailConfig`、`VenireDetailMediaView`、`showVenireSideDetailCustomizeSheet` 及双语 `slang`）透传与展示控制项。

## 2. 后端真源与 Ptilo 详情自定义界面
- [x] 2.1 在 `vendor/ptilo/rust/crates/ptilo-engine/src/settings_detail_media.rs` 新增开关与阈值键的校验、钳制与单元测试。
- [x] 2.2 在 Ptilo 详情翻译表、配置读取与 `PtiloDetailImageInteractionCard` / `showPtiloDetailLiveSettingsSheet` / `showPtiloThumbnailBarCustomizeDialog` / `PtiloBentoDetailView` 接入开关、滑块、重置与实时刷新。

## 3. 测试与验证门禁
- [x] 3.1 补齐 `venire_design_system`、`venire_bento_detail`、`venire_side_detail`、`vendor/ptilo` Flutter 与 Rust 单元测试并全部通过：`venire_carousel_physics_test`、`centered_media_carousel_test`、`venire_detail_media_view_test`、`venire_detail_thumbnail_strip_test`、`ptilo_detail_live_settings_test`（轮播用例）、`cargo test -p ptilo-engine settings_detail_media` 全绿。
- [x] 3.2 `openspec validate --specs --strict` 与 `openspec validate customize-detail-carousel-swipe --strict` 通过。Needs Verification 为真机移动端触控手感。
