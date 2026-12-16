# Spec Delta

## ADDED Requirements

### Requirement: Browse every Telegram media group item

The Telegram conversation UI SHALL expose every photo and video in a grouped message using separate shared carousels for photos and videos. Selecting a carousel page SHALL open the full grouped work. Messages with a single media item SHALL retain their current inline presentation.

#### Scenario: Browse a mixed photo and video group
- **WHEN** a search result or conversation message contains multiple photos and videos in one media group
- **THEN** the UI SHALL show a photo carousel containing every photo and a separate video carousel containing every video
- **AND** selecting any page SHALL open the grouped work with its complete media set

#### Scenario: Browse a group containing one media kind
- **WHEN** a grouped message contains multiple items of only one media kind
- **THEN** the UI SHALL show one carousel containing every item of that kind

#### Scenario: Display a single media message
- **WHEN** a message contains only one photo or one video
- **THEN** the UI SHALL preserve its existing inline media presentation
