// Cloudflare Pages: node build-pages.cjs -> dist. Keep GitHub Pages docs untouched.
const fs = require('node:fs');
const path = require('node:path');
const production = process.env.CF_PAGES_BRANCH === 'main';
const out = 'dist';
if (fs.existsSync(out) && fs.readdirSync(out).length) throw Error('Build in a clean checkout');
fs.mkdirSync(out, {recursive:true});
fs.cpSync('docs/assets', 'dist/assets', {recursive:true});
const pages = [];
const locales = {ja:'', en:'en/', 'zh-Hans':'zh/'};
const origin = 'https://livekitchen.tokyo';
const script = read('script.js');
const hash = value => require('node:crypto').createHash('sha256').update(value).digest('hex').slice(0,16);
const scriptName = 'script-' + hash(script) + '.js';
const measurementId = fs.readFileSync('docs/index.html','utf8')
  .match(/name="ga4-measurement-id" content="(G-[A-Z0-9]+)"/)[1];

function read(file) {
  return fs.readFileSync('docs/'+file,'utf8')
    .replaceAll('https://konnai36.github.io/livekitchen_hp',origin)
    .replaceAll('/livekitchen_hp','');
}
function write(file, data) {
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), {recursive:true});
  fs.writeFileSync(dest, data);
}
function page(file, html, indexable) {
  const robots = indexable ? 'index,follow' : 'noindex,nofollow';
  html = html.replace(/<meta name="(?:site-base|robots)"[^>]*>/gi,'')
    .replace('<head>', '<head><meta name="site-base" content=""><meta name="robots" content="'+robots+'">')
    .replace(/src="\/script.js[^"]*"/g, 'src="/'+scriptName+'" defer');
  if (/<form\b|(?:href|src)="\/cm(?:\/|")/i.test(html)) throw Error('Dynamic dependency in '+file);
  write(file, html);
  pages.push(file);
}
write(scriptName,script);
write('script.js',script);


// Both environments publish the same edition. Keep old /b/ links unindexed.
for (const prefix of ['', 'b/']) {
  const live = production && !prefix;
  const base = '/'+prefix;
  const normalize = data => data.replaceAll('/b/', base);
  const assetNames = {};
  for (const asset of ['language.js','language.css','style.css','enquiry.js']) {
    const data = normalize(read('b/'+asset));
    const filename = asset.replace(/\.(js|css)$/, '-'+hash(data)+'.$1');
    assetNames[asset] = filename;
    write(prefix+asset, data);
    write(prefix+filename, data);
  }
  if (!prefix) {
    page('privacy/index.html', read('privacy/index.html')
      .replace(/href="\/style\.css[^"]*"/g, 'href="/'+assetNames['style.css']+'"'), production);
  }
  for (const locale of Object.values(locales)) {
    for (const section of ['', 'pricing/']) {
      const route = locale+section;
      const file = route+'index.html';
      const alternates = Object.entries({...locales,'x-default':''}).map(([lang, dir]) =>
        '<link rel="alternate" hreflang="'+lang+'" href="'+origin+'/'+dir+section+'">').join('');
      const tags = '<link rel="canonical" href="'+origin+'/'+route+'">'+alternates+
        '<link rel="stylesheet" href="'+base+assetNames['language.css']+'">'+
        '<script src="'+base+assetNames['language.js']+'" defer></script>'+
        '<meta name="ga4-enabled" content="'+live+'"><meta name="analytics-consent-ui" content="'+live+'">'+
        '<meta name="analytics-preview" content="'+(!live)+'"><meta name="ga4-measurement-id" content="'+(live?measurementId:'')+'">';
      let html = normalize(read('b/'+file)
        .replace(/<link rel="(?:canonical|alternate)"[^>]*>/g,'')
        .replace(/<link rel="stylesheet" href="\/b\/language.css[^"]*">/g,'')
        .replace(/<script src="\/b\/language.js[^"]*"[^>]*><\/script>/g,'')
        .replace('href="/style.css?', 'href="/b/style.css?'));
      html = html.replace(/(<meta property="og:url" content=")[^"]*(")/g, '$1'+origin+'/'+route+'$2')
        .replace(/<link rel="stylesheet" href="[^"]*style\.css[^"]*">/g,
          '<link rel="stylesheet" href="'+base+assetNames['style.css']+'">');
      if (!section) {
        html = html.replace(/<script src="[^"]*enquiry\.js[^"]*"[^>]*><\/script>/g, '<script src="'+base+assetNames['enquiry.js']+'" defer></script>');
        const organization = {
          '@context':'https://schema.org',
          '@type':'Organization',name:'LiveKitchen',legalName:'ライブキッチン合同会社',
          url:origin+'/',logo:origin+'/assets/apple-touch-icon.png',
          email:'livekitchen.co@gmail.com',telephone:'+81-80-9811-1888',
          sameAs:['https://www.instagram.com/marcy.cooking/','https://x.com/Marcy2yoko']
        };
        html = html.replace('</head>','<script type="application/ld+json">'+JSON.stringify(organization).replace(/</g,'\\u003c')+'</script></head>');
      }
      if (section) html = html.replace('href="'+base+'zh/" hreflang="zh-Hans"', 'href="'+base+'zh/pricing/" hreflang="zh-Hans"');
      const menu = html.match(/class="language-switch"[^>]*>(.*?)<\/div>/s)?.[1];
      if (!menu || !Object.values(locales).every(dir => menu.includes('href="'+base+dir+section+'"'))) {
        throw Error('Missing language switch on '+base+route);
      }
      page(prefix+file, html.replace('</head>',tags+'</head>'),live);
    }
  }
}
const routes = Object.values(locales).flatMap(locale => [locale, locale+'pricing/']).concat('privacy/');
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n'+
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  routes.map(route => '<url><loc>'+origin+'/'+route+'</loc></url>').join('')+'</urlset>\n';
if (production) write('sitemap.xml', sitemap);
write('robots.txt', 'User-agent: *\nAllow: /\n'+(production?'Sitemap: '+origin+'/sitemap.xml\n':''));
fs.writeFileSync('dist/404.html','<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 | LiveKitchen</title><link rel="stylesheet" href="/style.css"></head><body><main class="section-shell"><p class="eyebrow">LIVEKITCHEN</p><h1>ページが見つかりません。</h1><p lang="en">Page not found.</p><p lang="zh-Hans">页面未找到。</p><p><a class="text-link" href="/">日本語</a> · <a class="text-link" href="/en/" lang="en">English</a> · <a class="text-link" href="/zh/" lang="zh-Hans">中文</a></p></main></body></html>');
fs.writeFileSync('dist/_headers',(production?'/b/*':'/*')+'\n  X-Robots-Tag: noindex, nofollow\n');
for (const file of pages) {
  const html = fs.readFileSync(out+'/'+file,'utf8');
  for (const [,url] of html.matchAll(/(?:src|href)="(\/[^"?#]*)/g)) {
    if (!fs.existsSync(out+url+(url.endsWith('/')?'index.html':''))) throw Error(file+' -> '+url);
  }
}
console.log('Built '+pages.length+' static pages for '+(production?'main':'preview'));

