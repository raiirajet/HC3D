package ch.homecraft.planner;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.graphics.Rect;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.DisplayCutoutCompat;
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
  private static Insets remaining(Insets i, int left, int top, int right, int bottom) {
    return Insets.of(Math.max(0,i.left-left),Math.max(0,i.top-top),Math.max(0,i.right-right),Math.max(0,i.bottom-bottom));
  }
  private JSObject read() {
    WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(getActivity().getWindow().getDecorView());
    Insets cutout = insets == null ? Insets.NONE : insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.displayCutout());
    Insets bars = insets == null ? Insets.NONE : insets.getInsets(WindowInsetsCompat.Type.systemBars());
    Insets gestures = insets == null ? Insets.NONE : insets.getInsets(WindowInsetsCompat.Type.mandatorySystemGestures());
    Insets hard = Insets.max(cutout,bars);
    Insets safe = Insets.max(hard,gestures);
    int cutLeft = -1, cutRight = -1, cutBottom = 0, webWidth = 0;
    DisplayCutoutCompat displayCutout = insets == null ? null : insets.getDisplayCutout();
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
      int dl=Math.max(0,b[0]-a[0]), dt=Math.max(0,b[1]-a[1]);
      int dr=Math.max(0,a[0]+root.getWidth()-b[0]-web.getWidth()), db=Math.max(0,a[1]+root.getHeight()-b[1]-web.getHeight());
      safe=remaining(safe,dl,dt,dr,db);
      hard=remaining(hard,dl,dt,dr,db);
      bars=remaining(bars,dl,dt,dr,db);
      cutout=remaining(cutout,dl,dt,dr,db);
      gestures=remaining(gestures,dl,dt,dr,db);
      webWidth=web.getWidth();
      // Locate actual top camera cutout in WebView coordinates. Only use a bounded
      // top cutout for an inline header, never guess from the status-bar height.
      if(displayCutout!=null && cutout.top>0 && bars.top==0 && displayCutout.getWaterfallInsets().top==0) {
        for(Rect rect:displayCutout.getBoundingRects()) {
          if(rect.top>=displayCutout.getSafeInsetTop() || rect.bottom<=dt) continue;
          int l=Math.max(0,rect.left-(b[0]-a[0])), rr=Math.min(webWidth,rect.right-(b[0]-a[0]));
          if(rr<=l) continue;
          cutLeft=cutLeft<0?l:Math.min(cutLeft,l);
          cutRight=Math.max(cutRight,rr);
          cutBottom=Math.max(cutBottom,rect.bottom-(b[1]-a[1]));
        }
      }
    }
    float d = getContext().getResources().getDisplayMetrics().density;
    JSObject r = new JSObject();
    r.put("top", Math.ceil(safe.top / d)); r.put("right", Math.ceil(safe.right / d));
    r.put("bottom", Math.ceil(safe.bottom / d)); r.put("left", Math.ceil(safe.left / d));
    r.put("hardTop",Math.ceil(hard.top/d)); r.put("hardBottom",Math.ceil(hard.bottom/d));
    r.put("hardLeft",Math.ceil(hard.left/d)); r.put("hardRight",Math.ceil(hard.right/d));
    r.put("barsTop",Math.ceil(bars.top/d)); r.put("barsBottom",Math.ceil(bars.bottom/d));
    r.put("gestureBottom",Math.ceil(gestures.bottom/d));
    r.put("webWidth",webWidth/d);
    r.put("cutoutLeft",cutLeft<0?-1:Math.floor(cutLeft/d));
    r.put("cutoutRight",cutRight<0?-1:Math.ceil(cutRight/d));
    r.put("cutoutBottom",Math.ceil(cutBottom/d));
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
