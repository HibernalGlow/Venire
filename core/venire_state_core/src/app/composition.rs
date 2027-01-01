//! Crux child apps share an effect vocabulary. Only the root sees other slices.
use super::*;
use std::{cell::Cell, marker::PhantomData};

pub(super) struct Child<'a, S> {
    pub(super) active: Option<&'a str>,
    pub(super) changed: Cell<bool>,
    marker: PhantomData<S>,
}

impl<'a, S> Child<'a, S> {
    pub(super) fn new(active: Option<&'a str>) -> Self {
        Self {
            active,
            changed: Cell::new(false),
            marker: PhantomData,
        }
    }
}

pub(super) enum ChildEvent<E> {
    Input(E),
    HostAck {
        operation: HostOperation,
        ack: HostAck,
    },
    ShellBridgeAck {
        ack: ShellBridgeAck,
    },
}

pub(super) type ChildCommand<E> = Command<VenireEffect, ChildEvent<E>>;

pub(super) fn emit_render_and_host<E: Send + Unpin + 'static>(
    op: HostOperation,
) -> ChildCommand<E> {
    let operation = op.clone();
    Command::all([
        render(),
        Command::request_from_shell(op)
            .then_send(move |ack| ChildEvent::HostAck { operation, ack }),
    ])
}

