/* GeTS landing page · page behaviour (from the US luxury page, static-r39). No dependencies; Lenis is loaded on desktop only. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CFG = JSON.parse(($('#lp-config') || {}).textContent || '{}');
const de = document.documentElement;
const motion = de.classList.contains('motion');
const T = s => (s || '').replace(/\s+/g, ' ').trim();

/* ---------- analytics: dataLayer only; GTM-WMRVBJCM forwards a fixed event list (see README) ---------- */
window.dataLayer = window.dataLayer || [];
/* r38: page version. Built pages carry it in CFG; on the default page ?journey=<key> sets window.__lpJ (inline, before paint). */
const JP = window.__lpJ || null;
const LPV = JP ? JP.k : (CFG.lpVariant || 'default');
const J0 = JP ? JP.j : (CFG.journey || 'Not sure yet');
const track = (event, params = {}) => window.dataLayer.push(Object.assign({ event, lp_version: CFG.lpVersion, build: CFG.build, lp_variant: LPV }, params));
(() => {
  const jp = new URLSearchParams(location.search).get('journey');
  if (jp) window.dataLayer.push({ journey_param: jp.slice(0, 40) });
  if (!JP) return;
  // fallback only: the built versions already have their card first and their hidden journey set
  const row = $('#jtRow'), b = JP.f && JP.f !== 'own' ? $('.jt-btn[data-j="' + JP.f + '"]') : null, card = JP.f === 'own' ? $('.jt-own') : b && b.closest('.jt');
  if (row && card) row.insertBefore(card, row.firstElementChild);
  const pj = $('#pJourney'); if (pj) pj.value = J0;
})();

/* ---------- attribution: same keys + storage as the live page (v2/lib/attribution.ts) ---------- */
const ATTR_KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
const captureAttr = () => {
  let st = {};
  try { st = JSON.parse(sessionStorage.getItem('gets_attr') || '{}') || {}; } catch (e) {}
  const q = new URLSearchParams(location.search);
  ATTR_KEYS.forEach(k => { const v = q.get(k); if (v) st[k] = v; });
  if (!st.landing_url) st.landing_url = location.href;
  if (st.referrer === undefined) st.referrer = document.referrer || '';
  try { sessionStorage.setItem('gets_attr', JSON.stringify(st)); } catch (e) {}
  return st;
};
captureAttr();
const consentState = () => {
  if (navigator.globalPrivacyControl === true) return 'gpc';
  let c = null; try { c = localStorage.getItem('gets_consent'); } catch (e) {}
  return c === '0' ? 'rejected' : c === '1' ? 'accepted' : 'default';
};

/* ---------- traveller photos: tap to enlarge in place (like the review cards), no popup ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('.ph-tap, .collage .sp'); if (!el) return;
  const was = el.classList.contains('open');
  document.querySelectorAll('.ph-tap.open, .collage .sp.open').forEach(x => x.classList.remove('open'));
  if (!was) el.classList.add('open');
});

/* ---------- reveal on scroll, siblings 80ms apart ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
new Set($$('.rv').map(e => e.parentElement)).forEach(p => [...p.children].filter(c => c.classList.contains('rv')).forEach((c, i) => c.style.setProperty('--d', Math.min(i, 5) * 80 + 'ms')));
$$('.rv, .collage').forEach(el => io.observe(el));

/* ---------- header + floating buttons ---------- */
const hero = $('.hero'), hdr = $('#nav'), fc = $('#floatCta'), fab = $('.fab');
let nearForm = false;
let ticking = false;
let heroH = hero ? hero.offsetHeight : 600;   // read once (and on resize), not on every scroll frame: PSI flagged the forced reflow
addEventListener('resize', () => { heroH = hero ? hero.offsetHeight : 600; }, { passive: true });
const onScroll = () => {
  ticking = false;
  const y = scrollY, H = heroH;
  hdr && hdr.classList.toggle('scrolled', y > 8);
  fc && fc.classList.toggle('show', y > H && !nearForm);
  fab && fab.classList.toggle('show', y > H * .55 && !nearForm);
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();
// the floating CTAs step aside over the end form and the footer (they covered the form and the privacy links)
(() => {
  const seen = new Set();
  const ob = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); nearForm = seen.size > 0; onScroll(); }, { rootMargin: '0px 0px -15% 0px' });
  ['#enquire .formside', '#enquire form', 'footer'].forEach(s => { const el = $(s); el && ob.observe(el); });
})();

