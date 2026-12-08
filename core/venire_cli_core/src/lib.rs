pub mod capability;
pub mod context;
pub mod descriptor;
pub mod error;
pub mod host;
pub mod module;
pub mod output;

pub use capability::{
    CapabilityRegistry, LibraryScanProvider, LibraryScanReport, MediaSearchHit,
    TaskManagerProvider, TaskSummary, UnifiedSearchProvider,
};
pub use context::{RuntimeContext, VenireProfile};
pub use descriptor::{ArgKind, ArgSpec, CommandDescriptor, Permissions};
pub use error::{CliError, CliErrorPayload, CliResult};
pub use host::CliHost;
pub use module::{CliModule, CommandHandler, MountMode};
pub use output::{OutputFormat, OutputSink, StdoutOutputSink, StreamEvent};
