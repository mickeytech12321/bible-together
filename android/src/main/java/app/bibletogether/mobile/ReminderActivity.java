package app.bibletogether.mobile;

import android.Manifest;
import android.app.Activity;
import android.app.TimePickerDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.format.DateFormat;
import android.view.Gravity;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.AdapterView;
import java.util.Calendar;
import java.util.Date;

public final class ReminderActivity extends Activity {
    private static final int REQUEST_NOTIFICATIONS = 301;
    private ReminderStore store;
    private Switch enable;
    private Button timeButton, exactButton, notificationButton;
    private TextView status;
    private TextView dailyStatus;
    private Spinner language;
    private int hour, minute;
    private boolean testAfterPermission;
    private boolean ready;
    private boolean dirty;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        store = new ReminderStore(this);
        hour = store.hour(); minute = store.minute();
        LinearLayout root = Ui.column(this); root.setBackgroundColor(Ui.color(this, R.color.background));
        LinearLayout top = new LinearLayout(this); top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(Ui.dp(this, 16), Ui.dp(this, 4), Ui.dp(this, 16), Ui.dp(this, 4));
        Button back = Ui.button(this, R.string.back, false); back.setOnClickListener(v -> finish());
        top.addView(back); root.addView(top);
        ScrollView scroll = new ScrollView(this); scroll.setFillViewport(true);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout page = Ui.column(this);
        page.setPadding(Ui.dp(this, 20), Ui.dp(this, 16), Ui.dp(this, 20), Ui.dp(this, 28));
        scroll.addView(page);
        page.addView(Ui.text(this, getString(R.string.reading_reminder), 27, true, R.color.foreground));
        Ui.space(page, this, 8);
        page.addView(Ui.text(this, getString(R.string.reminder_subtitle), 16, false, R.color.muted));
        Ui.space(page, this, 24);