/* ---------- hero slideshow: crossfade only (R23: no zoom/pan). 5s per slide, pause button (WCAG 2.2.2) ---------- */
(() => {
  const root = $('#heroShow'); if (!root) return;
  const S = $$('.hs', root), D = $$('#hsDots button'), btn = $('#hsPause');
  const SLIDE_MS = CFG.slideMs || 5000;
  let i = 0, t = null, paused = matchMedia('(prefers-reduced-motion: reduce)').matches, onScreen = true;
  // slides 2..n load only after the page has loaded, so slide 1 (LCP) owns the bandwidth
  const warm = () => S.slice(1).forEach(s => $$('[data-srcset],[data-src]', s).forEach(el => {
    if (el.dataset.srcset) { el.srcset = el.dataset.srcset; el.removeAttribute('data-srcset'); }
    if (el.dataset.src) { el.src = el.dataset.src; el.removeAttribute('data-src'); }
  }));
  if (document.readyState === 'complete') setTimeout(warm, 600); else addEventListener('load', () => setTimeout(warm, 600));
  const go = n => {
    S[i].classList.remove('on'); S[i].setAttribute('aria-hidden', 'true'); D[i] && D[i].classList.remove('on');
    i = (n + S.length) % S.length;
    S[i].classList.add('on'); S[i].removeAttribute('aria-hidden'); D[i] && D[i].classList.add('on');
  };
  const play = () => { clearInterval(t); if (!paused && onScreen && !document.hidden) t = setInterval(() => go(i + 1), SLIDE_MS); };
  const label = () => { btn.classList.toggle('paused', paused); btn.setAttribute('aria-label', paused ? 'Reanudar las fotos' : 'Pausar las fotos'); };
  label();
  btn.addEventListener('click', () => { paused = !paused; label(); play(); });
  D.forEach((d, k) => d.addEventListener('click', () => { go(k); play(); }));
  document.addEventListener('visibilitychange', play);
  new IntersectionObserver(es => es.forEach(e => { onScreen = e.isIntersecting; play(); })).observe(root);
})();

/* ---------- horizontal rows: journeys (arrows + dots), experiences (dots on phone) ---------- */
const dotSync = (row, dots) => {
  if (!row || !dots.length) return;
  row.addEventListener('scroll', () => {
    const c = row.scrollLeft + row.clientWidth / 2; let k = 0, best = 1e9;
    [...row.children].forEach((el, n) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - c); if (d < best) { best = d; k = n; } });
    dots.forEach((d, n) => d.classList.toggle('on', n === k));
  }, { passive: true });
};
(() => {
  const row = $('#jtRow'); if (!row) return;
  $$('.jt-arr').forEach(b => b.addEventListener('click', () => {
    const w = row.children[0].getBoundingClientRect().width + 16;
    row.scrollBy({ left: w * +b.dataset.d, behavior: 'smooth' });
  }));
  const arrows = () => { const m = row.scrollWidth - row.clientWidth; $('.jt-arr.prev').classList.toggle('off', row.scrollLeft < 4); $('.jt-arr.next').classList.toggle('off', row.scrollLeft > m - 4); };
  row.addEventListener('scroll', arrows, { passive: true }); addEventListener('resize', arrows); arrows();
  dotSync(row, $$('#jtDots i'));
})();
dotSync($('#xtRow'), $$('#xtDots i'));

/* ---------- proof cards: tap to read in full ---------- */
$$('.pci[tabindex]').forEach(c => {
  const toggle = () => { const was = c.classList.contains('open'); $$('.pci').forEach(x => { x.classList.remove('open'); x.hasAttribute('aria-expanded') && x.setAttribute('aria-expanded', 'false'); }); if (!was) { c.classList.add('open'); c.setAttribute('aria-expanded', 'true'); } };
  c.addEventListener('click', toggle);
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
});

/* ---------- budget chips ---------- */
$$('[data-chips]').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  $$('.chip', g).forEach(c => c.setAttribute('aria-pressed', 'false'));
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  const h = g.parentElement.querySelector('input[type=hidden]'); if (h) h.value = on ? T(b.textContent) : '';
}));

/* ---------- contact taps: separate events, never leads (GTM maps channel phone/whatsapp/email) ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-contact],[data-ch]'); if (!a) return;
  const ch = a.dataset.contact || a.dataset.ch;
  if (ch === 'tara') return;
  track('contact_rail_click', { channel: ch === 'call' ? 'phone' : ch, location: a.dataset.place || 'popup' });
});
/* ---------- page events the live container already maps (v2/components/PageTracking.tsx) ---------- */
track('proof_render', { location: 'hero', filled: true });
track('fud_render', { location: 'form', filled: true });
(() => { const hit = {}; const on = () => { const h = de, d = h.scrollHeight - h.clientHeight; if (d <= 0) return; const pct = h.scrollTop / d * 100;
  [50, 90].forEach(m => { if (pct >= m && !hit[m]) { hit[m] = 1; track('scroll', { percent_scrolled: m }); } }); if (hit[50] && hit[90]) removeEventListener('scroll', on); };
  addEventListener('scroll', on, { passive: true }); })();
/* ---------- CTA click events the container already knows ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-cta]'); if (!a) return;
  const k = a.dataset.cta;
  if (k === 'hero') track('hero_cta_click', { location: 'hero' });
  else if (k === 'journey' || k === 'custom') track('itinerary_card_click', { itinerary: a.dataset.j || '' });
  else if (k === 'float' || k === 'expert') track('sticky_cta_click', { location: k });
}, true);

/* ---------- Tara: open the real widget when present; otherwise fall back to the enquiry popup ---------- */
const openTara = src => {
  track('tara_open', { placement: src });
  const ready = () => window.__GETS_WIDGET_LOADED && document.getElementById('gets-chat-iframe');
  const open = () => { if (M && !M.hidden) closeModal(); try { window.dispatchEvent(new CustomEvent('gets-open-chat')); return true; } catch (e) { return false; } };
  if (ready() && open()) return;
  if (!ready() && window.__getsLoadTara) {          // Tara loads on first interaction; a click can beat it
    window.__getsLoadTara();
    // the widget sets its flag and iframe before its open listener is live, so keep asking until it reports open
    const isOpen = () => document.documentElement.classList.contains('chat-open');
    let n = 0;
    const t = setInterval(() => {
      if (isOpen()) { clearInterval(t); return; }
      if (ready() && n % 3 === 0) open();
      if (++n > 60) { clearInterval(t); if (!isOpen()) openModal(null, { key: 'tara' }); }   // 6 s: blocked or offline
    }, 100);
    return;
  }
  openModal(null, { key: 'tara' });   // chat not available (cookies rejected, GPC, or blocked)
};
$$('[data-tara]').forEach(b => b.addEventListener('click', () => openTara(b.dataset.tara)));

