import type {VenireStateBridge} from '../../nsh/workbench/src/venireStateClient'
import type {Revisioned} from '../../nsh/workbench/src/stateContracts/outputs'
declare const bridge: VenireStateBridge
declare const snapshot: Revisioned
bridge.dispatch({domain:"download",payload:{type:"pause",task_id:"x"}})
bridge.dispatch({domain:"novel_progress",payload:{type:"update_progress",novel_id:"1",progress:0.5}})
bridge.dispatch({domain:"library_guard",payload:{type:"add_muted_pixiv_user",user_id:"x"}})
bridge.execute({kind:"sync_account",account_id:"id"})
const tab = snapshot.data.artist_workspace.active?.active_tab
// @ts-expect-error Missing task_id
bridge.dispatch({domain:"download",payload:{type:"pause"}})
// @ts-expect-error Mismatched domain
bridge.dispatch({domain:"account_sync",payload:{type:"pause",task_id:"x"}})
// @ts-expect-error Internal callback
bridge.dispatch({domain:"opaque_surface_resolved",payload:{surface_key:"x",handle_id:null}})
// @ts-expect-error Wrong tab
bridge.dispatch({domain:"artist_workspace",payload:{type:"select_tab",tab:"works"}})
// @ts-expect-error Legacy projection
snapshot.data.artist_workspace.active_artist
// @ts-expect-error Missing account_id
bridge.execute({kind:"sync_account"})
// @ts-expect-error Projections are immutable
snapshot.data.artist_workspace.active = null
// @ts-expect-error Nested arrays are also read-only
snapshot.data.library_guard.kept_keys.push("x")
const version = bridge.rossiQuery({op:"compare_version", left:"2", right:"1"})
const order: number | undefined = version?.ordering
// @ts-expect-error A version result cannot be read as a tag translation
version?.translations
// @ts-expect-error Missing right version
bridge.rossiQuery({op:"compare_version", left:"1"})
// @ts-expect-error Mismatched request payload
bridge.rossiQuery({op:"translate_tag", left:"2", right:"1"})
// @ts-expect-error Read-only generated nested replies
bridge.rossiQuery({op:"filter_comments", comments:[], masked_keywords:[]})?.[0].replies.push({})
// @ts-expect-error Only the native worker may complete a backup
bridge.dispatch({domain:"rossi_sync_config",payload:{op:"finish_backup",ok:true,message:"done"}})
