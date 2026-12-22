package app.bibletogether.mobile;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    public static final String ORIGIN = "https://bible-together-by-m1ckey.vercel.app";
    static final String OPEN_BIBLE = "app.bibletogether.mobile.OPEN_BIBLE";
    static final String OPEN_PATH = "app.bibletogether.mobile.OPEN_PATH";
    static final String EXTRA_PATH = "path";
    private static final int REQUEST_NOTIFICATIONS = 302;
    private WebView web;
    private LinearLayout errorView;
    private String failedUrl = AssetPaths.LOCAL_ORIGIN + "/";
    private boolean failed;

    static boolean trusted(Uri uri) {
        return uri != null && "https".equalsIgnoreCase(uri.getScheme())
            && (AssetPaths.LOCAL_HOST.equalsIgnoreCase(uri.getHost())
                || "bible-together-by-m1ckey.vercel.app".equalsIgnoreCase(uri.getHost()))
            && (uri.getPort() == -1 || uri.getPort() == 443) && uri.getUserInfo() == null;
    }
    static String localUrl(Uri uri) {
        String path = uri.getPath() == null ? "/" : uri.getPath();
        String query = uri.getEncodedQuery() == null ? "" : "?" + uri.getEncodedQuery();
        return AssetPaths.LOCAL_ORIGIN + path + query;
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ReminderNotifications.createChannel(this);
        NotificationPoster.createChannels(this);
        LinearLayout root = Ui.column(this); root.setBackgroundColor(Ui.color(this, R.color.background));
        LinearLayout bar = new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL); bar.setPadding(Ui.dp(this, 16), Ui.dp(this, 2), Ui.dp(this, 10), Ui.dp(this, 2));
        bar.setBackgroundColor(Ui.color(this, R.color.background));
        TextView brand = Ui.text(this, getString(R.string.app_name), 18, true, R.color.foreground);
        bar.addView(brand, new LinearLayout.LayoutParams(0, -2, 1));
        Button bell = Ui.button(this, R.string.reminder, false);
        bell.setContentDescription(getString(R.string.reading_reminder));
        bar.addView(bell, new LinearLayout.LayoutParams(-2, Ui.dp(this, 46)));
        bell.setOnClickListener(v -> startActivity(new Intent(this, ReminderActivity.class)));
        root.addView(bar, new LinearLayout.LayoutParams(-1, Ui.dp(this, 54)));
        FrameLayout content = new FrameLayout(this);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        web = new WebView(this);
        web.setBackgroundColor(Ui.color(this, R.color.background));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100);
        settings.setDatabaseEnabled(true);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        WebView.setWebContentsDebuggingEnabled(false);
        // The bridge is reachable only from the bundled local origin: remote
        // main-frame links open externally and remote subframes are blocked
        // below, so no remote script ever runs in this WebView.
        web.addJavascriptInterface(new NativeBridge(this), "BibleTogetherNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (u == null || !AssetPaths.LOCAL_HOST.equalsIgnoreCase(u.getHost())) return null;
                String asset = AssetPaths.resolve(u.getPath());
                try {
                    InputStream body = getAssets().open(asset);
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Cache-Control", AssetPaths.isImmutable(asset) ? "public, max-age=31536000, immutable" : "no-cache");
                    return new WebResourceResponse(AssetPaths.mimeFor(asset), "UTF-8", 200, "OK", headers, body);
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null,
                        new java.io.ByteArrayInputStream(new byte[0]));
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (!request.isForMainFrame()) {
                    // Block remote subframes (they would inherit the JS bridge);
                    // the bundled CSP already limits frames to 'self'.
                    boolean remote = ("https".equalsIgnoreCase(u.getScheme())
                        || "http".equalsIgnoreCase(u.getScheme()))
                        && !AssetPaths.LOCAL_HOST.equalsIgnoreCase(u.getHost());
                    return remote;
                }
                if (trusted(u) && "bible-together-by-m1ckey.vercel.app".equalsIgnoreCase(u.getHost())) {
                    w.loadUrl(localUrl(u)); return true;
                }
                if (trusted(u)) return false;
                if ("https".equalsIgnoreCase(u.getScheme()) || "http".equalsIgnoreCase(u.getScheme())
                    || "mailto".equalsIgnoreCase(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
                    catch (ActivityNotFoundException ex) { Toast.makeText(MainActivity.this, R.string.external_unavailable, Toast.LENGTH_SHORT).show(); }
                }
                return true; // Block file:, intent:, javascript: and unknown schemes.
            }
            @Override public void onPageStarted(WebView w, String url, android.graphics.Bitmap icon) {
                failed = false; errorView.setVisibility(View.GONE);
            }
            @Override public void onPageFinished(WebView w, String url) {
                if (!failed) errorView.setVisibility(View.GONE);
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest req, WebResourceError error) {
                if (req.isForMainFrame()) showError(req.getUrl());
            }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest req, WebResourceResponse r) {
                if (req.isForMainFrame() && r.getStatusCode() >= 500) showError(req.getUrl());
            }
        });
        content.addView(web, new FrameLayout.LayoutParams(-1, -1));
        errorView = Ui.column(this);
        errorView.setGravity(Gravity.CENTER); errorView.setPadding(Ui.dp(this, 28), 0, Ui.dp(this, 28), 0);
        errorView.setBackgroundColor(Ui.color(this, R.color.background));
        TextView message = Ui.text(this, getString(R.string.loading_error), 16, false, R.color.foreground);
        message.setGravity(Gravity.CENTER); errorView.addView(message);
        Ui.space(errorView, this, 16);
        Button retry = Ui.button(this, R.string.retry, true);
        retry.setOnClickListener(v -> web.loadUrl(failedUrl));
        errorView.addView(retry);
        errorView.setVisibility(View.GONE);
        content.addView(errorView, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root); Ui.setEdgeInsets(this, root);
        if (state == null || web.restoreState(state) == null) load(getIntent());
    }
    private void showError(Uri uri) {
        failed = true; failedUrl = trusted(uri) ? localUrl(uri) : AssetPaths.LOCAL_ORIGIN + "/"; errorView.setVisibility(View.VISIBLE);
    }
    /** bibletogether://calendar, bibletogether:///journeys/3 -> local path, else null. */
    static String schemePath(Uri uri) {
        if (uri == null || !"bibletogether".equalsIgnoreCase(uri.getScheme())) return null;
        String path = uri.getPath() == null ? "" : uri.getPath();
        if ((path.isEmpty() || "/".equals(path)) && uri.getHost() != null && !uri.getHost().isEmpty()) {
            path = "/" + uri.getHost();
        }
        String query = uri.getEncodedQuery() == null ? "" : "?" + uri.getEncodedQuery();
        String clean = BridgePayload.sanitizePath(path + query, null);
        return clean;
    }
    private void load(Intent intent) {
        if (intent != null && OPEN_PATH.equals(intent.getAction())) {
            // Notification tap: path was validated when posted; validate again.
            web.loadUrl(AssetPaths.LOCAL_ORIGIN
                + BridgePayload.sanitizePath(intent.getStringExtra(EXTRA_PATH), "/notifications"));
        } else if (intent != null && Intent.ACTION_VIEW.equals(intent.getAction()) && intent.getData() != null
                && schemePath(intent.getData()) != null) {
            web.loadUrl(AssetPaths.LOCAL_ORIGIN + schemePath(intent.getData()));
        } else if (intent != null && Intent.ACTION_VIEW.equals(intent.getAction()) && intent.getData() != null && trusted(intent.getData())) {
            web.loadUrl(localUrl(intent.getData()));
        } else {
            web.loadUrl(AssetPaths.LOCAL_ORIGIN + (intent != null && OPEN_BIBLE.equals(intent.getAction()) ? "/bible" : "/"));
        }
    }
    /** Called on the UI thread from NativeBridge.requestNotificationPermission(). */
    void requestNotificationPermissionFromBridge() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
            NotificationPoster.markPermissionRequested(this);
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
        }
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == REQUEST_NOTIFICATIONS) {
            ReminderScheduler.restore(this);
            DailyScheduler.restore(this);
        }
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent); setIntent(intent);
        if (OPEN_BIBLE.equals(intent.getAction()) || OPEN_PATH.equals(intent.getAction())
                || Intent.ACTION_VIEW.equals(intent.getAction())) load(intent);
    }
    @Override protected void onResume() { super.onResume(); ReminderScheduler.restore(this); DailyScheduler.restore(this); web.onResume(); }
    @Override protected void onPause() { CookieManager.getInstance().flush(); web.onPause(); super.onPause(); }
    @Override protected void onSaveInstanceState(Bundle state) { web.saveState(state); super.onSaveInstanceState(state); }
    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
