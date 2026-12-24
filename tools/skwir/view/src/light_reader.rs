//! Pure-plugin lightweight image reader & preview enhancer for embedded Skwir.
//!
//! Zero upstream patches required:
//! 1. Appends image wildcard fallbacks (`*.avif`, `*.webp`, `*.jxl`, `*.png`,
//!    `*.jpg`, `*.jpeg`) to `ui.folder_preview_names` so folders with ordinary
//!    images show a direct image preview alongside their item count.
//! 2. Registers a `"preview"` menu item (`在 Venire 中打开`) invoking
//!    `rossi.open_in_reader` directly from the preview panel.
//! 3. Registers a high-priority `PreviewProvider` (`ArchiveLightReader`) that
//!    opens image-bearing `.zip` / `.7z` / `.rar` / `.tar` archives directly in
//!    Skwir's built-in GPU `DocumentSession` reader, skipping `.ts/`, `tsm.json`,
//!    `__MACOSX`, and other dot-file/sidecar clutter.
//! 4. Registers two `Way` views:
//!    - `ArchiveTreeWay` (`文件列表`): switches an image archive back to a clean
//!      file tree where dot-folders (`.ts/`, `__MACOSX`) are sorted to the bottom.
//!    - `FolderGalleryWay` (`图集`, `folders: true`): lists only naturally-sorted
//!      images inside a folder (skipping `.ts/` and JSON metadata) for zero-copy
//!      in-panel image flipping.

use std::collections::{BTreeMap, HashMap, VecDeque};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::SystemTime;

use anyhow::anyhow;
use skwir_core::direction::Direction;
use skwir_core::document::{
    DocumentInfo, DocumentPage, DocumentSession, PageContent, Part, PixelOrder, SearchHit,
};
use skwir_core::inspection::{InspectRequest, Inspection, InspectionKind, Row};
use skwir_core::preview::{Held, Member, PreviewProvider, PreviewRequest, Way};
use skwir_core::registry::MenuItem;
use skwir_core::words::Words;
use skwir_core::{App as SkwirApp, CancelToken, command::Invocation};
use skwir_platform::inspection::limits::Bounds;
use skwir_platform::{archive, inspection, mime, thumb_providers};

use crate::rossi_penetration::natural_cmp;
use crate::rossi_plugin::CMD_OPEN_IN_READER;

const OWNER: &str = "rossi.light_reader";
const ARCHIVE_READER_ID: &str = "rossi.light_reader.archive";
const ARCHIVE_TREE_WAY_ID: &str = "rossi.light_reader.archive_tree";
const FOLDER_GALLERY_WAY_ID: &str = "rossi.light_reader.folder_gallery";

/// Pages prefetched ahead in one archive pass and total decoded-byte cache cap.
const AHEAD: u32 = 3;
const KEPT_BYTES: usize = 32 * 1024 * 1024;
const INFO_BYTES: i64 = 1 << 20;
const PROBE_CACHE_CAP: usize = 512;
const FOLDER_GALLERY_MAX_IMAGES: usize = 2000;

/// Image wildcard fallbacks appended after Skwir's built-in README/cover names.
pub const FOLDER_IMAGE_FALLBACKS: [&str; 6] = [
    "*.avif", "*.webp", "*.jxl", "*.png", "*.jpg", "*.jpeg",
];

/// Extensions handled by `ArchiveLightReader` (standard archives not already
/// claimed by Skwir's built-in `comics` plugin for `.cbz`/`.cbr`/`.cb7`).
const STANDARD_ARCHIVE_EXTS: [&str; 7] = ["zip", "rar", "7z", "tar", "tgz", "lzh", "lha"];

