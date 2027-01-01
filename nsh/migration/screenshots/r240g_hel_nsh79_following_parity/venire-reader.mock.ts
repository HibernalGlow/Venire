export const Reader = {
  open: async () => ({ ok: true }),
  close: async () => ({ ok: true }),
  status: async () => ({ ok: true, state: "idle" }),
  probe: async () => ({ ok: true }),
};
