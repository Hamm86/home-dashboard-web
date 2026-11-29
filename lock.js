/* Home Dashboard – PIN-Login v1.2
   Erste Nutzung: PIN festlegen (4–8 Ziffern). Gespeichert nur als SHA-256-Hash mit Salt.
   Sperrt automatisch, wenn die App > 5 Min im Hintergrund war. */
(() => {
  const K = 'hd_lock_v1', IDLE = 5 * 60 * 1000;
  const css = `#hdLock{position:fixed;inset:0;z-index:9999;background:#F5F6F7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font-family:"72","72full",Arial,sans-serif;color:#1d2d3e}
#hdLock .ic{width:56px;height:56px;border-radius:14px;background:#0A6ED1;display:flex;align-items:center;justify-content:center}
#hdLock h2{margin:0;font-size:18px;font-weight:600}
#hdLock .sub{font-size:13px;color:#556b82;min-height:18px;text-align:center}
#hdLock .dots{display:flex;gap:12px}#hdLock .dots i{width:14px;height:14px;border-radius:50%;border:2px solid #0A6ED1}
#hdLock .dots i.f{background:#0A6ED1}#hdLock .err{color:#AA0808}
#hdLock .pad{display:grid;grid-template-columns:repeat(3,72px);gap:12px}
#hdLock button{height:60px;border-radius:30px;border:1px solid #d9d9d9;background:#fff;font-size:22px;color:#1d2d3e}
#hdLock button:active{background:#e5f0fa}#hdLock button.t{border:0;background:none;font-size:14px;color:#0A6ED1}
#hdLock .shake{animation:hdS .3s}@keyframes hdS{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`;
  const house = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>';

  const enc = s => new TextEncoder().encode(s);
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const hash = async (pin, salt) => hex(await crypto.subtle.digest('SHA-256', enc(salt + ':' + pin)));
  const load = () => { try { return JSON.parse(localStorage.getItem(K)) || null; } catch { return null; } };
  const store = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch {} };

  let box, pin = '', first = null, mode, hiddenAt = 0, open = false;

  function show() {
    if (open) return; open = true;
    const cfg = load();
    mode = cfg ? 'unlock' : 'new';
    pin = ''; first = null;
    if (!document.getElementById('hdLockCss')) { const s = document.createElement('style'); s.id = 'hdLockCss'; s.textContent = css; document.head.appendChild(s); }
    box = document.createElement('div'); box.id = 'hdLock';
    box.innerHTML = `<div class="ic">${house}</div><h2>Home Dashboard</h2><div class="sub" id="hdSub"></div><div class="dots" id="hdDots"></div>
      <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-k="${n}">${n}</button>`).join('')}
      <button class="t" data-k="reset">${mode === 'unlock' ? 'PIN vergessen' : ''}</button><button data-k="0">0</button><button class="t" data-k="del">Löschen</button></div>`;
    document.body.appendChild(box);
    box.addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k) key(k); });
    document.addEventListener('keydown', kb);
    msg(mode === 'unlock' ? 'PIN eingeben' : 'Neue PIN festlegen (4–8 Ziffern)');
    dots();
  }
  function hide() { open = false; document.removeEventListener('keydown', kb); box?.remove(); document.body.classList.remove('locked'); }
  function kb(e) { if (/^\d$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del'); else if (e.key === 'Enter') key('ok'); }
  function msg(t, err) { const s = box.querySelector('#hdSub'); s.textContent = t; s.className = 'sub' + (err ? ' err' : ''); }
  function dots() { const n = Math.max(4, pin.length); box.querySelector('#hdDots').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < pin.length ? 'f' : ''}"></i>`).join(''); }
  function shake(t) { msg(t, true); const d = box.querySelector('#hdDots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); pin = ''; dots(); }

  async function key(k) {
    if (k === 'del') { pin = pin.slice(0, -1); return dots(); }
    if (k === 'reset') {
      if (mode !== 'unlock') return;
      if (confirm('PIN zurücksetzen? Die gespeicherten Dashboard-Daten bleiben erhalten, nur die PIN wird neu festgelegt.')) { localStorage.removeItem(K); open = false; box.remove(); show(); }
      return;
    }
    if (/^\d$/.test(k) && pin.length < 8) { pin += k; dots(); }
    const cfg = load();
    if (mode === 'unlock' && pin.length >= 4) {
      if (await hash(pin, cfg.salt) === cfg.hash) { store({ ...cfg, fails: 0 }); hide(); }
      else if (pin.length === (cfg.len || 4)) { cfg.fails = (cfg.fails || 0) + 1; store(cfg); shake(cfg.fails >= 5 ? 'Falsche PIN – bitte kurz warten' : 'Falsche PIN'); if (cfg.fails >= 5) { box.style.pointerEvents = 'none'; setTimeout(() => box.style.pointerEvents = '', 30000); } }
    } else if (mode === 'new' && pin.length >= 4 && (k === 'ok' || pin.length === 8)) {
      next();
    } else if (mode === 'new' && pin.length >= 4) {
      msg(first ? 'PIN wiederholen' : 'Weiter mit Enter oder „OK“');
      ensureOk();
    }
  }
  function ensureOk() { const b = box.querySelector('[data-k="reset"]'); b.textContent = 'OK'; b.dataset.k = 'ok'; }
  async function next() {
    if (!first) { first = pin; pin = ''; dots(); msg('PIN wiederholen'); return; }
    if (pin !== first) { first = null; return shake('PINs stimmen nicht überein – neu festlegen'); }
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    store({ salt, hash: await hash(pin, salt), len: pin.length, fails: 0 });
    hide();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > IDLE) { document.body.classList.add('locked'); show(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