/// Register all lightweight reader providers, preview menu actions, and default
/// folder-preview image fallbacks on `app`.
pub fn register(app: &Arc<SkwirApp>) {
    ensure_folder_preview_image_fallbacks(app);

    app.registry.menus.add(
        OWNER,
        MenuItem::new(
            "preview",
            Words::as_written("在 Venire 中打开"),
            "image",
            -10,
            Invocation::new(CMD_OPEN_IN_READER),
        )
        .when("!place"),
    );

    let probe_cache = Arc::new(ArchiveProbeCache::default());
    app.previews.register(
        OWNER,
        Arc::new(ArchiveLightReader {
            probe_cache: Arc::clone(&probe_cache),
        }),
    );
    app.previews.register(
        OWNER,
        Arc::new(ArchiveTreeWay { probe_cache }),
    );
    app.previews.register(OWNER, Arc::new(FolderGalleryWay));
}

/// Ensure `ui.folder_preview_names` includes image wildcard fallbacks after
/// `README.*` and `cover.*` so folders of ordinary images display an image
/// directly in the preview panel while retaining their item count.
pub fn ensure_folder_preview_image_fallbacks(app: &SkwirApp) {
    let mut rows: Vec<toml::Table> = app
        .settings
        .get::<Vec<toml::Table>>(skwir_ui::settings::FOLDER_PREVIEW_NAMES_KEY)
        .unwrap_or_else(|| {
            skwir_ui::settings::FOLDER_PREVIEW_NAMES_DEFAULT
                .iter()
                .map(|name| {
                    toml::Table::from_iter([(
                        "name".to_owned(),
                        toml::Value::String((*name).to_owned()),
                    )])
                })
                .collect()
        });

    let mut changed = false;
    for fallback in FOLDER_IMAGE_FALLBACKS {
        let already = rows.iter().any(|row| {
            row.get("name")
                .and_then(toml::Value::as_str)
                .is_some_and(|existing| existing.eq_ignore_ascii_case(fallback))
        });
        if !already {
            rows.push(toml::Table::from_iter([(
                "name".to_owned(),
                toml::Value::String(fallback.to_owned()),
            )]));
            changed = true;
        }
    }

    if changed {
        let value = toml::Value::Array(rows.into_iter().map(toml::Value::Table).collect());
        if app
            .settings
            .set(skwir_ui::settings::FOLDER_PREVIEW_NAMES_KEY, value)
            .is_ok()
        {
            let _ = app.settings.save();
        }
    }
}

/// Returns true if `path` has a standard archive extension handled by the
/// lightweight reader (excluding `.cbz`/`.cbr`/`.cb7` owned by `comics`).
pub fn is_standard_archive_path(path: &Path) -> bool {
    let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
        return false;
    };
    STANDARD_ARCHIVE_EXTS
        .iter()
        .any(|candidate| ext.eq_ignore_ascii_case(candidate))
}

/// Returns true if any path segment is a hidden dot-file/dot-folder (`.ts`,
/// `.git`, `.DS_Store`, `._*`) or OS metadata clutter (`__MACOSX`, `Thumbs.db`,
/// `desktop.ini`).
pub fn is_hidden_or_sidecar_path(name: &str) -> bool {
    name.split('/').filter(|p| !p.is_empty()).any(|part| {
        part.starts_with('.')
            || part.eq_ignore_ascii_case("__MACOSX")
            || part.eq_ignore_ascii_case("Thumbs.db")
            || part.eq_ignore_ascii_case("desktop.ini")
    })
}

/// Returns true if a file name is a sidecar metadata file (TagSpaces `tsm.json`,
/// `.json` sidecars, `ComicInfo.xml`, etc.) that should not count against an
/// archive's image ratio.
fn is_metadata_file(name: &str) -> bool {
    let base = Path::new(name)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(name);
    let lower = base.to_ascii_lowercase();
    lower == "tsm.json"
        || lower == "tsi.json"
        || lower == "comicinfo.xml"
        || lower.ends_with(".json")
}

/// Returns true if `name` looks like a readable image file (excluding hidden
/// files and `.ts/` sidecars).
pub fn is_readable_image_name(name: &str) -> bool {
    if is_hidden_or_sidecar_path(name) {
        return false;
    }
    Path::new(name)
        .file_name()
        .and_then(mime::by_name)
        .is_some_and(|m| thumb_providers::decodes_on_worker(m.as_str()))
}

