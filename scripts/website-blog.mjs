#!/usr/bin/env node
// Builds the blog from blog/*.md into website/blog/: one page per post, the index and an RSS feed.
// Usage: node scripts/website-blog.mjs      (then node scripts/website-langs.mjs to refresh sitemap.xml)
// A post is blog/<slug>.md with a YAML front matter block:
//   title, description (one sentence, used for SEO and the feed), date (YYYY-MM-DD),
//   optional: updated, tags (list), image (site path, e.g. /studio/shot-ja.jpg), image_alt, product (cli | studio), draft
// Only a small Markdown subset is supported: ## / ### headings, paragraphs, - and 1. lists, ``` code blocks,
// > quotes, | tables |, **bold**, *italic*, `code`, [links](url) and ![images](url).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASE = 'https://cli.bestaso.app';
const GENERATOR = 'appship-blog';
const BLOG_TITLE = 'AppShip blog';
const BLOG_DESC = 'Guides for releasing iOS and Android apps: App Store and Google Play rules, screenshots, preview videos, store questions, and news about appship and AppShip Studio.';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');

function inline(text) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`);
  // Links and images become placeholders too, so emphasis never runs inside a URL or alt text.
  const tags = [];
  const safe = (u) => (/^(https?:|mailto:|\/|#|\.)/i.test(u) ? esc(u) : '#');
  const em = (t) => t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, u) => `\u0001${tags.push(`<img src="${safe(u)}" alt="${esc(alt)}" loading="lazy" decoding="async">`) - 1}\u0001`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const ext = /^https?:\/\//.test(u) && !u.startsWith(BASE);
    return `\u0001${tags.push(`<a href="${safe(u)}"${ext ? ' rel="noopener"' : ''}>${em(esc(t))}</a>`) - 1}\u0001`;
  });
  s = em(esc(s));
  s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => tags[i]);
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}

const cells = (line) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());

/** Render the supported Markdown subset. Returns { html, toc: [{ id, text }] } (toc = ## headings). */
export function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const toc = [];
  const ids = new Set();
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^```\s*([\w-]*)/);
    if (fence) {
      flush();
      const body = [];
      while (++i < lines.length && !/^```/.test(lines[i])) body.push(lines[i]);
      out.push(`<pre><code${fence[1] ? ` class="language-${fence[1]}"` : ''}>${esc(body.join('\n'))}</code></pre>`);
      continue;
    }
    const h = line.match(/^(#{2,4})\s+(.+)$/);
    if (h) {
      flush();
      const level = h[1].length;
      const html = inline(h[2].trim());
      let id = slugify(html) || 'section';
      while (ids.has(id)) id += '-x';
      ids.add(id);
      if (level === 2) toc.push({ id, text: html });
      out.push(`<h${level} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${html}</h${level}>`);
      continue;
    }
    if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      flush();
      const head = cells(line);
      const rows = [];
      i++;
      while (i + 1 < lines.length && /^\s*\|/.test(lines[i + 1])) rows.push(cells(lines[++i]));
      out.push(
        `<div class="table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`,
      );
      continue;
    }
    const list = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (list) {
      flush();
      const ordered = /\d/.test(list[2]);
      const items = [];
      let cur = [list[3]];
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        const m = next.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (m && /\d/.test(m[2]) === ordered && !m[1]) {
          items.push(cur);
          cur = [m[3]];
          i++;
        } else if (/^\s{2,}\S/.test(next)) {
          cur.push(next.trim());
          i++;
        } else break;
      }
      items.push(cur);
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it.join(' '))}</li>`).join('')}</${tag}>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      flush();
      const body = [line.replace(/^>\s?/, '')];
      while (i + 1 < lines.length && /^>/.test(lines[i + 1])) body.push(lines[++i].replace(/^>\s?/, ''));
      out.push(`<blockquote><p>${inline(body.join(' '))}</p></blockquote>`);
      continue;
    }
    if (!line.trim()) {
      flush();
      continue;
    }
    para.push(line.trim());
  }
  flush();
  return { html: out.join('\n'), toc };
}

export function parsePost(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = YAML.parse(m[1]) ?? {};
  for (const key of ['title', 'description', 'date']) if (!meta[key]) throw new Error(`${file}: front matter needs "${key}"`);
  const date = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v));
  const slug = path.basename(file, '.md');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new Error(`${file}: file name must be lowercase-with-dashes`);
  const { html, toc } = renderMarkdown(m[2]);
  const words = m[2].replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: String(meta.title),
    description: String(meta.description),
    date: date(meta.date),
    updated: meta.updated ? date(meta.updated) : null,
    tags: meta.tags ?? [],
    image: meta.image ?? null,
    imageAlt: meta.image_alt ?? '',
    product: meta.product ?? null,
    draft: meta.draft === true,
    html,
    toc,
    minutes: Math.max(1, Math.round(words / 220)),
  };
}

const human = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const rfc822 = (d) => new Date(`${d}T08:00:00Z`).toUTCString();
const abs = (u) => (u.startsWith('/') ? `${BASE}${u}` : u);
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const PUBLISHER = { '@type': 'Organization', '@id': 'https://w-lab.app/#org', name: 'W Lab', url: 'https://w-lab.app', sameAs: ['https://github.com/W-Geeks'] };

const FONTS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Instrument+Sans:ital,wght@0,400..700;1,400..700&family=JetBrains+Mono:wght@500;600;700&display=swap">';
const ICON =
  '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3Ccircle cx=\'16\' cy=\'16\' r=\'10\' fill=\'none\' stroke=\'%235b4bf5\' stroke-width=\'3.2\'/%3E%3Crect x=\'1\' y=\'14.4\' width=\'30\' height=\'3.2\' fill=\'%235b4bf5\'/%3E%3C/svg%3E">';
const MARK = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" stroke-width="3.4"/><rect x="2" y="14.3" width="28" height="3.4" fill="currentColor"/></svg>';
const RSS_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="5" cy="15" r="2" fill="currentColor"/><path d="M3 9a8 8 0 018 8M3 3a14 14 0 0114 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

function page({ title, desc, url, type, image, imageAlt, ld, extraHead = '', body, depth }) {
  const up = '../'.repeat(depth);
  const img = abs(image || '/og.png');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="generator" content="${GENERATOR}">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#5b4bf5">
  <link rel="alternate" type="application/rss+xml" title="${BLOG_TITLE}" href="${BASE}/blog/feed.xml">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="AppShip CLI">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="en_US">
  <meta property="og:image" content="${esc(img)}">
  <meta property="og:image:alt" content="${esc(imageAlt || title)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${esc(img)}">
${extraHead}  <script type="application/ld+json">${json(ld)}</script>
  ${ICON}
  ${FONTS}
  <link rel="stylesheet" href="${up}studio/studio.css">
  <link rel="stylesheet" href="${up}blog/blog.css">
</head>
<body class="blog">
<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="${up}blog/"><span class="brand-icon">${MARK}</span>AppShip blog</a>
    <nav class="nav-links" aria-label="Site">
      <a href="${up}">AppShip CLI</a>
      <a href="https://bestaso.app/">Studio</a>
      <a href="${up}docs.html">Docs</a>
      <a href="${up}blog/">Blog</a>
    </nav>
    <a class="btn btn-soft btn-sm nav-cta rss-link" href="${up}blog/feed.xml">${RSS_ICON}RSS</a>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="footer">
  <div class="wrap footer-inner">
    <p>AppShip CLI (appship-ai) is MIT-licensed. Powered by W Lab.</p>
    <nav class="footer-links" aria-label="Footer">
      <a href="${up}">AppShip CLI</a>
      <a href="https://bestaso.app/">AppShip Studio</a>
      <a href="${up}blog/feed.xml">RSS feed</a>
      <a href="https://github.com/W-Geeks/appship-ai">GitHub</a>
    </nav>
  </div>
</footer>
</body>
</html>
`;
}

