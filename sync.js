/* Home Dashboard – Gmail-Sync (Client) v1.2.1
   Holt das JSON des Apps-Script-Endpunkts, cached es lokal und rendert
   „Tägliche Ausgaben“ (aktueller Monat + Vormonat) nach Kategorie → Händler → Buchung. */
const HDSync = (() => {
  const CFG = 'hd_sync_cfg_v1', DATA = 'hd_sync_data_v1', MAX_AGE = 60 * 60 * 1000, TIMEOUT = 25000, TIMEOUT_SYNC = 120000;
  const CAT_ICON = { 'Lebensmittel': '🛒', 'Online-Shopping': '📦', 'KI / Software': '💻', 'Tanken': '⛽', 'Gastro': '🍕', 'Abos': '🔁', 'Sonstiges': '•' };
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const eur = n => (n || 0).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ym = d => d.slice(0, 7);
  const monthName = k => new Date(k + '-01T12:00').toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

  let data = get(DATA), inflight = null, state = 'idle', err = '', month = null, openCat = 'Lebensmittel', openM = null;

  const months = () => { const n = new Date(), c = n.toISOString().slice(0, 7); n.setDate(1); n.setMonth(n.getMonth() - 1); return [c, n.toISOString().slice(0, 7)]; };
  const txOf = k => (data?.tx || []).filter(t => ym(t.d) === k);
  const sum = a => Math.round(a.reduce((s, t) => s + t.a, 0) * 100) / 100;

  function monthTotal(k = months()[0]) { return sum(txOf(k)); }

  async function refresh(force) {
    const cfg = get(CFG);
    if (!cfg?.url || !cfg?.key) { state = 'nocfg'; rerender(); return; }
    if (!force && data && Date.now() - new Date(data.generated).getTime() < MAX_AGE) return;
    if (inflight) return inflight;
    state = 'loading'; rerender();
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), force ? TIMEOUT_SYNC : TIMEOUT);
    inflight = fetch(cfg.url + (cfg.url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(cfg.key) + (force ? '&refresh=1' : ''), { signal: ac.signal, redirect: 'follow' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { if (j.error) throw new Error(j.error === 'unauthorized' ? 'Schlüssel falsch' : j.error); data = j; put(DATA, j); state = 'ok'; err = ''; apply(); })
      .catch(e => { state = 'err'; err = e.name === 'AbortError' ? 'Zeitüberschreitung' : e.message; })
      .finally(() => { clearTimeout(to); inflight = null; rerender(); });
    return inflight;
  }

  // Monatssumme in die Ausgaben-Kachel übernehmen → Thermometer rechnet mit echten Werten
  function apply() {
    if (typeof st === 'undefined' || !data) return;
    const cur = months()[0];
    const tx = txOf(cur);
    const amazonTx = tx.filter(t => t.m === 'Amazon');
    st.amazon = amazonTx.map(t => ({ date: t.d.split('-').reverse().join('.'), orderNo: t.id, item: t.note || 'Bestellung', sum: eur(t.a) }));
    let card = (st.cards || []).find(c => c.id === 'alltag');
    if (!card && st.cards) {
      card = { id: 'alltag', cat: 'ausgaben', pillClass: 'pill-info', title: 'Tägliche Ausgaben', badge: '', kpi: '', sub: '', cost: 'Variabel', base: '—', price: 'Einzelbuchungen', term: 'Monatlich', cancel: '—', url: '', user: '', pass: '', inv: [], history: [], monthly: 0 };
      st.cards.push(card);
    }
    if (card) {
      const r = tx.filter(t => t.m !== 'Amazon' && t.cat !== 'Abos');
      const rest = sum(r);
      card.cat = 'ausgaben'; card.monthly = rest; card.kpi = eur(rest); card.badge = r.length + ' Buchungen';
      card.sub = 'Gmail-Sync · ohne Amazon & Abos · ' + monthName(cur);
    }
    if (typeof save === 'function') save();
    if (typeof renderAmazon === 'function') renderAmazon();
  }

  function head() {
    const g = data?.generated ? new Date(data.generated) : null;
    const age = g ? Math.round((Date.now() - g) / 60000) : null;
    const ageTxt = age == null ? 'noch nie' : age < 1 ? 'gerade eben' : age < 60 ? `vor ${age} Min` : `vor ${Math.round(age / 60)} Std`;
    const s = state === 'loading' ? 'Synchronisiere …' : state === 'err' ? `Fehler: ${esc(err)} · Stand ${ageTxt}` : state === 'nocfg' ? 'Gmail-Sync nicht eingerichtet' : `Gmail-Sync: ${ageTxt} · ${(data?.tx || []).length} Belege`;
    return `<div class="hds-bar"><span>${s}</span><span><button class="link-btn" onclick="HDSync.settings()">⚙</button> <button class="link-btn" onclick="HDSync.refresh(true)" ${state === 'loading' ? 'disabled' : ''}>⟳</button></span></div>`;
  }

  function skeleton() { return `<div class="hds-sk"></div><div class="hds-sk"></div><div class="hds-sk" style="width:70%"></div>`; }

  function panel(compact) {
    if (!data) return head() + (state === 'loading' ? skeleton() : state === 'nocfg' ? `<div class="hds-empty">Richte den Sync über ⚙ ein (URL + Schlüssel aus dem Apps Script).</div>` : '');
    const [cur, prev] = months();
    month = month || cur;
    const tx = txOf(month);
    const cats = {};
    tx.forEach(t => { const c = cats[t.cat] = cats[t.cat] || { s: 0, m: {} }; c.s += t.a; (c.m[t.m] = c.m[t.m] || []).push(t); });
    const list = Object.entries(cats).sort((a, b) => b[1].s - a[1].s);
    const max = Math.max(1, ...list.map(x => x[1].s));
    const total = sum(tx);
    const top = list.length ? Object.entries(list[0][1].m).map(([m, a]) => [m, sum(a)]).sort((a, b) => b[1] - a[1])[0] : null;

    let h = head();
    if (!compact) h += `<div class="hds-seg">${[cur, prev].map(k => `<button class="${k === month ? 'on' : ''}" onclick="HDSync.month('${k}')">${monthName(k)}</button>`).join('')}</div>`;
    h += `<div class="hds-kpis"><div><small>Ausgaben ${monthName(month)}</small><b>${eur(total)}</b></div><div><small>Größter Posten</small><b>${top ? esc(top[0]) + ' ' + eur(top[1]) : '–'}</b></div></div>`;
    h += list.slice(0, compact ? 4 : 99).map(([c, o]) => {
      const merchants = Object.entries(o.m).map(([m, a]) => [m, a, sum(a)]).sort((a, b) => b[2] - a[2]);
      const isOpen = !compact && openCat === c;
      return `<div class="hds-cat"><div class="hds-ch" onclick="HDSync.toggle('${esc(c)}')"><span>${CAT_ICON[c] || '•'} ${esc(c)}</span><span>${eur(o.s)}</span></div>
        <div class="hds-barw"><i style="width:${Math.round(o.s / max * 100)}%"></i></div>
        ${isOpen ? merchants.map(([m, a, s]) => `<div class="hds-m" onclick="HDSync.merchant('${esc(m).replace(/'/g, "\\'")}')"><span>${esc(m)} · ${a.length}×</span><span>${eur(s)}</span></div>
          ${openM === m ? a.map(t => `<div class="hds-t"><span>${t.d.split('-').reverse().join('.')}${t.note ? ' · ' + esc(t.note) : ''}${t.usd ? ' · ' + t.usd + ' $' : ''}</span><span>${eur(t.a)} <em>${esc(t.src)}</em></span></div>`).join('') : ''}`).join('') : ''}</div>`;
    }).join('') || `<div class="hds-empty">Keine Buchungen in diesem Monat.</div>`;
    if (compact) h += `<button class="link-btn" onclick="setCat('ausgaben')">Alle anzeigen →</button>`;
    return h;
  }

  function mount() {
    const v = document.getElementById('catView');
    if (!v || typeof cat === 'undefined' || (cat !== 'ausgaben' && cat !== 'home')) return;
    let el = document.getElementById('hdsPanel');
    if (!el) { el = document.createElement('section'); el.id = 'hdsPanel'; el.className = 'fiori-panel hds'; }
    // Auf Ausgaben oben, auf Home direkt unter dem Thermometer
    v.prepend(el);
    el.innerHTML = `<div class="hds-title">Tägliche Ausgaben</div>` + panel(cat === 'home');
  }
  function rerender() { if (document.getElementById('hdsPanel')) mount(); }

  function settings() {
    const c = get(CFG) || {};
    const url = prompt('Web-App-URL des Apps Script (endet auf /exec):', c.url || '');
    if (url === null) return;
    const key = prompt('Schlüssel (aus dem Apps-Script-Protokoll):', c.key || '');
    if (key === null) return;
    put(CFG, { url: url.trim(), key: key.trim() });
    window.dispatchEvent(new Event('hd-sync-cfg'));
    refresh(true);
  }

  const css = `.hds-title{font-weight:600;font-size:15px;margin-bottom:6px}
.hds-bar{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#556b82;margin-bottom:8px}
.hds-seg{display:flex;gap:6px;margin-bottom:8px}.hds-seg button{flex:1;padding:6px;border-radius:8px;border:1px solid #d9d9d9;background:#fff;font-size:13px}
.hds-seg .on{background:#0A6ED1;color:#fff;border-color:#0A6ED1}
.hds-kpis{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}.hds-kpis div{background:#F5F6F7;border-radius:8px;padding:8px}
.hds-kpis small{display:block;font-size:11px;color:#556b82}.hds-kpis b{font-size:16px}
.hds-cat{border-top:1px solid #eee;padding:8px 0}.hds-ch{display:flex;justify-content:space-between;font-weight:600;font-size:14px;cursor:pointer}
.hds-barw{height:6px;background:#eef1f4;border-radius:3px;margin-top:5px}.hds-barw i{display:block;height:6px;border-radius:3px;background:#0A6ED1}
.hds-m{display:flex;justify-content:space-between;font-size:13px;padding:5px 0 3px 12px;cursor:pointer}
.hds-t{display:flex;justify-content:space-between;font-size:12px;color:#556b82;padding:2px 0 2px 24px}.hds-t em{font-style:normal;font-size:11px;opacity:.8}
.hds-empty{font-size:13px;color:#556b82;padding:8px 0}
.hds-sk{height:14px;border-radius:6px;margin:8px 0;background:linear-gradient(90deg,#eef1f4 25%,#f7f8f9 50%,#eef1f4 75%);background-size:200% 100%;animation:hdsk 1.2s infinite}
@keyframes hdsk{to{background-position:-200% 0}}`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);

  // renderCards erweitern (globale Funktion aus index.html)
  function hook() {
    if (typeof renderCards !== 'function' || renderCards.__hds) return;
    const orig = renderCards;
    window.renderCards = renderCards = function () { const r = orig.apply(this, arguments); mount(); return r; };
    renderCards.__hds = true;
  }

  function init() {
    hook(); apply();
    if (typeof renderCards === 'function') renderCards();
    refresh(false);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return {
    refresh, settings, monthTotal,
    month: k => { month = k; openM = null; mount(); },
    toggle: c => { openCat = openCat === c ? null : c; openM = null; mount(); },
    merchant: m => { openM = openM === m ? null : m; mount(); }
  };
})();