/* ---------- popup enquiry ---------- */
const M = $('#mdl'), box = M && $('.mdl-box', M), mImg = $('#mdlImg'), mF = $('#mdlF');
const IMG = n => `${CFG.asset}img/${n}-${(CFG.imgW || {})[n] || 800}.webp`;
/* The popup's words and photo for the non-card buttons (hero/header = default, Design-your-own card = custom, FAQ link = faq,
   chat fallback = tara) come from content/page.yaml popup.presets via CFG.popup. Journey and experience cards build their own. */
const POP0 = `${CFG.asset}img/${(CFG.popup || {}).defaultImage || ''}`;
const CTX = {};
Object.entries((CFG.popup || {}).presets || {}).forEach(([k, p]) => { CTX[k] = Object.assign({}, p, { img: p.img ? IMG(p.img) : POP0 }); });
if (!CTX.default) CTX.default = { ey: '', h: '', meta: '', pts: [], img: POP0 };
const ctxFor = a => {
  const k = (a && a.dataset.cta) || 'default';
  if (k === 'journey') {
    const c = a.closest('.jt'), im = $('img', c);
    return { key: k, ey: T($('.jt-days', c).textContent) + ' · Viaje a medida', h: T($('h3', c).textContent), meta: T($('.jt-route', c).textContent),
      pts: [T($('p:not(.jt-route):not(.jt-price)', c).textContent), 'Cambia cualquier día, hotel o ritmo', 'Tu propio itinerario a medida'], img: im && (im.currentSrc || im.src), j: a.dataset.j, label: T($('h3', c).textContent), notes: journeyNotes(a.dataset.j, T($('h3', c).textContent)) };
  }
  if (k === 'hotel') {
    const im = $('img', a);
    return { key: k, ey: T($('.stay-c', a).textContent) + ' · Dónde podrías alojarte', h: T($('.stay-n', a).textContent), meta: 'Palacios y hoteles de lujo, elegidos para ti', pts: ['Habitaciones y vistas solicitadas para ti', 'Integrado en un viaje a su alrededor', 'Tu propio itinerario a medida'], img: im && (im.currentSrc || im.src), label: T($('.stay-n', a).textContent) };
  }
  if (k === 'experience') {
    const im = $('img', a);
    return { key: k, j: a.dataset.j || '', ey: T($('.xt-loc', a).textContent) + ' · Experiencia', h: T($('h3', a).textContent), meta: '', pts: [T($('.xt-line', a).textContent), 'Integrada en tu viaje', 'Tu propio itinerario a medida'], img: im && (im.currentSrc || im.src), label: T($('h3', a).textContent), notes: expNotes(T($('h3', a).textContent)) };
  }
  return Object.assign({ key: k }, CTX[k] || CTX.default, a && a.dataset.j ? { j: a.dataset.j } : {});
};
/* r39 (18 Nov team review): "trip notes" under the fields, so a visitor gets something before being asked for details.
   Data comes from build.py (JOURNEYS[].notes, EXPERIENCES[].story) via CFG.notes. Opening and reading them is tracked. */
const NOTES = CFG.notes || { j: {}, x: {} };
const journeyNotes = (opt, title) => { const n = NOTES.j[opt]; return n && { title: 'Lo esencial de este viaje', story: '', highs: n.highs, days: n.days, facts: [['Dónde podrías alojarte', n.stays], ['Mejor época para ir', n.best], ['Incluido', n.incl], ['No incluido', n.excl]] }; };
const expNotes = title => { const n = NOTES.x[title]; return n && { title: 'Sobre esta experiencia', story: n.history ? '' : n.story, highs: [], exp: n, facts: n.facts || [['Encaja en', n.fits]] }; };
const mN = $('#mdlNotes');
function renderNotes(n) {
  if (!mN) return;
  mN.hidden = !n; M.classList.toggle('has-notes', !!n);
  if (!n) return;
  $('#mdlNotesT').textContent = n.title;
  const st = $('#mnStory'); st.textContent = n.story || ''; st.hidden = !n.story;
  const ul = $('#mnHighs'); ul.textContent = ''; (n.highs || []).forEach(h => { const li = document.createElement('li'); li.textContent = h; ul.appendChild(li); }); ul.hidden = !(n.highs || []).length;
  renderRoute(n.days); renderExp(n.exp);
  const dl = $('#mnFacts'); dl.textContent = '';
  (n.facts || []).filter(f => f[1]).forEach(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); });
}
/* r39j: an experience told as a story (EXP_DETAIL in build.py): an opening scene, the heritage, how it unfolds beat by
   beat on a small timeline (the journey route's visual language), what makes it special; photographs between the parts */
