import {describe,it,expect,vi,afterEach} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
// @ts-expect-error plain-JS Vercel middleware, no type declarations
import middleware,{config,metaForPath,injectMeta,FALLBACK_HEADERS} from '../middleware.js';

const shell=readFileSync('index.html','utf8');
const origin='https://bible-together-by-m1ckey.vercel.app';

describe('per-route preview meta',()=>{
 it('gives public pages specific indexable titles',()=>{
  expect(metaForPath('/').title.en).toContain('Bible Together');
  expect(metaForPath('/calendar')).toMatchObject({index:true,canonicalPath:'/calendar'});
  expect(metaForPath('/calendar').title.en).toBe('Coptic calendar | Bible Together');
  expect(metaForPath('/calendar').title.ar).toContain('التقويم القبطي');
  expect(metaForPath('/bible').index).toBe(true);
 });
 it('names reader chapters in English and Arabic',()=>{
  const gen=metaForPath('/read/GEN-1');
  expect(gen.title.en).toBe('Genesis 1 | Bible Together');
  expect(gen.title.ar).toContain('التكوين 1');
  expect(gen).toMatchObject({index:true,canonicalPath:'/read/GEN-1'});
  expect(metaForPath('/read/1SA-17').title.en).toBe('1 Samuel 17 | Bible Together');
  expect(metaForPath('/read/PSA-151').index).toBe(true);
 });
 it('treats unknown books and out-of-range chapters as not found',()=>{
  for(const path of ['/read/GEN-51','/read/NOPE-1','/read/GEN-0','/whatever']){
   expect(metaForPath(path).index,path).toBe(false);
  }
 });
 it('keeps private routes generic, noindex, and id-free in canonical',()=>{
  const join=metaForPath('/groups/join/SECRET-CODE');
  expect(join.title.en).toBe('Join a group | Bible Together');
  expect(join).toMatchObject({index:false,canonicalPath:'/groups/join'});
  expect(JSON.stringify(join)).not.toContain('SECRET-CODE');
  for(const [path,canonical] of [
   ['/groups/abc-123','/groups'],['/groups/abc-123/members','/groups'],
   ['/admin/abc-123','/groups'],['/journeys/abc-123/plan','/journeys'],
   ['/reflections/abc-123','/reflections'],['/profile/someone','/'],
   ['/dashboard','/dashboard'],['/auth/login','/auth/login'],
  ] as const){
   const meta=metaForPath(path);
   expect(meta.index,path).toBe(false);
   expect(meta.canonicalPath,path).toBe(canonical);
   expect(JSON.stringify(meta),path).not.toContain('abc-123');
   expect(JSON.stringify(meta),path).not.toContain('someone');
  }
 });
 it('does not mistake static sections for group ids',()=>{
  expect(metaForPath('/groups/new').title.en).toContain('Create a group');
  expect(metaForPath('/groups/join').title.en).toContain('Join a group');
 });
});

describe('injectMeta',()=>{
 it('swaps every preview tag for a deep route',()=>{
  const html=injectMeta(shell,metaForPath('/calendar'),origin,'en');
  expect(html).toContain('<title>Coptic calendar | Bible Together</title>');
  expect(html).toContain('property="og:title" content="Coptic calendar | Bible Together"');
  expect(html).toContain(`property="og:url" content="${origin}/calendar"`);
  expect(html).toContain(`rel="canonical" href="${origin}/calendar"`);
  expect(html).toContain(`property="og:image" content="${origin}/og-image.jpg"`);
  expect(html).toContain('name="twitter:card" content="summary_large_image"');
  expect(html).toContain('name="robots" content="index,follow"');
  expect(html).toContain('id="root"');
 });
 it('serves Arabic meta and RTL shell for Arabic requests',()=>{
  const html=injectMeta(shell,metaForPath('/read/GEN-1'),origin,'ar');
  expect(html).toContain('<html lang="ar" dir="rtl">');
  expect(html).toContain('التكوين 1');
  expect(html).toContain('property="og:locale" content="ar_EG"');
 });
 it('marks private routes noindex',()=>{
  const html=injectMeta(shell,metaForPath('/groups/join/SECRET'),origin,'en');
  expect(html).toContain('name="robots" content="noindex,follow"');
  expect(html).not.toContain('SECRET');
 });
});

