## ADDED Requirements

### Requirement: Classify mixed Telegram Reader pages by media type
The Telegram Reader handoff SHALL preserve the media type of every resolved page. Video pages SHALL be identified as videos when the Reader request is built, including when a Telegram work contains both images and videos.

#### Scenario: Open a mixed image and video group in Reader
- **WHEN** a Telegram media group contains photos and videos and is handed to Reader
- **THEN** every resolved video page SHALL retain its video media type in the Reader request
- **AND** video pages SHALL not be processed as images
- **AND** every photo and video page SHALL remain present in the Reader page list

#### Scenario: Open a single Telegram video in Reader
- **WHEN** a Telegram video work is handed to Reader as its only page
- **THEN** the Reader request SHALL retain that video page
- **AND** the work SHALL not be rejected as having no loaded pages

### Requirement: Pause Telegram detail videos on initial display
Telegram videos displayed in the work detail view SHALL start paused, regardless of the shared video player's general autoplay preference.

#### Scenario: Open a Telegram video detail
- **WHEN** a Telegram video work detail is opened
- **THEN** its video player SHALL remain paused until the user starts playback

### Requirement: Keep network video sources playable when local lookup is empty
The shared Reader video surface SHALL use a known network video source directly when local-path lookup returns no path. It SHALL NOT try to materialize that network source as an archive entry.

#### Scenario: Resolve a Telegram stream URL without a local file
- **WHEN** a Reader video page has an HTTP or HTTPS source URL and local-path lookup returns no path
- **THEN** the video player SHALL open the network URL directly
- **AND** it SHALL not fail with a missing archive-byte error
