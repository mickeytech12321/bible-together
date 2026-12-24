import {test,expect} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
// Optional real-data bridge for CI environments where Chromium cannot reach
// Supabase directly but the workspace HTTPS client can. Never mocks scripture.
test.beforeEach(async({page})=>{
 if(!process.env.BT_E2E_API_BRIDGE)return;
 await page.route(/https:\/\/[a-z0-9]+\.supabase\.co\/rest\/v1\/(canon_books|bible_translations|bible_verses|bible_verse_mappings)\?/,async route=>{
  try{const {stdout}=await exec('curl',['--fail','--silent','--show-error','--max-time','35','-H','apikey: '+route.request().headers().apikey,'-H','Accept: application/json',route.request().url()],{maxBuffer:5*1024*1024});await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:stdout})}
  catch(e){await route.abort('failed');throw e}
 });
});
test('landing, persistent appearance and RTL',async({page})=>{
 await page.goto('/');await expect(page.getByRole('heading',{name:/Read together/})).toBeVisible();
 await page.getByRole('button',{name:'Toggle dark mode'}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.getByRole('button',{name:'Switch language'}).click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBeTruthy();
});
test('public reader loads genuine editions, chapter navigation & parallel',async({page})=>{
 await page.goto('/read/GEN-1');await expect(page.getByText(/In the beginning, God created/i)).toBeVisible();
 await page.getByRole('combobox',{name:'Reading language'}).selectOption('parallel');
 await expect(page.locator('.scripture [dir=rtl] .verse').first()).toBeVisible();await expect(page.getByText('No verified verse alignment. Columns are independent.')).toBeVisible();
 await page.getByRole('button',{name:'Next',exact:true}).click();await expect(page).toHaveURL(/GEN-2/);
});
test('deuterocanonical English and protected group route',async({page})=>{
 await page.goto('/read/TOB-1');await expect(page.locator('.scripture .verse').first()).toBeVisible();
 await page.goto('/read/ESG-1');await expect(page.locator('.scripture .verse').first()).toBeVisible();
 await page.goto('/groups');await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
});
test('service worker manifest is served and shell can reload offline',async({page,context,request})=>{
 const manifest=await request.get('/manifest.webmanifest');expect(manifest.ok()).toBeTruthy();expect((await manifest.json()).name).toBe('Bible Together');
 await page.goto('/read/GEN-1');await expect(page.locator('.scripture .verse').first()).toBeVisible();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await context.setOffline(true);await page.reload();
 await expect(page.locator('.scripture .verse').first()).toBeVisible();
 await expect(page.getByText(/Offline — cached/)).toBeVisible();await context.setOffline(false);
});
test('guest settings hide account actions and offer sign-in',async({page})=>{
 await page.goto('/settings');
 await expect(page.getByRole('button',{name:'Light'})).toBeVisible();
 await expect(page.getByText('Sign in to manage your account, bookmarks and notes.')).toBeVisible();
 await expect(page.getByRole('link',{name:'Edit profile'})).toHaveCount(0);
 await expect(page.getByText('Bible Together v2.6.0')).toBeVisible();
});
test('login offers show-password and register validates confirmation',async({page})=>{
 await page.goto('/auth/login');
 await expect(page.getByRole('button',{name:'Show password'})).toBeVisible();
 await page.goto('/auth/register');
 await expect(page.getByLabel('Confirm password')).toBeVisible();
 await expect(page.getByText('Use at least 10 characters.')).toBeVisible();
});
test('public verse search finds text and links to the reader',async({page})=>{
 await page.goto('/search?q=beginning');
 await expect(page.getByText(/In the beginning, God created/i)).toBeVisible();
 await page.getByRole('link',{name:/Genesis 1:1/}).first().click();
 await expect(page).toHaveURL(/GEN-1/);
});
test('protected library route redirects guests to sign in',async({page})=>{
 await page.goto('/library');
 await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
});

test('offline downloads page lists translations', async ({page})=>{
 await page.goto('/offline');
 await expect(page.getByRole('heading',{name:'Offline Bible'})).toBeVisible();
 await expect(page.getByText('Chapters saved on this device')).toBeVisible();
 await expect(page.getByRole('button',{name:/Download|Update/}).first()).toBeVisible();
});
test('settings links to offline downloads and shows version', async ({page})=>{
 await page.goto('/settings');
 await expect(page.getByText('Bible Together v2.6.0')).toBeVisible();
 await expect(page.getByRole('link',{name:'Offline Bible downloads'})).toBeVisible();
});

test('Coptic calendar shows today, feasts and synaxarium', async ({page})=>{
 await page.goto('/calendar');
 await expect(page.getByRole('heading',{name:'Coptic calendar'})).toBeVisible();
 await expect(page.getByText('Coptic date')).toBeVisible();
 await expect(page.getByRole('heading',{name:/Synaxarium/})).toBeVisible();
 await expect(page.getByText('Upcoming feasts and fasts')).toBeVisible();
 await expect(page.getByRole('link',{name:/Psalm/})).toBeVisible();
});

test('reader offers chapter audio', async ({page})=>{
 await page.goto('/read/GEN-1');
 await expect(page.getByText('Listen')).toBeVisible();
 await expect(page.getByRole('button',{name:'Play'})).toBeVisible();
});

test('Arabic search is diacritic-insensitive', async ({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Switch language'}).click();
 await page.goto('/search?q='+encodeURIComponent('الْبَدْء'));
 await expect(page.getByText('التكوين 1:1')).toBeVisible();
});

test('calendar shows structured daily readings', async ({page})=>{
 await page.goto('/calendar');
 await expect(page.getByText('Vespers')).toBeVisible();
 await expect(page.getByText('Liturgy')).toBeVisible();
 await expect(page.getByText('Fasting today: Nativity Fast')).toBeVisible();
});
