/**
 * Flutter -> NSH 1:1 parity models for `venire_settings_kit`:
 * - freya_platform_storage_bridge.dart
 * - venire_setting_entry.dart
 * - venire_settings_action_stage.dart
 * - venire_settings_section.dart
 *
 * Pure TypeScript module (no JSX, no undefined theme tokens, no no-op stubs).
 */

export type SettingWidgetSpan = 'compact1x1' | 'wide2x1' | 'medium2x2';
export type SettingLivePreviewPlacement = 'auto' | 'inline' | 'callout';
export type SettingLivePreviewInteraction = 'editor' | 'toggle' | 'cycle';
export type SettingIconDescriptor = string;
export type SettingEditorBuilder<TNode = unknown> = (context?: unknown) => TNode;
export type SettingWidgetBuilder<TNode = unknown> = (
  context: unknown,
  scope: unknown,
) => TNode;

export interface FreyaStorageMethodChannel {
  invokeMethod<T = unknown>(
    method: string,
    args?: Record<string, unknown>,
  ): Promise<T | null | undefined>;
}

interface FreyaStorageHostGlobal {
  __FREYA_STORAGE_BRIDGE__?: FreyaStorageMethodChannel;
  __FREYA_IS_ANDROID__?: boolean;
}

function readHostGlobal(): FreyaStorageHostGlobal {
  return globalThis as unknown as FreyaStorageHostGlobal;
}

function detectAndroidPlatform(): boolean {
  const host = readHostGlobal();
  if (typeof host.__FREYA_IS_ANDROID__ === 'boolean') {
    return host.__FREYA_IS_ANDROID__;
  }
  if (typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string') {
    return /android/i.test(navigator.userAgent);
  }
  return false;
}

function listEqual<T>(
  a: readonly T[],
  b: readonly T[],
  eq: (left: T, right: T) => boolean = (l, r) => Object.is(l, r),
): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!eq(a[i], b[i])) return false;
  }
  return true;
}

function toIntOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.trunc(value)
    : 0;
}

// ---------------------------------------------------------------------------
// freya_platform_storage_bridge.dart
// ---------------------------------------------------------------------------

/** Result returned when the user selects a custom SAF tree on Android. */
export class FreyaSafTreeSelection {
  readonly treeUri: string;
  readonly displayName: string;
  readonly permissionOk: boolean;

  constructor(params: {
    treeUri: string;
    displayName: string;
    permissionOk: boolean;
  }) {
    this.treeUri = params.treeUri;
    this.displayName = params.displayName;
    this.permissionOk = params.permissionOk;
  }

  static fromMap(raw: Record<string, unknown>): FreyaSafTreeSelection {
    return new FreyaSafTreeSelection({
      treeUri: typeof raw['treeUri'] === 'string' ? raw['treeUri'] : '',
      displayName:
        typeof raw['displayName'] === 'string' ? raw['displayName'] : 'Freya',
      permissionOk: raw['permissionOk'] !== false,
    });
  }
}

/** Result returned after atomic MediaStore publishing on Android. */
export class FreyaMediaStorePublishResult {
  readonly contentUri: string;
  readonly bytesWritten: number;
  readonly relativePath: string;
  readonly path?: string;

  constructor(params: {
    contentUri: string;
    bytesWritten: number;
    relativePath: string;
    path?: string;
  }) {
    this.contentUri = params.contentUri;
    this.bytesWritten = params.bytesWritten;
    this.relativePath = params.relativePath;
    this.path = params.path;
  }

  static fromMap(raw: Record<string, unknown>): FreyaMediaStorePublishResult {
    return new FreyaMediaStorePublishResult({
      contentUri: typeof raw['contentUri'] === 'string' ? raw['contentUri'] : '',
      bytesWritten: toIntOrZero(raw['bytesWritten']),
      relativePath:
        typeof raw['relativePath'] === 'string' ? raw['relativePath'] : '',
      path: typeof raw['path'] === 'string' ? raw['path'] : undefined,
    });
  }
}

/** Result returned after atomic SAF document publishing on Android. */
export class FreyaSafPublishResult {
  readonly documentUri: string;
  readonly bytesWritten: number;