        LinearLayout card = Ui.column(this);
        card.setBackground(Ui.background(this, R.color.surface, 18, true));
        card.setPadding(Ui.dp(this, 18), Ui.dp(this, 18), Ui.dp(this, 18), Ui.dp(this, 18));
        page.addView(card, new LinearLayout.LayoutParams(-1, -2));
        enable = new Switch(this);
        enable.setText(R.string.daily_enabled); enable.setTextSize(17);
        enable.setTextColor(Ui.color(this, R.color.foreground)); enable.setChecked(store.enabled());
        enable.setMinHeight(Ui.dp(this, 48)); card.addView(enable);
        Ui.space(card, this, 16);
        card.addView(Ui.text(this, getString(R.string.reminder_time), 14, true, R.color.muted));
        Ui.space(card, this, 7);
        timeButton = Ui.button(this, R.string.reminder_time, false); timeButton.setTextSize(28);
        timeButton.setContentDescription(getString(R.string.reminder_time));
        card.addView(timeButton, new LinearLayout.LayoutParams(-1, Ui.dp(this, 68)));
        timeButton.setOnClickListener(v -> new TimePickerDialog(this, (picker, h, m) -> {
            hour = h; minute = m; updateTime(); changed();
        }, hour, minute, DateFormat.is24HourFormat(this)).show());
        Ui.space(card, this, 20);
        card.addView(Ui.text(this, getString(R.string.reminder_language), 14, true, R.color.muted));
        language = new Spinner(this);
        ArrayAdapter<String> adapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, new String[]{"English", "العربية"});
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        language.setAdapter(adapter); language.setSelection("ar".equals(store.language()) ? 1 : 0, false);
        card.addView(language, new LinearLayout.LayoutParams(-1, Ui.dp(this, 48)));
        Ui.space(card, this, 16);
        Button save = Ui.button(this, R.string.save, true); card.addView(save, new LinearLayout.LayoutParams(-1, -2));
        save.setOnClickListener(v -> save());
        Ui.space(page, this, 16);

        status = Ui.text(this, "", 15, false, R.color.foreground);
        status.setBackground(Ui.background(this, R.color.surface, 14, true));
        status.setPadding(Ui.dp(this, 16), Ui.dp(this, 14), Ui.dp(this, 16), Ui.dp(this, 14));
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        page.addView(status, new LinearLayout.LayoutParams(-1, -2));
        Ui.space(page, this, 12);
        dailyStatus = Ui.text(this, "", 15, false, R.color.foreground);
        dailyStatus.setBackground(Ui.background(this, R.color.surface, 14, true));
        dailyStatus.setPadding(Ui.dp(this, 16), Ui.dp(this, 14), Ui.dp(this, 16), Ui.dp(this, 14));
        page.addView(dailyStatus, new LinearLayout.LayoutParams(-1, -2));
        Ui.space(page, this, 12);

        exactButton = Ui.button(this, R.string.exact_access, false);
        page.addView(exactButton, new LinearLayout.LayoutParams(-1, -2));
        exactButton.setOnClickListener(v -> openExact());
        Ui.space(page, this, 8);
        notificationButton = Ui.button(this, R.string.notification_access, false);
        page.addView(notificationButton, new LinearLayout.LayoutParams(-1, -2));
        notificationButton.setOnClickListener(v -> openNotificationSettings());
        Ui.space(page, this, 8);
        Button test = Ui.button(this, R.string.test_notification, false);
        page.addView(test, new LinearLayout.LayoutParams(-1, -2)); test.setOnClickListener(v -> test());
        Ui.space(page, this, 16);
        page.addView(Ui.text(this, getString(R.string.reminder_help), 14, false, R.color.muted));

        if (saved != null) {
            hour = saved.getInt("hour", hour); minute = saved.getInt("minute", minute);
            enable.setChecked(saved.getBoolean("enable", store.enabled()));
            language.setSelection(saved.getInt("language", language.getSelectedItemPosition()), false);
            testAfterPermission = saved.getBoolean("test");
            dirty = saved.getBoolean("dirty");
        }
        enable.setOnCheckedChangeListener((b, value) -> changed());
        language.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(AdapterView<?> parent, View v, int position, long id) {
                if (ready && !chosenLanguage().equals(store.language())) changed();
            }
            @Override public void onNothingSelected(AdapterView<?> p) {}
        });
        setContentView(root); Ui.setEdgeInsets(this, root);
        ready = true; updateTime(); refreshStatus();
    }
    private String chosenLanguage() { return language.getSelectedItemPosition() == 1 ? "ar" : "en"; }
    private String clock(int h, int m) {
        Calendar c = Calendar.getInstance(); c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m);
        return DateFormat.getTimeFormat(this).format(c.getTime());
    }
    private void updateTime() { timeButton.setText(clock(hour, minute)); }
    private void changed() { dirty = true; refreshStatus(); }
    private void save() {
        store.configure(enable.isChecked(), hour, minute, chosenLanguage());
        dirty = false;
        boolean scheduled = enable.isChecked() ? ReminderScheduler.scheduleFresh(this) : false;
        if (!enable.isChecked()) ReminderScheduler.cancel(this);
        refreshStatus();
        if (scheduled || !enable.isChecked()) Toast.makeText(this, R.string.saved, Toast.LENGTH_SHORT).show();
        if (enable.isChecked() && !ReminderNotifications.allowed(this)) askNotification(false);
    }
    private void refreshDailyStatus() {
        DailyScheduleStore daily = new DailyScheduleStore(this);
        if (!daily.enabled()) {
            dailyStatus.setText(R.string.daily_calendar_status_off);
        } else {
            dailyStatus.setText(getString(R.string.daily_calendar_status_on,
                clock(daily.hour(), daily.minute()),
                "ar".equals(daily.language()) ? "العربية" : "English",
                daily.itemCount()));
        }
    }
    private void refreshStatus() {
        refreshDailyStatus();
        if (dirty) status.setText(R.string.status_unsaved);
        else if (!store.enabled()) status.setText(R.string.status_disabled);
        else if (!ReminderNotifications.allowed(this)) status.setText(R.string.status_blocked);
        else if (store.scheduledAt() <= 0) status.setText(R.string.status_error);
        else {
            Date d = new Date(store.scheduledAt());
            String next = DateFormat.getMediumDateFormat(this).format(d) + " · " + DateFormat.getTimeFormat(this).format(d);
            status.setText(getString(store.exact() && ReminderScheduler.canExact(this) ? R.string.status_exact : R.string.status_approx,
                clock(store.hour(), store.minute()), next));
        }
        exactButton.setVisibility(Build.VERSION.SDK_INT >= 31 && !ReminderScheduler.canExact(this)
            && (enable.isChecked() || store.enabled()) ? View.VISIBLE : View.GONE);
    }
    private void openExact() {
        if (Build.VERSION.SDK_INT < 31) return;
        try { startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))); }
        catch (RuntimeException e) { Toast.makeText(this, R.string.settings_unavailable, Toast.LENGTH_SHORT).show(); }
    }
    private void openNotificationSettings() {
        try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }
        catch (RuntimeException e) { Toast.makeText(this, R.string.settings_unavailable, Toast.LENGTH_SHORT).show(); }
    }
    private void askNotification(boolean test) {
        testAfterPermission = test;
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
            != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
        } else {
            testAfterPermission = false;
            Toast.makeText(this, R.string.notification_required, Toast.LENGTH_SHORT).show();
            openNotificationSettings();
        }
    }
    private void test() {
        if (!ReminderNotifications.allowed(this)) { askNotification(true); return; }
        Toast.makeText(this, ReminderNotifications.post(this, chosenLanguage(), true) ? R.string.test_sent : R.string.notification_required,
            Toast.LENGTH_SHORT).show();
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code == REQUEST_NOTIFICATIONS) {
            boolean send = testAfterPermission; testAfterPermission = false;
            if (send && ReminderNotifications.allowed(this)) test();
            if (store.enabled()) ReminderScheduler.restore(this);
            refreshStatus();
        }
    }
    @Override protected void onResume() {
        super.onResume();
        if (store.enabled()) ReminderScheduler.restore(this);
        if (ready) refreshStatus();
    }
    @Override protected void onSaveInstanceState(Bundle b) {
        b.putInt("hour", hour); b.putInt("minute", minute); b.putBoolean("enable", enable.isChecked());
        b.putInt("language", language.getSelectedItemPosition()); b.putBoolean("test", testAfterPermission); b.putBoolean("dirty", dirty);
        super.onSaveInstanceState(b);
    }
}
