package ch.homecraft.planner;
import android.os.Bundle;
import android.os.Build;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  private boolean gameMode = false;
  void setGameMode(boolean active) { gameMode = active; enterImmersiveMode(); }
  boolean isGameMode() { return gameMode; }
  void enterImmersiveMode() {
    Window window = getWindow();
    window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(android.graphics.Color.rgb(16,43,43)));
    WindowCompat.setDecorFitsSystemWindows(window, false);
    // Older Android versions need explicit transparent bars; API 35+ enforces edge-to-edge.
    if (Build.VERSION.SDK_INT < 35) {
      window.setStatusBarColor(android.graphics.Color.TRANSPARENT);
      window.setNavigationBarColor(android.graphics.Color.TRANSPARENT);
    }
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = window.getAttributes();
      p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
        ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
        : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      window.setAttributes(p);
    }
    if (Build.VERSION.SDK_INT >= 29) {
      window.setNavigationBarContrastEnforced(false);
      window.setStatusBarContrastEnforced(false);
    }
    WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
    controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    controller.setAppearanceLightStatusBars(false);
    controller.setAppearanceLightNavigationBars(false);
    if (gameMode) controller.hide(WindowInsetsCompat.Type.systemBars());
    else {
      controller.show(WindowInsetsCompat.Type.statusBars());
      controller.hide(WindowInsetsCompat.Type.navigationBars());
    }
  }
  @Override public void onCreate(Bundle savedInstanceState) {
    registerPlugin(BiometricVaultPlugin.class);
    registerPlugin(GameDisplayPlugin.class);
    super.onCreate(savedInstanceState);
    if (getBridge() != null && getBridge().getWebView() != null)
      getBridge().getWebView().setBackgroundColor(android.graphics.Color.rgb(16,43,43));
    enterImmersiveMode();
  }
  @Override public void onResume() {super.onResume();enterImmersiveMode();}
  @Override public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) enterImmersiveMode();
  }
}
