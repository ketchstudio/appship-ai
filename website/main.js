// appship landing page: terminal replay, copy buttons, scroll reveal.
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Terminal replay ----------
  // Output mirrors the real CLI (src/log.js, src/commands/doctor.js, src/fastlane.js).
  const ok = (msg) => `  <span class="t-ok">✓</span> ${msg}`;
  const step = (msg) => `<span class="t-step">▸ ${msg}</span>`;
  const ask = (msg) => `<span class="t-q">?</span> ${msg} <span class="t-dim">(y/N)</span> `;

  const SCRIPT = [
    { cmd: 'appship doctor' },
    { out: step('Environment'), wait: 260 },
    { out: ok('Node 22.12.0') },
    { out: ok('fastlane 2.232.2') },
    { out: step('Security'), wait: 260 },
    { out: ok('No key files tracked by git') },
    { out: ok('.gitignore protects release/keys/') },
    { out: step('iOS · store listing'), wait: 260 },
    { out: ok('Metadata OK for en-US, vi') },
    { out: step('Android · questionnaire'), wait: 260 },
    { out: ok('All answers present') },
    { out: '' },
    { out: ok('Ready — 0 warning(s)'), wait: 400 },
    { cmd: 'appship upload --build', pause: 900 },
    { out: '  ios: build/ios/ipa/WordBank.ipa', wait: 700 },
    { out: step('fastlane ios upload'), wait: 1100 },
    { out: '  android: build/app/outputs/bundle/release/app-release.aab', wait: 700 },
    { out: step('fastlane android upload'), wait: 1100 },
    { cmd: 'appship submit --ios', pause: 900 },
    { out: ask('Submit Word Bank 1.4.0 build (latest) for App Review?'), answer: 'y', wait: 500 },
    { out: step('fastlane ios submit'), wait: 900 },
  ];

  const term = document.getElementById('term');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function typeInto(el, text, speed = 55) {
    for (const ch of text) {
      el.insertAdjacentText('beforeend', ch);
      await sleep(speed + Math.random() * 40);
    }
  }

  function newLine(html = '') {
    const line = document.createElement('div');
    line.innerHTML = html || '&nbsp;';
    term.appendChild(line);
    term.scrollTop = term.scrollHeight;
    return line;
  }

  const cursor = document.createElement('span');
  cursor.className = 'cursor';

  async function play() {
    term.style.whiteSpace = 'pre-wrap';
    for (;;) {
      term.textContent = '';
      for (const item of SCRIPT) {
        if (item.cmd) {
          await sleep(item.pause ?? 500);
          const line = newLine('<span class="t-cmd"><span class="t-ps">$</span> <span class="typed"></span></span>');
          const typed = line.querySelector('.typed');
          line.firstChild.appendChild(cursor);
          await sleep(350);
          await typeInto(typed, item.cmd);
          await sleep(300);
          cursor.remove();
        } else {
          await sleep(item.wait ?? 90);
          const line = newLine(item.out);
          if (item.answer) {
            line.appendChild(cursor);
            await sleep(800);
            cursor.before(item.answer);
            cursor.remove();
          }
        }
      }
      const idle = newLine('<span class="t-ps">$</span> ');
      idle.appendChild(cursor);
      await sleep(5000);
    }
  }

  if (term && !reduceMotion) play();

  // ---------- Copy buttons ----------
  const LABELS = {
    en: { copy: 'Copy', copied: 'Copied', manual: 'Press ⌘C' },
    vi: { copy: 'Sao chép', copied: 'Đã chép', manual: 'Nhấn ⌘C' },
    ja: { copy: 'コピー', copied: 'コピーしました', manual: '⌘C を押す' },
    fr: { copy: 'Copier', copied: 'Copié', manual: 'Appuyez sur ⌘C' },
    es: { copy: 'Copiar', copied: 'Copiado', manual: 'Pulsa ⌘C' },
    pt: { copy: 'Copiar', copied: 'Copiado', manual: 'Pressione ⌘C' },
    de: { copy: 'Kopieren', copied: 'Kopiert', manual: '⌘C drücken' },
    ko: { copy: '복사', copied: '복사됨', manual: '⌘C를 누르세요' },
  };
  const label = LABELS[document.documentElement.lang.split('-')[0]] ?? LABELS.en;
  document.querySelectorAll('.copy').forEach((btn) => {
    // Buttons without data-copy sit in a code card header and copy that card's block.
    const block = btn.closest('.code-card')?.querySelector('pre code');
    btn.addEventListener('click', () => {
      const text = btn.dataset.copy ?? block.innerText;
      const done = () => {
        btn.textContent = label.copied;
        btn.classList.add('done');
        setTimeout(() => {
          btn.textContent = label.copy;
          btn.classList.remove('done');
        }, 1600);
      };
      const selectFallback = () => {
        const code = block ?? btn.parentElement.querySelector('code');
        const range = document.createRange();
        range.selectNodeContents(code);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        btn.textContent = label.manual;
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, selectFallback);
      else selectFallback();
    });
  });

  // ---------- Language menu ----------
  const langMenu = document.querySelector('.lang-menu');
  if (langMenu) {
    document.addEventListener('click', (e) => {
      if (!langMenu.contains(e.target)) langMenu.removeAttribute('open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && langMenu.hasAttribute('open')) {
        langMenu.removeAttribute('open');
        langMenu.querySelector('summary').focus();
      }
    });
  }

  // ---------- npm downloads badge ----------
  // Total downloads of appship-ai from the npm API (CORS-enabled), refreshed every minute.
  // The API caps a range at 18 months, so an early start date just means "as far back as allowed".
  const DL_LABELS = {
    en: 'downloads', vi: 'lượt tải', ja: 'ダウンロード', fr: 'téléchargements',
    es: 'descargas', pt: 'downloads', de: 'Downloads', ko: '다운로드',
  };
  const brand = document.querySelector('.nav .brand');
  const lang = document.documentElement.lang;
  // Badge and Ko-fi button share one group next to the logo, so CSS can move them together.
  const promo = document.createElement('div');
  promo.className = 'nav-promo';
  brand?.after(promo);
  if (brand) {
    const badge = document.createElement('a');
    badge.className = 'glow-pill dl-badge';
    badge.href = 'https://www.npmjs.com/package/appship-ai';
    badge.target = '_blank';
    badge.rel = 'noopener';
    badge.hidden = true;
    badge.innerHTML = '<span class="dl-count"></span> <span class="dl-label"></span>';
    badge.querySelector('.dl-label').textContent = DL_LABELS[lang.split('-')[0]] ?? DL_LABELS.en;
    promo.append(badge);
    const fmt = new Intl.NumberFormat(lang);
    const refresh = async () => {
      const today = new Date().toISOString().slice(0, 10);
      try {
        const res = await fetch(`https://api.npmjs.org/downloads/range/2024-01-01:${today}/appship-ai`, { cache: 'no-store' });
        if (!res.ok) return;
        const { downloads = [] } = await res.json();
        const total = downloads.reduce((sum, d) => sum + d.downloads, 0);
        badge.querySelector('.dl-count').textContent = fmt.format(total);
        badge.title = `appship-ai on npm: ${fmt.format(total)} ${DL_LABELS.en}`;
        badge.hidden = false;
      } catch {
        // Keep the last value (or stay hidden) when offline or rate-limited.
      }
    };
    refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 60_000);
  }

  // ---------- Ko-fi buttons ----------
  // One next to the downloads badge, one pinned to the bottom-right corner of the viewport.
  const KOFI_URL = 'https://ko-fi.com/jackty101';
  const KOFI_LABELS = {
    en: 'Buy me a coffee', vi: 'Mời cà phê', ja: 'コーヒーをおごる', fr: 'Offrir un café',
    es: 'Invítame un café', pt: 'Pague um café', de: 'Kaffee spendieren', ko: '커피 사 주기',
  };
  const CUP = '<svg class="cup" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z M17 10h1.5a2.5 2.5 0 0 1 0 5H17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 3.5v2M11.5 3.5v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const kofiLabel = KOFI_LABELS[lang.split('-')[0]] ?? KOFI_LABELS.en;
  const kofiLink = (className) => {
    const a = document.createElement('a');
    a.className = className;
    a.href = KOFI_URL;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', `${kofiLabel} (Ko-fi)`);
    a.innerHTML = `${CUP}<span class="kofi-label"></span>`;
    a.querySelector('.kofi-label').textContent = kofiLabel;
    return a;
  };
  if (brand) promo.append(kofiLink('glow-pill kofi-pill'));
  document.body.append(kofiLink('kofi-float'));

  // ---------- Intro video ----------
  // The poster links to YouTube; on click it becomes the privacy-enhanced embed, so nothing loads from YouTube before that.
  document.querySelectorAll('.video[data-yt]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
      frame.title = link.getAttribute('aria-label');
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      const box = document.createElement('div');
      box.className = link.className;
      box.append(frame);
      link.replaceWith(box);
      frame.focus();
    });
  });

  // ---------- Nav shadow ----------
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Docs: highlight the current section in the table of contents ----------
  const tocLinks = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          tocLinks.forEach((a) => a.classList.remove('active'));
          byId.get(e.target.id)?.classList.add('active');
        }
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    byId.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  // ---------- Scroll reveal ----------
  // Elements are visible by default; only those below the fold animate as they enter.
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    document.querySelectorAll('.reveal').forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight) io.observe(el);
    });
  }
})();
