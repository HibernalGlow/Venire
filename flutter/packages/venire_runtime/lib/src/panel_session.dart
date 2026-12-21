import 'package:venire_contracts/venire_contracts.dart';

/// One input owner per embedded route. Pending reads never outlive their view.
/// Service-owned transfers (downloads, plugin tasks) are never registered here.
final class PanelSession {
  PanelSession(String workspace, String view, this._revision)
    : owner = (workspaceId: workspace, viewId: view, generation: ++_next);
  static int _next = 0;
  final PanelOwner owner;
  String _revision;
  int _serial = 0;
  final _tasks = <PanelTicket, void Function()>{};
  bool _visible = true, _focused = false, _frame = false, _closed = false;
  bool get ready => !_closed && _visible && _focused && _frame;
  bool get closed => _closed;

  PanelTicket begin(void Function() cancel) {
    if (_closed || !_visible) throw StateError('Inactive view');
    final ticket = PanelTicket(owner, ++_serial, _revision);
    _tasks[ticket] = cancel;
    return ticket;
  }

  bool current(PanelTicket ticket) =>
      !_closed &&
      _visible &&
      _tasks.containsKey(ticket) &&
      ticket.owner == owner &&
      ticket.revision == _revision;

  bool complete(PanelTicket ticket) =>
      current(ticket) && _tasks.remove(ticket) != null;

  void cancel(PanelTicket ticket) => _tasks.remove(ticket)?.call();

  void frame(PanelTicket ticket) {
    if (current(ticket)) _frame = true;
  }

  void focus(bool value) {
    _focused = !_closed && _visible && value;
  }

  void hide() {
    _visible = _focused = _frame = false;
    _cancelAll();
  }

  void show(String revision) {
    if (_closed) return;
    if (_revision != revision) hide();
    _revision = revision;
    _visible = true;
  }

  bool back() {
    if (_closed || !_visible) return false;
    dispose();
    return true;
  }

  void dispose() {
    if (_closed) return;
    _closed = true;
    hide();
  }

  void _cancelAll() {
    final cancellations = _tasks.values.toList();
    _tasks.clear();
    for (final stop in cancellations) {
      try {
        stop();
      } catch (_) {
        // A failed adapter must not retain the other subscriptions.
      }
    }
  }
}
