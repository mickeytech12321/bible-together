package app.bibletogether.mobile;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Pure parsing/validation for the window.BibleTogetherNative bridge payloads.
 * No Android or org.json dependency (android.jar's org.json stubs throw on the
 * JVM), so every rule here is unit-tested by tests/BridgePayloadTest.java.
 * All bridge input is untrusted: sizes are capped, URLs are reduced to local
 * relative paths, and malformed payloads return null instead of throwing.
 */
public final class BridgePayload {
    private BridgePayload() {}

    public static final int MAX_JSON_CHARS = 512 * 1024;
    public static final int MAX_ITEMS = 400;
    public static final int MAX_TITLE = 200;
    public static final int MAX_BODY = 1000;
    public static final int MAX_PATH = 512;

    public static final String FALLBACK_TITLE_EN = "Today in the Church calendar";
    public static final String FALLBACK_BODY_EN =
        "Open Bible Together to see today's saints, feasts and readings.";
    public static final String FALLBACK_TITLE_AR = "اليوم في تقويم الكنيسة";
    public static final String FALLBACK_BODY_AR =
        "افتح Bible Together لترى قديسي اليوم وأعياده وقراءاته.";

    public static final class ShowRequest {
        public final String id, title, body, path;
        ShowRequest(String id, String title, String body, String path) {
            this.id = id; this.title = title; this.body = body; this.path = path;
        }
    }

    public static final class Item {
        public final String date, title, body, path;
        Item(String date, String title, String body, String path) {
            this.date = date; this.title = title; this.body = body; this.path = path;
        }
    }

    public static final class DailyRequest {
        public final int hour, minute;
        public final String lang;
        public final List<Item> items; // sorted by date, one per date
        DailyRequest(int hour, int minute, String lang, List<Item> items) {
            this.hour = hour; this.minute = minute; this.lang = lang; this.items = items;
        }
    }

    /**
     * Only a local relative path may be deep-linked from a notification:
     * must start with a single '/', no backslash, whitespace or control
     * characters, no scheme. Anything else becomes the fallback.
     */
    public static String sanitizePath(String url, String fallback) {
        if (url == null) return fallback;
        String u = url.trim();
        if (u.length() == 0 || u.length() > MAX_PATH) return fallback;
        if (u.charAt(0) != '/' || u.startsWith("//")) return fallback;
        for (int i = 0; i < u.length(); i++) {
            char c = u.charAt(i);
            if (c <= ' ' || c == 0x7f || c == '\\' || c == '"' || c == '<' || c == '>') return fallback;
        }
        if (u.contains("://")) return fallback;
        return u;
    }

    /** Stable notification id for a web-supplied id; avoids reserved ids 1, 2, 10. */
    public static int notificationId(String id) {
        if (id == null || id.trim().isEmpty()) return 1000;
        int h = id.trim().hashCode() & 0x3fffffff;
        return 1000 + (h % 1000000);
    }

    public static ShowRequest parseShow(String json) {
        Map<String, Object> o = parseObject(json);
        if (o == null) return null;
        String title = cap(str(o.get("title")), MAX_TITLE);
        if (title == null || title.trim().isEmpty()) return null;
        String body = cap(str(o.get("body")), MAX_BODY);
        Object rawId = o.get("id");
        String id = rawId instanceof Number ? String.valueOf(((Number) rawId).longValue())
            : (str(rawId) == null ? "" : str(rawId).trim());
        if (id.length() > 128) id = id.substring(0, 128);
        return new ShowRequest(id, title.trim(), body == null ? "" : body.trim(),
            sanitizePath(str(o.get("url")), "/notifications"));
    }

