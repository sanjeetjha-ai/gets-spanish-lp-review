/* Thank-you and privacy pages: the Cookie Settings control only (same storage and Consent Mode updates as lp.js). es: opt-in. */
(() => {
  const $ = s => document.querySelector(s);
  const box = $('#cc'); if (!box) return;
  const A = $('#cc-analytics'), D = $('#cc-ads'), G = $('#cc-groups'), Mb = $('#cc-manage');
  const g = function () { (window.dataLayer = window.dataLayer || []).push(arguments); };
  const clr = () => { try { const h = location.hostname; document.cookie.split(';').forEach(k => { const n = k.split('=')[0].trim(); if (n !== '_ga' && n.indexOf('_ga_') !== 0) return; ['', ';domain=' + h, ';domain=.' + h].forEach(d => { document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + d; }); }); } catch (e) {} };
  const stopClarity = () => { try { if (typeof window.clarity === 'function') { window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); window.clarity('stop'); } } catch (e) {} };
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
  document.querySelectorAll('[data-cc-open]').forEach(o => o.addEventListener('click', op));
  if (location.hash === '#cookie-settings') op();
})();