fn is_page_member(member: &archive::Member) -> bool {
    member.regular && !member.encrypted && is_readable_image_name(&member.name)
}

/// Decide whether an archive's member listing represents an image-bearing
/// archive suitable for direct lightweight image reading.
///
/// Ignores hidden/dot-folder entries (`.ts/`, `__MACOSX`, `.DS_Store`) and
/// sidecar metadata (`*.json`, `ComicInfo.xml`). Returns `true` when there is
/// at least one readable image and images make up at least 50% of the remaining
/// regular files.
pub fn is_image_archive_members(members: &[archive::Member]) -> bool {
    let mut images = 0usize;
    let mut substantive_files = 0usize;
    for member in members {
        if !member.regular || member.encrypted || is_hidden_or_sidecar_path(&member.name) {
            continue;
        }
        if is_readable_image_name(&member.name) {
            images += 1;
            substantive_files += 1;
        } else if !is_metadata_file(&member.name) {
            substantive_files += 1;
        }
    }
    images > 0 && images * 2 >= substantive_files
}

fn sorted_image_pages(members: &[archive::Member]) -> Vec<archive::Member> {
    let mut pages: Vec<archive::Member> = members
        .iter()
        .filter(|m| is_page_member(m))
        .cloned()
        .collect();
    pages.sort_by(|a, b| natural_cmp(&a.name, &b.name));
    pages
}

fn comic_info_member(members: &[archive::Member]) -> Option<&archive::Member> {
    members
        .iter()
        .filter(|m| {
            m.regular
                && !m.encrypted
                && m.size <= INFO_BYTES
                && !is_hidden_or_sidecar_path(&m.name)
                && m.file_name().eq_ignore_ascii_case("ComicInfo.xml")
        })
        .min_by_key(|m| m.name.matches('/').count())
}

fn declared_direction(info: &[u8]) -> Option<Direction> {
    let text = inspection::decode(info).0;
    let doc = inspection::xml_document(&text).ok()?;
    let root = doc.root_element();
    if !root.has_tag_name("ComicInfo") {
        return None;
    }
    root.children()
        .find(|node| node.has_tag_name("Manga"))?
        .text()?
        .trim()
        .eq_ignore_ascii_case("YesAndRightToLeft")
        .then_some(Direction::RightToLeft)
}

#[derive(Clone, Copy, PartialEq, Eq)]
struct FileStamp {
    modified: Option<SystemTime>,
    len: u64,
}

#[derive(Default)]
struct ArchiveProbeCache {
    entries: Mutex<HashMap<PathBuf, (FileStamp, bool)>>,
}

impl ArchiveProbeCache {
    fn is_image_archive(&self, path: &Path) -> bool {
        if !is_standard_archive_path(path) {
            return false;
        }
        let Ok(meta) = fs::metadata(path) else {
            return false;
        };
        if !meta.is_file() {
            return false;
        }
        let stamp = FileStamp {
            modified: meta.modified().ok(),
            len: meta.len(),
        };
        {
            let guard = self
                .entries
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            if let Some(&(cached_stamp, result)) = guard.get(path)
                && cached_stamp == stamp
            {
                return result;
            }
        }

        let cancel = CancelToken::new();
        let result = archive::Session::open(path.to_path_buf(), &cancel)
            .and_then(|session| session.list(Bounds::QUICK, &cancel))
            .map(|listing| is_image_archive_members(&listing.members))
            .unwrap_or(false);

        let mut guard = self
            .entries
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        if guard.len() >= PROBE_CACHE_CAP {
            guard.clear();
        }
        guard.insert(path.to_path_buf(), (stamp, result));
        result
    }
}

struct ArchiveLightReader {
    probe_cache: Arc<ArchiveProbeCache>,
}

