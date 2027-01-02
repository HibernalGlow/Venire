export const Reader = {
  open: async () => JSON.stringify({ ok: true }),
  close: async () => JSON.stringify({ ok: true }),
  status: () => JSON.stringify({ ok: true }),
};
