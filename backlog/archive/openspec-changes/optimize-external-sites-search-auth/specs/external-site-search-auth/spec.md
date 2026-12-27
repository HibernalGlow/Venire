# External Sites Search, Auth & Navigation Specification

## ADDED Requirements

### Requirement: Site-Native Search Syntax Support
The QuickJS site plugins for Danbooru, Gelbooru, AIBooru, Pawchive, and Kemono SHALL accept and faithfully forward each site's native search syntax without corrupting user-entered metatags.

#### Scenario: Danbooru and AIBooru multi-rating and negated rating
- **WHEN** a user selects multiple UI ratings (e.g. `general` and `sensitive`) on Danbooru or AIBooru without typing a `rating:` metatag
- **THEN** the plugin appends `rating:g,s` to the search query
- **AND** when the user already typed `rating:` or `-rating:` in the query, the plugin does not append a conflicting UI `rating:` metatag.

#### Scenario: Gelbooru random sort and user rating precedence
- **WHEN** a user selects `random` sort on Gelbooru
- **THEN** the plugin appends `sort:random` (unless the user already typed `sort:` in the query)
- **AND** when the user already typed `rating:` or `-rating:` in the query, the plugin does not append a conflicting UI `rating:` metatag.

#### Scenario: Pawchive and Kemono tag and service tokens in search
- **WHEN** a user enters `tag:<name>` and/or `service:<name>` tokens alongside free-text keywords on Pawchive or Kemono
- **THEN** the plugin extracts `tag:` tokens into repeatable `tag` query parameters, applies `service:` as the creator service filter, and sends remaining plain text in `q`.

### Requirement: Dedicated Sidebar Search Tab and AIBooru Template
Booru and Creator Archive site spaces SHALL provide a clearly separated standalone Search tab (`搜索`) in the sidebar alongside Home (`首页`), and AIBooru SHALL be available as a built-in quick site template.

#### Scenario: Sidebar navigation for Booru and Creator Archive spaces
- **WHEN** a user opens a Danbooru, Gelbooru, AIBooru, Pawchive, or Kemono workspace
- **THEN** the sidebar displays both a Home tab (`首页`) and a dedicated Search tab (`搜索`)
- **AND** AIBooru appears in `kPtiloQuickSiteTemplates` with its configured Danbooru2 base URL.

### Requirement: Complete Account Login Entry and Credential Auth
Users SHALL be able to open the account login dialog from external search controls for all 5 sites, with the correct credential form and verification method for each site.

#### Scenario: Site-appropriate login flow
- **WHEN** a user triggers Account login on Danbooru or AIBooru
- **THEN** the dialog presents Username + API Key (+ optional Cookie) fields and opens the site's `/session/new` login path.
- **WHEN** a user triggers Account login on Gelbooru
- **THEN** the dialog presents User ID + API Key (+ optional Cookie) fields and opens the site's account login path.
- **WHEN** a user triggers Account login on Pawchive
- **THEN** the action opens `PtiloPawchiveAccountDialog`.
- **WHEN** a user triggers Account login on Kemono
- **THEN** the dialog presents Cookie login with the site's `/authentication/login` path and verifies session validity against an authenticated endpoint (`getFavorites`).

### Requirement: In-App Search Syntax Guide and Plugin READMEs
Each of the 5 QuickJS plugins SHALL include a `README.md` documenting search syntax, authentication, and examples, and the in-app external search view SHALL present a site-specific syntax guide with clickable example queries.

#### Scenario: In-app syntax guide interaction
- **WHEN** a user views the external search surface for Danbooru, Gelbooru, AIBooru, Pawchive, or Kemono
- **THEN** the UI shows site-specific search placeholder text, quick-tap example query chips that populate and execute search, and an expandable/modal syntax guide detailing that site's native operators and differences.

### Requirement: Shared Visual Search Builder Adapted Per Site
The external search experience SHALL provide a shared visual search builder component backed by a bidirectional site-dialect codec (`PtiloVisualSearchSchema` / `PtiloVisualSearchCodec`) adapted for Danbooru, Gelbooru, AIBooru, Pawchive, and Kemono.

#### Scenario: Bidirectional visual query generation per site dialect
- **WHEN** a user configures include tags, exclude tags, OR groups, sort, ratings, numeric/date filters, AI model chips, or archive `tag:`/`service:` filters in the visual search builder
- **THEN** the builder previews and emits the exact native syntax for the active site (Danbooru/AIBooru `order:` + `rating:g,s` + `~a ~b`; Gelbooru `sort:<field>:<dir>` + `{ a ~ b }` + full-word `rating:`/`-rating:`; Pawchive/Kemono `q` + repeatable `tag:` + `service:`)
- **AND** opening the builder with an existing query parses recognized tokens back into the visual controls while preserving unrecognized advanced tokens verbatim.