function renderExp(x) {
  const box = $('#mnExp'); if (!box) return;
  box.textContent = ''; box.hidden = !(x && x.history);
  if (box.hidden) return;
  const ph = x.photos || [];
  const fig = p => { const f = el('figure', 'xp-fig'); f.appendChild(photoEl(p, 'rt-plate')); f.appendChild(el('figcaption', null, p.alt)); return f; };
  const head = (k, s) => { s.appendChild(el('p', 'xp-k', k)); return s; };
  box.appendChild(el('p', 'xp-scene', x.scene));
  const h = head('La historia', el('section', 'xp-sec')); (x.history || []).forEach(t => h.appendChild(el('p', null, t))); box.appendChild(h);
  if (ph[0]) box.appendChild(fig(ph[0]));
  const u = head('Cómo se vive', el('section', 'xp-sec')); const ol = el('ol', 'xp-beats');
  (x.beats || []).forEach(([t, d]) => { const li = el('li'); li.append(el('b', null, t), el('p', null, d)); ol.appendChild(li); });
  u.appendChild(ol); box.appendChild(u);
  ph.slice(1).forEach(p => box.appendChild(fig(p)));
  const sp = head('Por qué es especial', el('section', 'xp-sec')); const ul = el('ul', 'xp-special');
  (x.special || []).forEach(t => ul.appendChild(el('li', null, t))); sp.appendChild(ul); box.appendChild(sp);
}
/* r39f: the route, as on v2's journey pages ("railcurve-b", approved by Nik 21 Sep 2026). One station per day on a curved
   routeline that runs down the panel's left gutter; the line lights up to where you are reading, a slim reader says "Day 04 ·
   Jaipur". The geometry is v2/lib/routecurve.ts: each day's x
   (CURVE_X in build.py) is remapped into the gutter, and a Catmull-Rom spline through the nodes is written as cubic beziers.
   A leg between two nights in the same place is dotted ("you are not driving today"). The y of each node is MEASURED from
   the day it belongs to, so the dots sit on their days whatever the text wraps to; it is re-measured on resize, on photo load
   and when the notes move between the desktop panel and the phone layout. */
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const SVGNS = 'http://www.w3.org/2000/svg';
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const RT = { days: [], nodes: [], stopOf: [], cur: -2, stay: [] };
const photoEl = (p, cls) => {
  const pic = el('picture', cls); const so = document.createElement('source'); so.type = 'image/avif'; so.srcset = CFG.asset + 'img/' + p.avif;
  const im = document.createElement('img'); im.src = CFG.asset + 'img/' + p.webp; im.alt = p.alt || ''; im.width = 1100; im.height = 733; im.loading = 'lazy'; im.decoding = 'async';
  pic.append(so, im); return pic;
};
function renderRoute(days) {
  const box = $('#mnRoute'); if (!box) return;
  const wrap = $('#rtDays'), svg = $('#rtCurve'), stn = $('#rtStations');
  wrap.textContent = ''; stn.textContent = ''; svg.querySelectorAll('path').forEach(p => p.setAttribute('d', ''));
  RT.days = []; RT.nodes = []; RT.stopOf = []; RT.cur = -2; RT.stay = [];
  box.hidden = !(days && days.length);
  if (box.hidden) return;
  let stop = null, si = -1;
  days.forEach((d, i) => {
    const prev = days[i - 1];
    const newStop = d.place && (!prev || prev.place !== d.place);
    if (i && d.place && prev.place === d.place) RT.stay.push(i - 1);   // leg i-1 -> i stays put
    if (newStop || !stop) {
      si++; stop = el('section', 'rt-stop');
      const nights = days.filter((x, k) => k >= i && x.place === d.place && days.slice(i, k + 1).every(y => y.place === d.place)).length;
      if (d.photo) {
        stop.appendChild(photoEl(d.photo, 'rt-plate'));
      }
      const hd = el('div', 'rt-head'); hd.append(el('h4', null, d.place || 'Regreso'), el('span', null, d.place ? nights + (nights === 1 ? ' noche' : ' noches') : ''));
      if (i && d.drive && d.place) stop.appendChild(el('p', 'rt-drive', d.drive));
      stop.appendChild(hd); wrap.appendChild(stop);
    }
    const dv = el('div', 'rt-day' + (d.place ? '' : ' rt-home'));
    dv.append(el('span', 'rt-n', 'Día ' + String(i + 1).padStart(2, '0')), el('b', null, d.title), el('p', null, d.body));
    if (d.sig) dv.appendChild(el('span', 'rt-sig', 'Experiencia destacada · ' + d.sig));   // r39q: the page's experiences, placed in the days
    if (!d.place && d.drive) dv.appendChild(el('small', null, d.drive));
    stop.appendChild(dv);
    RT.days.push({ node: dv, x: d.x == null ? 50 : d.x, place: d.place || (prev && prev.place) || '', n: i + 1 });
    RT.stopOf.push(si);
    const dot = el('i', 'rt-stn' + (newStop || i === 0 ? ' rt-stn-stop' : '')); stn.appendChild(dot);
  });
  wrap.querySelectorAll('img').forEach(im => im.addEventListener('load', layoutRoute));
  setTimeout(layoutRoute, 30); setTimeout(layoutRoute, 400);   // timers, not rAF: rAF does not run in a background tab
}
function layoutRoute() {
  const box = $('#mnRoute'); if (!box || box.hidden || !RT.days.length) return;
  const route = $('.rt-route', box), svg = $('#rtCurve'), H = route.offsetHeight;
  const offY = n => { let y = 0; while (n && n !== route) { y += n.offsetTop; n = n.offsetParent; } return y; };   // layout offsets: unaffected by the popup's opening scale
  if (!H) return;
  const xs = RT.days.map(d => d.x), lo = Math.min(...xs), hi = Math.max(...xs);
  RT.nodes = RT.days.map(d => ({ x: 10 + (hi > lo ? (d.x - lo) / (hi - lo) : .5) * 72, y: offY(d.node) + 9 }));
  const P = RT.nodes, n = P.length, at = i => P[Math.max(0, Math.min(n - 1, i))];
  const seg = i => { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), r = v => Math.round(v * 100) / 100;
    return `C${r(p1.x + (p2.x - p0.x) / 6)} ${r(p1.y + (p2.y - p0.y) / 6)} ${r(p2.x - (p3.x - p1.x) / 6)} ${r(p2.y - (p3.y - p1.y) / 6)} ${r(p2.x)} ${r(p2.y)}`; };
  let all = `M${P[0].x} ${P[0].y}`, move = '', stay = '';
  for (let i = 0; i < n - 1; i++) { all += seg(i); const s = `M${P[i].x} ${P[i].y}${seg(i)}`; RT.stay.includes(i) ? (stay += s) : (move += s); }
  svg.setAttribute('viewBox', `0 0 100 ${H}`); svg.style.height = H + 'px';
  $('.rt-move', svg).setAttribute('d', move); $('.rt-staying', svg).setAttribute('d', stay); $('.rt-lit', svg).setAttribute('d', all);
  RT.len = $('.rt-lit', svg).getTotalLength ? $('.rt-lit', svg).getTotalLength() : 0;
  // a stop takes over when its photo (or its heading) reaches the reading line, not only when its first day's dot does
  RT.trig = RT.days.map((d, i) => (i === 0 || RT.stopOf[i] !== RT.stopOf[i - 1]) ? offY(d.node.parentNode) : P[i].y);
  const g = $('.rt-gutter', box).offsetWidth;
  $$('.rt-stn', box).forEach((d, i) => { d.style.left = (P[i].x / 100 * g) + 'px'; d.style.top = P[i].y + 'px'; });
  RT.cur = -2; const sc = mN.closest('.mdl-scroll, .mdl-side'); sc && trackRoute(sc);
}
function trackRoute(sc) {
  if (!RT.nodes.length || $('#mnRoute').hidden || !sc.contains(mN)) return;   // only the panel that holds the notes counts
  const r = sc.getBoundingClientRect(), read = r.top + (r.bottom - r.top) * .3, route = $('.rt-route'), rt = route.getBoundingClientRect().top;
  const y = read - rt;   // the reading line, in route coordinates
  let i = -1; (RT.trig || []).forEach((t, k) => { if (t <= y) i = k; });
  if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4 && y > 0) i = RT.nodes.length - 1;
  // light the line to the reading position: find the length along the path whose point is at y (binary search; the path only goes down)
  const lit = $('.rt-lit'); let f = 0;
  if (RT.len && y > 0) {
    if (y >= RT.nodes[RT.nodes.length - 1].y) f = 1;
    else { let a = 0, b = RT.len; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; lit.getPointAtLength(m).y < y ? (a = m) : (b = m); } f = a / RT.len; }
  }
  if (i === RT.nodes.length - 1 && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4) f = 1;
  lit.style.strokeDashoffset = String(1 - f);
  if (i === RT.cur) return; RT.cur = i;
  $$('.rt-stn').forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('past', k < i); });
  const rd = $('#rtRead'); if (rd) { const d = RT.days[Math.max(0, i)]; $('b', rd).textContent = 'Día ' + String(d.n).padStart(2, '0'); $('span', rd).textContent = d.place; }
}
addEventListener('resize', () => { if (M && !M.hidden) setTimeout(layoutRoute, 60); }, { passive: true });
let notesSeen = false;
if (mN) {
  // r39b: desktop shows the notes on the photo side (it scrolls); phones keep them under the fields
  const wide = matchMedia('(min-width:761px)');
  const placeNotes = () => { const sc = $('.mdl-scroll', M), tr = $('.mdl-trust', M); if (wide.matches && sc) sc.insertBefore(mN, tr); else $('.mdl-side', M).appendChild(mN); setTimeout(layoutRoute, 30); };
  wide.addEventListener ? wide.addEventListener('change', placeNotes) : wide.addListener(placeNotes); placeNotes();
  ['.mdl-scroll', '.mdl-side'].forEach(q => { const sc = $(q, M); sc && sc.addEventListener('scroll', () => trackRoute(sc), { passive: true }); });
  { const sc = $('.mdl-scroll', M); sc && sc.addEventListener('scroll', () => { if (sc.scrollTop > 40) M.classList.add('cue-off'); }, { passive: true }); }   // r39l: the scroll cue goes once you scroll
  const hint = $('[data-mn-hint]'); hint && hint.addEventListener('click', () => { track('trip_notes_hint', { form_id: 'popup_form' }); mN.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  // r39j: no button inside the content panel (Nik, 19 Nov); the form beside it is the only call to action
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !notesSeen && !mN.hidden) { notesSeen = true; track('trip_notes_view', { form_id: 'popup_form', itinerary: $('#mdlNotesT').textContent }); }
  }), { threshold: 0.4 }).observe(mN);
}
let lastTrigger = null, started = new WeakSet();
function openModal(a, override) {
  if (!M) return;
  const c = override ? Object.assign({}, CTX.default, CTX[override.key] || {}, override) : ctxFor(a);
  lastTrigger = a || document.activeElement;
  $('#mdlEy').textContent = c.ey; $('#mdlH').textContent = c.h; $('#mdlMeta').textContent = c.meta || '';
  const pts = $('#mdlPts'); pts.textContent = ''; (c.pts || []).forEach(p => { const li = document.createElement('li'); li.textContent = p; pts.appendChild(li); });
  if (c.img) { mImg.src = c.img; mImg.removeAttribute('srcset'); const th = $('.mdl-top img', M); th && (th.src = c.img); const mt = $('.mn-top img', M); mt && (mt.src = c.img); }
  { const e = $('#mnTopEy'), h = $('#mnTopH'); e && (e.textContent = c.ey || ''); h && (h.textContent = c.h || ''); }
  renderNotes(c.notes); notesSeen = false; const sc = $('.mdl-scroll', M); if (sc) sc.scrollTop = 0;
  // r39l: the phone story opens with a heading that peeks below the form, then a photo the strip above isn't already showing:
  // a journey's last stop, or an experience's last photograph (that photo is then not repeated inside the story on phones)
  if (c.notes) {
    const isJ = !!c.notes.days, lh = $('#mnLeadH'); lh && (lh.textContent = isJ ? 'Tu viaje, día a día' : 'La historia que hay detrás');
    const cue = $('#mdlCueT'); cue && (cue.textContent = isJ ? 'Desliza para ver el itinerario día a día' : 'Desliza para leer la historia');
    M.classList.remove('cue-off');
    const ps = isJ ? c.notes.days.map(d => d.photo).filter(Boolean) : ((c.notes.exp && c.notes.exp.photos) || []);
    const op = ps[ps.length - 1], mt = $('.mn-top img', M);
    if (mt) mt.src = op ? CFG.asset + 'img/' + op.webp : c.img;
    $$('.is-opener', mN).forEach(x => x.classList.remove('is-opener'));
    if (op) $$('img', mN).forEach(im => { if (im.closest('.mn-top')) return; if ((im.getAttribute('src') || '').endsWith('/' + op.webp)) (im.closest('.xp-fig') || im.closest('.rt-plate')).classList.add('is-opener'); });
  }
  mF.querySelector('[name=cta]').value = c.key + (c.label ? ':' + c.label : '');
  // journey is a hidden field since the 10 Nov overhaul: it comes from the card that opened the popup, else "Not sure yet"
  const sel = $('#mJ');
  if (sel) sel.value = c.j || J0;
  M.hidden = false; de.classList.add('mdl-lock'); window.lenis && window.lenis.stop();
  requestAnimationFrame(() => requestAnimationFrame(() => M.classList.add('on')));
  $('.mdl-side', M).scrollTop = 0;
  setTimeout(() => (matchMedia('(max-width:760px)').matches ? box : $('#mName')).focus({ preventScroll: true }), 60);
  track('lead_form_open', { form_id: 'popup_form', location: c.key, itinerary: c.label || '' });
}
let submittedOk = false;
function closeModal() {
  if (!M || M.hidden) return;
  if (!submittedOk) track('lead_form_dismiss', { form_id: 'popup_form' });
  M.classList.remove('on'); de.classList.remove('mdl-lock'); window.lenis && window.lenis.start();
  setTimeout(() => { M.hidden = true; }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320);
  lastTrigger && lastTrigger.focus && lastTrigger.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="#enquire"]');
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); openModal(a); return; }
  if (e.target.closest('[data-close]')) closeModal();
});
document.addEventListener('keydown', e => {
  if (!M || M.hidden) return;
  if (e.key === 'Escape') { closeModal(); return; }
  if (e.key === 'Tab') {
    const f = $$('button,input:not([type=hidden]),select,textarea,a[href]', box).filter(x => x.offsetParent !== null && !x.closest('.hp'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
(() => { const now = new Date(), ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  $$('select[name=travel_window] option').forEach(o => { if (/^\d{4}-\d{2}$/.test(o.value) && o.value < ym) o.remove(); }); })();
// any journey CTA also pre-fills the on-page form
$$('[data-j]').forEach(a => a.addEventListener('click', () => { const s = $('#pJourney'); if (s) s.value = a.dataset.j; }));

/* ---------- the lead conversion: fired when /api/enquiry accepts the lead (2xx), not on the thank-you page.
   Same event and payload GTM-WMRVBJCM maps to GA4 generate_lead + the Ads Enquiry Submit / user-provided-data tags.
   Sets gets_converted so the thank-you page's fallback never counts it twice.
   Measured on the PR preview, 22 Oct 2026: GTM's first eventCallback comes back in ~20ms, but the Ads conversion
   requests leave at ~600ms and GA4 batches generate_lead into a request ~1-2s after the push. Redirecting on the
   first callback lost generate_lead entirely. So: at least 1.8s after the push (and after GTM answered), at most 2.6s. */
const sha256 = async v => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } };
const convert = async (email, body, formId) => {
  let already = false; try { already = sessionStorage.getItem('gets_converted') === '1'; } catch (e) {}
  if (already) return;
  const hashed = email ? await sha256(email) : '';
  await new Promise(resolve => {
    const MIN = 1800, MAX = 2600, t0 = Date.now(); let answered = false, fin = false;
    const go = () => { if (!fin) { fin = true; resolve(); } };
    const onCb = () => { if (answered) return; answered = true; setTimeout(go, Math.max(0, MIN - (Date.now() - t0))); };
    window.dataLayer.push({ event: 'lead_conversion', lead_source: CFG.leadSource, lp_version: CFG.lpVersion, build: CFG.build, lp_variant: LPV,
      budget_band: body.get('budget') || '', destination: body.get('destination') || '', form_id: formId, conversion_point: 'submit',
      user_data: { email }, enhanced_conversion_data: { sha256_email: hashed }, eventCallback: onCb, eventTimeout: MAX });
    setTimeout(go, MAX);
  });
  try { sessionStorage.setItem('gets_converted', '1'); const l = JSON.parse(sessionStorage.getItem('gets_lead') || '{}'); delete l.email; sessionStorage.setItem('gets_lead', JSON.stringify(l)); } catch (e) {}
};

/* ---------- lead forms: the live /api/enquiry contract (api/src/lib/validate.js), one POST, then /thank-you.html ---------- */
const DEST = CFG.destMap || {};
let warmedAt = 0;
const warm = () => { const n = Date.now(); if (n - warmedAt < 240000) return; warmedAt = n; try { fetch('/api/warm', { method: 'GET', cache: 'no-store', keepalive: true }).catch(() => {}); } catch (e) {} };
const nameOk = v => v.length >= 3 && (v.match(/\p{L}/gu) || []).length >= 2;
$$('.lead-form').forEach(f => {
  const formId = f.dataset.formId;
  let lastField = '', done = false;
  f.addEventListener('focusin', e => { warm(); if (e.target.name) lastField = e.target.name; });
  f.addEventListener('input', e => {
    const m = e.target.closest('.mf'); m && m.classList.remove('err');
    if (!started.has(f)) { started.add(f); track('form_start', { form_id: formId }); }
  });
  addEventListener('pagehide', () => { if (started.has(f) && !done) track('form_abandon', { form_id: formId, last_field: lastField || '(none)' }); });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (f.classList.contains('sending')) return;
    const n = $('[name=name]', f), em = $('[name=email]', f), ph = $('[name=phone]', f), errBox = $('.form-err', f);
    /* r39t (24 Nov 2026, Nik): name is required, and ONE of email or phone is enough (the API has accepted this since
       5 Sep: api/src/lib/validate.js). Whichever is filled in must be valid; if neither is, both fields say so. */
    const emV = T(em.value), phV = T(ph.value), none = !emV && !phV;
    const errText = (el, t) => { const s = $('.em', el.closest('.mf')); if (!s) return; s.dataset.def = s.dataset.def || s.textContent; s.textContent = t || s.dataset.def; };
    errText(em, none ? 'Añade un email o un teléfono' : ''); errText(ph, none ? 'Añade un teléfono o un email' : '');
    const bad = [[n, !nameOk(T(n.value))], [em, none || (!!emV && !em.checkValidity())], [ph, none || (!!phV && (phV.replace(/\D/g, '').length < 8 || /[^\d+()\-.\s]/.test(phV)))]];
    bad.forEach(([el, b]) => el.closest('.mf').classList.toggle('err', b));
    const badNames = bad.filter(b => b[1]).map(b => b[0].name);
    if (badNames.length) { bad.find(b => b[1])[0].focus(); track('form_error', { form_id: formId, fields: badNames.sort().join(','), field_count: String(badNames.length) }); return; }
    // what the API accepts: its destination list, plus the exact journey in notes
    const choice = T(($('[name=journey]', f) || {}).value || '');
    const attr = captureAttr();
    const body = new URLSearchParams();
    body.set('name', T(n.value)); body.set('email', T(em.value)); body.set('phone', T(ph.value));
    body.set('destination', DEST[choice] !== undefined ? DEST[choice] : '');
    const tw = $('[name=travel_window]', f); body.set('travel_window', tw ? tw.value : '');
    body.set('budget', '');
    const msg = T(($('[name=message]', f) || {}).value || '');
    const cta = ($('[name=cta]', f) || {}).value || '';
    body.set('notes', [CFG.leadNote || '', choice && choice !== 'Not sure yet' ? 'Journey of interest: ' + choice : '', msg, 'Opened from: ' + cta + ' (' + formId + ')', 'Page version: ' + LPV].filter(Boolean).join('\n'));
    body.set('extra_comments', ($('[name=extra_comments]', f) || {}).value || '');
    body.set('consent', consentState());
    Object.keys(attr).forEach(k => body.set(k, attr[k]));
    track('form_submit', { form_id: formId, budget_band: body.get('budget'), destination: body.get('destination'), travel_month: body.get('travel_window') });
    f.classList.add('sending'); errBox.hidden = true;
    const ctl = 'AbortController' in window ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), 20000) : null;
    try {
      const res = await fetch(CFG.endpoint, { method: 'POST', body, signal: ctl ? ctl.signal : undefined });
      timer && clearTimeout(timer);
      if (res.status === 429) {
        track('form_error', { form_id: formId, fields: '__rate_limited', field_count: '0' });
        f.classList.remove('sending'); errBox.hidden = false;
        errBox.textContent = 'Hemos recibido varias solicitudes desde tu conexión hace un momento. Inténtalo de nuevo en un minuto o llámanos.';
        return;
      }
      if (res.status === 400) {
        let j = {}; try { j = await res.json(); } catch (x) {}
        // r38 fix: /api/enquiry answers {ok:false,error:'validation',fields:['phone']} (a list of field names), not an
        // `errors` map, so until now a server-side rejection showed the visitor nothing at all. Both shapes are handled,
        // and a 400 that names no field we can mark gets the general message instead of silence.
        const errs = j.errors || {};
        const flds = Array.isArray(j.fields) ? j.fields : Object.keys(errs);
        const SRV = { phone: 'Revisa el teléfono, con el prefijo del país', email: 'Añade un email válido', name: 'Añade tu nombre' };
        let shown = 0, first = null;
        flds.forEach(k => { const el = $('[name=' + k + ']', f); if (el && el.closest('.mf')) { const m = el.closest('.mf'); m.classList.add('err'); const t = $('.em', m); if (t && (errs[k] || SRV[k])) t.textContent = errs[k] || SRV[k]; shown++; first = first || el; } });
        if (first) first.focus();
        if (!shown) { errBox.hidden = false; errBox.textContent = 'Lo sentimos, no hemos podido aceptar esos datos. Revísalos e inténtalo de nuevo, o llámanos.'; }
        track('form_error', { form_id: formId, fields: flds.slice().sort().join(',') || '__server_400', field_count: String(flds.length) });
        f.classList.remove('sending'); return;
      }
      if (!res.ok) throw new Error('status ' + res.status);
      done = true; submittedOk = true;
      try { sessionStorage.setItem('gets_lead', JSON.stringify({ email: T(em.value).toLowerCase(), budget: body.get('budget'), destination: body.get('destination'), lp_version: CFG.lpVersion, build: CFG.build, submitted: true })); } catch (x) {}
      await convert(T(em.value).toLowerCase(), body, formId);
      location.href = CFG.thankYouUrl;
    } catch (x) {
      timer && clearTimeout(timer);
      f.classList.remove('sending'); errBox.hidden = false;
      errBox.innerHTML = 'Lo sentimos, no se ha podido enviar. Inténtalo de nuevo, llámanos al <a href="tel:' + CFG.phoneTel + '" data-contact="call" data-place="form_error">' + CFG.phoneDisplay + '</a> o escríbenos a <a href="mailto:' + CFG.email + '" data-contact="email" data-place="form_error">' + CFG.email + '</a>.';
    }
  });
});

