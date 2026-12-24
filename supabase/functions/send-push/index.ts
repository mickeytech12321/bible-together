import webpush from 'npm:web-push@3.6.7';
import {createClient} from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);
webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
);

const TEXT: Record<string, {en: string; ar: string}> = {
  comment: {en: 'New comment on your reflection', ar: 'تعليق جديد على تأملك'},
  reaction: {en: 'New encouragement on your reflection', ar: 'تشجيع جديد على تأملك'},
  mention: {en: 'You were mentioned', ar: 'تم ذكرك في تأمل'},
  reflection_new: {en: 'New reflection in your group', ar: 'تأمل جديد في مجموعتك'},
  journey_encouragement: {en: 'Encouragement in your journey', ar: 'تشجيع في رحلتك'},
  journey_progress: {en: 'Journey progress update', ar: 'تحديث تقدم الرحلة'},
  daily_calendar: {en: 'Today in the calendar', ar: 'اليوم في التقويم'},
};

Deno.serve(async (req) => {
  if (req.headers.get('x-push-secret') !== Deno.env.get('PUSH_WEBHOOK_SECRET')) {
    return new Response('unauthorized', {status: 401});
  }
  const {record} = await req.json();
  if (!record?.id || record.pushed_at) return Response.json({skipped: true});
  const {data: subs} = await supabase
    .from('push_subscriptions').select('*').eq('user_id', record.user_id);
  let sent = 0;
  for (const sub of subs ?? []) {
    const lang = sub.lang === 'ar' ? 'ar' : 'en';
    const body = TEXT[record.kind]?.[lang] ?? (lang === 'ar' ? 'إشعار جديد' : 'New notification');
    const url = record.reflection_id
      ? '/reflections/' + record.reflection_id
      : record.journey_id ? '/journeys/' + record.journey_id : '/notifications';
    try {
      await webpush.sendNotification(
        {endpoint: sub.endpoint, keys: {p256dh: sub.p256dh, auth: sub.auth_key}},
        JSON.stringify({title: 'Bible Together', body, url}),
        {TTL: 60 * 60 * 24},
      );
      sent++;
    } catch (e) {
      const status = (e as {statusCode?: number}).statusCode;
      if (status === 404 || status === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', sub.id);
      }
    }
  }
  await supabase.from('notifications')
    .update({pushed_at: new Date().toISOString()}).eq('id', record.id);
  return Response.json({sent});
});
