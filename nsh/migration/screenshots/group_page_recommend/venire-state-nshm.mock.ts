export const StateFacade = {
  widgetBoard(_payloadJson: string): string {
    return JSON.stringify([]);
  },
  cardConfig(_payloadJson: string): string {
    return JSON.stringify({});
  },
  dispatchJson(_method: string, _payloadJson: string): Promise<string> {
    return Promise.resolve(JSON.stringify({ ok: true, data: {} }));
  },
};
