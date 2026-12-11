#!/usr/bin/env node
// Rewrites the language dropdown and the SEO <head> block (canonical, hreflang, robots, Open Graph,
// Twitter, JSON-LD) of every website page, and regenerates sitemap.xml and robots.txt.
// Usage: node scripts/website-langs.mjs        (run after adding a language page or editing a title/description)
// English lives at website/, every other language at website/<dir>/.
// Page <title> (docs) and <meta name="description"> are read from each page; the index <title> comes from LANGS.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'website');
const PAGES = ['index.html', 'docs.html', 'license.html'];
// English-only pages with a hand-written <head>: listed in the sitemap, not rewritten.
// (/studio/ is not listed: nginx sends it to https://bestaso.app/, the Studio site.)
const SINGLE_PAGES = [];
export const BASE = 'https://cli.bestaso.app';
const OG_IMAGE = `${BASE}/og.png`;
const THEME_COLOR = '#0b1826';
const VERSION = JSON.parse(fs.readFileSync(path.join(SITE, '..', 'package.json'), 'utf8')).version;
// Shared entity ids: the Studio site (bestaso.app) uses the same @id values, so search engines join the
// CLI, AppShip Studio and W Lab into one graph. Keep them in sync with studio/site/src/index.html.
const ORG = { '@type': 'Organization', '@id': 'https://w-lab.app/#org', name: 'W Lab', url: 'https://w-lab.app', sameAs: ['https://github.com/W-Geeks'] };
const CLI_ID = `${BASE}/#app`;
const STUDIO = { '@type': 'SoftwareApplication', '@id': 'https://bestaso.app/#app', name: 'AppShip Studio', url: 'https://bestaso.app/', applicationCategory: 'DeveloperApplication', isBasedOn: { '@id': CLI_ID }, publisher: { '@id': ORG['@id'] } };
export const LANGS = [
  { dir: '', html: 'en', og: 'en_US', label: 'English', title: 'AppShip CLI — Release iOS and Android apps from one config file' },
  { dir: 'vi', html: 'vi', og: 'vi_VN', label: 'Tiếng Việt', title: 'AppShip CLI — Release app iOS và Android từ một file config' },
  { dir: 'ja', html: 'ja', og: 'ja_JP', label: '日本語', title: 'AppShip CLI — 1つの設定ファイルで iOS/Android アプリをリリース' },
  { dir: 'fr', html: 'fr', og: 'fr_FR', label: 'Français', title: 'AppShip CLI — Publiez vos apps iOS et Android depuis un fichier' },
  { dir: 'es', html: 'es', og: 'es_ES', label: 'Español', title: 'AppShip CLI — Publica apps iOS y Android desde un archivo' },
  { dir: 'pt', html: 'pt-BR', og: 'pt_BR', label: 'Português (Brasil)', title: 'AppShip CLI — Publique apps iOS e Android com um só arquivo' },
  { dir: 'de', html: 'de', og: 'de_DE', label: 'Deutsch', title: 'AppShip CLI — iOS- und Android-Apps aus einer Datei veröffentlichen' },
  { dir: 'ko', html: 'ko', og: 'ko_KR', label: '한국어', title: 'AppShip CLI — 설정 파일 하나로 iOS·Android 앱 릴리스' },
];

const HEAD = ['<!-- langs:head -->', '<!-- /langs:head -->'];
const NAV = ['<!-- langs:nav -->', '<!-- /langs:nav -->'];

function href(from, to, page) {
  const up = from.dir ? '../' : '';
  return `${up}${to.dir ? `${to.dir}/` : ''}${page}`;
}

