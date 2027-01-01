export const Reader: Record<string, (...args: unknown[]) => string> = new Proxy(
  {},
  {
    get() {
      return () => JSON.stringify({ ok: true, value: null });
    },
  },
);