    public static DailyRequest parseDaily(String json) {
        Map<String, Object> o = parseObject(json);
        if (o == null) return null;
        int[] hm = parseTime(str(o.get("time")));
        if (hm == null) return null;
        String lang = "ar".equals(str(o.get("lang"))) ? "ar" : "en";
        Map<String, Item> byDate = new LinkedHashMap<>();
        Object rawItems = o.get("items");
        if (rawItems instanceof List) {
            for (Object entry : (List<?>) rawItems) {
                if (!(entry instanceof Map)) continue;
                @SuppressWarnings("unchecked") Map<String, Object> m = (Map<String, Object>) entry;
                String date = str(m.get("date"));
                String title = cap(str(m.get("title")), MAX_TITLE);
                if (!validDate(date) || title == null || title.trim().isEmpty()) continue;
                String body = cap(str(m.get("body")), MAX_BODY);
                // Last item for a date wins; the web app re-sends fresh content.
                byDate.put(date, new Item(date, title.trim(), body == null ? "" : body.trim(),
                    sanitizePath(str(m.get("url")), "/calendar")));
                if (byDate.size() > MAX_ITEMS) break;
            }
        }
        List<Item> items = new ArrayList<>(byDate.values());
        items.sort((a, b) -> a.date.compareTo(b.date));
        if (items.size() > MAX_ITEMS) items = new ArrayList<>(items.subList(0, MAX_ITEMS));
        return new DailyRequest(hm[0], hm[1], lang, items);
    }

    /** Strict "HH:MM" 24-hour. Returns {hour, minute} or null. */
    public static int[] parseTime(String time) {
        if (time == null || time.length() != 5 || time.charAt(2) != ':') return null;
        for (int i : new int[]{0, 1, 3, 4}) if (!Character.isDigit(time.charAt(i))) return null;
        int h = Integer.parseInt(time.substring(0, 2));
        int m = Integer.parseInt(time.substring(3, 5));
        return (h <= 23 && m <= 59) ? new int[]{h, m} : null;
    }

    public static boolean validDate(String date) {
        if (date == null || date.length() != 10) return false;
        try { LocalDate.parse(date); return true; }
        catch (RuntimeException e) { return false; }
    }

    /** Item for an ISO date, or null when missing/exhausted (caller uses fallback text). */
    public static Item itemFor(List<Item> items, String date) {
        if (items == null || date == null) return null;
        for (Item it : items) if (date.equals(it.date)) return it;
        return null;
    }

    /** Drop items before today so stored payloads stay small. */
    public static List<Item> prune(List<Item> items, String today) {
        List<Item> kept = new ArrayList<>();
        if (items != null) for (Item it : items) if (it.date.compareTo(today) >= 0) kept.add(it);
        return kept;
    }

    public static String fallbackTitle(String lang) {
        return "ar".equals(lang) ? FALLBACK_TITLE_AR : FALLBACK_TITLE_EN;
    }
    public static String fallbackBody(String lang) {
        return "ar".equals(lang) ? FALLBACK_BODY_AR : FALLBACK_BODY_EN;
    }

    /** Re-serialize validated items for SharedPreferences storage. */
    public static String itemsToJson(List<Item> items) {
        StringBuilder b = new StringBuilder("[");
        boolean first = true;
        for (Item it : items) {
            if (!first) b.append(',');
            first = false;
            b.append("{\"date\":").append(quote(it.date))
             .append(",\"title\":").append(quote(it.title))
             .append(",\"body\":").append(quote(it.body))
             .append(",\"url\":").append(quote(it.path)).append('}');
        }
        return b.append(']').toString();
    }

    public static List<Item> itemsFromJson(String json) {
        Object v = parse(json);
        List<Item> items = new ArrayList<>();
        if (v instanceof List) {
            for (Object entry : (List<?>) v) {
                if (!(entry instanceof Map)) continue;
                @SuppressWarnings("unchecked") Map<String, Object> m = (Map<String, Object>) entry;
                String date = str(m.get("date"));
                String title = cap(str(m.get("title")), MAX_TITLE);
                if (!validDate(date) || title == null || title.trim().isEmpty()) continue;
                String body = cap(str(m.get("body")), MAX_BODY);
                items.add(new Item(date, title.trim(), body == null ? "" : body.trim(),
                    sanitizePath(str(m.get("url")), "/calendar")));
            }
        }
        items.sort((a, b) -> a.date.compareTo(b.date));
        return items;
    }