impl PreviewProvider for ArchiveLightReader {
    fn id(&self) -> &'static str {
        ARCHIVE_READER_ID
    }

    fn priority(&self) -> i32 {
        10
    }

    fn accepts(&self, req: &PreviewRequest) -> bool {
        let Ok(path) = req.entry.resolve() else {
            return false;
        };
        self.probe_cache.is_image_archive(&path)
    }

    fn open_document(
        &self,
        req: &PreviewRequest,
        lifetime: &CancelToken,
    ) -> anyhow::Result<Option<Arc<dyn DocumentSession>>> {
        let held = req.held()?;
        let session =
            archive::Session::open(held.whereabouts_for_program(lifetime)?, lifetime)?;
        let listing = session.list(Bounds::QUICK, lifetime)?;
        let pages = sorted_image_pages(&listing.members);
        if pages.is_empty() {
            return Ok(None);
        }
        let count = u32::try_from(pages.len())?;
        let mut reader = ArchiveImageDocument {
            session,
            _held: held,
            pages,
            read: Mutex::default(),
            info: DocumentInfo {
                pages: count,
                outlines: Vec::new(),
                reflowable: false,
                labels: Vec::new(),
                direction: None,
            },
        };
        if let Some(info) = comic_info_member(&listing.members) {
            let (_, said) = reader.bytes_with(req.page.clamp(1, count), Some(info), lifetime);
            reader.info.direction = said.as_deref().and_then(declared_direction);
        }
        Ok(Some(Arc::new(reader)))
    }
}

struct ArchiveImageDocument {
    session: archive::Session,
    _held: Held,
    pages: Vec<archive::Member>,
    read: Mutex<VecDeque<(u32, Arc<Vec<u8>>)>>,
    info: DocumentInfo,
}

impl ArchiveImageDocument {
    fn bytes(&self, number: u32, cancel: &CancelToken) -> anyhow::Result<Arc<Vec<u8>>> {
        self.bytes_with(number, None, cancel).0
    }

    fn bytes_with(
        &self,
        number: u32,
        beside: Option<&archive::Member>,
        cancel: &CancelToken,
    ) -> (anyhow::Result<Arc<Vec<u8>>>, Option<Vec<u8>>) {
        let kept = || {
            self.read
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner)
        };
        if beside.is_none()
            && let Some((_, bytes)) = kept().iter().find(|(page, _)| *page == number)
        {
            return (Ok(Arc::clone(bytes)), None);
        }
        let wanted: Vec<archive::Member> = {
            let read = kept();
            (number..=number.saturating_add(AHEAD).min(self.info.pages))
                .filter(|&page| page == number || !read.iter().any(|(kept, _)| *kept == page))
                .map(|page| self.pages[page as usize - 1].clone())
                .chain(beside.cloned())
                .collect()
        };
        let mut asked = None;
        let mut told = None;
        let done = self.session.read(&wanted, Bounds::QUICK, cancel, |member, bytes| {
            if beside.is_some_and(|b| b.index == member.index) {
                told = Some(bytes);
                return;
            }
            let Some(page) = self.pages.iter().position(|p| p.index == member.index) else {
                return;
            };
            let (page, bytes) = (page as u32 + 1, Arc::new(bytes));
            if page == number {
                asked = Some(Arc::clone(&bytes));
            }
            let mut read = kept();
            read.push_back((page, bytes));
            while read.iter().map(|(_, b)| b.len()).sum::<usize>() > KEPT_BYTES && read.len() > 1 {
                read.pop_front();
            }
        });
        let page = match (asked, done) {
            (Some(bytes), _) => Ok(bytes),
            (None, Err(error)) => Err(error),
            (None, Ok(())) => Err(anyhow!("the page was not read from the archive")),
        };
        (page, told)
    }
}

impl DocumentSession for ArchiveImageDocument {
    fn info(&self) -> &DocumentInfo {
        &self.info
    }

    fn draws_parts(&self) -> bool {
        true
    }

