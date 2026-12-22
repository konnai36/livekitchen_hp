// Cloudflare Pages: node build-pages.cjs -> dist. Keep GitHub Pages docs untouched.
const fs = require('node:fs');
const path = require('node:path');
const production = process.env.CF_PAGES_BRANCH === 'main';
const out = 'dist';
if (fs.existsSync(out) && fs.readdirSync(out).length) throw Error('Build in a clean checkout');
fs.mkdirSync(out, {recursive:true});
fs.cpSync('docs/assets', 'dist/assets', {recursive:true});
const pages = ['index.html','pricing/index.html','privacy/index.html','b/index.html','b/en/index.html','b/zh/index.html','b/pricing/index.html','b/en/pricing/index.html'];
for (const file of [...pages,'style.css','script.js','b/style.css','b/language.css','b/language.js']) {
  let data = fs.readFileSync('docs/'+file,'utf8')
    .replaceAll('https://konnai36.github.io/livekitchen_hp','https://livekitchen.tokyo')
    .replaceAll('/livekitchen_hp','');
  if (file.endsWith('.html')) {
    const index = production && !file.startsWith('b/');
    data = data.replace(/<meta name="(?:site-base|robots)"[^>]*>/gi,'')
      .replace('<head>','<head><meta name="site-base" content=""><meta name="robots" content="'+(index?'index,follow':'noindex,nofollow')+'">');
    if (!index) data = data.replace(/name="(ga4-enabled|analytics-consent-ui)" content="true"/g,'name="$1" content="false"');
    if (/<form\b|(?:href|src)="\/cm(?:\/|")/i.test(data)) throw Error('Dynamic dependency in '+file);
  }
  fs.mkdirSync(path.dirname(out+'/'+file),{recursive:true});
  fs.writeFileSync(out+'/'+file,data);
}
fs.writeFileSync('dist/404.html','<!doctype html><html lang="ja"><meta charset="utf-8"><title>404 | LiveKitchen</title><h1>ページが見つかりません</h1><a href="/">トップに戻る</a></html>');
fs.writeFileSync('dist/_headers',(production?'/b/*':'/*')+'\n  X-Robots-Tag: noindex, nofollow\n');
for (const file of pages) {
  const html = fs.readFileSync(out+'/'+file,'utf8');
  for (const [,url] of html.matchAll(/(?:src|href)="(\/[^"?#]*)/g)) {
    if (!fs.existsSync(out+url+(url.endsWith('/')?'index.html':''))) throw Error(file+' -> '+url);
  }
}
console.log('Built '+pages.length+' static pages for '+(production?'main':'preview'));
