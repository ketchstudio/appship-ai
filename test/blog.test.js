import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildBlog, renderMarkdown } from '../scripts/website-blog.mjs';

test('renderMarkdown: headings, lists, code, tables, inline and escaping', () => {
  const { html, toc } = renderMarkdown(
    ['## Hello `x`', 'Text with **bold**, *em*, [a link](https://example.com) and <tag>.', '', '- one', '- two', '', '1. first', '2. second', '', '```sh', 'echo "<hi>"', '```', '', '| A | B |', '|---|---|', '| 1 | `2` |', '', '> quote'].join('\n'),
  );
  assert.deepEqual(toc, [{ id: 'hello-x', text: 'Hello <code>x</code>' }]);
  assert.match(html, /<h2 id="hello-x">/);
  assert.match(html, /<strong>bold<\/strong>, <em>em<\/em>, <a href="https:\/\/example.com" rel="noopener">a link<\/a> and &lt;tag&gt;\./);
  assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  assert.match(html, /<ol><li>first<\/li><li>second<\/li><\/ol>/);
  assert.match(html, /<pre><code class="language-sh">echo &quot;&lt;hi&gt;&quot;<\/code><\/pre>/);
  assert.match(html, /<th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td><code>2<\/code><\/td>/);
  assert.match(html, /<blockquote><p>quote<\/p><\/blockquote>/);
});

test('buildBlog: pages, feed, drafts and removed posts', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appship-blog-'));
  const src = path.join(dir, 'blog');
  const site = path.join(dir, 'website');
  fs.mkdirSync(src);
  const post = (name, fm, body = 'Hello [home](/studio/).') => fs.writeFileSync(path.join(src, `${name}.md`), `---\n${fm}\n---\n${body}\n`);
  post('older', 'title: Older post\ndescription: The first one.\ndate: 2026-01-02\ntags: [a]');
  post('newer', 'title: "Newer & better"\ndescription: The second one.\ndate: 2026-02-03\nupdated: 2026-03-01');
  post('hidden', 'title: Draft\ndescription: Not yet.\ndate: 2026-04-01\ndraft: true');
  const posts = buildBlog({ srcDir: src, siteDir: site });
  assert.deepEqual(posts.map((p) => p.slug), ['newer', 'older']);
  const page = fs.readFileSync(path.join(site, 'blog/newer/index.html'), 'utf8');
  assert.match(page, /<title>Newer &amp; better · appship blog<\/title>/);
  assert.match(page, /"@type":"BlogPosting"/);
  assert.match(page, /<meta property="article:modified_time" content="2026-03-01">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/appship.ketchsoft.com\/blog\/newer\/">/);
  assert.ok(!fs.existsSync(path.join(site, 'blog/hidden')));
  const feed = fs.readFileSync(path.join(site, 'blog/feed.xml'), 'utf8');
  assert.ok(feed.indexOf('/blog/newer/') < feed.indexOf('/blog/older/'));
  assert.match(feed, /href="https:\/\/appship.ketchsoft.com\/studio\/"/);
  assert.match(feed, /<atom:link href="https:\/\/appship.ketchsoft.com\/blog\/feed.xml" rel="self"/);
  // A removed post loses its page; folders the script did not make are kept.
  fs.mkdirSync(path.join(site, 'blog/hand-made'));
  fs.writeFileSync(path.join(site, 'blog/hand-made/index.html'), '<p>mine</p>');
  fs.rmSync(path.join(src, 'older.md'));
  buildBlog({ srcDir: src, siteDir: site });
  assert.ok(!fs.existsSync(path.join(site, 'blog/older')));
  assert.ok(fs.existsSync(path.join(site, 'blog/hand-made/index.html')));
  fs.rmSync(dir, { recursive: true });
});
