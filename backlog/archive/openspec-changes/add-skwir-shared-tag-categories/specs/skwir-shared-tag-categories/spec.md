## ADDED Requirements

### Requirement: Display shared tag categories without changing stored tags
Skwir SHALL group and filter tags using the shared dictionary categories. Classification SHALL preserve original tag names, sidecar data, system tags and saved queries.

#### Scenario: Dictionary loading
- **WHEN** the file manager opens before the shared dictionary is ready
- **THEN** explicit category prefixes are usable immediately and dictionary updates appear without blocking the first view

#### Scenario: Filter by category
- **WHEN** the user applies a category filter
- **THEN** filtering uses the same categories as the sidebar and Properties panel and leaves stored tags unchanged