/* ---------- cookie consent: same storage, Consent Mode updates and footer opener as the live page ---------- */
(() => {
  const box = $('#cc'); if (!box) return;
  const A = $('#cc-analytics'), D = $('#cc-ads'), G = $('#cc-groups'), Mb = $('#cc-manage');
  const g = function () { window.dataLayer.push(arguments); };
  const stopClarity = () => { try { if (typeof window.clarity === 'function') { window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); window.clarity('stop'); } } catch (e) {} };
  const clr = () => { try { const h = location.hostname; document.cookie.split(';').forEach(k => { const n = k.split('=')[0].trim(); if (n !== '_ga' && n.indexOf('_ga_') !== 0) return; ['', ';domain=' + h, ';domain=.' + h].forEach(d => { document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + d; }); }); } catch (e) {} };
  const set = (an, ad) => { const a = an ? 'granted' : 'denied', b = ad ? 'granted' : 'denied';
    g('consent', 'update', { analytics_storage: a, ad_storage: b, ad_user_data: b, ad_personalization: b }); if (!an) { clr(); stopClarity(); }
    try { localStorage.setItem('gets_consent', an && ad ? '1' : '0'); } catch (e) {} box.hidden = true; };
  const mark = v => { if (A) A.checked = v; if (D) D.checked = v; };
  $('#cc-accept').onclick = () => { mark(true); set(true, true); };
  $('#cc-reject').onclick = () => { mark(false); set(false, false); };
  Mb.onclick = () => set(!!(A && A.checked), !!(D && D.checked));
  const Cf = $('#cc-config');
  const op = () => { let c = null; try { c = localStorage.getItem('gets_consent'); } catch (e) {} mark(c === '1'); G.hidden = false; Mb.hidden = false; if (Cf) Cf.hidden = true; box.hidden = false; };
  if (Cf) Cf.onclick = op;
  /* es: opt-in (GDPR / LSSI-CE). Until the visitor chooses, Consent Mode stays denied and the banner is shown. */
  { let c0 = null; try { c0 = localStorage.getItem('gets_consent'); } catch (e) {} if (c0 === null) box.hidden = false; }
  $$('[data-cc-open]').forEach(o => o.addEventListener('click', op));
  if (location.hash === '#cookie-settings') op();
})();

/* r38: a sitelink click whose anchor was cleaned up in <head> (see index.html.j2): the browser did not scroll, so do it here */
if (window.__lpAnchor) { const el = document.getElementById(window.__lpAnchor); if (el) requestAnimationFrame(() => el.scrollIntoView()); }

/* ---------- desktop-only smooth scroll (Lenis 1.1.20). Phones keep native scrolling. ---------- */
if (motion && new URLSearchParams(location.search).get('smooth') !== '0' && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const s = document.createElement('script'); s.src = CFG.asset + 'js/lenis-1.1.20.min.js'; s.async = true;
  s.onload = () => {
    if (!window.Lenis) return;
    window.lenis = new window.Lenis({ lerp: .1, autoRaf: true,
      prevent: n => n.classList && n.classList.contains('mdl'),
      virtualScroll: d => !(Math.abs(d.deltaX) > Math.abs(d.deltaY) && d.event.target.closest && d.event.target.closest('.jt-row,.xt-grid')) });
  };
  addEventListener('load', () => setTimeout(() => document.head.appendChild(s), 300));
}
})();
