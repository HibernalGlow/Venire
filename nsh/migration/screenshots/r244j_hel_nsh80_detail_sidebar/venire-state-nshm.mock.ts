export const StateFacade = {
  async dispatchJson(_method: string, _payloadJson: string): Promise<string> {
    return JSON.stringify({ ok: true, data: {} });
  },
  detailPanel(request: string): string {
    let op = "";
    try {
      op = String(JSON.parse(request)?.op ?? "");
    } catch {
      op = "";
    }
    if (op === "tabs") {
      return JSON.stringify({
        snapshot: { revision: 1, data: { pending: 0 } },
        output: {
          ids: [],
          activeId: null,
          context: "recommend",
          selected: [],
          canCloseOthers: false,
          canCloseRight: false,
          canCloseAll: false,
        },
      });
    }
    return JSON.stringify({
      snapshot: { revision: 1, data: { pending: 0 } },
      output: null,
    });
  },
  detailGestureCreate(): number {
    return 1;
  },
  detailGestureDispose(_handle: number): void {},
  detailGesture(_handle: number, _request: string): string {
    return "";
  },
  detailGestureSample(_handle: number, _dx: number, _dy: number, _time: number, _end: boolean): string {
    return "";
  },
};