  constructor(params: { documentUri: string; bytesWritten: number }) {
    this.documentUri = params.documentUri;
    this.bytesWritten = params.bytesWritten;
  }

  static fromMap(raw: Record<string, unknown>): FreyaSafPublishResult {
    return new FreyaSafPublishResult({
      documentUri:
        typeof raw['documentUri'] === 'string' ? raw['documentUri'] : '',
      bytesWritten: toIntOrZero(raw['bytesWritten']),
    });
  }
}

/**
 * Platform channel bridge to Android's `FreyaStorageBridge` (`com.hibernalglow.freya/storage`).
 * On non-Android platforms (macOS/Windows/Linux/iOS), Android-only operations gracefully return null/false/0.
 */
export class FreyaPlatformStorageBridge {
  static readonly channelName = 'com.hibernalglow.freya/storage';

  static readonly defaultChannel: FreyaStorageMethodChannel = {
    async invokeMethod<T = unknown>(
      method: string,
      args?: Record<string, unknown>,
    ): Promise<T | null | undefined> {
      const bridge = readHostGlobal().__FREYA_STORAGE_BRIDGE__;
      if (!bridge) return null;
      return bridge.invokeMethod<T>(method, args);
    },
  };

  private readonly channel: FreyaStorageMethodChannel;
  private readonly forceAndroidForTest?: boolean;

  constructor(options?: {
    channel?: FreyaStorageMethodChannel;
    forceAndroidForTest?: boolean;
  }) {
    this.channel = options?.channel ?? FreyaPlatformStorageBridge.defaultChannel;
    this.forceAndroidForTest = options?.forceAndroidForTest;
  }

  private get isAndroid(): boolean {
    return this.forceAndroidForTest ?? detectAndroidPlatform();
  }

  async pickSafTree(): Promise<FreyaSafTreeSelection | null> {
    if (!this.isAndroid) return null;
    const raw = await this.channel.invokeMethod<Record<string, unknown>>(
      'pickSafTree',
    );
    if (!raw) return null;
    const selection = FreyaSafTreeSelection.fromMap(raw);
    return selection.treeUri.length === 0 ? null : selection;
  }

  async checkSafPermission(treeUri: string): Promise<boolean> {
    const trimmed = treeUri.trim();
    if (!this.isAndroid || trimmed.length === 0) return false;
    const ok = await this.channel.invokeMethod<boolean>('checkSafPermission', {
      treeUri: trimmed,
    });
    return ok === true;
  }

  async ensureMediaStoreDirectory(relativePath: string): Promise<string | null> {
    const prepared = await this.prepareMediaStoreDirectory(relativePath);
    return prepared?.relativePath ?? null;
  }

  async prepareMediaStoreDirectory(
    relativePath: string,
  ): Promise<{ relativePath: string; writablePath: string | null } | null> {
    if (!this.isAndroid) return null;
    const raw = await this.channel.invokeMethod<Record<string, unknown>>(
      'ensureMediaStoreDirectory',
      { relativePath },
    );
    const created = raw?.['relativePath'];
    if (typeof created !== 'string' || created.length === 0) return null;
    const path = raw?.['writablePath'];
    const writablePath =
      typeof path === 'string' &&
      path.startsWith('/') &&
      path.endsWith(`/${created}`)
        ? path
        : null;
    return { relativePath: created, writablePath };
  }

  async publishToMediaStore(params: {
    stagedPath: string;
    collection: string;
    relativePath: string;
    fileName: string;
    mimeType: string;
  }): Promise<FreyaMediaStorePublishResult | null> {
    if (!this.isAndroid) return null;
    const raw = await this.channel.invokeMethod<Record<string, unknown>>(
      'publishToMediaStore',
      {
        stagedPath: params.stagedPath,
        collection: params.collection,
        relativePath: params.relativePath,
        fileName: params.fileName,
        mimeType: params.mimeType,
      },
    );
    if (!raw) return null;
    return FreyaMediaStorePublishResult.fromMap(raw);
  }

