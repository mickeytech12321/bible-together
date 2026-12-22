package app.bibletogether.mobile;

import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

public final class BridgePayloadTest {
    private static int assertions;
    private static void test(boolean condition, String title) {
        if (!condition) throw new AssertionError(title);
        System.out.println("PASS: " + title);
        assertions++;
    }
    private static void eq(String expected, String actual, String title) {
        test(expected.equals(actual), title + " (expected " + expected + ", got " + actual + ")");
    }

    public static void main(String[] args) {
        // ---- URL validation: only local relative paths survive ----
        eq("/calendar", BridgePayload.sanitizePath("/calendar", "/notifications"), "plain path kept");
        eq("/journeys/3?tab=chat", BridgePayload.sanitizePath("/journeys/3?tab=chat", "/x"), "query kept");
        eq("/notifications", BridgePayload.sanitizePath("//evil.example/x", "/notifications"), "protocol-relative rejected");
        eq("/notifications", BridgePayload.sanitizePath("https://evil.example", "/notifications"), "absolute URL rejected");
        eq("/notifications", BridgePayload.sanitizePath("calendar", "/notifications"), "relative without slash rejected");
        eq("/notifications", BridgePayload.sanitizePath("/\\evil", "/notifications"), "backslash rejected");
        eq("/notifications", BridgePayload.sanitizePath("/a b", "/notifications"), "space rejected");
        eq("/notifications", BridgePayload.sanitizePath(null, "/notifications"), "null rejected");
        eq("/notifications", BridgePayload.sanitizePath("", "/notifications"), "empty rejected");
        eq("/calendar", BridgePayload.sanitizePath("/" + repeat("a", 600), "/calendar"), "overlong rejected");

        // ---- showNotification payload ----
        BridgePayload.ShowRequest show = BridgePayload.parseShow(
            "{\"id\":42,\"title\":\"Anna finished Day 3\",\"body\":\"Tap to encourage her\",\"url\":\"/journeys/7\"}");
        test(show != null, "show payload parses");
        eq("42", show.id, "numeric id stringified");
        eq("/journeys/7", show.path, "show path kept");
        eq("/notifications", BridgePayload.parseShow("{\"title\":\"Hi\",\"url\":\"https://evil.example\"}").path,
            "show external url falls back");
        test(BridgePayload.parseShow("{\"body\":\"no title\"}") == null, "show without title rejected");
        test(BridgePayload.parseShow("not json") == null, "garbage rejected");
        test(BridgePayload.parseShow(null) == null, "null rejected");
        test(BridgePayload.parseShow("[1,2]") == null, "non-object rejected");
        BridgePayload.ShowRequest ar = BridgePayload.parseShow(
            "{\"id\":\"n1\",\"title\":\"\\u0633\\u0644\\u0627\\u0645\",\"body\":\"x\"}");
        eq("سلام", ar.title, "unicode escapes decoded");
        test(BridgePayload.notificationId("42") == BridgePayload.notificationId("42"), "notification id stable");
        test(BridgePayload.notificationId("42") >= 1000, "notification id avoids reserved range");
        test(BridgePayload.notificationId("") >= 1000, "empty id still safe");
        test(BridgePayload.notificationId(null) >= 1000, "null id still safe");

        // ---- scheduleDaily payload ----
        BridgePayload.DailyRequest daily = BridgePayload.parseDaily(
            "{\"time\":\"08:30\",\"lang\":\"ar\",\"items\":["
            + "{\"date\":\"2026-12-25\",\"title\":\"عيد الميلاد\",\"body\":\"قداس\",\"url\":\"/calendar\"},"
            + "{\"date\":\"2026-12-24\",\"title\":\"برامون\",\"body\":\"\",\"url\":\"//evil.example\"},"
            + "{\"date\":\"2026-12-25\",\"title\":\"عيد الميلاد المجيد\",\"body\":\"updated\"},"
            + "{\"date\":\"2026-13-40\",\"title\":\"bad date\"},"
            + "{\"date\":\"2026-12-26\",\"title\":\"\"},"
            + "\"junk\"]}");
        test(daily != null, "daily payload parses");
        test(daily.hour == 8 && daily.minute == 30, "daily time parsed");
        eq("ar", daily.lang, "daily lang parsed");
        test(daily.items.size() == 2, "invalid/duplicate items dropped, got " + daily.items.size());
        eq("2026-12-24", daily.items.get(0).date, "items sorted by date");
        eq("/calendar", daily.items.get(0).path, "item external url falls back to /calendar");
        eq("عيد الميلاد المجيد", daily.items.get(1).title, "last item for a date wins (dedupe)");
        test(BridgePayload.parseDaily("{\"time\":\"24:00\",\"items\":[]}") == null, "hour 24 rejected");
        test(BridgePayload.parseDaily("{\"time\":\"8:30\",\"items\":[]}") == null, "non HH:MM rejected");
        test(BridgePayload.parseDaily("{\"items\":[]}") == null, "missing time rejected");
        eq("en", BridgePayload.parseDaily("{\"time\":\"07:00\",\"lang\":\"fr\",\"items\":[]}").lang,
            "unknown lang defaults to en");
        test(BridgePayload.parseDaily("{\"time\":\"07:00\"}").items.isEmpty(),
            "missing items means fallback-only schedule");

        // ---- item lookup, pruning, fallback text ----
        eq("برامون", BridgePayload.itemFor(daily.items, "2026-12-24").title, "itemFor finds date");
        test(BridgePayload.itemFor(daily.items, "2027-01-01") == null, "exhausted items -> null (fallback)");
        test(BridgePayload.prune(daily.items, "2026-12-25").size() == 1, "prune drops past days");
        eq(BridgePayload.FALLBACK_TITLE_AR, BridgePayload.fallbackTitle("ar"), "arabic fallback title");
        eq(BridgePayload.FALLBACK_TITLE_EN, BridgePayload.fallbackTitle("en"), "english fallback title");

        // ---- storage round-trip ----
        List<BridgePayload.Item> round = BridgePayload.itemsFromJson(BridgePayload.itemsToJson(daily.items));
        test(round.size() == 2 && "عيد الميلاد المجيد".equals(round.get(1).title)
            && "/calendar".equals(round.get(0).path), "items JSON round-trip");
        test(BridgePayload.itemsFromJson("garbage").isEmpty(), "corrupt storage -> empty, no crash");

        // ---- next-alarm computation shared with the reminder ----
        ZoneId cairo = ZoneId.of("Africa/Cairo");
        eq("2026-12-24T06:30:00Z",
            ReminderTime.next(Instant.parse("2026-12-24T05:00:00Z"), cairo, 8, 30, "").toString(),
            "daily next alarm today before time");
        eq("2026-12-25T06:30:00Z",
            ReminderTime.next(Instant.parse("2026-12-24T07:00:00Z"), cairo, 8, 30, "2026-12-24").toString(),
            "daily next alarm tomorrow after delivery (dedupe)");

        System.out.println(assertions + " bridge payload assertions passed.");
    }

    private static String repeat(String s, int n) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < n; i++) b.append(s);
        return b.toString();
    }
}
