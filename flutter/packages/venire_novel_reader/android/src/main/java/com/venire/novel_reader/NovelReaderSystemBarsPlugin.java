package com.venire.novel_reader;

import android.os.Build;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import io.flutter.embedding.engine.plugins.FlutterPlugin;
import io.flutter.embedding.engine.plugins.activity.ActivityAware;
import io.flutter.embedding.engine.plugins.activity.ActivityPluginBinding;
import io.flutter.plugin.common.MethodChannel;

/** Activity-local system bar adapter; preserves edge-to-edge and navigation. */
public final class NovelReaderSystemBarsPlugin implements FlutterPlugin, ActivityAware {
    private Window window;
    private MethodChannel channel;
    private boolean requested;
    private boolean applied;
    private boolean wasVisible;
    private int previousBehavior;

    @Override
    public void onAttachedToEngine(FlutterPluginBinding binding) {
        channel = new MethodChannel(binding.getBinaryMessenger(), "venire_novel_reader/system_bars");
        channel.setMethodCallHandler((call, result) -> {
            if (!call.method.equals("setStatusBarHidden")) {
                result.notImplemented();
                return;
            }
            requested = Boolean.TRUE.equals(call.arguments);
            apply();
            result.success(null);
        });
    }

    @Override
    public void onDetachedFromEngine(FlutterPluginBinding binding) {
        requested = false;
        restore();
        channel.setMethodCallHandler(null);
    }

    @Override
    public void onAttachedToActivity(ActivityPluginBinding binding) {
        window = binding.getActivity().getWindow();
        apply();
    }

    @Override
    public void onDetachedFromActivityForConfigChanges() {
        restore();
        window = null;
    }

    @Override
    public void onReattachedToActivityForConfigChanges(ActivityPluginBinding binding) {
        onAttachedToActivity(binding);
    }

    @Override
    public void onDetachedFromActivity() {
        requested = false;
        restore();
        window = null;
    }

    private void apply() {
        if (!requested) {
            restore();
            return;
        }
        if (window == null || applied) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller == null) return;
            WindowInsets insets = window.getDecorView().getRootWindowInsets();
            wasVisible = insets == null || insets.isVisible(WindowInsets.Type.statusBars());
            previousBehavior = controller.getSystemBarsBehavior();
            controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            controller.hide(WindowInsets.Type.statusBars());
        } else {
            int flag = WindowManager.LayoutParams.FLAG_FULLSCREEN;
            wasVisible = (window.getAttributes().flags & flag) == 0;
            window.addFlags(flag);
        }
        applied = true;
    }

    private void restore() {
        if (window == null || !applied) return;
        applied = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = window.getInsetsController();
            if (controller == null) return;
            controller.setSystemBarsBehavior(previousBehavior);
            if (wasVisible) controller.show(WindowInsets.Type.statusBars());
        } else if (wasVisible) {
            window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        }
    }
}