const ATTR = { '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' };
const esc = (t) => t.replace(/[&"<>]/g, (c) => ATTR[c]);
const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function absUrl(lang, page) {
  const p = page === 'index.html' ? '' : page;
  return `${BASE}/${lang.dir ? `${lang.dir}/` : ''}${p}`;
}

function readMeta(text, file) {
  const title = text.match(/<title>(.*?)<\/title>/)?.[1];
  const desc = text.match(/<meta name="description" content="(.*?)">/)?.[1];
  if (!title || !desc) throw new Error(`${file}: needs <title> and <meta name="description">`);
  return { title, desc };
}

function jsonLd(lang, page, { title, desc }) {
  const url = absUrl(lang, page);
  const cli = {
    '@type': 'SoftwareApplication',
    '@id': CLI_ID,
    name: 'AppShip CLI',
    alternateName: ['appship', 'appship-ai'],
    url: `${BASE}/`,
    description: 'Release iOS and Android apps to the App Store and Google Play from one config file. A small open-source CLI on top of fastlane.',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'macOS, Linux',
    softwareVersion: VERSION,
    license: 'https://opensource.org/licenses/MIT',
    downloadUrl: 'https://www.npmjs.com/package/appship-ai',
    installUrl: 'https://www.npmjs.com/package/appship-ai',
    sameAs: ['https://github.com/W-Geeks/appship-ai', 'https://www.npmjs.com/package/appship-ai'],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@id': ORG['@id'] },
  };
  const type = page === 'index.html' ? 'WebPage' : page === 'license.html' ? 'WebPage' : 'TechArticle';
  const webPage = {
    '@type': type,
    '@id': `${url}#page`,
    url,
    [type === 'TechArticle' ? 'headline' : 'name']: unesc(title),
    inLanguage: lang.html,
    description: unesc(desc),
    isPartOf: { '@type': 'WebSite', '@id': `${BASE}/#site`, name: 'AppShip CLI', url: `${BASE}/`, publisher: { '@id': ORG['@id'] } },
    about: { '@id': CLI_ID },
    mentions: { '@id': STUDIO['@id'] },
    relatedLink: STUDIO.url,
    publisher: { '@id': ORG['@id'] },
  };
  const data = { '@context': 'https://schema.org', '@graph': [webPage, cli, STUDIO, ORG] };
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function headBlock(from, page, meta) {
  const url = absUrl(from, page);
  const lines = [
    `<link rel="canonical" href="${url}">`,
    ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.html}" href="${absUrl(l, page)}">`),
    `<link rel="alternate" hreflang="x-default" href="${absUrl(LANGS[0], page)}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    `<meta name="theme-color" content="${THEME_COLOR}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="AppShip CLI">',
    `<meta property="og:title" content="${meta.title}">`,
    `<meta property="og:description" content="${meta.desc}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="${from.og}">`,
    ...LANGS.filter((l) => l !== from).map((l) => `<meta property="og:locale:alternate" content="${l.og}">`),
    `<meta property="og:image" content="${OG_IMAGE}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc('AppShip CLI — release iOS and Android apps from one config file')}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${meta.title}">`,
    `<meta name="twitter:description" content="${meta.desc}">`,
    `<meta name="twitter:image" content="${OG_IMAGE}">`,
    `<script type="application/ld+json">${jsonLd(from, page, meta)}</script>`,
  ];
  return [`  ${HEAD[0]}`, ...lines.map((l) => `  ${l}`), `  ${HEAD[1]}`].join('\n');
}

function navBlock(from, page) {
  const current = LANGS.find((l) => l === from);
  const items = LANGS.map((l) => {
    const cur = l === from ? ' aria-current="true"' : '';
    return `        <li><a href="${href(from, l, page)}" hreflang="${l.html}" lang="${l.html}"${cur}>${l.label}</a></li>`;
  });
  return [
    `      ${NAV[0]}`,
    '      <details class="lang-menu">',
    `        <summary aria-label="Language"><span lang="${current.html}">${current.label}</span></summary>`,
    '        <ul>',
    ...items,
    '        </ul>',
    '      </details>',
    `      ${NAV[1]}`,
  ].join('\n');
}

function between(text, [open, close], block, fallback) {
  const re = new RegExp(`[ \\t]*${open}[\\s\\S]*?${close.replace('/', '\\/')}`);
  if (re.test(text)) return text.replace(re, () => block);
  return fallback(text, block);
}

let changed = 0;
for (const lang of LANGS) {
  for (const page of PAGES) {
    const file = path.join(SITE, lang.dir, page);
    if (!fs.existsSync(file)) {
      if (lang.dir === '') throw new Error(`missing ${file}`);
      console.log(`skip ${path.relative(SITE, file)} (not written yet)`);
      continue;
    }
    let text = fs.readFileSync(file, 'utf8');
    const before = text;
    // One-time migration from the single-link switcher, then idempotent marker replacement.
    text = text.replace(/^[ \t]*<a (?:class="nav-lang" )?href="[^"]*" hreflang="[^"]*" lang="[^"]*">[^<]*<\/a>\n(?=[ \t]*<\/(?:nav)>)/gm, (m) =>
      m.includes('nav-lang') ? `${NAV[0]}\n${NAV[1]}\n` : '',
    );
    text = text.replace(/^[ \t]*<a href="[^"]*" hreflang="[^"]*" lang="[^"]*">[^<]*<\/a>\n/gm, '');
    if (!text.includes(HEAD[0])) text = text.replace(/^[ \t]*<link rel="alternate" hreflang="(?:en|vi)" href="[^"]*">\n/m, `  ${HEAD[0]}\n  ${HEAD[1]}\n`);
    if (page === 'index.html') text = text.replace(/<title>.*?<\/title>/, () => `<title>${esc(lang.title)}</title>`);
    text = between(text, HEAD, headBlock(lang, page, readMeta(text, file)), () => {
      throw new Error(`${file}: no language head marker`);
    });
    text = between(text, NAV, navBlock(lang, page), () => {
      throw new Error(`${file}: no language nav marker`);
    });
    if (text !== before) {
      fs.writeFileSync(file, text);
      changed++;
    }
  }
}
const urls = [];
for (const page of PAGES) {
  for (const lang of LANGS) {
    if (!fs.existsSync(path.join(SITE, lang.dir, page))) continue;
    const alts = LANGS.filter((l) => fs.existsSync(path.join(SITE, l.dir, page)));
    const links = [...alts.map((l) => [l.html, absUrl(l, page)]), ['x-default', absUrl(LANGS[0], page)]];
    urls.push(
      [
        '  <url>',
        `    <loc>${absUrl(lang, page)}</loc>`,
        ...links.map(([code, u]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${u}"/>`),
        '  </url>',
      ].join('\n'),
    );
  }
}
for (const page of SINGLE_PAGES) {
  if (!fs.existsSync(path.join(SITE, page, 'index.html'))) throw new Error(`missing website/${page}index.html`);
  urls.push(['  <url>', `    <loc>${BASE}/${page}</loc>`, '  </url>'].join('\n'));
}
// Blog (generated by scripts/website-blog.mjs): the index and every post, with lastmod from the post.
const blogDir = path.join(SITE, 'blog');
if (fs.existsSync(path.join(blogDir, 'index.html'))) {
  urls.push(['  <url>', `    <loc>${BASE}/blog/</loc>`, '  </url>'].join('\n'));
  for (const d of fs.readdirSync(blogDir).sort()) {
    const file = path.join(blogDir, d, 'index.html');
    if (!fs.existsSync(file)) continue;
    const mod = fs.readFileSync(file, 'utf8').match(/<meta property="article:modified_time" content="([^"]+)">/)?.[1];
    urls.push(['  <url>', `    <loc>${BASE}/blog/${d}/</loc>`, ...(mod ? [`    <lastmod>${mod}</lastmod>`] : []), '  </url>'].join('\n'));
  }
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`;
for (const [name, body] of [['sitemap.xml', sitemap], ['robots.txt', robots]]) {
  const file = path.join(SITE, name);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== body) {
    fs.writeFileSync(file, body);
    changed++;
  }
}
console.log(`${changed} file(s) updated`);