const tagList = (tags) => (tags.length ? `<ul class="tags">${tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '');

const CTA = {
  studio: `<aside class="post-cta"><p class="kicker">AppShip Studio</p><h2>Release without the terminal.</h2><p>Six guided steps from your project to the App Store and Google Play, with a screenshot maker and preview video checks. Your store keys stay on your computer.</p><a class="btn btn-primary" href="https://bestaso.app/">See AppShip Studio</a></aside>`,
  cli: `<aside class="post-cta"><p class="kicker">appship CLI · free, MIT</p><h2>Release both stores from one config file.</h2><p>Store listing, screenshots, questionnaires, builds and review from your terminal or CI.</p><pre><code>npm i -g appship-ai\nappship init</code></pre><a class="btn btn-primary" href="../../">Get started</a></aside>`,
};

function postPage(p, all) {
  const url = `${BASE}/blog/${p.slug}/`;
  const others = all.filter((o) => o !== p).slice(0, 2);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    description: p.description,
    datePublished: p.date,
    dateModified: p.updated || p.date,
    url,
    mainEntityOfPage: url,
    inLanguage: 'en',
    image: abs(p.image || '/og.png'),
    keywords: p.tags.join(', '),
    author: PUBLISHER,
    publisher: PUBLISHER,
    isPartOf: { '@type': 'Blog', name: BLOG_TITLE, url: `${BASE}/blog/` },
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'AppShip CLI', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${BASE}/blog/` },
      { '@type': 'ListItem', position: 3, name: p.title, item: url },
    ],
  };
  const extraHead =
    `  <meta property="article:published_time" content="${p.date}">\n` +
    `  <meta property="article:modified_time" content="${p.updated || p.date}">\n` +
    p.tags.map((t) => `  <meta property="article:tag" content="${esc(t)}">\n`).join('') +
    `  <script type="application/ld+json">${json(crumbs)}</script>\n`;
  const toc = p.toc.length > 2 ? `<nav class="toc" aria-label="On this page"><p>On this page</p><ol>${p.toc.map((t) => `<li><a href="#${t.id}">${t.text}</a></li>`).join('')}</ol></nav>` : '';
  const body = `<article class="post wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="../">Blog</a><span aria-hidden="true">/</span></nav>
  <header class="post-head">
    <h1>${esc(p.title)}</h1>
    <p class="post-lede">${esc(p.description)}</p>
    <p class="post-meta"><time datetime="${p.date}">${human(p.date)}</time>${p.updated ? ` · Updated <time datetime="${p.updated}">${human(p.updated)}</time>` : ''} · ${p.minutes} min read</p>
    ${tagList(p.tags)}
  </header>
  ${p.image ? `<figure class="post-hero"><img src="${esc(p.image)}" alt="${esc(p.imageAlt)}"></figure>` : ''}
  <div class="post-grid">
    ${toc ? `<div class="post-side">${toc}</div>` : ''}
    <div class="prose">
${p.html}
    </div>
  </div>
  ${CTA[p.product] ?? ''}
  ${others.length ? `<section class="more"><h2>More from the blog</h2><div class="post-list">${others.map((o) => card(o, '../')).join('')}</div></section>` : ''}
</article>`;
  return page({ title: `${p.title} · AppShip blog`, desc: p.description, url, type: 'article', image: p.image, imageAlt: p.imageAlt, ld, extraHead, body, depth: 2 });
}

