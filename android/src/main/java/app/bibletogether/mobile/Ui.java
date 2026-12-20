package app.bibletogether.mobile;

import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

final class Ui {
    private Ui() {}
    static int dp(Activity a, float dp) { return Math.round(dp * a.getResources().getDisplayMetrics().density); }
    static int color(Activity a, int id) { return a.getColor(id); }
    static GradientDrawable background(Activity a, int color, float radius, boolean stroke) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color(a, color)); d.setCornerRadius(dp(a, radius));
        if (stroke) d.setStroke(dp(a, 1), color(a, R.color.border));
        return d;
    }
    static TextView text(Activity a, CharSequence content, float size, boolean bold, int color) {
        TextView t = new TextView(a); t.setText(content); t.setTextSize(size); t.setTextColor(color(a, color));
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return t;
    }
    static Button button(Activity a, int label, boolean primary) {
        Button b = new Button(a); b.setText(label); b.setTextSize(15); b.setAllCaps(false);
        b.setMinHeight(dp(a, 48)); b.setMinimumHeight(dp(a, 48));
        b.setPadding(dp(a, 16), dp(a, 10), dp(a, 16), dp(a, 10));
        b.setTextColor(color(a, primary ? R.color.on_primary : R.color.foreground));
        b.setBackground(background(a, primary ? R.color.primary : R.color.surface, 12, !primary));
        return b;
    }
    static void space(LinearLayout l, Activity a, int height) {
        View v = new View(a); l.addView(v, new LinearLayout.LayoutParams(1, dp(a, height)));
    }
    static LinearLayout column(Activity a) {
        LinearLayout l = new LinearLayout(a); l.setOrientation(LinearLayout.VERTICAL); return l;
    }
    static void setEdgeInsets(Activity a, View root) {
        Window w = a.getWindow();
        boolean dark = (a.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES;
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) c.setSystemBarsAppearance(dark ? 0 :
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
                (dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR));
        }
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        root.requestApplyInsets();
    }
}