  async publishToSafTree(params: {
    stagedPath: string;
    treeUri: string;
    relativePath: string;
    fileName: string;
    mimeType: string;
  }): Promise<FreyaSafPublishResult | null> {
    if (!this.isAndroid) return null;
    const raw = await this.channel.invokeMethod<Record<string, unknown>>(
      'publishToSafTree',
      {
        stagedPath: params.stagedPath,
        treeUri: params.treeUri,
        relativePath: params.relativePath,
        fileName: params.fileName,
        mimeType: params.mimeType,
      },
    );
    if (!raw) return null;
    return FreyaSafPublishResult.fromMap(raw);
  }

  async rescanMediaPaths(paths: readonly string[]): Promise<number> {
    if (!this.isAndroid) return 0;
    const clean = paths.map((p) => p.trim()).filter((p) => p.length > 0);
    if (clean.length === 0) return 0;
    const raw = await this.channel.invokeMethod<Record<string, unknown>>(
      'rescanMediaPaths',
      { paths: clean },
    );
    return toIntOrZero(raw?.['scannedCount']);
  }
}

// ---------------------------------------------------------------------------
// venire_setting_entry.dart
// ---------------------------------------------------------------------------

/** 小组件化自动降级渲染用的离散选项描述。 */
export class VenireSettingChoiceOption {
  readonly value: string;
  readonly label: string;
  readonly icon?: SettingIconDescriptor;

  constructor(params: {
    value: string;
    label: string;
    icon?: SettingIconDescriptor;
  }) {
    this.value = params.value;
    this.label = params.label;
    this.icon = params.icon;
  }
}

/** 小组件化自动降级渲染用的选项组规格。 */
export class VenireSettingChoiceSpec {
  readonly value: string;
  readonly options: readonly VenireSettingChoiceOption[];
  readonly onChanged: (value: string) => void;

  constructor(params: {
    value: string;
    options: readonly VenireSettingChoiceOption[];
    onChanged: (value: string) => void;
  }) {
    this.value = params.value;
    this.options = Object.freeze([...params.options]);
    this.onChanged = params.onChanged;
  }
}

/** 小组件化自动降级渲染用的数值滑块规格。 */
export class VenireSettingSliderSpec {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly onChanged: (value: number) => void;
  readonly divisions?: number;
  readonly unit: string;
  readonly formatValue?: (value: number) => string;

  constructor(params: {
    value: number;
    min: number;
    max: number;
    onChanged: (value: number) => void;
    divisions?: number;
    unit?: string;
    formatValue?: (value: number) => string;
  }) {
    this.value = params.value;
    this.min = params.min;
    this.max = params.max;
    this.onChanged = params.onChanged;
    this.divisions = params.divisions;
    this.unit = params.unit ?? '';
    this.formatValue = params.formatValue;
  }

  formattedValue(): string {
    if (this.formatValue) return this.formatValue(this.value);
    const numText =
      Math.abs(this.value - Math.round(this.value)) < 1e-6
        ? `${Math.round(this.value)}`
        : this.value.toFixed(1);
    return this.unit.length === 0 ? numText : `${numText}${this.unit}`;
  }
}

export interface VenireLivePreviewItemSnapshot {
  readonly id: string;
  readonly entryId: string;
  readonly icon: SettingIconDescriptor;
  readonly label: string;
  readonly visible: boolean;
  readonly onVisibleChanged?: (visible: boolean) => void;
  readonly editorBuilder: SettingEditorBuilder;
  readonly placement: SettingLivePreviewPlacement;
  readonly interaction: SettingLivePreviewInteraction;
  readonly onCycle?: () => void;
  readonly description?: string;
  readonly accentColor?: string;
  readonly importance: number;
  readonly bentoWeight?: number;
}

/** 单项具体设置的单一真源描述（ADR-0029）。 */
export class VenireSettingEntry {
  static readonly settingWidgetIdPrefix = 'setting:';
  static readonly recentSettingsWidgetId = 'settings:recent';
  static readonly frequentSettingsWidgetId = 'settings:frequent';

