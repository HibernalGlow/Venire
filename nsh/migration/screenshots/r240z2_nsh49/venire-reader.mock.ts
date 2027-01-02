export const Reader = {
  open: async () => JSON.stringify({ ok: true }),
  close: async () => JSON.stringify({ ok: true }),
  state: () => JSON.stringify({ ok: true, data: {} }),
};