    fn render(&self, page: u32, side: u32, cancel: &CancelToken) -> anyhow::Result<DocumentPage> {
        let number = page.clamp(1, self.info.pages);
        let decoded = inspection::picture(&self.bytes(number, cancel)?, side)?;
        Ok(DocumentPage {
            width: decoded.width,
            height: decoded.height,
            pixels: decoded.rgba,
            order: PixelOrder::Rgba,
            content: Arc::new(PageContent {
                page: number,
                width: decoded.own.0 as f32,
                height: decoded.own.1 as f32,
                chars: Vec::new(),
                links: Vec::new(),
            }),
            part: None,
        })
    }

    fn render_part(
        &self,
        page: u32,
        side: u32,
        part: Part,
        cancel: &CancelToken,
    ) -> anyhow::Result<DocumentPage> {
        let number = page.clamp(1, self.info.pages);
        let bytes = self.bytes(number, cancel)?;
        let (decoded, drawn) = inspection::picture_part(&bytes, part, side)?;
        Ok(DocumentPage {
            width: decoded.width,
            height: decoded.height,
            pixels: decoded.rgba,
            order: PixelOrder::Rgba,
            content: Arc::new(PageContent {
                page: number,
                width: decoded.own.0 as f32,
                height: decoded.own.1 as f32,
                chars: Vec::new(),
                links: Vec::new(),
            }),
            part: Some(drawn),
        })
    }

    fn search(&self, _query: &str, _cancel: &CancelToken) -> anyhow::Result<Vec<SearchHit>> {
        Ok(Vec::new())
    }
}

/// Companion `Way` allowing users to switch an image archive back to its file
/// tree whenever desired, with dot-folders (`.ts/`, `__MACOSX`) sorted to the
/// bottom instead of crowding the top.
struct ArchiveTreeWay {
    probe_cache: Arc<ArchiveProbeCache>,
}

impl PreviewProvider for ArchiveTreeWay {
    fn id(&self) -> &'static str {
        ARCHIVE_TREE_WAY_ID
    }

    fn way(&self) -> Option<Way> {
        Some(Way {
            label: Words::as_written("文件列表"),
            tip: Words::as_written("查看压缩包内完整文件列表（隐藏目录沉底）"),
            icon: "archive",
            folders: false,
        })
    }

    fn accepts(&self, req: &PreviewRequest) -> bool {
        let Ok(path) = req.entry.resolve() else {
            return false;
        };
        self.probe_cache.is_image_archive(&path)
    }

    fn inspect(
        &self,
        req: &PreviewRequest,
        _view: &InspectRequest,
        cancel: &CancelToken,
    ) -> anyhow::Result<Option<Inspection>> {
        let held = req.held()?;
        let session = archive::Session::open(held.whereabouts_for_program(cancel)?, cancel)?;
        let listing = session.list(Bounds::QUICK, cancel)?;
        let rows = build_clean_archive_rows(&listing.members, cancel)?;
        let file_count = listing.members.iter().filter(|m| !m.directory).count();
        Ok(Some(Inspection {
            kind: InspectionKind::Archive,
            title: Words::as_written(format!("{file_count} 个文件")),
            columns: vec![
                Words::as_written("名称"),
                Words::as_written("大小"),
                Words::as_written("状态"),
            ],
            rows,
            ..Inspection::default()
        }))
    }

    fn extract(
        &self,
        req: &PreviewRequest,
        _view: &InspectRequest,
        target: &str,
        into: &Path,
        cancel: &CancelToken,
    ) -> anyhow::Result<Option<Member>> {
        let index: usize = target.parse().ok().ok_or_else(|| anyhow!("invalid member target"))?;
        let held = req.held()?;
        let session = archive::Session::open(held.whereabouts_for_program(cancel)?, cancel)?;
        let listing = session.list(Bounds::QUICK, cancel)?;
        let Some(member) = listing.members.into_iter().find(|m| m.index == index) else {
            return Ok(None);
        };
        let mut extracted = None;
        session.read(&[member.clone()], Bounds::QUICK, cancel, |_m, bytes| {
            extracted = Some(bytes);
        })?;
        let Some(bytes) = extracted else {
            return Ok(None);
        };
        let file_name = member.file_name().to_owned();
        let out_path = into.join(&file_name);
        fs::write(&out_path, bytes)?;
        Ok(Some(Member {
            name: file_name,
            path: out_path,
            own_file: false,
        }))
    }
}

