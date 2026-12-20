package app.bibletogether.mobile;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/** Wall-clock schedules, not fixed 24-hour intervals, including DST. */
public final class ReminderTime {
    private ReminderTime() {}
    public static Instant next(Instant now, ZoneId zone, int hour, int minute, String lastDeliveredDate) {
        LocalDate day = now.atZone(zone).toLocalDate();
        LocalTime time = LocalTime.of(hour, minute);
        for (int i = 0; i < 3; i++, day = day.plusDays(1)) {
            Instant candidate = ZonedDateTime.of(day, time, zone).toInstant();
            if (candidate.isAfter(now) && !day.toString().equals(lastDeliveredDate)) return candidate;
        }
        throw new IllegalStateException("Could not calculate next reminder");
    }
    public static String date(Instant instant, ZoneId zone) {
        return instant.atZone(zone).toLocalDate().toString();
    }
    public static boolean eligible(long expectedAt, long receivedAt, Instant now, ZoneId zone, String lastDeliveredDate) {
        if (expectedAt <= 0 || expectedAt != receivedAt || now.toEpochMilli() + 1_000 < expectedAt) return false;
        String scheduledDay = date(Instant.ofEpochMilli(expectedAt), zone);
        String currentDay = date(now, zone);
        return scheduledDay.equals(currentDay) && !currentDay.equals(lastDeliveredDate);
    }
}