    private static String str(Object v) { return v instanceof String ? (String) v : null; }
    private static String cap(String s, int max) {
        return s == null ? null : (s.length() > max ? s.substring(0, max) : s);
    }
    private static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                default:
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
            }
        }
        return b.append('"').toString();
    }

    // ---- Minimal JSON parser: object/array/string/number/bool/null. ----
    public static Object parse(String json) {
        if (json == null || json.length() > MAX_JSON_CHARS) return null;
        try {
            Parser p = new Parser(json);
            Object v = p.value(0);
            p.ws();
            return p.atEnd() ? v : null;
        } catch (RuntimeException e) { return null; }
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> parseObject(String json) {
        Object v = parse(json);
        return v instanceof Map ? (Map<String, Object>) v : null;
    }

    private static final class Parser {
        private final String s;
        private int i;
        Parser(String s) { this.s = s; }
        boolean atEnd() { return i >= s.length(); }
        void ws() { while (i < s.length() && " \t\n\r".indexOf(s.charAt(i)) >= 0) i++; }
        private char peek() { ws(); if (atEnd()) throw new IllegalArgumentException("eof"); return s.charAt(i); }
        Object value(int depth) {
            if (depth > 32) throw new IllegalArgumentException("deep");
            char c = peek();
            if (c == '{') return object(depth);
            if (c == '[') return array(depth);
            if (c == '"') return string();
            if (c == 't') { literal("true"); return Boolean.TRUE; }
            if (c == 'f') { literal("false"); return Boolean.FALSE; }
            if (c == 'n') { literal("null"); return null; }
            return number();
        }
        private void literal(String lit) {
            if (!s.startsWith(lit, i)) throw new IllegalArgumentException("literal");
            i += lit.length();
        }
        private Map<String, Object> object(int depth) {
            Map<String, Object> m = new LinkedHashMap<>();
            i++; // {
            if (peek() == '}') { i++; return m; }
            while (true) {
                if (peek() != '"') throw new IllegalArgumentException("key");
                String key = string();
                if (peek() != ':') throw new IllegalArgumentException("colon");
                i++;
                m.put(key, value(depth + 1));
                char c = peek();
                if (c == '}') { i++; return m; }
                if (c != ',') throw new IllegalArgumentException("comma");
                i++;
            }
        }
        private List<Object> array(int depth) {
            List<Object> list = new ArrayList<>();
            i++; // [
            if (peek() == ']') { i++; return list; }
            while (true) {
                list.add(value(depth + 1));
                char c = peek();
                if (c == ']') { i++; return list; }
                if (c != ',') throw new IllegalArgumentException("comma");
                i++;
            }
        }
        private String string() {
            StringBuilder b = new StringBuilder();
            i++; // opening quote
            while (true) {
                if (atEnd()) throw new IllegalArgumentException("unterminated");
                char c = s.charAt(i++);
                if (c == '"') return b.toString();
                if (c == '\\') {
                    if (atEnd()) throw new IllegalArgumentException("escape");
                    char e = s.charAt(i++);
                    switch (e) {
                        case '"': b.append('"'); break;
                        case '\\': b.append('\\'); break;
                        case '/': b.append('/'); break;
                        case 'b': b.append('\b'); break;
                        case 'f': b.append('\f'); break;
                        case 'n': b.append('\n'); break;
                        case 'r': b.append('\r'); break;
                        case 't': b.append('\t'); break;
                        case 'u':
                            if (i + 4 > s.length()) throw new IllegalArgumentException("unicode");
                            b.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                            i += 4;
                            break;
                        default: throw new IllegalArgumentException("bad escape");
                    }
                } else b.append(c);
            }
        }
        private Number number() {
            int start = i;
            while (i < s.length() && "-+0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            if (start == i) throw new IllegalArgumentException("number");
            return Double.parseDouble(s.substring(start, i));
        }
    }
}
