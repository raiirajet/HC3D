package ch.homecraft.planner;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.graphics.Rect;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name="GameDisplay")
public class GameDisplayPlugin extends Plugin {
  private View decor;
  private ViewTreeObserver.OnGlobalLayoutListener listener;
  private String previous = "";
  private boolean keyboardWasVisible = false;
  private JSObject read() {
    WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(getActivity().getWindow().getDecorView());
    Insets safe = insets == null ? Insets.NONE : Insets.max(
      insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.displayCutout()),
      insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.mandatorySystemGestures()));
    boolean keyboard = insets != null && insets.isVisible(WindowInsetsCompat.Type.ime());
    int imeOverlap = keyboard ? insets.getInsets(WindowInsetsCompat.Type.ime()).bottom : 0;
    // Only reserve the part of the system inset not already excluded by the WebView bounds.
    View web = getBridge() == null ? null : getBridge().getWebView();
    if (web != null && web.getWidth() > 0 && web.getHeight() > 0) {
      View root = getActivity().getWindow().getDecorView();
      int[] a = new int[2], b = new int[2]; root.getLocationOnScreen(a); web.getLocationOnScreen(b);
      // WindowMetrics bounds remain the full window even if adjustResize has already shortened the WebView.
      // Calculate the overlap in screen coordinates, not the keyboard height itself.
      if (keyboard && Build.VERSION.SDK_INT >= 30) {
        Rect bounds = getActivity().getWindowManager().getCurrentWindowMetrics().getBounds();
        int keyboardTop = bounds.bottom - imeOverlap;
        imeOverlap = Math.max(0, Math.min(web.getHeight(), b[1] + web.getHeight() - keyboardTop));
      } else {
        imeOverlap = Math.max(0, imeOverlap - Math.max(0,a[1]+root.getHeight()-b[1]-web.getHeight()));
      }
      safe = Insets.of(Math.max(0,safe.left-Math.max(0,b[0]-a[0])), Math.max(0,safe.top-Math.max(0,b[1]-a[1])), Math.max(0,safe.right-Math.max(0,a[0]+root.getWidth()-b[0]-web.getWidth())), Math.max(0,safe.bottom-Math.max(0,a[1]+root.getHeight()-b[1]-web.getHeight())));
    }
    float d = getContext().getResources().getDisplayMetrics().density;
    JSObject r = new JSObject();
    r.put("top", Math.ceil(safe.top / d)); r.put("right", Math.ceil(safe.right / d));
    r.put("bottom", Math.ceil(safe.bottom / d)); r.put("left", Math.ceil(safe.left / d));
    r.put("keyboard", keyboard); r.put("imeOverlap", Math.ceil(imeOverlap / d));
    return r;
  }
  @Override public void load() {
    getActivity().runOnUiThread(() -> {
      decor = getActivity().getWindow().getDecorView();
      listener = () -> {
        JSObject r = read(); String key = r.toString();
        if (!key.equals(previous)) { previous = key; notifyListeners("insetsChanged", r); }
        boolean keyboard = r.optBoolean("keyboard", false);
        boolean dismissed = keyboardWasVisible && !keyboard;
        keyboardWasVisible = keyboard;
        if (dismissed) decor.post(() -> ((MainActivity)getActivity()).enterImmersiveMode());
      };
      decor.getViewTreeObserver().addOnGlobalLayoutListener(listener);
    });
  }
  @PluginMethod public void insets(PluginCall call) {
    getActivity().runOnUiThread(() -> call.resolve(read()));
  }
  @PluginMethod public void setGameMode(PluginCall call) {
    boolean active = Boolean.TRUE.equals(call.getBoolean("active", false));
    boolean landscape = Boolean.TRUE.equals(call.getBoolean("landscape", true));
    getActivity().runOnUiThread(() -> {
      MainActivity activity = (MainActivity)getActivity();
      if (active) activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      else activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      int orientation = active && landscape ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
      if (activity.getRequestedOrientation() != orientation) activity.setRequestedOrientation(orientation);
      activity.enterImmersiveMode();
      call.resolve(read());
    });
  }
  @Override protected void handleOnDestroy() {
    if (decor != null && listener != null && decor.getViewTreeObserver().isAlive())
      decor.getViewTreeObserver().removeOnGlobalLayoutListener(listener);
    super.handleOnDestroy();
  }
}
