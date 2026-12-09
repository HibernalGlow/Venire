package com.hibernalglow.venire

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodChannel
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.nsh07.pomodoro.di.PtiloAndroidTls
import java.io.File

/**
 * Venire Android Ptilo 纯 Rust FRB 宿主（已退役 Room3 与 Kotlin 回退通道）：
 * 仅负责初始化 Android 系统 TLS、提供纯 Rust SQLite 存储规范与图片缓存目录，
 * 并通过 EventChannel 监听系统默认网络切换（Wi-Fi ↔ 蜂窝 / VPN 开关）通知 Rust 引擎自动调优。
 * 旧版 `ptilo_room.db` 不会删除，也不会在启动时自动导入。
 */
class PtiloAndroidBridgeHost(private val appContext: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val mainHandler = Handler(Looper.getMainLooper())
    private val frbInitLock = Any()

    @Volatile
    private var frbTlsInitialized = false

    @Volatile
    private var frbStorageInitialized = false

    @Volatile
    private var preparedFrbImageCachePath: String? = null

    private fun ensureFrbHostPrepared(): String {
        preparedFrbImageCachePath?.let { return it }
        synchronized(frbInitLock) {
            preparedFrbImageCachePath?.let { return it }
            if (!frbTlsInitialized) {
                PtiloAndroidTls.initialize(appContext)
                frbTlsInitialized = true
            }
            if (!frbStorageInitialized) {
                val database = appContext.getDatabasePath("ptilo_rust.db")
                database.parentFile?.mkdirs()
                val freyaRoot = FreyaStoreHost.resolveFreyaRoot()
                val hasPerm = FreyaStoreHost.hasAllFilesAccess(appContext)
                val appPrivate = appContext.filesDir.parentFile?.absolutePath ?: appContext.filesDir.absolutePath
                val spec = JSONObject().apply {
                    put("platformOverrideRoot", freyaRoot.absolutePath)
                    put("appPrivateRoot", appPrivate)
                    put("fallbackDbPath", database.absolutePath)
                    put("legacyDbPaths", JSONArray().apply {
                        put(database.absolutePath)
                    })
                    put("hasStoragePermission", hasPerm)
                    put("registerVenire", true)
                }
                PtiloAndroidTls.initializeStorageSpec("freya-init:$spec")
                frbStorageInitialized = true
            }
            val cacheDir = File(appContext.cacheDir, "ptilo-frb-images").apply { mkdirs() }
            return cacheDir.absolutePath.also { preparedFrbImageCachePath = it }
        }
    }

    private fun createNetworkEventsHandler(): EventChannel.StreamHandler {
        return object : EventChannel.StreamHandler {
            private var callback: ConnectivityManager.NetworkCallback? = null
            private var lastSignature: String? = null
            private var initialized = false

            private fun buildSignature(network: Network, caps: NetworkCapabilities?): Pair<String, Map<String, Any>> {
                val transports = mutableListOf<String>()
                if (caps != null) {
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) transports.add("wifi")
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) transports.add("cellular")
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) transports.add("vpn")
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) transports.add("ethernet")
                }
                val hasVpn = caps?.hasTransport(NetworkCapabilities.TRANSPORT_VPN) == true
                val sig = "${network.networkHandle}:${transports.joinToString(",")}:$hasVpn"
                return sig to mapOf(
                    "hasVpn" to hasVpn,
                    "transports" to transports,
                )
            }

            override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                if (events == null) return
                val cm = appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                    ?: return
                initialized = false
                lastSignature = null

                val cb = object : ConnectivityManager.NetworkCallback() {
                    private fun emitIfChanged(reason: String, network: Network, caps: NetworkCapabilities?) {
                        val (sig, meta) = buildSignature(network, caps)
                        if (!initialized) {
                            initialized = true
                            lastSignature = sig
                            return
                        }
                        if (sig == lastSignature) return
                        lastSignature = sig
                        val payload = HashMap<String, Any>(meta).apply {
                            put("reason", reason)
                            put("timestampMs", System.currentTimeMillis())
                        }
                        mainHandler.post { runCatching { events.success(payload) } }
                    }

                    override fun onAvailable(network: Network) {
                        val caps = runCatching { cm.getNetworkCapabilities(network) }.getOrNull()
                        emitIfChanged("available", network, caps)
                    }

                    override fun onCapabilitiesChanged(network: Network, networkCapabilities: NetworkCapabilities) {
                        emitIfChanged("capabilities_changed", network, networkCapabilities)
                    }

                    override fun onLost(network: Network) {
                        if (!initialized) return
                        lastSignature = "lost:${network.networkHandle}"
                        val payload = mapOf(
                            "reason" to "lost",
                            "hasVpn" to false,
                            "transports" to emptyList<String>(),
                            "timestampMs" to System.currentTimeMillis(),
                        )
                        mainHandler.post { runCatching { events.success(payload) } }
                    }
                }
                runCatching {
                    cm.registerDefaultNetworkCallback(cb)
                    callback = cb
                }
            }

            override fun onCancel(arguments: Any?) {
                val cm = appContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                val cb = callback
                callback = null
                lastSignature = null
                initialized = false
                if (cm != null && cb != null) {
                    runCatching { cm.unregisterNetworkCallback(cb) }
                }
            }
        }
    }

    fun attachTo(flutterEngine: FlutterEngine) {
        val channel = MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            CHANNEL_NAME,
        )
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "ping" -> result.success(true)
                "prepareFrbHost" -> scope.launch {
                    val prepared = runCatching { ensureFrbHostPrepared() }
                    withContext(Dispatchers.Main) {
                        prepared.fold(
                            onSuccess = { result.success(it) },
                            onFailure = { result.error("FRB_HOST_INIT", it.message ?: it::class.simpleName, null) },
                        )
                    }
                }
                else -> result.notImplemented()
            }
        }
        EventChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            NETWORK_EVENTS_CHANNEL,
        ).setStreamHandler(createNetworkEventsHandler())
    }

    companion object {
        const val CHANNEL_NAME = "org.venire.ptilo/bridge"
        const val NETWORK_EVENTS_CHANNEL = "org.venire.ptilo/network_events"
    }
}
