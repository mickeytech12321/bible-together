package app.bibletogether.mobile;

public final class AssetPathsTest {
    private static void eq(String expected, String actual, String label) {
        if (!expected.equals(actual)) throw new AssertionError(label + ": expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        eq(AssetPaths.INDEX, AssetPaths.resolve(null), "null");
        eq(AssetPaths.INDEX, AssetPaths.resolve("/"), "root");
        eq(AssetPaths.INDEX, AssetPaths.resolve("/read/GEN-1"), "spa route");
        eq(AssetPaths.INDEX, AssetPaths.resolve("/calendar?x=1"), "spa with query");
        eq(AssetPaths.INDEX, AssetPaths.resolve("/../secret"), "traversal");
        eq("web/assets/index-abc.js", AssetPaths.resolve("/assets/index-abc.js"), "js asset");
        eq("web/sw.js", AssetPaths.resolve("/sw.js"), "service worker");
        eq("web/favicon.svg", AssetPaths.resolve("/favicon.svg"), "favicon");
        eq("text/html", AssetPaths.mimeFor("web/index.html"), "mime html");
        eq("text/javascript", AssetPaths.mimeFor("web/assets/x.js"), "mime js");
        eq("text/css", AssetPaths.mimeFor("web/assets/x.css"), "mime css");
        eq("image/svg+xml", AssetPaths.mimeFor("web/pwa-192.svg"), "mime svg");
        eq("application/octet-stream", AssetPaths.mimeFor("web/x.bin"), "mime fallback");
        if (!AssetPaths.isImmutable("web/assets/index-abc.js")) throw new AssertionError("immutable assets");
        if (AssetPaths.isImmutable("web/index.html")) throw new AssertionError("index not immutable");
        System.out.println("AssetPathsTest passed");
    }
}
