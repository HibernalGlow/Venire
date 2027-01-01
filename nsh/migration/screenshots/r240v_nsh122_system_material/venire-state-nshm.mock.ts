const ZONES = ["window", "sidebar", "content", "canvas", "inspector", "overlay"] as const;

function makePalette(preset: string) {
  const map: Record<string, [number, number[]]> = {
    classic: [15, [100, 15, 100, 100, 100, 100]],
    native: [15, [15, 15, 35, 60, 25, 75]],
    custom: [15, [15, 15, 35, 60, 25, 75]],
    clear: [5, [5, 5, 15, 30, 15, 60]],
    immersive: [20, [20, 20, 45, 100, 40, 85]],
  };
  const [global, ops] = map[preset] ?? map.native;
  const zones: Record<string, { mode: string; opacity: number }> = {};
  ZONES.forEach((z, i) => {
    const op = ops[i];
    zones[z] = {
      mode: op === 100 ? "opaque" : op === global ? "follow" : "independent",
      opacity: op,
    };
  });
  return { global, zones };
}

export const StateFacade = {
  async dispatchJson(_method: string, _payloadJson: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  systemMaterial(payloadJson: string): string {
    const req = JSON.parse(payloadJson);
    let profile;
    try {
      if (req.saved) profile = JSON.parse(req.saved);
    } catch {}
    if (!profile || !profile.custom || !profile.custom.zones) {
      const custom = makePalette("classic");
      const g = Math.round(Math.max(0, Math.min(100, req.legacyOpacity ?? 15)));
      custom.global = g;
      custom.zones.sidebar.opacity = g;
      profile = {
        revision: 0,
        enabled: Boolean(req.legacyEnabled),
        preset: !req.legacyEnabled ? "native" : g === 15 ? "classic" : "custom",
        custom,
      };
    }
    const palette = profile.preset === "custom" ? profile.custom : makePalette(profile.preset);
    if (req.edit) {
      const e = req.edit;
      if (e.op === "enable") profile.enabled = e.enabled;
      else if (e.op === "choose") profile.preset = e.preset;
      else {
        const next = JSON.parse(JSON.stringify(palette));
        if (e.op === "global") next.global = Math.max(0, Math.min(100, e.opacity));
        else if (e.op === "followAll") ZONES.forEach(z => (next.zones[z].mode = "follow"));
        else if (e.op === "mode") next.zones[e.zone].mode = e.mode;
        else if (e.op === "opacity") next.zones[e.zone] = { mode: "independent", opacity: Math.max(0, Math.min(100, e.opacity)) };
        profile.custom = next;
        profile.preset = "custom";
      }
      profile.revision += 1;
    }
    const active = profile.preset === "custom" ? profile.custom : makePalette(profile.preset);
    const effective: Record<string, number> = {};
    ZONES.forEach(z => {
      const t = active.zones[z];
      effective[z] = t.mode === "follow" ? active.global : t.mode === "opaque" ? 100 : t.opacity;
    });
    return JSON.stringify({ profile, global: active.global, zones: active.zones, effective });
  },
};
export const DevLauncher = { available: () => false, requestReload: async () => false, launch: async () => ({ ok: false }) };
