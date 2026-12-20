package app.bibletogether.mobile;

import java.time.Instant;
import java.time.ZoneId;

public final class ReminderTimeTest {
    private static int assertions;
    private static void test(boolean condition, String title) {
        if (!condition) throw new AssertionError(title);
        System.out.println("PASS: " + title);
        assertions++;
    }
    private static Instant i(String s) { return Instant.parse(s); }
    private static void at(String title, String now, String zone, int h, int m, String last, String expected) {
        test(ReminderTime.next(i(now), ZoneId.of(zone), h, m, last).equals(i(expected)), title);
    }
    public static void main(String[] args) {
        at("before time: today", "2026-12-20T15:00:00Z", "Africa/Cairo", 20, 0, "", "2026-12-20T18:00:00Z");
        at("after time: tomorrow", "2026-12-20T20:01:00Z", "Africa/Cairo", 20, 0, "", "2026-12-21T18:00:00Z");
        at("exact boundary: next day", "2026-12-20T18:00:00Z", "Africa/Cairo", 20, 0, "", "2026-12-21T18:00:00Z");
        at("no duplicates after editing today's schedule", "2026-12-20T15:00:00Z", "Africa/Cairo", 20, 0, "2026-12-20", "2026-12-21T18:00:00Z");
        at("timezone follows device local wall clock", "2026-12-20T15:00:00Z", "Europe/Berlin", 20, 0, "", "2026-12-20T19:00:00Z");
        at("DST gap moves forward one hour", "2026-03-29T00:00:00Z", "Europe/Berlin", 2, 30, "", "2026-03-29T01:30:00Z");
        at("DST overlap uses first occurrence", "2026-10-25T00:00:00Z", "Europe/Berlin", 2, 30, "", "2026-10-25T00:30:00Z");
        at("DST overlap does not schedule second duplicate", "2026-10-25T00:45:00Z", "Europe/Berlin", 2, 30, "2026-10-25", "2026-10-26T01:30:00Z");
        ZoneId zone = ZoneId.of("Africa/Cairo");
        long due = i("2026-12-20T18:00:00Z").toEpochMilli();
        test(ReminderTime.eligible(due, due, i("2026-12-20T18:00:01Z"), zone, ""), "scheduled notification is eligible");
        test(!ReminderTime.eligible(due, due + 1000, i("2026-12-20T18:00:01Z"), zone, ""), "stale pending-intent timestamp rejected");
        test(!ReminderTime.eligible(due, due, i("2026-12-20T17:55:00Z"), zone, ""), "early broadcast rejected");
        test(!ReminderTime.eligible(due, due, i("2026-12-20T18:01:00Z"), zone, "2026-12-20"), "backup alarm duplicate rejected");
        test(!ReminderTime.eligible(due, due, i("2026-12-21T01:00:00Z"), zone, ""), "previous day delayed notification skipped");
        test(!ReminderTime.eligible(0, 0, i("2026-12-20T18:00:01Z"), zone, ""), "unscheduled broadcast rejected");
        boolean invalid = false;
        try { ReminderTime.next(Instant.now(), zone, 24, 0, ""); } catch (java.time.DateTimeException e) { invalid = true; }
        test(invalid, "invalid hour rejected");
        System.out.println(assertions + " reminder scheduling assertions passed.");
    }
}