/// Build archive tree rows with normal entries first and hidden/dot-folder
/// entries (`.ts/`, `__MACOSX`, `.DS_Store`) sorted to the bottom.
pub fn build_clean_archive_rows(
    members: &[archive::Member],
    cancel: &CancelToken,
) -> anyhow::Result<Vec<Row>> {
    let mut rows = BTreeMap::new();
    for member in members {
        inspection::check(cancel)?;
        let parts: Vec<_> = member.name.split('/').filter(|p| !p.is_empty()).collect();
        for end in 1..=parts.len() {
            let name: Vec<String> = parts[..end].iter().map(|s| (*s).to_owned()).collect();
            let directory = end < parts.len() || member.directory;
            let bytes = (!directory)
                .then(|| u64::try_from(member.size).ok())
                .flatten();
            rows.entry(name).or_insert_with(|| Row {
                cells: vec![
                    parts[end - 1].into(),
                    bytes.map(inspection::size).unwrap_or_default(),
                    if directory || (member.regular && !member.encrypted) {
                        String::new()
                    } else if member.encrypted {
                        "Encrypted".into()
                    } else {
                        "Special".into()
                    },
                ],
                bytes,
                depth: end - 1,
                branch: directory,
                target: (!directory && member.regular && !member.encrypted)
                    .then(|| member.index.to_string()),
                section: None,
                graph: None,
            });
        }
    }
    let mut ordered: Vec<(Vec<(bool, bool, String, String)>, Row)> = rows
        .iter()
        .map(|(path, row)| {
            let key = path
                .iter()
                .enumerate()
                .map(|(i, part)| {
                    let branch = rows.get(&path[..=i]).is_some_and(|r| r.branch);
                    let hidden = is_hidden_or_sidecar_path(part);
                    (hidden, !branch, part.to_lowercase(), part.clone())
                })
                .collect();
            (key, row.clone())
        })
        .collect();
    ordered.sort_by(|a, b| {
        for (ka, kb) in a.0.iter().zip(b.0.iter()) {
            let ord = ka
                .0
                .cmp(&kb.0)
                .then_with(|| ka.1.cmp(&kb.1))
                .then_with(|| natural_cmp(&ka.2, &kb.2))
                .then_with(|| ka.3.cmp(&kb.3));
            if ord != std::cmp::Ordering::Equal {
                return ord;
            }
        }
        a.0.len().cmp(&b.0.len())
    });
    Ok(ordered.into_iter().map(|(_, row)| row).collect())
}

/// Folder `Way` (`图集`, `folders: true`): lists only naturally-sorted readable
/// images inside a folder (skipping `.ts/`, `tsm.json`, and hidden files) so
/// users can flip through images directly inside Skwir's preview panel with
/// zero file copying.
struct FolderGalleryWay;

