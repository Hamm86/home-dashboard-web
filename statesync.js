/* Home Dashboard v1.3.1 – Abgleich App ↔ Web über das eigene Apps Script (Drive, privat).
   - Stand liegt als home-dashboard-state.json im eigenen Google-Drive, abrufbar nur mit dem Sync-Schlüssel.
   - Passwörter (Feld "pass") werden nie übertragen, sie bleiben nur lokal auf dem Gerät.
   - Erstbefüllung nur aus der App (APK), damit Web-Startwerte nie den echten Stand überschreiben.
   - Konflikt (auf anderem Gerät geändert): neuerer Server-Stand gewinnt. */
const HDState = (() => {
  const META = 'hd_state_meta_v1', TIMEOUT = 30000, DEBOUNCE = 2500, PULL_MIN = 30000;
  const isApp = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const cfg = () => { const c = get('hd_sync_cfg_v1'); return c && c.url && c.key ? c : null; };
  const meta = () => get(META) || { rev: 0, hash: '', dirty: false };

  let ready = false, applying = false, timer = 0, busy = null, again = false, lastPull = 0, warned = false;

  const strip = s => { const o = JSON.parse(JSON.stringify(s)); (o.cards || []).forEach(c => { delete c.pass; }); return o; };
  const fnv = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const hashSt = () => fnv(JSON.stringify(strip(st)));

  async function post(body) {
    const c = cfg(); if (!c) return null;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), TIMEOUT);
    try {
      const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: c.key, ...body }), signal: ac.signal });
      return await r.json();
    } finally { clearTimeout(t); }
  }

  function status(t) {
    document.querySelectorAll('.shell-ver').forEach(e => { e.title = t; });
    let b = document.getElementById('hdStateDot');
    const v = document.querySelector('.shell-ver');
    if (!b && v) { b = document.createElement('span'); b.id = 'hdStateDot'; b.style.cssText = 'margin-left:6px;font-size:11px;opacity:.8'; v.after(b); }
    if (b) b.textContent = t;
  }
  function toast(t) {
    const d = document.createElement('div');
    d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1d2d3e;color:#fff;padding:10px 16px;border-radius:8px;font-size:13px;z-index:9000;max-width:90vw';
    document.body.appendChild(d); setTimeout(() => d.remove(), 4500);
  }
  const hhmm = iso => iso ? new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';

  // Server-Stand übernehmen, lokale Passwörter behalten, ohne Neuladen (PIN bleibt entsperrt)
  function adopt(r) {
    applying = true;
    try {
      const pw = {}; (st.cards || []).forEach(c => { if (c.pass) pw[c.id] = c.pass; });
      const d = r.data; (d.cards || []).forEach(c => { if (pw[c.id]) c.pass = pw[c.id]; });
      st = d;
      if (typeof migrate === 'function') migrate();
      if (window.V13 && V13.remigrate) V13.remigrate();
      save();
      put(META, { rev: r.rev, hash: hashSt(), dirty: false, at: r.at });
      if (!document.querySelector('.dialog-backdrop.open')) renderCards();
    } finally { applying = false; }
    status('✓ ' + hhmm(r.at));
  }

  async function pull(force) {
    if (!cfg() || busy) return;
    if (!force && Date.now() - lastPull < PULL_MIN) return;
    lastPull = Date.now();
    try {
      status('⟳');
      const r = await post({ action: 'state_get' });
      if (!r || !r.ok) throw new Error(r && r.error || 'keine Antwort');
      const m = meta();
      if (!r.rev) {                                   // noch kein Stand im Drive
        ready = true;
        if (isApp) return push(true);
        status('kein App-Stand');
        if (!warned) { warned = true; toast('Noch kein Stand aus der App – bitte einmal die App v1.3.1 öffnen.'); }
        return;
      }
      if (r.rev !== m.rev) {
        if (m.dirty) toast('Auf einem anderen Gerät geändert – aktueller Stand geladen.');
        adopt(r);
      } else status('✓ ' + hhmm(r.at || m.at));
      ready = true;
      if (meta().dirty) push();
    } catch (e) { status('offline'); }
  }

  async function push(seed) {
    if (!cfg() || (!ready && !seed)) return;
    if (busy) { again = true; return; }
    const m = meta();
    if (!m.rev && !isApp) return;                     // Web befüllt nie zuerst
    const data = strip(st), h = fnv(JSON.stringify(data));
    if (!seed && !m.dirty && h === m.hash) return;
    busy = (async () => {
      try {
        status('⟳');
        const r = await post({ action: 'state_put', baseRev: m.rev, data, from: isApp ? 'app' : 'web' });
        if (r && r.ok) { put(META, { rev: r.rev, hash: h, dirty: hashSt() !== h, at: r.at }); status('✓ ' + hhmm(r.at)); }
        else if (r && r.conflict) { toast('Auf einem anderen Gerät geändert – aktueller Stand geladen.'); adopt(r); }
        else throw new Error(r && r.error || 'Fehler');
      } catch (e) { status('nicht gespeichert'); }
    })();
    await busy; busy = null;
    if (again || meta().dirty) { again = false; schedule(); }
  }

  function schedule() { clearTimeout(timer); timer = setTimeout(push, DEBOUNCE); }

  function mark() {
    if (applying) return;
    const m = meta(), h = hashSt();
    if (h === m.hash && !m.dirty) return;
    put(META, { ...m, dirty: h !== m.hash });
    if (h !== m.hash) { status('⟳'); schedule(); }
  }

  function hook() {
    const orig = window.save;
    window.save = function () { const r = orig.apply(this, arguments); try { mark(); } catch {} return r; };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(false); else if (meta().dirty) push(); });
    window.addEventListener('online', () => pull(true));
    window.addEventListener('hd-sync-cfg', () => pull(true));
    setInterval(() => pull(false), 5 * 60 * 1000);
  }

  hook();
  if (cfg()) pull(true); else status('nur lokal');
  return { pull: () => pull(true), push: () => push(), version: '1.3.1' };
})();
