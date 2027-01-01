import { SystemMaterial } from "../../../packages/venire-ui/src/components/chrome/system_material";
import { tr } from "../../../packages/venire-ui/src/i18n/nsh_i18n";
import {cleanup, Overlay, Scroll, signal, Text, View} from "nsh";
import {Button, Chip, Switch, TextField} from "nsh-m3";
import {useVenireExpressiveTheme} from "../../../packages/venire-ui/src/components/expressive/expressive_theme";
import {pluginFormCall, savePluginField, type BreezePluginInfoRecord} from "../../src/rossiBackend";

type Row = Record<string, unknown>;
const object = (raw: unknown): Row => raw && typeof raw === "object" ? raw as Row : {};
const list = (raw: unknown): unknown[] => Array.isArray(raw) ? raw : [];

export function RossiPluginForm(props: {inline?: boolean; plugin: BreezePluginInfoRecord; login: boolean; onClose: () => void}) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;
  const material = SystemMaterial();
  const plugin = props.plugin;
  const login = props.login;
  const form = signal<Row>({});
  const values = signal<Row>({});
  const message = signal("");
  const busy = signal(true);
  let active = true;
  cleanup(() => { active = false; values.set({}); });
  const fields = () => list(form().fields).map(object);
  const submit = () => String(object(form().action).fnPath ?? form().submitFnPath ?? form().fnPath ?? "");
  const supported = () => fields().length && submit() && fields().every(f => f.key && !String(f.kind).includes("captcha"));
  void pluginFormCall(plugin.uuid, login ? "getLoginBundle" : "getSettingsBundle").then(reply => {
    if (!active) return;
    const data = object(reply.data);
    values.set(login ? {} : object(data.values));
    form.set(object(reply.scheme ?? data.scheme));
    if (login && !supported()) message.set(tr("rossi.no_form"));
    if (!login && !list(form().sections).length) message.set(tr("rossi.no_settings"));
  }).catch(() => {
    if (active) message.set(login ? tr("rossi.form_error") : tr("rossi.settings_error"));
  }).finally(() => { if (active) busy.set(false); });

  const commit = async (field: Row, value: unknown) => {
    if (busy()) return;
    busy.set(true);
    try {
      await savePluginField(plugin.uuid, field, value);
      if (!active) return;
      values.set({...values(), [String(field.key)]:value});
      message.set(tr("rossi.saved"));
    } catch {
      if (active) message.set(tr("rossi.rejected"));
    } finally { if (active) busy.set(false); }
  };
  const signIn = async () => {
    if (busy() || !supported()) return;
    const data = values();
    if (fields().some(f => f.required && !String(data[String(f.key)] ?? "").trim())) {
      message.set(tr("rossi.required"));
      return;
    }
    busy.set(true);
    try {
      await pluginFormCall(plugin.uuid, submit(), {...data, values:data});
      if (active) props.onClose();
    } catch {
      if (active) message.set(tr("rossi.login_error"));
    } finally { if (active) busy.set(false); }
  };

  const renderField = (field: Row) => {
    const key = String(field.key ?? "");
    if (!key) return null;
    const label = String(field.label ?? key);
    const kind = String(field.kind ?? "text");
    const current = () => values()[key] ?? field.defaultValue ?? "";
    const multi = kind === "multiChoice";
    if (kind === "switch" && !login) return (
      <View class="flex-row justify-between items-center">
        <Text style={{color:c().onSurface}}>{label}</Text>
        <Switch checked={current() === true} disabled={busy()} onChange={e => void commit(field,e.checked)} />
      </View>
    );
    if (!login && (multi || kind === "select" || kind === "choice")) return (
      <View class="flex-col gap-2">
        <Text style={{color:c().onSurface}}>{label}</Text>
        <View class="flex-row flex-wrap gap-2">
          {list(field.options).map(option => {
            const item = object(option);
            const value = item.value ?? option;
            const selected = () => multi ? list(current()).includes(value) : current() === value;
            return <Chip label={String(item.label ?? value)} selected={selected()}
              onPress={() => void commit(field, !multi ? value : selected()
                ? list(current()).filter(v => v !== value) : [...list(current()),value])} />;
          })}
        </View>
      </View>
    );
    return (
      <View class="flex-row items-center gap-2">
        <TextField style={{flex:1}} label={label} value={String(current())}
          masked={/password|secret|token|cookie/i.test(kind + " " + key)}
          placeholder={String(field.placeholder ?? "")}
          onChange={e => values.set({...values(),[key]:e.value})} />
        {!login ? <Button size="small" label={tr("rossi.save")} disabled={busy()} onPress={() => void commit(field,current())} /> : null}
      </View>
    );
  };
  const content = <View testID="rossi-plugin-form" class="flex-col rounded-[20px] p-4 gap-3"
        style={{width:"100%",maxWidth:props.inline?800:540,maxHeight:props.inline?"100%":"85%",backgroundColor:props.inline ? material.content(c().surface) : material.paint("overlay", c().surface)}}>
        <Text style={{fontSize:18,fontWeight:"700",color:c().onSurface}}>{plugin.name} · {login ? tr("rossi.login") : tr("rossi.settings")}</Text>
        <Scroll style={{flexShrink:1}}>
          <View class="flex-col gap-3">
            {login ? (supported() ? fields().map(renderField) : null) : list(form().sections).map(raw =>
              <View class="flex-col gap-3">
                <Text style={{color:c().primary}}>{String(object(raw).title ?? "")}</Text>
                {list(object(raw).fields).map(item => renderField(object(item)))}
              </View>)}
          </View>
        </Scroll>
        {busy() || message() ? <Text style={{color:c().onSurfaceVariant}}>{busy() ? tr("rossi.busy") : message()}</Text> : null}
        <View class="flex-row justify-end gap-2">
          <Button variant="text" testID="rossi-plugin-form-close" label={tr("rossi.close")} onPress={props.onClose}/>
          {login && supported() ? <Button label={tr("rossi.login")} disabled={busy()} onPress={() => void signIn()}/> : null}
        </View>
      </View>;
  if (props.inline) return <View class="flex-1 items-center p-4">{content}</View>;
  return <Overlay onCancel={() => {props.onClose(); return true;}} style={{top:0,bottom:0,left:0,right:0}}>
    <View class="flex-1 justify-center items-center p-4" style={{backgroundColor:"#00000066"}}>{content}</View>
  </Overlay>;
}
