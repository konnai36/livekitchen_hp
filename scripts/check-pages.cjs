// Run after node build-pages.cjs, with the same CF_PAGES_BRANCH.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const production = process.env.CF_PAGES_BRANCH === 'main';
const origin = 'https://livekitchen.tokyo';
const locales = {'':'ja', 'en/':'en', 'zh/':'zh-Hans'};
const read = route => fs.readFileSync(path.join('dist',route,'index.html'),'utf8');
const expected = ['13,000','20,000','25,000','48,000'];
let checked=0;
for (const prefix of ['', 'b/']) {
 for (const [locale,lang] of Object.entries(locales)) {
  for (const section of ['', 'pricing/']) {
   const route=locale+section;
   const html=read(prefix+route);
   const live=production&&!prefix;
   assert.ok(html.includes('<html lang="'+(lang==='en'?'en-GB':lang)+'"'),prefix+route+' language');
   assert.equal((html.match(/<h1\b/g)||[]).length,1,prefix+route);
   assert.ok(html.includes('name="robots" content="'+(live?'index,follow':'noindex,nofollow')+'"'));
   assert.ok(html.includes('name="ga4-enabled" content="'+live+'"'));
   assert.ok(html.includes('rel="canonical" href="'+origin+'/'+route+'"'));
   assert.ok(html.includes('property="og:url" content="'+origin+'/'+route+'"'));
   for (const [dir,language] of Object.entries(locales)) {
    assert.ok(html.includes('hreflang="'+language+'" href="'+origin+'/'+dir+section+'"'));
    assert.ok(html.includes('href="/'+prefix+dir+section+'"'));
   }
   for (const price of expected) assert.ok(html.includes(price),route+' '+price);
   if (!section) assert.ok(html.includes('mailto:livekitchen.co@gmail.com?subject='),'Missing direct no-script email fallback: '+route);
   assert.ok(!/<form\b|\/api\/inquiries|href="\/cm\//.test(html));
   assert.equal((html.match(/class="text-link plan-enquiry"/g)||[]).length,section?3:0);
   if (section) for (const course of ['regular','premium','luxury']) {
     assert.ok(html.includes('class="text-link plan-enquiry" href="/'+prefix+locale+'?course='+course+'#contact"'));
   }
   const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
   assert.equal(new Set(ids).size,ids.length,'Duplicate IDs in '+route);
   for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id),route+' #'+id);
   if(!section) {
    assert.ok(html.includes('class="hero-proof"'));
    assert.ok(html.includes('id="booking-flow"'));
    assert.equal((html.match(/class="text-link service-enquiry"/g)||[]).length,2);
    for (const service of ['private-chef','catering']) {
      assert.ok(html.includes('class="text-link service-enquiry" href="/'+prefix+locale+'?service='+service+'#contact"'));
    }
    assert.ok(html.includes('data-enquiry-composer hidden'),'Composer must stay hidden if scripting fails');
    assert.equal((html.match(/data-enquiry-field="/g)||[]).length,7);
    assert.ok(html.includes('data-enquiry-preview readonly'));
    assert.ok(html.includes('data-enquiry-open'));
    assert.ok(html.includes('data-enquiry-copy'));
    assert.match(html,/src="[^"]*enquiry-[0-9a-f]{16}\.js" defer/);
    assert.ok(html.includes('gallery-04.webp'));
    for(let i=1;i<=4;i++) assert.ok(html.includes('catering-latest-0'+i+'-thumb.webp'));
   }
   checked++;
  }
 }
}
const privacy=read('privacy/');
assert.ok(privacy.includes('data-analytics-consent="granted"'));
assert.ok(privacy.includes('data-analytics-consent="denied"'));
assert.ok(privacy.includes('name="robots" content="'+(production?'index,follow':'noindex,nofollow')+'"'));
assert.ok(fs.existsSync('dist/_headers'));
assert.equal(fs.existsSync('dist/sitemap.xml'),production);
if (production) {
 const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');
 assert.equal((sitemap.match(/<loc>/g)||[]).length,7);
 assert.ok(!sitemap.includes('/b/'));
 assert.ok(fs.readFileSync('dist/robots.txt','utf8').includes(origin+'/sitemap.xml'));
}
console.log('Checked '+(checked+1)+' HTML routes, multilingual navigation, prices, contact, analytics flags and SEO.');