// Preserve the original snapshot field order even though Bubbles is event #0.
macro_rules! snapshot {
    ($bubble:ident:$bv:ty, $account:ident:$av:ty, $guard:ident:$gv:ty,
        $download:ident:$dv:ty, $($key:ident:$view:ty,)*) => {
        #[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
        #[cfg_attr(feature="schema", derive(schemars::JsonSchema))]
        pub struct VenireViewModel {
            pub $account: $av,
            pub $guard: $gv,
            #[serde(default)] pub $bubble: $bv,
            pub $download: $dv,
            $(#[serde(default)] pub $key: $view,)*
            pub last_host_error: Option<String>,
            pub active_opaque_surface_handle: Option<u64>,
            pub last_shell_ack: Option<ShellBridgeAck>,
        }
    }
}
pub(super) use snapshot;

macro_rules! compose {
    ($($variant:ident($event:ty) => $field:ident: $state:ty => $view:ty,)+) => {
        $(
            mod $field;

            impl App for Child<'_, $state> {
                type Event = ChildEvent<$event>;
                type Model = $state;
                type ViewModel = $view;
                type Effect = VenireEffect;

                fn update(&self, event: Self::Event, state: &mut $state) -> ChildCommand<$event> {
                    self.changed.set(false);
                    match event {
                        ChildEvent::Input(input) => self.reduce(state, input),
                        // Resolutions are lifted by map_event before the root processes them.
                        _ => Command::done(),
                    }
                }

                fn view(&self, state: &$state) -> $view { self.project(state) }
            }
        )+

        #[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
        #[cfg_attr(feature="schema", derive(schemars::JsonSchema))]
        #[serde(tag="domain", content="payload", rename_all="snake_case")]
        pub enum VenireEvent {
            $($variant($event),)+
            RequestOpaqueSurface { surface_key: String },
            NotifyShellToast { message: String },
            HostAck { operation: HostOperation, ack: HostAck },
            OpaqueSurfaceResolved { surface_key: String, handle_id: Option<u64> },
            ShellBridgeAck { ack: ShellBridgeAck },
        }

        #[derive(Debug, Clone, Default)]
        pub struct VenireModel {
            revision: u64,
            versions: DomainVersions,
            $(pub $field: $state,)+
            pub last_host_error: Option<String>,
            pub active_opaque_surface: Option<(String, u64)>,
            pub last_shell_ack: Option<ShellBridgeAck>,
        }

        composition::snapshot!($($field:$view,)+);

        /// Last global revision touching each slice. Readers may skip arbitrarily many updates.
        #[derive(Debug, Clone, Default)]
        struct DomainVersions {
            $($field: u64,)+
            last_host_error: u64,
            active_opaque_surface_handle: u64,
            last_shell_ack: u64,
        }

        /// Outbound only. Missing means unchanged, JSON null explicitly clears a field.
        #[derive(Debug, Serialize)]
        #[cfg_attr(feature="schema", derive(schemars::JsonSchema))]
        pub struct ViewDelta {
            $(#[serde(skip_serializing_if="Option::is_none")] pub $field: Option<$view>,)+
            #[serde(skip_serializing_if="Option::is_none")]
            pub last_host_error: Option<Option<String>>,
            #[serde(skip_serializing_if="Option::is_none")]
            pub active_opaque_surface_handle: Option<Option<u64>>,
            #[serde(skip_serializing_if="Option::is_none")]
            pub last_shell_ack: Option<Option<ShellBridgeAck>>,
        }

        impl VenireModel {
            pub fn delta_since(&self, since: u64) -> Revisioned<ViewDelta> {
                self.project_where(|_, version| version > since)
            }

            pub(crate) fn project_where(&self, include: impl Fn(&str, u64) -> bool) -> Revisioned<ViewDelta> {
                let v = &self.versions;
                let active = self.account_sync.active_account_id.as_deref();
                Revisioned::new(self.revision, ViewDelta {
                    $($field: include(stringify!($field), v.$field).then(|| Child::<$state>::new(active).view(&self.$field)),)+
                    last_host_error: include(stringify!(last_host_error), v.last_host_error).then(|| self.last_host_error.clone()),
                    active_opaque_surface_handle: include(stringify!(active_opaque_surface_handle), v.active_opaque_surface_handle)
                        .then(|| self.active_opaque_surface.as_ref().map(|(_, id)| *id)),
                    last_shell_ack: include(stringify!(last_shell_ack), v.last_shell_ack).then(|| self.last_shell_ack.clone()),
                })
            }
        }

        impl VenireApp {
            pub fn validate_event(model: &VenireModel, event: &VenireEvent) -> Result<(), StateError> {
                let active = model.account_sync.active_account_id.as_deref();
                match event {
                    $(VenireEvent::$variant(ev) => Child::<$state>::validate(&model.$field, active, ev),)+
                    VenireEvent::RequestOpaqueSurface { surface_key } if surface_key.trim().is_empty() =>
                        Err(StateError::EmptyIdentifier { field: "surface_key".into() }),
                    VenireEvent::NotifyShellToast { message } if message.trim().is_empty() =>
                        Err(StateError::EmptyIdentifier { field: "message".into() }),
                    _ => Ok(()),
                }
            }
        }

        impl App for VenireApp {
            type Event = VenireEvent;
            type Model = VenireModel;
            type ViewModel = Revisioned<VenireViewModel>;
            type Effect = VenireEffect;

            fn update(&self, event: VenireEvent, model: &mut VenireModel) -> Command<VenireEffect, VenireEvent> {
                let context = AccountContext::capture(&event, model);
                match event {
                    $(VenireEvent::$variant(ev) => {
                        let child = Child::<$state>::new(context.active.as_deref());
                        let cmd = child.update(ChildEvent::Input(ev), &mut model.$field);
                        if child.changed.get() {
                            model.bump_revision();
                            model.versions.$field = model.revision;
                            context.coordinate(model);
                        }
                        cmd.map_event(|event| match event {
                            ChildEvent::Input(input) => VenireEvent::$variant(input),
                            ChildEvent::HostAck { operation, ack } => VenireEvent::HostAck { operation, ack },
                            ChildEvent::ShellBridgeAck { ack } => VenireEvent::ShellBridgeAck { ack },
                        })
                    },)+
                    root => Self::update_root(root, model),
                }
            }

            fn view(&self, model: &VenireModel) -> Self::ViewModel {
                let active = model.account_sync.active_account_id.as_deref();
                Revisioned::new(model.revision, VenireViewModel {
                    $($field: Child::<$state>::new(active).view(&model.$field),)+
                    last_host_error: model.last_host_error.clone(),
                    active_opaque_surface_handle: model.active_opaque_surface.as_ref().map(|(_, id)| *id),
                    last_shell_ack: model.last_shell_ack.clone(),
                })
            }
        }
    }
}
pub(super) use compose;
