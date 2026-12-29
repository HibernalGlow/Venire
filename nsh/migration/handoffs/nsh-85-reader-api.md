# NSH-85 → NSH-84 / 86 / coordinator

从 `nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` 按名称导入 `RossiNativeReader` 和 `RossiNativeReaderProps`。

必传 `sourceDescriptor`（NSH-84 open 的描述符对象，字段以 84 为准）与 `onClose: () => void`。每次打开挂载新实例，卸载时释放原生会话。可选 `title?: string`、`viewportWidth?: number`、`viewportHeight?: number`、`safeAreaTop?: number`、`safeAreaBottom?: number`、`onPageChange?: (pageIndex: number) => void`、`onOpenDetail?: (pageIndex: number) => void`。宿主回调页索引从 0 起。需由宿主在外层挂现有详情适配器，保持 Reader 存活。请勿传图片字节或帧回调。

控件使用低频原生快照，顶底栏显隐走 mediaChrome 原生过渡，缩放、平移、翻页过渡由 GPU 视口负责。进度拖动仅预览，释放或节流后提交。原生接入与截图、性能验收待实测。功能账本提交给总控的位置为 `nsh/migration/handoffs/reader-feature-ledger.json`。