  readonly id: string;
  readonly keys: readonly string[];
  readonly label: string;
  readonly subtitle?: string;
  readonly description?: string;
  readonly sectionLabel?: string;
  readonly keywords: readonly string[];
  readonly icon: SettingIconDescriptor;
  readonly editorBuilder: SettingEditorBuilder;
  readonly widgetBuilder?: SettingWidgetBuilder;
  readonly supportedSpans: readonly SettingWidgetSpan[];
  readonly defaultSpan: SettingWidgetSpan;
  readonly visible?: boolean;
  readonly onVisibleChanged?: (visible: boolean) => void;
  readonly previewPlacement: SettingLivePreviewPlacement;
  readonly previewInteraction: SettingLivePreviewInteraction;
  readonly onCycle?: () => void;
  readonly accentColor?: string;
  readonly importance: number;
  readonly bentoWeight?: number;
  readonly choiceSpec?: VenireSettingChoiceSpec;
  readonly sliderSpec?: VenireSettingSliderSpec;
  readonly onOpenInSettings?: () => void;

  constructor(params: {
    id: string;
    keys: readonly string[];
    label: string;
    icon: SettingIconDescriptor;
    editorBuilder: SettingEditorBuilder;
    subtitle?: string;
    description?: string;
    sectionLabel?: string;
    keywords?: readonly string[];
    widgetBuilder?: SettingWidgetBuilder;
    supportedSpans?: readonly SettingWidgetSpan[];
    defaultSpan?: SettingWidgetSpan;
    visible?: boolean;
    onVisibleChanged?: (visible: boolean) => void;
    previewPlacement?: SettingLivePreviewPlacement;
    previewInteraction?: SettingLivePreviewInteraction;
    onCycle?: () => void;
    accentColor?: string;
    importance?: number;
    bentoWeight?: number;
    choiceSpec?: VenireSettingChoiceSpec;
    sliderSpec?: VenireSettingSliderSpec;
    onOpenInSettings?: () => void;
  }) {
    this.id = params.id;
    this.keys = Object.freeze([...params.keys]);
    this.label = params.label;
    this.subtitle = params.subtitle;
    this.description = params.description;
    this.sectionLabel = params.sectionLabel;
    this.keywords = Object.freeze([...(params.keywords ?? [])]);
    this.icon = params.icon;
    this.editorBuilder = params.editorBuilder;
    this.widgetBuilder = params.widgetBuilder;
    this.supportedSpans = Object.freeze([
      ...(params.supportedSpans ?? ['compact1x1', 'wide2x1', 'medium2x2']),
    ]);
    this.defaultSpan = params.defaultSpan ?? 'wide2x1';
    this.visible = params.visible;
    this.onVisibleChanged = params.onVisibleChanged;
    this.previewPlacement = params.previewPlacement ?? 'auto';
    this.previewInteraction = params.previewInteraction ?? 'editor';
    this.onCycle = params.onCycle;
    this.accentColor = params.accentColor;
    this.importance = params.importance ?? 1;
    this.bentoWeight = params.bentoWeight;
    this.choiceSpec = params.choiceSpec;
    this.sliderSpec = params.sliderSpec;
    this.onOpenInSettings = params.onOpenInSettings;
  }

  get widgetId(): string {
    return `${VenireSettingEntry.settingWidgetIdPrefix}${this.id}`;
  }

  static isSettingWidgetId(widgetId: string): boolean {
    return (
      widgetId.startsWith(VenireSettingEntry.settingWidgetIdPrefix) &&
      widgetId.length > VenireSettingEntry.settingWidgetIdPrefix.length
    );
  }

  static entryIdFromWidgetId(widgetId: string): string | null {
    return VenireSettingEntry.isSettingWidgetId(widgetId)
      ? widgetId.slice(VenireSettingEntry.settingWidgetIdPrefix.length)
      : null;
  }

  static isActivityWidgetId(widgetId: string): boolean {
    return (
      widgetId === VenireSettingEntry.recentSettingsWidgetId ||
      widgetId === VenireSettingEntry.frequentSettingsWidgetId
    );
  }

