use super::*;

impl Child<'_, RossiShelfState> {
    pub(super) fn validate(
        state: &RossiShelfState,
        _active: Option<&str>,
        ev: &RossiShelfEvent,
    ) -> Result<(), StateError> {
        state.validate(ev)
    }
    pub(super) fn reduce(
        &self,
        state: &mut RossiShelfState,
        ev: RossiShelfEvent,
    ) -> ChildCommand<RossiShelfEvent> {
        let host_op = match &ev {
            RossiShelfEvent::CreateFolder {
                sync_id,
                name,
                folder_type,
            } => Some(HostOperation::PersistRossiFolderOp {
                op: "create".into(),
                sync_id: sync_id.trim().to_string(),
                name: Some(name.trim().to_string()),
                folder_type: Some(folder_type.trim().to_string()),
            }),
            RossiShelfEvent::RenameFolder { sync_id, name } => {
                Some(HostOperation::PersistRossiFolderOp {
                    op: "rename".into(),
                    sync_id: sync_id.trim().to_string(),
                    name: Some(name.trim().to_string()),
                    folder_type: None,
                })
            }
            RossiShelfEvent::DeleteFolder { sync_id } => {
                Some(HostOperation::PersistRossiFolderOp {
                    op: "delete".into(),
                    sync_id: sync_id.trim().to_string(),
                    name: None,
                    folder_type: None,
                })
            }
            RossiShelfEvent::LinkComicToFolder {
                comic_unique_key,
                folder_sync_id,
                ..
            } => Some(HostOperation::PersistRossiFolderLink {
                comic_unique_key: comic_unique_key.trim().to_string(),
                folder_sync_id: folder_sync_id.trim().to_string(),
                linked: true,
            }),
            RossiShelfEvent::UnlinkComicFromFolder {
                comic_unique_key,
                folder_sync_id,
            } => Some(HostOperation::PersistRossiFolderLink {
                comic_unique_key: comic_unique_key.trim().to_string(),
                folder_sync_id: folder_sync_id.trim().to_string(),
                linked: false,
            }),
            RossiShelfEvent::RequestLocalImport { paths } => {
                Some(HostOperation::RunRossiLocalImport {
                    paths: paths.clone(),
                })
            }
            RossiShelfEvent::RequestComicExport {
                unique_key,
                destination_path,
                format,
            } => Some(HostOperation::RunRossiComicExport {
                unique_key: unique_key.trim().to_string(),
                destination_path: destination_path.trim().to_string(),
                format: format.trim().to_string(),
            }),
            RossiShelfEvent::SaveComicMetadataEdit {
                unique_key,
                title,
                author,
                tags,
            } => Some(HostOperation::PersistRossiComicMetadata {
                unique_key: unique_key.trim().to_string(),
                title: title.trim().to_string(),
                author: author.trim().to_string(),
                tags: tags.clone(),
            }),
            _ => None,
        };
        if state.apply(ev) {
            self.changed.set(true);
            if let Some(op) = host_op {
                emit_render_and_host(op)
            } else {
                render()
            }
        } else {
            Command::done()
        }
    }
    pub(super) fn project(&self, state: &RossiShelfState) -> RossiShelfView {
        state.view()
    }
}