fn collect_folder_images(dir: &Path, cancel: &CancelToken) -> Vec<(String, PathBuf, Option<u64>)> {
    let mut out = Vec::new();
    let Ok(rd) = fs::read_dir(dir) else {
        return out;
    };
    let mut subdirs = Vec::new();
    for entry in rd.flatten() {
        if cancel.is_cancelled() || out.len() >= FOLDER_GALLERY_MAX_IMAGES {
            break;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_hidden_or_sidecar_path(&name) {
            continue;
        }
        let Ok(ft) = entry.file_type() else {
            continue;
        };
        let path = entry.path();
        if ft.is_file() && is_readable_image_name(&name) {
            let bytes = entry.metadata().ok().map(|m| m.len());
            out.push((name, path, bytes));
        } else if ft.is_dir() {
            subdirs.push((name, path));
        }
    }
    // If direct children have no images, scan one level down (e.g. volume folders).
    if out.is_empty() {
        subdirs.sort_by(|a, b| natural_cmp(&a.0, &b.0));
        for (sub_name, sub_path) in subdirs {
            if cancel.is_cancelled() || out.len() >= FOLDER_GALLERY_MAX_IMAGES {
                break;
            }
            let Ok(sub_rd) = fs::read_dir(&sub_path) else {
                continue;
            };
            for entry in sub_rd.flatten() {
                if cancel.is_cancelled() || out.len() >= FOLDER_GALLERY_MAX_IMAGES {
                    break;
                }
                let name = entry.file_name().to_string_lossy().into_owned();
                if is_hidden_or_sidecar_path(&name) {
                    continue;
                }
                if entry.file_type().is_ok_and(|ft| ft.is_file()) && is_readable_image_name(&name) {
                    let bytes = entry.metadata().ok().map(|m| m.len());
                    out.push((format!("{sub_name}/{name}"), entry.path(), bytes));
                }
            }
        }
    }
    out.sort_by(|a, b| natural_cmp(&a.0, &b.0));
    out
}

fn folder_has_any_image(dir: &Path) -> bool {
    let Ok(rd) = fs::read_dir(dir) else {
        return false;
    };
    let mut subdirs = Vec::new();
    for entry in rd.flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_hidden_or_sidecar_path(&name) {
            continue;
        }
        let Ok(ft) = entry.file_type() else {
            continue;
        };
        if ft.is_file() && is_readable_image_name(&name) {
            return true;
        }
        if ft.is_dir() && subdirs.len() < 16 {
            subdirs.push(entry.path());
        }
    }
    for sub in subdirs {
        let Ok(sub_rd) = fs::read_dir(&sub) else {
            continue;
        };
        for entry in sub_rd.flatten() {
            let name = entry.file_name().to_string_lossy().into_owned();
            if is_hidden_or_sidecar_path(&name) {
                continue;
            }
            if entry.file_type().is_ok_and(|ft| ft.is_file()) && is_readable_image_name(&name) {
                return true;
            }
        }
    }
    false
}