  toLivePreviewItem(anchorId?: string): VenireLivePreviewItemSnapshot {
    return {
      id: anchorId ?? this.id,
      entryId: this.id,
      icon: this.icon,
      label: this.label,
      visible: this.visible ?? true,
      onVisibleChanged: this.onVisibleChanged,
      editorBuilder: this.editorBuilder,
      placement: this.previewPlacement,
      interaction: this.previewInteraction,
      onCycle: this.onCycle,
      description: this.description,
      accentColor: this.accentColor,
      importance: this.importance,
      bentoWeight: this.bentoWeight,
    };
  }
}

// ---------------------------------------------------------------------------
// venire_settings_action_stage.dart
// ---------------------------------------------------------------------------

export interface VenireSettingsActionNodeViewModel {
  readonly title: string;
  readonly icon: SettingIconDescriptor;
  readonly value: string;
  readonly selected: boolean;
  readonly surfaceRole: 'secondaryContainer' | 'surfaceContainer';
  readonly borderRadius: number;
  readonly elevation: number;
  readonly padding: {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
  };
  readonly trailingIcon: 'expand_less' | 'expand_more' | null;
  readonly maxValueLines: number;
  readonly role?: 'button';
  readonly accessibilityLabel: string;
  readonly accessibilityState: {
    readonly selected: boolean;
    readonly expanded?: boolean;
  };
  readonly controls?: unknown;
  readonly onOpen?: () => void;
}

/** Model & view-model adapter matching Flutter's `VenireSettingsActionNode`. */
export class VenireSettingsActionNode {
  readonly title: string;
  readonly value: string;
  readonly icon: SettingIconDescriptor;
  readonly selected: boolean;
  readonly onOpen?: () => void;
  readonly controls?: unknown;

  constructor(params: {
    title: string;
    icon: SettingIconDescriptor;
    value: string;
    selected: boolean;
    onOpen?: () => void;
    controls?: unknown;
  }) {
    this.title = params.title;
    this.icon = params.icon;
    this.value = params.value;
    this.selected = params.selected;
    this.onOpen = params.onOpen;
    this.controls = params.controls;
  }

  triggerOpen(): void {
    this.onOpen?.();
  }

  buildViewModel(): VenireSettingsActionNodeViewModel {
    const hasAction = typeof this.onOpen === 'function';
    return {
      title: this.title,
      icon: this.icon,
      value: this.value,
      selected: this.selected,
      surfaceRole: this.selected ? 'secondaryContainer' : 'surfaceContainer',
      borderRadius: 22,
      elevation: 0,
      padding: { left: 12, top: 8, right: 10, bottom: 10 },
      trailingIcon: hasAction
        ? this.selected
          ? 'expand_less'
          : 'expand_more'
        : null,
      maxValueLines: 2,
      role: hasAction ? 'button' : undefined,
      accessibilityLabel:
        this.value.length > 0 ? `${this.title}：${this.value}` : this.title,
      accessibilityState: hasAction
        ? { selected: this.selected, expanded: this.selected }
        : { selected: this.selected },
      controls: this.controls,
      onOpen: this.onOpen,
    };
  }
}

export type VenireStageStep = {
  readonly id: string;
  readonly icon: SettingIconDescriptor;
  readonly label: string;
};

export interface VenireSettingsFlowStepLayout {
  readonly index: number;
  readonly step: VenireStageStep;
  readonly containerColorRole:
    | 'primaryContainer'
    | 'tertiaryContainer'
    | 'secondaryContainer';
  readonly onContainerColorRole:
    | 'onPrimaryContainer'
    | 'onTertiaryContainer'
    | 'onSecondaryContainer';
  readonly linkedTargetId: string | null;
}

export interface VenireSettingsFlowLayout {
  readonly vertical: boolean;
  readonly orientation: 'vertical' | 'horizontal';
  readonly directionIcon: SettingIconDescriptor;
  readonly connectorQuarterTurns: 0 | 1;
  readonly connectorColorRole: 'onSurfaceVariant';
  readonly steps: readonly VenireSettingsFlowStepLayout[];
}

const FLOW_TONES = [
  ['primaryContainer', 'onPrimaryContainer'],
  ['tertiaryContainer', 'onTertiaryContainer'],
  ['secondaryContainer', 'onSecondaryContainer'],
] as const;

