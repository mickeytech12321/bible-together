package app.bibletogether.mobile;

import java.util.Locale;

/** Pure path/mime mapping for the bundled standalone web app. Unit-tested on the JVM. */
public final class AssetPaths {
    public static final String LOCAL_HOST = "app.bibletogether.local";
    public static final String LOCAL_ORIGIN = "https://" + LOCAL_HOST;
    public static final String ASSET_ROOT = "web";
    public static final String INDEX = ASSET_ROOT + "/index.html";

    private AssetPaths() {}

    /** Map a request path to an asset path, or INDEX for SPA routes. Null means "not ours". */
    public static String resolve(String path) {
        if (path == null || path.isEmpty() || "/".equals(path)) return INDEX;
        String clean = path;
        int cut = clean.indexOf('?');
        if (cut >= 0) clean = clean.substring(0, cut);
        cut = clean.indexOf('#');
        if (cut >= 0) clean = clean.substring(0, cut);
        if (clean.contains("..")) return INDEX;
        String last = clean.substring(clean.lastIndexOf('/') + 1);
        if (last.contains(".")) return ASSET_ROOT + clean;
        return INDEX;
    }

    public static String mimeFor(String assetPath) {
        String p = assetPath.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    public static boolean isImmutable(String assetPath) {
        return assetPath.startsWith(ASSET_ROOT + "/assets/");
    }
}
