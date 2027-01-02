export const StateFacade = {
  dispatch: async () => JSON.stringify({ ok: true, revision: 1, data: {} }),
  snapshot: () => JSON.stringify({ ok: true, revision: 1, data: {} }),
  readSlice: () => JSON.stringify({ ok: true, revision: 1, data: {} }),
  subscribe: () => () => {},
};
