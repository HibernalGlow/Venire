package dev.venire.embed

import android.content.Context
import android.view.View
import android.widget.FrameLayout
import com.longbridge.nsh.NshView
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.StandardMessageCodec
import io.flutter.plugin.platform.PlatformView
import io.flutter.plugin.platform.PlatformViewFactory

private const val TYPE = "dev.venire/nsh"

class PanelFactory(engine: FlutterEngine) : PlatformViewFactory(StandardMessageCodec.INSTANCE) {
    private val messenger = engine.dartExecutor.binaryMessenger

    init {
        if (engine.platformViewsController.registry.registerViewFactory(TYPE, this)) {
            MethodChannel(messenger, TYPE).setMethodCallHandler { call, result ->
                if (call.method == "available") result.success(true) else result.notImplemented()
            }
        }
    }

    override fun create(context: Context, id: Int, args: Any?): PlatformView =
        Panel(context, messenger, args as Map<*, *>)
}

private class Panel(context: Context, messenger: BinaryMessenger, args: Map<*, *>) : PlatformView {
    private val channel = MethodChannel(messenger, "$TYPE/${args["token"]}")
    private val box = FrameLayout(context)
    private var root: NshView? = null

    init {
        channel.setMethodCallHandler { call, result ->
            when (call.method) {
                "focus" -> result.success(root?.requestFocus() == true)
                "theme", "permission" -> result.success(root?.send(call.method, call.arguments) == true)
                "release" -> { dispose(); result.success(true) }
                else -> result.notImplemented()
            }
        }
        try {
            val view = NshView(context)
            root = view
            box.addView(view, FrameLayout.LayoutParams(-1, -1))
            view.isFocusableInTouchMode = true
            view.setErrorListener { fail() }
            view.handle("panel.event") { data, _ ->
                if (root != null) channel.invokeMethod("event", data)
            }
            if (!view.setParams(args) || !view.loadAssetBundle("nsh")) fail()
        } catch (_: LinkageError) {
            fail()
        } catch (_: Exception) {
            fail()
        }
    }

    private fun fail() = channel.invokeMethod("failed", null)

    override fun getView(): View = box
    override fun dispose() {
        channel.setMethodCallHandler(null)
        val view = root ?: return
        root = null
        box.removeAllViews()
        view.destroy()
    }
}