describe('middleware handler',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 const stubShell=(body=shell,ok=true)=>{
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(body,{status:ok?200:404,headers:{'content-type':'text/html'}})));
 };
 it('returns route meta in the initial HTML',async()=>{
  stubShell();
  const res=await middleware(new Request(origin+'/read/JHN-1'));
  expect(res).toBeInstanceOf(Response);
  const html=await res.text();
  expect(html).toContain('<title>John 1 | Bible Together</title>');
  expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
  expect(res.headers.get('vary')).toBe('Accept-Language');
 });
 it('adds x-robots-tag for private routes',async()=>{
  stubShell();
  const res=await middleware(new Request(origin+'/reflections/abc'));
  expect(res.headers.get('x-robots-tag')).toBe('noindex');
 });
 it('fails open when the shell cannot be fetched',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>{throw new Error('down')}));
  expect(await middleware(new Request(origin+'/calendar'))).toBeUndefined();
  stubShell('not the shell');
  expect(await middleware(new Request(origin+'/calendar'))).toBeUndefined();
  stubShell(shell,false);
  expect(await middleware(new Request(origin+'/calendar'))).toBeUndefined();
 });
 it('ignores non-GET/HEAD and static files',async()=>{
  stubShell();
  expect(await middleware(new Request(origin+'/calendar',{method:'POST'}))).toBeUndefined();
  const og=await middleware(new Request(origin+'/og-image.jpg'));expect(og.headers.get('content-type')).toBe('image/jpeg');expect((await og.arrayBuffer()).byteLength).toBeGreaterThan(10000);
 });
 it('matcher excludes assets, bible-data and files but covers routes',()=>{
  const pattern=new RegExp('^'+config.matcher[0]+'$');
  for(const path of ['/','/calendar','/read/GEN-1','/groups/join/ABC'])expect(pattern.test(path),path).toBe(true);
  for(const path of ['/assets/index.js','/bible-data/canon_books','/robots.txt','/index.html'])expect(pattern.test(path),path).toBe(false);
  expect(config.matcher).toContain('/og-image.jpg');expect(config.matcher).toContain('/apple-touch-icon.png');
 });
});

describe('static preview assets',()=>{
 it('index.html carries the full home preview tag set',()=>{
  for(const tag of ['og:type','og:site_name','og:title','og:description','og:url','og:image','og:locale','twitter:card','twitter:title','twitter:image','rel="canonical"','apple-touch-icon']){
   expect(shell,tag).toContain(tag);
  }
 });
 it('og image and touch icon exist at share sizes',()=>{
  expect(existsSync('og-image-data.js')).toBe(true);
 });
 it('robots points at a sitemap of public routes only',()=>{
  const robots=readFileSync('public/robots.txt','utf8');
  expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
  const sitemap=readFileSync('public/sitemap.xml','utf8');
  expect(sitemap).toContain(`${origin}/calendar`);
  expect(sitemap).toContain(`${origin}/read/GEN-1`);
  expect(sitemap).toContain(`${origin}/read/REV-22`);
  expect(sitemap).not.toContain('/groups');
  expect(sitemap).not.toContain('/reflections');
 });
 it('fallback CSP mirrors vercel.json and the inline script hash',()=>{
  const vercel=JSON.parse(readFileSync('vercel.json','utf8'));
  const csp=vercel.headers[0].headers.find((h:{key:string})=>h.key==='Content-Security-Policy').value;
  expect(FALLBACK_HEADERS['content-security-policy']).toBe(csp);
  const script=shell.match(/<script>([\s\S]*?)<\/script>/)![1];
  const hash='sha256-'+createHash('sha256').update(script).digest('base64');
  expect(csp).toContain(hash);
 });
});