/** A responsive sequence of live preview targets matching Flutter's `VenireSettingsFlow`. */
export class VenireSettingsFlow {
  readonly steps: readonly VenireStageStep[];
  readonly direction: SettingIconDescriptor;
  readonly linkTargets: boolean;

  constructor(params: {
    steps: readonly VenireStageStep[];
    direction?: SettingIconDescriptor;
    linkTargets?: boolean;
  }) {
    this.steps = Object.freeze(params.steps.map((s) => ({ ...s })));
    this.direction = params.direction ?? 'arrow_forward';
    this.linkTargets = params.linkTargets ?? true;
  }

  isVertical(maxWidth: number): boolean {
    const count = this.steps.length;
    if (count === 0) return false;
    return maxWidth < count * 76 + (count - 1) * 20;
  }

  resolveLayout(maxWidth: number): VenireSettingsFlowLayout {
    const vertical = this.isVertical(maxWidth);
    const steps: VenireSettingsFlowStepLayout[] = this.steps.map((step, i) => {
      const tone = FLOW_TONES[i % FLOW_TONES.length];
      return {
        index: i,
        step,
        containerColorRole: tone[0],
        onContainerColorRole: tone[1],
        linkedTargetId: this.linkTargets ? step.id : null,
      };
    });
    return {
      vertical,
      orientation: vertical ? 'vertical' : 'horizontal',
      directionIcon: this.direction,
      connectorQuarterTurns: vertical ? 1 : 0,
      connectorColorRole: 'onSurfaceVariant',
      steps,
    };
  }
}

// ---------------------------------------------------------------------------
// venire_settings_section.dart
// ---------------------------------------------------------------------------

export interface VenireSettingSectionSpecInit {
  id: string;
  title: string;
  subtitle?: string;
  keywords?: readonly string[];
  icon?: SettingIconDescriptor;
  iconToken?: unknown;
}

/** 页内二级分组（或关键设置块）的元数据描述。 */
export class VenireSettingSectionSpec {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly keywords: readonly string[];
  readonly icon?: SettingIconDescriptor;
  readonly iconToken?: unknown;

  constructor(params: VenireSettingSectionSpecInit) {
    this.id = params.id;
    this.title = params.title;
    this.subtitle = params.subtitle ?? '';
    this.keywords = Object.freeze([...(params.keywords ?? [])]);
    this.icon = params.icon;
    this.iconToken = params.iconToken;
  }

  matchesQuery(normalizedQuery: string): boolean {
    const q = normalizedQuery.trim().toLowerCase();
    if (q.length === 0) return true;
    const tokens = q.split(/\s+/).filter((t) => t.length > 0);
    if (tokens.length === 0) return true;
    const haystack = `${this.title.toLowerCase()} ${this.subtitle.toLowerCase()} ${this.keywords.join(' ').toLowerCase()} ${this.id.toLowerCase()}`;
    return tokens.every((token) => haystack.includes(token));
  }

  matchedKeyword(normalizedQuery: string): string | null {
    const q = normalizedQuery.trim().toLowerCase();
    if (q.length === 0) return null;
    if (this.title.toLowerCase().includes(q)) return null;
    for (const keyword of this.keywords) {
      if (keyword.toLowerCase().includes(q)) return keyword;
    }
    if (this.subtitle.toLowerCase().includes(q)) return this.subtitle;
    return null;
  }

  copyWith(patch: Partial<VenireSettingSectionSpecInit>): VenireSettingSectionSpec {
    return new VenireSettingSectionSpec({
      id: patch.id ?? this.id,
      title: patch.title ?? this.title,
      subtitle: patch.subtitle ?? this.subtitle,
      keywords: patch.keywords ?? this.keywords,
      icon: patch.icon ?? this.icon,
      iconToken: patch.iconToken ?? this.iconToken,
    });
  }

  equals(other: VenireSettingSectionSpec | null | undefined): boolean {
    if (!other) return false;
    if (this === other) return true;
    return (
      other.id === this.id &&
      other.title === this.title &&
      other.subtitle === this.subtitle &&
      listEqual(other.keywords, this.keywords) &&
      other.icon === this.icon &&
      other.iconToken === this.iconToken
    );
  }
}

