# Skwir 本地只读子集

基线为 `skwir-org/skwir` v0.10.0，完整提交 `99c78599e57ee0db323910857eb208cd2cb86339`。来源与提交也写入 `Cargo.toml`。上游根清单声明 Apache-2.0，`crates/core` 继承该许可。原始文本见 [LICENSE-SKWIR](LICENSE-SKWIR)，上游归档未发现独立 NOTICE 文件。派生文件头标明上游及修改，Venire 部分沿用仓内 GPL-3.0-or-later。分发时一并携带许可文本、来源、修改声明及实际依赖的许可。此 crate 不单独发布。

## 补丁清单

基准路径均相对上游 `crates/core/src`。保留裁剪结果和对应行段，生产构建只使用本目录及锁定的注册表依赖。

| 编号 | 来源 | 保留和修改 |
| --- | --- | --- |
| P01 | `entry.rs` 13–49、72–121、217–241 和 `location.rs` 24–54、79–94、117–131 | 保留设备和 inode、父目录身份加原始文件名的 FNV-1a、文件类型与路径字节往返。仅在本次本地挂载内有效。去掉虚拟位置、序列化、跨挂载持久化、波浪号展开和插件。 |
| P02 | `fs/dir.rs` 17–27、53–69、113–129、268–305 和 `fs/stat.rs` 50–63、397–410、423–435 | 保留打开目录、遍历、未知类型补查及设备号转换。增加相对目录句柄的只读打开、前后身份检查、非阻塞及末段不跟链接。删除卷工具、跨平台写操作和重型元数据。 |
| P03 | `fs/watch.rs` 23–78 | 保留 Changes 的名字、改名提示集合和 merge。以调用方驱动的单层快照轮询替换全局卷监听与 notify。按文件身份推断改名候选，硬链接有歧义。取消可唤醒等待，扫描失败保留上次完整快照。 |
| P04 | `scheduler.rs` 22–45、198–226 和 `cancel.rs` 全文 | 保留优先级、同级后入先出、任务比较、取消订阅与四个原测试。删去窗口、远程通道和自建线程池。有限队列由宿主 I/O worker 调 `run_next`，已运行任务协作取消。 |
| P05 | 根及 `crates/core/Cargo.toml` | 独立 workspace，仅取 rustix/fs、parking_lot、crossbeam-channel。去除 trash、GPUI、工作区、远程、ICU、扩展和无关 worker。没有删除或回收站 API。 |

## 消费边界

从 [tests/local.rs](tests/local.rs) 的硬链接用例和队列用例接手。Rust 授权服务先解析根和祖先，使用 `Location::from_path`、`Dir::at`、`list`，按需调 `metadata` 和 `open_file`。目录项不可自行构造。这里的身份只辅助识别替换，不是访问授权。祖先、卷变更、inode 重用、SAF 和 MediaStore 需上层处理。TSX 只接收受限引用及状态，不接收原始路径或文件字节。

监听需另开目录句柄并调 `Watch::start` 和 `poll`。每轮 O(n) 枚举并读取元数据，间隔内发生又消失的事件可能丢失。仅供小型本地目录的读侧对照，不在 UI 线程或后台常驻运行。无原生推送、全量工作区或写回。返回错误交给调用方处理，不以空目录替代失败。

## 复核与升级

在仓库根执行以下命令。首次缺依赖可先 `cargo fetch --locked --manifest-path core/venire_skwir_core/Cargo.toml`。验证入口默认离线，日志放在新建的 `build/nsh/skwir-check-*`。

```sh
set -eu
mkdir -p build/nsh
d=$(mktemp -d build/nsh/skwir-upstream-XXXXXXXX)
git ls-remote https://github.com/skwir-org/skwir.git 'refs/tags/v0.10.0^{}'
curl -fsSL https://codeload.github.com/skwir-org/skwir/tar.gz/99c7859 -o "$d/source.tar.gz"
echo "a9d27959476307d1483e9f32d88c03d45d4d1e824bba5408fdefb09e19278056  $d/source.tar.gz" | shasum -a 256 -c -
test "$(gzip -dc "$d/source.tar.gz" | git get-tar-commit-id)" = 99c78599e57ee0db323910857eb208cd2cb86339
tar xzf "$d/source.tar.gz" -C "$d" skwir-99c7859/LICENSE skwir-99c7859/Cargo.toml skwir-99c7859/crates/core
cmp "$d/skwir-99c7859/LICENSE" core/venire_skwir_core/LICENSE-SKWIR
(cd "$d/skwir-99c7859/crates/core/src" && shasum -a 256 -c "$OLDPWD/core/venire_skwir_core/upstream.sha256")
tools/nsh/run skwir
```

升级时分别取新旧上游提交，逐文件 diff 上表行段，检查新增许可与 NOTICE，回放 P01–P05 和适用原测试，再更新来源摘要、锁文件及三端证据。归档压缩字节若改变，先检查完整 Git 提交与逐文件摘要。接入产品后还要核对分发清单、体积及契约回放。