impl PreviewProvider for FolderGalleryWay {
    fn id(&self) -> &'static str {
        FOLDER_GALLERY_WAY_ID
    }

    fn way(&self) -> Option<Way> {
        Some(Way {
            label: Words::as_written("图集"),
            tip: Words::as_written("仅列出文件夹内图片（自动跳过 .ts 与 JSON）"),
            icon: "image",
            folders: true,
        })
    }

    fn accepts(&self, req: &PreviewRequest) -> bool {
        let Ok(path) = req.entry.resolve() else {
            return false;
        };
        path.is_dir() && folder_has_any_image(&path)
    }

    fn inspect(
        &self,
        req: &PreviewRequest,
        _view: &InspectRequest,
        cancel: &CancelToken,
    ) -> anyhow::Result<Option<Inspection>> {
        let dir = req.entry.resolve()?;
        if !dir.is_dir() {
            return Ok(None);
        }
        let images = collect_folder_images(&dir, cancel);
        if images.is_empty() {
            return Ok(None);
        }
        let rows: Vec<Row> = images
            .iter()
            .map(|(rel, _path, bytes)| Row {
                cells: vec![
                    rel.clone(),
                    bytes.map(inspection::size).unwrap_or_default(),
                    String::new(),
                ],
                bytes: *bytes,
                depth: 0,
                branch: false,
                target: Some(rel.clone()),
                section: None,
                graph: None,
            })
            .collect();
        Ok(Some(Inspection {
            kind: InspectionKind::Archive,
            title: Words::as_written(format!("{} 张图片", rows.len())),
            columns: vec![
                Words::as_written("图片"),
                Words::as_written("大小"),
                Words::as_written("状态"),
            ],
            rows,
            ..Inspection::default()
        }))
    }

    fn extract(
        &self,
        req: &PreviewRequest,
        _view: &InspectRequest,
        target: &str,
        _into: &Path,
        _cancel: &CancelToken,
    ) -> anyhow::Result<Option<Member>> {
        if is_hidden_or_sidecar_path(target) || target.contains("..") {
            return Ok(None);
        }
        let dir = req.entry.resolve()?;
        let path = dir.join(target);
        if !path.is_file() {
            return Ok(None);
        }
        let name = path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_else(|| target.to_owned());
        Ok(Some(Member {
            name,
            path,
            own_file: true,
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mk_member(index: usize, name: &str, directory: bool) -> archive::Member {
        archive::Member {
            index,
            name: name.to_owned(),
            size: if directory { 0 } else { 1024 },
            directory,
            regular: !directory,
            encrypted: false,
        }
    }

    #[test]
    fn image_archive_detection_skips_tagspaces_and_json_sidecars() {
        let manga_zip = vec![
            mk_member(0, ".ts/", true),
            mk_member(1, ".ts/tsm.json", false),
            mk_member(2, ".ts/001.avif.json", false),
            mk_member(3, "__MACOSX/._001.avif", false),
            mk_member(4, "001.avif", false),
            mk_member(5, "002.webp", false),
            mk_member(6, "info.json", false),
        ];
        assert!(is_image_archive_members(&manga_zip));

        let code_zip = vec![
            mk_member(0, "src/main.rs", false),
            mk_member(1, "Cargo.toml", false),
            mk_member(2, "README.md", false),
            mk_member(3, "assets/icon.png", false),
        ];
        assert!(!is_image_archive_members(&code_zip));
    }

    #[test]
    fn clean_archive_rows_sorts_dot_folders_to_bottom() {
        let members = vec![
            mk_member(0, ".ts/tsm.json", false),
            mk_member(1, "010.jpg", false),
            mk_member(2, "002.jpg", false),
            mk_member(3, "__MACOSX/._002.jpg", false),
        ];
        let rows = build_clean_archive_rows(&members, &CancelToken::new()).unwrap();
        let names: Vec<&str> = rows.iter().map(|r| r.cells[0].as_str()).collect();
        assert_eq!(names[0], "002.jpg");
        assert_eq!(names[1], "010.jpg");
        assert_eq!(names[2], ".ts");
    }

    #[test]
    fn folder_gallery_skips_ts_folder_and_sorts_naturally() {
        let tmp = tempfile::tempdir().unwrap();
        fs::create_dir_all(tmp.path().join(".ts")).unwrap();
        fs::write(tmp.path().join(".ts/tsm.json"), b"{}").unwrap();
        fs::write(tmp.path().join("page10.webp"), b"img").unwrap();
        fs::write(tmp.path().join("page2.avif"), b"img").unwrap();
        fs::write(tmp.path().join("notes.json"), b"{}").unwrap();

        assert!(folder_has_any_image(tmp.path()));
        let imgs = collect_folder_images(tmp.path(), &CancelToken::new());
        let names: Vec<&str> = imgs.iter().map(|(n, _, _)| n.as_str()).collect();
        assert_eq!(names, vec!["page2.avif", "page10.webp"]);
    }

    #[test]
    fn register_adds_preview_open_in_venire_and_image_fallbacks() {
        let app = Arc::new(SkwirApp::new());
        skwir_ui::settings::declare(&app);
        register(&app);

        let names: Vec<toml::Table> = app
            .settings
            .get(skwir_ui::settings::FOLDER_PREVIEW_NAMES_KEY)
            .unwrap();
        let flat: Vec<String> = names
            .iter()
            .filter_map(|t| t.get("name").and_then(toml::Value::as_str).map(str::to_owned))
            .collect();
        assert!(flat.iter().any(|n| n == "cover.*"));
        assert!(flat.iter().any(|n| n == "*.avif"));
        assert!(flat.iter().any(|n| n == "*.webp"));

        let preview_items: Vec<_> = app
            .registry
            .menus
            .all()
            .into_iter()
            .filter(|m| m.menu == "preview" && &*m.command.name == CMD_OPEN_IN_READER)
            .collect();
        assert_eq!(preview_items.len(), 1);
    }
}
