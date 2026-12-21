//! Venire Task 3.5, 4.7 & 4.11: Skwir address bar, virtualized file list,
//! co-window panel lifecycle controller, GPUI-aligned `ImageCache`, and
//! reader fault-recovery state machine.
pub mod address_bar;
pub mod file_list;
pub mod image_cache;
pub mod panel_host;
pub mod reader_recovery;

pub use address_bar::{AddressBarError, AddressBarState, BreadcrumbSegment};
pub use file_list::{FileListViewModel, ListNavKey, ListRow, SortOrder, ViewportClip, natural_cmp};
pub use image_cache::{
    CacheLookup, CachedImageHandle, ImageCacheKey, ImageCacheMetrics, ImageSourceKind,
    ImageVariant, PanelImageCache,
};
pub use panel_host::{FocusToken, PanelAction, PanelError, SkwirPanelController};
pub use reader_recovery::{
    ReaderDirection, ReaderRecoveryController, ReaderViewportState, RecoveryAction, RecoveryFault,
};
