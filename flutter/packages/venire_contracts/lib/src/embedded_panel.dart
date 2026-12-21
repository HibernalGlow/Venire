/// Each capability can be rolled back without changing another one.
enum MigrationSlot {
  files('files.read'),
  picker('image.single'),
  reader('reader.page'),
  presenter('reader.present'),
  ui('ui.panel');

  const MigrationSlot(this.capability);
  final String capability;
}

const panelProtocol = 1;

final class MigrationFlags {
  const MigrationFlags({
    this.files = false,
    this.picker = false,
    this.reader = false,
    this.presenter = false,
    this.ui = false,
  });

  static const configured = MigrationFlags(
    files: bool.fromEnvironment('VENIRE_SKWIR_FILES'),
    picker: bool.fromEnvironment('VENIRE_NSH_PICKER'),
    reader: bool.fromEnvironment('VENIRE_NSH_READER'),
    presenter: bool.fromEnvironment('VENIRE_NSH_PRESENTER'),
    ui: bool.fromEnvironment('VENIRE_NSH_UI'),
  );

  final bool files, picker, reader, presenter, ui;
  bool enabled(MigrationSlot slot) => switch (slot) {
    MigrationSlot.files => files,
    MigrationSlot.picker => picker,
    MigrationSlot.reader => reader,
    MigrationSlot.presenter => presenter,
    MigrationSlot.ui => ui,
  };

  bool admits(
    MigrationSlot slot,
    int version,
    Iterable<Object?> capabilities,
  ) =>
      enabled(slot) &&
      version == panelProtocol &&
      capabilities.contains(slot.capability);

  /// Resolve before entering the service. Never replay a failed write.
  T resolve<T>(
    MigrationSlot slot, {
    required T legacy,
    required T candidate,
    required int version,
    required Iterable<Object?> capabilities,
  }) => admits(slot, version, capabilities) ? candidate : legacy;
}

typedef PanelOwner = ({String workspaceId, String viewId, int generation});
typedef ImageRef = ({String id, String name});
typedef ReadPage = ({String sourceRef, String pageRef, String revision});

enum PanelEvent { frame, select, back, failed }

final class PanelTicket {
  const PanelTicket(this.owner, this.requestId, this.revision);
  final PanelOwner owner;
  final int requestId;
  final String revision;

  Map<String, Object> toMap() => {
    'workspaceId': owner.workspaceId,
    'viewId': owner.viewId,
    'generation': owner.generation,
    'requestId': requestId,
    'revision': revision,
  };

  bool matches(Object? value) =>
      value is Map && toMap().entries.every((e) => value[e.key] == e.value);
}

final class PanelReceipt {
  const PanelReceipt(this.kind, this.id);
  final PanelEvent kind;
  final String? id;

  static PanelReceipt? decode(
    Object? raw,
    PanelTicket ticket,
    MigrationFlags flags,
    MigrationSlot slot,
  ) {
    if (raw is! Map || !ticket.matches(raw['ticket'])) return null;
    if (raw case {
      'protocolVersion': int version,
      'capabilities': List caps,
      'kind': String kind,
    }) {
      if (flags.admits(slot, version, caps)) {
        for (final event in PanelEvent.values) {
          if (event.name != kind) continue;
          final id = raw['id'];
          if (event == PanelEvent.select && id is! String) break;
          return PanelReceipt(event, id is String ? id : null);
        }
      }
    }
    return const PanelReceipt(PanelEvent.failed, null);
  }
}