export class SettingValueNotifier<T> {
  private current: T;
  private readonly listeners = new Set<(value: T) => void>();

  constructor(initial: T) {
    this.current = initial;
  }

  get value(): T {
    return this.current;
  }

  set value(next: T) {
    if (Object.is(this.current, next)) return;
    this.current = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  addListener(listener: (value: T) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  removeListener(listener: (value: T) => void): void {
    this.listeners.delete(listener);
  }

  dispose(): void {
    this.listeners.clear();
  }
}

/** 跨双栏/单栏的页内分组同步桥。 */
export class VenireSettingDetailBridge {
  private readonly activeSectionByPage = new Map<
    string,
    SettingValueNotifier<string | null>
  >();
  private readonly sectionsByPage = new Map<
    string,
    SettingValueNotifier<readonly VenireSettingSectionSpec[]>
  >();

  activeSectionNotifier(pageId: string): SettingValueNotifier<string | null> {
    let notifier = this.activeSectionByPage.get(pageId);
    if (!notifier) {
      notifier = new SettingValueNotifier<string | null>(null);
      this.activeSectionByPage.set(pageId, notifier);
    }
    return notifier;
  }

  sectionsNotifier(
    pageId: string,
  ): SettingValueNotifier<readonly VenireSettingSectionSpec[]> {
    let notifier = this.sectionsByPage.get(pageId);
    if (!notifier) {
      notifier = new SettingValueNotifier<readonly VenireSettingSectionSpec[]>([]);
      this.sectionsByPage.set(pageId, notifier);
    }
    return notifier;
  }

  updateActiveSection(pageId: string, sectionId: string | null): void {
    const notifier = this.activeSectionNotifier(pageId);
    if (notifier.value !== sectionId) {
      notifier.value = sectionId;
    }
  }

  updateSections(
    pageId: string,
    sections: readonly VenireSettingSectionSpec[],
  ): void {
    const notifier = this.sectionsNotifier(pageId);
    if (!listEqual(notifier.value, sections, (a, b) => a.equals(b))) {
      notifier.value = Object.freeze([...sections]);
    }
  }

  dispose(): void {
    for (const notifier of this.activeSectionByPage.values()) {
      notifier.dispose();
    }
    for (const notifier of this.sectionsByPage.values()) {
      notifier.dispose();
    }
    this.activeSectionByPage.clear();
    this.sectionsByPage.clear();
  }
}

/** 双栏详情页作用域。 */
export class VenireSettingDetailScope {
  private static readonly scopeStack: VenireSettingDetailScope[] = [];

  readonly pageId?: string;
  readonly declaredSections: readonly VenireSettingSectionSpec[];
  readonly bridge?: VenireSettingDetailBridge;

  constructor(params?: {
    pageId?: string;
    declaredSections?: readonly VenireSettingSectionSpec[];
    bridge?: VenireSettingDetailBridge;
  }) {
    this.pageId = params?.pageId;
    this.declaredSections = Object.freeze([
      ...(params?.declaredSections ?? []),
    ]);
    this.bridge = params?.bridge;
  }

  static isEmbedded(context?: VenireSettingDetailScope | null): boolean {
    return (context ?? VenireSettingDetailScope.maybeOf()) !== null;
  }

  static maybeOf(
    context?: VenireSettingDetailScope | null,
  ): VenireSettingDetailScope | null {
    if (context) return context;
    const stack = VenireSettingDetailScope.scopeStack;
    return stack.length > 0 ? stack[stack.length - 1] : null;
  }

  static withScope<T>(scope: VenireSettingDetailScope, fn: () => T): T {
    VenireSettingDetailScope.scopeStack.push(scope);
    try {
      return fn();
    } finally {
      VenireSettingDetailScope.scopeStack.pop();
    }
  }

  updateShouldNotify(oldScope: VenireSettingDetailScope): boolean {
    return (
      oldScope.pageId !== this.pageId ||
      !listEqual(oldScope.declaredSections, this.declaredSections, (a, b) =>
        a.equals(b),
      ) ||
      oldScope.bridge !== this.bridge
    );
  }
}
