//! Mirrors Flare's `ListsApi.kt` & `XQTListLoader.kt`:
//! list management, CRUD, membership management.

use serde_json::{Value, json};
use venire_social_core::{XList, XPage, XRequestSession, XTransportError, XUser};

use crate::features::timeline_features;
use crate::parser::{parse_list, parse_lists_timeline, parse_timeline_users};
use crate::query_ids::lists::{
    CREATE_LIST, DELETE_LIST, LIST_ADD_MEMBER, LIST_BY_REST_ID, LIST_MEMBERS, LIST_REMOVE_MEMBER,
    MANAGEMENT_PAGE_TIMELINE, UPDATE_LIST,
};
use crate::service::XqtService;

pub async fn get_lists(
    service: &XqtService,
    session: &XRequestSession,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XList>, XTransportError> {
    let mut vars = json!({
        "count": count.clamp(1, 100)
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            MANAGEMENT_PAGE_TIMELINE,
            "ListsManagementPageTimeline",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_lists_timeline(&raw))
}

pub async fn get_list(
    service: &XqtService,
    session: &XRequestSession,
    list_id: &str,
) -> Result<XList, XTransportError> {
    let vars = json!({ "listId": list_id });
    let raw = service
        .graphql_get(
            session,
            LIST_BY_REST_ID,
            "ListByRestId",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    let node = raw.pointer("/data/list").unwrap_or(&raw);
    parse_list(node).ok_or(XTransportError::Request)
}

pub async fn create_list(
    service: &XqtService,
    session: &XRequestSession,
    name: &str,
    description: &str,
    is_private: bool,
) -> Result<XList, XTransportError> {
    let vars = json!({
        "isPrivate": is_private,
        "name": name,
        "description": description
    });
    let raw = service
        .graphql_post(
            session,
            CREATE_LIST,
            "CreateList",
            vars,
            Some(timeline_features()),
            true,
        )
        .await?;
    let node = raw.pointer("/data/list").unwrap_or(&raw);
    parse_list(node).ok_or(XTransportError::ResultUnknown)
}

pub async fn update_list(
    service: &XqtService,
    session: &XRequestSession,
    list_id: &str,
    name: &str,
    description: &str,
    is_private: bool,
) -> Result<XList, XTransportError> {
    let vars = json!({
        "listId": list_id,
        "isPrivate": is_private,
        "name": name,
        "description": description
    });
    let raw = service
        .graphql_post(
            session,
            UPDATE_LIST,
            "UpdateList",
            vars,
            Some(timeline_features()),
            true,
        )
        .await?;
    let node = raw.pointer("/data/list").unwrap_or(&raw);
    parse_list(node).ok_or(XTransportError::ResultUnknown)
}

pub async fn delete_list(
    service: &XqtService,
    session: &XRequestSession,
    list_id: &str,
) -> Result<(), XTransportError> {
    let vars = json!({ "listId": list_id });
    service
        .graphql_post(session, DELETE_LIST, "DeleteList", vars, None, true)
        .await?;
    Ok(())
}

pub async fn get_list_members(
    service: &XqtService,
    session: &XRequestSession,
    list_id: &str,
    cursor: Option<&str>,
    count: u32,
) -> Result<XPage<XUser>, XTransportError> {
    let mut vars = json!({
        "listId": list_id,
        "count": count.clamp(1, 50)
    });
    if let Some(c) = cursor.filter(|s| !s.is_empty()) {
        vars["cursor"] = Value::String(c.to_string());
    }
    let raw = service
        .graphql_get(
            session,
            LIST_MEMBERS,
            "ListMembers",
            &vars,
            Some(&timeline_features()),
            None,
        )
        .await?;
    Ok(parse_timeline_users(&raw))
}

pub async fn list_add_member(
    service: &XqtService,
    session: &XRequestSession,
    list_id: &str,
    user_id: &str,
) -> Result<(), XTransportError> {
    let vars = json!({
        "listId": list_id,
        "userId": user_id
    });
    service
        .graphql_post(
            session,
            LIST_ADD_MEMBER,
            "ListAddMember",
            vars,
            Some(timeline_features()),
            true,
        )
        .await?;
    Ok(())
}

pub async fn list_remove_member(
    service: &XqtService,
    session: &XRequestSession,
    list_id: &str,
    user_id: &str,
) -> Result<(), XTransportError> {
    let vars = json!({
        "listId": list_id,
        "userId": user_id
    });
    service
        .graphql_post(
            session,
            LIST_REMOVE_MEMBER,
            "ListRemoveMember",
            vars,
            Some(timeline_features()),
            true,
        )
        .await?;
    Ok(())
}
