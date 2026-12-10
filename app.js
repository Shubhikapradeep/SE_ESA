/* Usability layer: search, theme, scrollspy, revised-tracking, diagram zoom, back-to-top, shortcuts.
   Content is untouched; everything here is progressive enhancement. */
window.SE_math = function () {
  if (!window.renderMathInElement) return;
  renderMathInElement(document.querySelector('main'), {
    delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
    throwOnError: false
  });
};
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PAGE = document.body.dataset.page || 'index';
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('se-' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('se-' + k, JSON.stringify(v)); } catch {} }
  };

  /* ---------- theme ---------- */
  const themeBtn = $('#themeBtn');
  const applyTheme = t => { document.documentElement.dataset.theme = t; if (themeBtn) themeBtn.innerHTML = t === 'dark' ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'; };
  applyTheme(document.documentElement.dataset.theme || 'light');
  themeBtn && themeBtn.addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('theme', t); applyTheme(t);
  });

  /* ---------- reading progress + back to top ---------- */
  const bar = $('#progress'), topBtn = $('#toTop');
  const onScroll = () => {
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    if (topBtn) topBtn.classList.toggle('show', h.scrollTop > 900);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  topBtn && topBtn.addEventListener('click', () => scrollTo({ top: 0 }));

  /* ---------- heading anchors + "revised" ticks ---------- */
  const done = store.get('done', {});
  const key = id => PAGE + '#' + id;
  const sections = $$('main h2[id]');
  sections.forEach(h => {
    const a = document.createElement('a');
    a.className = 'anchor'; a.href = '#' + h.id; a.textContent = '#'; a.title = 'Copy link to this section';
    a.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', '#' + h.id);
      navigator.clipboard && navigator.clipboard.writeText(location.href).then(() => toast('Link copied')); h.scrollIntoView(); });
    h.appendChild(a);
    if (PAGE === 'pyq' || PAGE === 'solved' || PAGE === 'glossary') return;
    const b = document.createElement('button');
    b.className = 'tick'; b.type = 'button';
    const paint = () => { const on = !!done[key(h.id)]; b.classList.toggle('on', on); b.textContent = on ? '✓ Revised' : 'Mark revised'; h.classList.toggle('isdone', on); };
    b.addEventListener('click', () => { done[key(h.id)] = !done[key(h.id)]; if (!done[key(h.id)]) delete done[key(h.id)]; store.set('done', done); paint(); paintToc(); });
    h.appendChild(b); paint();
  });

  /* ---------- TOC: scrollspy, done marks, page progress ---------- */
  const toc = $('nav.toc'), tocLinks = toc ? $$('a[href^="#"]', toc) : [];
  const counter = $('#tocCount');
  function paintToc() {
    tocLinks.forEach(a => a.classList.toggle('done', !!done[key(a.getAttribute('href').slice(1))]));
    if (counter && sections.length && PAGE !== 'pyq' && PAGE !== 'solved' && PAGE !== 'glossary') {
      const n = sections.filter(h => done[key(h.id)]).length;
      counter.innerHTML = `<span class="pbar"><i style="width:${(n / sections.length) * 100}%"></i></span>${n}/${sections.length} sections revised`;
    }
    // nav tab badges: pages fully revised
    $$('#menu a.t[data-p]').forEach(a => { const c = (window.SE_SECTIONS || {})[a.dataset.p]; if (!c) return;
      const n = c.filter(id => done[a.dataset.p + '#' + id]).length; a.classList.toggle('alldone', n === c.length); a.title = `${n}/${c.length} sections revised`; });
  }
  paintToc();
  const heads = $$('main h2[id], main h3[id]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    let current = null;
    const setActive = id => { if (id === current) return; current = id;
      tocLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
      const act = tocLinks.find(a => a.classList.contains('active'));
      if (act && toc.scrollHeight > toc.clientHeight) { const r = act.offsetTop - toc.clientHeight / 2; toc.scrollTo({ top: r }); } };
    const pick = () => { let best = heads[0]; for (const h of heads) { if (h.getBoundingClientRect().top < 120) best = h; else break; } best && setActive(best.id); };
    addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true }); pick();
  }
  // mobile: collapse the TOC
  const tocToggle = $('#tocToggle');
  tocToggle && tocToggle.addEventListener('click', () => toc.classList.toggle('open'));
  tocLinks.forEach(a => a.addEventListener('click', () => toc.classList.remove('open')));

  /* ---------- flash the target section when arriving via a link ---------- */
  const flash = () => { if (!location.hash) return; const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) { t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); } };
  addEventListener('hashchange', flash); setTimeout(flash, 120);

  /* ---------- expand / collapse all <details> ---------- */
  const det = $$('main details');
  if (det.length > 2 && PAGE !== 'solved') {
    const b = document.createElement('button'); b.className = 'mini'; b.type = 'button'; b.textContent = 'Expand all answers';
    b.addEventListener('click', () => { const open = det.some(d => !d.open); det.forEach(d => d.open = open); b.textContent = open ? 'Collapse all answers' : 'Expand all answers'; });
    det[0].before(b);
  }

  /* ---------- diagram zoom ---------- */
  const zoom = $('#zoom');
  function openZoom(fig) {
    const svg = fig.querySelector('svg'); if (!svg) return;
    const cap = fig.querySelector('figcaption');
    zoom.querySelector('.zin').innerHTML = svg.outerHTML + (cap ? `<p>${cap.innerHTML}</p>` : '');
    zoom.hidden = false; document.body.classList.add('noscroll'); zoom.querySelector('.zclose').focus();
  }
  const closeZoom = () => { zoom.hidden = true; document.body.classList.remove('noscroll'); };
  // diagrams.js renders on DOMContentLoaded; wire after that
  const wireFigs = () => $$('figure.dg').forEach(f => {
    if (f.dataset.z) return; f.dataset.z = 1; f.title = 'Click to enlarge';
    f.addEventListener('click', e => { if (e.target.closest('a')) return; openZoom(f); });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireFigs); else wireFigs();
  zoom && zoom.addEventListener('click', e => { if (e.target === zoom || e.target.closest('.zclose')) closeZoom(); });

  /* ---------- site search ---------- */
  const sb = $('#search'), si = $('#sq'), sr = $('#sres');
  let idx = null, sel = 0, hits = [];
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function openSearch() {
    if (!idx) idx = (window.SE_INDEX || []).map(r => ({ ...r, hl: r.h.toLowerCase(), tl: r.t.toLowerCase() }));
    sb.hidden = false; document.body.classList.add('noscroll'); si.value = ''; run(); si.focus();
  }
  const closeSearch = () => { sb.hidden = true; document.body.classList.remove('noscroll'); };
  function snippet(r, words) {
    const i = Math.max(0, r.tl.indexOf(words[0]));
    let s = r.t.slice(Math.max(0, i - 60), i + 140); if (i > 60) s = '…' + s; if (i + 140 < r.t.length) s += '…';
    s = esc(s); words.forEach(w => { if (w.length > 1) s = s.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); });
    return s;
  }
  function run() {
    const q = si.value.toLowerCase().trim(), words = q.split(/\s+/).filter(Boolean);
    if (!words.length) { sr.innerHTML = '<p class="hint">Search every page: formulas, diagrams, past-paper questions, abbreviations. Try <b>cocomo</b>, <b>stride</b>, <b>baseline</b>, <b>MTBF</b>.<br><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close</p>'; hits = []; return; }
    hits = [];
    for (const r of idx) {
      let sc = 0, ok = true;
      for (const w of words) {
        const inH = r.hl.includes(w), inT = r.tl.includes(w);
        if (!inH && !inT) { ok = false; break; }
        sc += inH ? 10 : 0; sc += inT ? Math.min(5, r.tl.split(w).length - 1) : 0;
      }
      if (ok) { if (r.hl.startsWith(q)) sc += 15; if (r.lvl === 2) sc += 1; hits.push([sc, r]); }
    }
    hits.sort((a, b) => b[0] - a[0]); hits = hits.slice(0, 40).map(x => x[1]); sel = 0;
    sr.innerHTML = hits.length ? hits.map((r, i) => `<a class="hit${i === 0 ? ' sel' : ''}" href="${r.p}.html#${r.id}"><span class="where">${esc(r.l)}</span><b>${esc(r.h)}</b><span class="snip">${snippet(r, words)}</span></a>`).join('')
      : '<p class="hint">No matches. Try fewer or shorter words.</p>';
  }
  function move(d) { const a = $$('.hit', sr); if (!a.length) return; a[sel].classList.remove('sel'); sel = (sel + d + a.length) % a.length; a[sel].classList.add('sel'); a[sel].scrollIntoView({ block: 'nearest' }); }
  if (sb) {
    si.addEventListener('input', run);
    si.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { const a = $$('.hit', sr)[sel]; if (a) { closeSearch(); location.href = a.href; } }
    });
    sr.addEventListener('click', e => { if (e.target.closest('.hit')) closeSearch(); });
    sb.addEventListener('click', e => { if (e.target === sb) closeSearch(); });
    $$('.openSearch').forEach(b => b.addEventListener('click', openSearch));
  }

  /* ---------- keyboard ---------- */
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === 'Escape') { if (sb && !sb.hidden) closeSearch(); if (zoom && !zoom.hidden) closeZoom(); return; }
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '[' || e.key === ']') { const a = $(e.key === '[' ? '.pn .prev' : '.pn .next'); if (a) location.href = a.href; }
  });

  /* ---------- menu: dropdowns + mobile panel ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const closeDD = except => $$('.dd.open').forEach(d => { if (d !== except) { d.classList.remove('open'); d.querySelector('.ddb').setAttribute('aria-expanded', 'false'); } });
  $$('.dd .ddb').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation(); const d = b.parentElement, open = !d.classList.contains('open');
    closeDD(d); d.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
  }));
  menuBtn && menuBtn.addEventListener('click', e => { e.stopPropagation(); const o = menu.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); document.body.classList.toggle('menuopen', o); });
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDD();
    if (menu && menu.classList.contains('open') && !e.target.closest('#menu')) { menu.classList.remove('open'); document.body.classList.remove('menuopen'); menuBtn.setAttribute('aria-expanded', false); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeDD(); if (menu) { menu.classList.remove('open'); document.body.classList.remove('menuopen'); } } });

  /* ---------- toast ---------- */
  function toast(msg) { let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1400); }
})();