function card(p, prefix) {
  return `<a class="post-card" href="${prefix}${p.slug}/"><p class="post-meta"><time datetime="${p.date}">${human(p.date)}</time> · ${p.minutes} min read</p><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>${tagList(p.tags)}</a>`;
}

function indexPage(posts) {
  const url = `${BASE}/blog/`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: BLOG_TITLE,
    description: BLOG_DESC,
    url,
    inLanguage: 'en',
    publisher: PUBLISHER,
    isPartOf: { '@id': `${BASE}/#site` },
    about: { '@id': `${BASE}/#app` },
    relatedLink: 'https://bestaso.app/blog/',
    blogPost: posts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${url}${p.slug}/`, datePublished: p.date })),
  };
  const body = `<section class="blog-hero wrap">
  <p class="kicker">Blog</p>
  <h1>Ship apps, not paperwork.</h1>
  <p class="post-lede">${esc(BLOG_DESC)}</p>
  <p><a class="btn btn-soft btn-sm" href="feed.xml">${RSS_ICON}Subscribe with RSS</a> <a class="btn btn-soft btn-sm" href="https://bestaso.app/blog/">More on the AppShip Studio blog →</a></p>
</section>
<section class="wrap blog-index">
  <div class="post-list">${posts.map((p) => card(p, '')).join('')}</div>
</section>`;
  return page({ title: 'AppShip blog: releasing iOS and Android apps', desc: BLOG_DESC, url, type: 'website', ld, body, depth: 1 });
}

function feed(posts) {
  const items = posts
    .map((p) => {
      const url = `${BASE}/blog/${p.slug}/`;
      const content = p.html.replace(/<a class="anchor"[^>]*>#<\/a>/g, '').replace(/(src|href)="\/(?!\/)/g, `$1="${BASE}/`).replace(/]]>/g, ']]&gt;');
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <description>${esc(p.description)}</description>
${p.tags.map((t) => `      <category>${esc(t)}</category>\n`).join('')}      <content:encoded><![CDATA[${content}]]></content:encoded>
    </item>`;
    })
    .join('\n');
  const newest = posts.map((p) => p.updated || p.date).sort().pop();
  const latest = newest ? rfc822(newest) : new Date(0).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${BLOG_TITLE}</title>
    <link>${BASE}/blog/</link>
    <description>${esc(BLOG_DESC)}</description>
    <language>en</language>
    <lastBuildDate>${latest}</lastBuildDate>
    <atom:link href="${BASE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

/** Build the blog. Returns the published posts (newest first). */
export function buildBlog({ srcDir = path.join(ROOT, 'blog'), siteDir = path.join(ROOT, 'website') } = {}) {
  const outDir = path.join(siteDir, 'blog');
  const posts = fs.existsSync(srcDir)
    ? fs
        .readdirSync(srcDir)
        .filter((f) => f.endsWith('.md') && !f.startsWith('_') && f !== 'README.md')
        .map((f) => parsePost(path.join(srcDir, f)))
        .filter((p) => !p.draft)
        .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
    : [];
  fs.mkdirSync(outDir, { recursive: true });
  // Remove pages of posts that were deleted or renamed (only folders this script generated).
  for (const d of fs.readdirSync(outDir)) {
    const file = path.join(outDir, d, 'index.html');
    if (!posts.some((p) => p.slug === d) && fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(`content="${GENERATOR}"`)) {
      fs.rmSync(path.join(outDir, d), { recursive: true });
    }
  }
  for (const p of posts) {
    fs.mkdirSync(path.join(outDir, p.slug), { recursive: true });
    fs.writeFileSync(path.join(outDir, p.slug, 'index.html'), postPage(p, posts));
  }
  fs.writeFileSync(path.join(outDir, 'index.html'), indexPage(posts));
  fs.writeFileSync(path.join(outDir, 'feed.xml'), feed(posts));
  return posts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const posts = buildBlog();
  console.log(`blog: ${posts.length} post(s) → website/blog/`);
}
