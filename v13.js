/* Home Dashboard v1.3 – einheitliche Kacheln, Abschließen/Historie, Details mit Kündigung & Belegen,
   "+" je Kategorie, Versicherungen, Darlehen & Kredite, Demnächst fällig, lokale Benachrichtigungen.
   Hängt sich an die globalen Funktionen aus index.html (st, cat, save, renderCards, tileHtml, renderThermo). */
const V13 = (() => {
  const VER = '1.3.1';
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const iso = d => { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); };
  const pd = s => s ? new Date(s + 'T00:00:00') : null;
  const de = s => s ? s.split('-').reverse().join('.') : '–';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = v => v == null ? '– €' : fmt(v);
  const n2 = v => Math.round(v * 100) / 100;
  const deNum = v => { v = String(v).trim(); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(v)) v = v.replace(/\./g, ''); return parseFloat(v.replace(',', '.')); };
  const dz = z => z == null || z === '' ? '–' : String(z).replace('.', ',');
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

  // ---------- Farben (SAP Horizon, Quelle: SAP/theming-base-content sap_horizon) ----------
  const SP = {
    strom: { l: 'Strom', c: '#aa0808', bg: '#fdecec', i: 'bolt' },
    gas: { l: 'Gas', c: '#d27700', bg: '#fff3b8', i: 'flame' },
    wasser: { l: 'Wasser', c: '#0070f2', bg: '#d1efff', i: 'drop' },
    internet: { l: 'Internet', c: '#5b738b', bg: '#eaecee', i: 'wifi' },
    sonstige: { l: 'Sonstige', c: '#5b738b', bg: '#eaecee', i: 'receipt' }
  };
  const CATC = {
    versicherungen: { c: '#6c32a9', bg: '#ddccf0', i: 'shield' },
    darlehen: { c: '#185FA5', bg: '#e6f1fb', i: 'card' },
    gemeinde: { c: '#5b738b', bg: '#eaecee', i: 'building' },
    abos: { c: '#5b738b', bg: '#eaecee', i: 'play' },
    ausgaben: { c: '#5b738b', bg: '#eaecee', i: 'cart' }
  };
  // Markenfarben (ohne Logos): Netflix brand.netflix.com, YouTube 2024-Rot, Spotify developer.spotify.com
  const BRAND = {
    netflix: { c: '#E50914', t: '#fff' }, youtube: { c: '#FF0033', t: '#fff' }, spotify: { c: '#1ED760', t: '#000' },
    amazon: { c: '#FF9900', t: '#000' }, primevideo: { c: '#00A8E1', t: '#fff' }, anthropic: { c: '#D97757', t: '#fff' }
  };
  const brandOf = c => { const s = ((c.provider || '') + ' ' + c.title).toLowerCase();
    return c.brand || (/netflix/.test(s) ? 'netflix' : /youtube/.test(s) ? 'youtube' : /spotify/.test(s) ? 'spotify' : /prime video|channels/.test(s) ? 'primevideo' : /amazon/.test(s) ? 'amazon' : /anthropic|claude/.test(s) ? 'anthropic' : null); };

  const IC = {
    bolt: 'M13 3v7h6l-8 11v-7H5l8-11', flame: 'M12 10.9c2.3-3.3.2-7.8-1-8.9 0 3.4-2.2 5.3-3.7 6.7C5.9 10.1 5 12.3 5 14.3 5 18 8.1 21 12 21s7-3 7-6.7c0-1.7-1.2-4.4-2.3-5.6-2.1 3.4-3.3 3.4-4.7 2.2',
    drop: 'M7.5 19.4c2.6 2.1 6.4 2.1 9 0s3.3-5.7 1.6-8.5l-4.9-7.3a1.4 1.4 0 0 0-2.3 0l-4.9 7.3c-1.7 2.8-1 6.4 1.5 8.5z',
    wifi: 'M12 18h.01M9.2 15.2a4 4 0 0 1 5.6 0M6.3 12.3a8 8 0 0 1 11.4 0M3.5 9.5c4.7-4.7 12.3-4.7 17 0',
    building: 'M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16',
    shield: 'M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3',
    card: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M7 15h.01M11 15h2',
    play: 'M7 4v16l13-8z', cart: 'M4 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 17H6V3H4M6 5l14 1-1 7H6',
    receipt: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-3-2-2 2-2-2-2 2-2-2-3 2M9 7h6M9 11h6M13 15h2',
    plus: 'M12 5v14M5 12h14', upload: 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5 5 5M12 4v12',
    bell: 'M10 5a2 2 0 1 1 4 0 7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6M9 17v1a3 3 0 0 0 6 0'
  };
  const ico = (k, s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k] || IC.receipt}"/></svg>`;

  // ---------- Kategorien ----------
  function cats() {
    const add = (k, label, short, before) => {
      if (!CAT_ORDER.includes(k)) CAT_ORDER.splice(CAT_ORDER.indexOf(before), 0, k);
      CAT_LABEL[k] = label; CAT_SHORT[k] = short;
    };
    add('versicherungen', 'Versicherungen', 'Versicherungen', 'abos');
    add('darlehen', 'Darlehen und Kredite', 'Darlehen', 'abos');
    const nav = document.getElementById('cats');
    if (nav) CAT_ORDER.forEach(k => {
      if (nav.querySelector(`[data-cat="${k}"]`)) return;
      const b = document.createElement('button'); b.className = 'fiori-tab'; b.dataset.cat = k; b.textContent = CAT_SHORT[k];
      b.onclick = () => setCat(k);
      const nxt = CAT_ORDER.slice(CAT_ORDER.indexOf(k) + 1).map(x => nav.querySelector(`[data-cat="${x}"]`)).find(Boolean); nav.insertBefore(b, nxt || null);
    });
  }

  // ---------- Einmalige Migration auf v1.3 ----------
  // Startwerte je Kachel-ID kommen aus v13-seed.js (privat: echte Daten, Web: Dummy)
  const SEED = window.V13_SEED || {};
  function migrate13() {
    st.cards.forEach(c => {
      const s = SEED[c.id];
      if (s && !c.v13) {
        Object.entries(s).forEach(([k, v]) => { if (k !== 'nullIfZero' && k !== 'mergedInto' && c[k] == null) c[k] = v; });
        c.title = s.title;
        if (s.nullIfZero && !num(c.monthly)) c.monthly = null;
        if (s.monthly != null && !num(c.monthly)) c.monthly = s.monthly;
        if (s.subs) c.monthly = n2(s.subs.reduce((a, x) => a + num(x.year), 0) / 12);
        if (s.mergedInto && st.cards.some(x => x.id === s.mergedInto)) Object.assign(c, { closed: true, closedAt: iso(new Date()), closedCat: c.cat });
      }
      c.v13 = 1;
      if (c.closed) { c.closedCat = c.closedCat || c.cat; c.cat = 'archiv'; }
      if (!c.receipts) c.receipts = [];
    });
    save();
  }

  // ---------- Beträge ----------
  const RH = { monatlich: 1, quartal: 3, halbjahr: 6, jahr: 12, einmalig: 0 };
  const ended = c => c.endedAt && pd(c.endedAt) < today0();
  function mon(c) {
    if (ended(c)) return 0;
    if (c.meter) return n2(meterCost(c.meter, thermoMonth()));
    if (c.monthly == null || c.monthly === '') return null;
    return num(c.monthly);
  }
  const live = k => st.cards.filter(c => c.cat === k && !c.closed);
  const isEnergy = c => c.cat === 'vertraege' && (c.sparte === 'strom' || c.sparte === 'gas');
  // Verbrauch: Abschlag aus Vertrag, sonst Zähler-Schätzung (keine Doppelzählung)
  function verbrauchParts() {
    const r = {};
    ['strom', 'gas', 'wasser'].forEach(t => {
      const a = st.cards.filter(c => isEnergy(c) && c.sparte === t && !c.closed && !ended(c)).reduce((s, c) => s + (mon(c) || 0), 0);
      r[t] = a > 0 ? { v: a, src: 'Abschlag' } : { v: meterCost(t, thermoMonth()), src: 'Zähler' };
    });
    return r;
  }
  function catSum(k) {
    if (k === 'verbrauch') { const p = verbrauchParts(); return { v: p.strom.v + p.gas.v + p.wasser.v, miss: 0 }; }
    const l = live(k).filter(c => !(k === 'vertraege' && isEnergy(c)));
    return { v: l.reduce((s, c) => s + (mon(c) || 0), 0), miss: l.filter(c => mon(c) == null).length };
  }

  // ---------- Fälligkeiten ----------
  function addM(d, m) { const x = new Date(d); const day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + m); x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; }
  function roll() {
    let ch = false; const t = today0();
    st.cards.forEach(c => {
      const m = RH[c.rhythm]; if (!c.nextDue || !m) return;
      let d = pd(c.nextDue);
      while (d < t) { c.lastDue = iso(d); d = addM(d, m); ch = true; }
      c.nextDue = iso(d);
    });
    if (ch) save();
  }
  const dueAmt = c => c.dueAmount != null && c.dueAmount !== '' ? num(c.dueAmount) : (mon(c) || 0) * (RH[c.rhythm] || 1);
  function dues(days) {
    const t = today0(), end = new Date(t); end.setDate(end.getDate() + days);
    const out = [];
    st.cards.filter(c => !c.closed && !ended(c) && c.nextDue).forEach(c => {
      let d = pd(c.nextDue); const m = RH[c.rhythm];
      while (d && d <= end) { if (d >= t) out.push({ c, d, a: dueAmt(c) }); if (!m) break; d = addM(d, m); }
    });
    return out.sort((a, b) => a.d - b.d);
  }
  const confirmed = c => c.lastDue && (c.receipts || []).some(r => r.date && Math.abs(pd(r.date) - pd(c.lastDue)) < 6 * 864e5);

  // ---------- Kachel ----------
  function chips(c) {
    const h = [], t = today0();
    if (c.credit) h.push(['ok', 'Gutschrift ' + esc(c.credit)]);
    if (ended(c)) h.push(['mute', 'beendet ' + de(c.endedAt)]);
    else if (c.endedAt) h.push(['warn', 'endet ' + de(c.endedAt)]);
    if (c.nextDue && !ended(c)) { const dd = Math.round((pd(c.nextDue) - t) / 864e5); h.push([dd <= 7 ? 'warn' : 'mute', `fällig ${de(c.nextDue)} · ${eur(dueAmt(c))}`]); }
    if (c.meter === 'gas' && c.kpi) h.push(['mute', 'Stand ' + esc(c.kpi)]);
    else if (c.meter && c.kpi) h.push(['mute', 'Stand ' + esc(c.kpi)]);
    if (c.loan && c.loan.rest != null) h.push(['mute', 'Rest ' + eur(num(c.loan.rest))]);
    if (c.notice && !ended(c)) h.push(['mute', 'Kündigung ' + esc(c.notice)]);
    if (c.badge && !c.meter && !(c.endedAt && /beendet|endet/i.test(c.badge))) h.push(['mute', esc(c.badge)]);
    if (c.monthlySrc) h.push(['mute', esc(c.monthlySrc)]);
    return h.map(([k, s]) => `<span class="v13-chip v13-${k}">${s}</span>`).join('');
  }
  function look(c) {
    const b = brandOf(c);
    if (b && (c.cat === 'abos' || c.cat === 'ausgaben')) return { c: BRAND[b].c, t: BRAND[b].t, i: c.cat === 'abos' ? 'play' : 'cart', l: c.provider || CAT_SHORT[c.cat] };
    if (c.sparte && SP[c.sparte] && (c.cat === 'verbrauch' || c.cat === 'vertraege')) return { c: SP[c.sparte].c, t: '#fff', i: SP[c.sparte].i, l: SP[c.sparte].l };
    const k = CATC[c.cat] || SP.sonstige; return { c: k.c, t: '#fff', i: k.i, l: CAT_SHORT[c.cat] || '' };
  }
  function tile(c) {
    const L = look(c), m = mon(c);
    const loan = c.cat === 'darlehen' && c.loan && num(c.loan.start) > 0 ? Math.max(0, Math.min(100, 100 - num(c.loan.rest) / num(c.loan.start) * 100)) : null;
    return `<div class="fiori-tile v13-tile${curOpen === c.id ? ' v13-sel' : ''}" style="--acc:${L.c};--acct:${L.t}">
<div class="v13-band">${ico(L.i)}<span>${esc(L.l)}</span></div>
<div class="v13-body" onclick="V13.detail('${c.id}')">
<div class="tile-head"><div class="tile-title">${esc(c.title)}</div></div>
<div class="tile-kpi tabular">${m == null ? '– €' : fmt(m)}<small> / Monat</small></div>
${m == null ? '<div class="v13-warnline">Betrag fehlt – Summe unvollständig</div>' : ended(c) ? `<div class="v13-subline">zuletzt ${eur(c.lastMonthly != null ? num(c.lastMonthly) : null)}</div>` : ''}
${loan != null ? `<div class="v13-loan"><i style="width:${loan.toFixed(0)}%"></i></div><div class="v13-subline">${loan.toFixed(0)} % getilgt · ${esc(dz(c.loan.zins))} % · bis ${de(c.loan.ende)}</div>` : ''}
<div class="v13-chips">${chips(c)}</div>
${c.sub && !c.meter ? `<div class="tile-sub">${esc(c.sub)}</div>` : ''}
</div>
<div class="v13-foot"><button class="fiori-btn ghost" onclick="V13.detail('${c.id}')">Details</button><button class="fiori-btn ghost" onclick="V13.close('${c.id}')">Abschließen</button></div></div>`;
  }

  // v1.4: Positionen (z. B. Gemeinde-Bescheid) als eigene Kacheln direkt unter der Summenkachel
  function subTiles(c) {
    if (cat === 'home' || c.closed || !(c.subs || []).length) return '';
    return c.subs.map(s => {
      const col = s.water ? SP.wasser.c : (CATC[c.cat] || SP.sonstige).c, y = num(s.year);
      return `<div class="fiori-tile v13-tile v13-pos" style="--acc:${col};--acct:#fff" onclick="V13.detail('${c.id}')">
<div class="v13-band">${ico(s.water ? SP.wasser.i : (CATC[c.cat] || SP.sonstige).i)}<span>${s.water ? 'Wasser' : 'Position'}</span></div>
<div class="v13-body"><div class="tile-head"><div class="tile-title">${esc(s.name)}</div></div>
<div class="tile-kpi tabular">${fmt(y / 12)}<small> / Monat</small></div>
<div class="v13-subline">${fmt(y)} / Jahr${s.due ? ' · fällig ' + esc(s.due) : ''}</div>
<div class="v13-subline">Teil von ${esc(c.title)}</div></div></div>`;
    }).join('');
  }

  // ---------- Zusammenfassung je Kategorie ----------
  function summary(k) {
    const s = catSum(k);
    let parts = '';
    if (k === 'verbrauch') { const p = verbrauchParts(); parts = ['strom', 'gas', 'wasser'].map(t => `<span class="v13-pill" style="--acc:${SP[t].c}">${SP[t].l} ${fmt(p[t].v)} <em>${p[t].src}</em></span>`).join(''); }
    else if (k === 'vertraege') {
      const g = {}; live(k).forEach(c => { const t = c.sparte || 'sonstige'; g[t] = (g[t] || 0) + (mon(c) || 0); });
      parts = Object.entries(g).map(([t, v]) => `<span class="v13-pill" style="--acc:${(SP[t] || SP.sonstige).c}">${(SP[t] || SP.sonstige).l} ${fmt(v)}</span>`).join('');
    } else if (k === 'gemeinde') {
      const sub = live(k).flatMap(c => c.subs || []); const w = sub.filter(x => x.water).reduce((a, x) => a + num(x.year), 0);
      if (w) parts = `<span class="v13-pill" style="--acc:${SP.wasser.c}">Wasser ${fmt(w)} / Jahr</span>`;
    } else if (k === 'darlehen') {
      const r = live(k).reduce((a, c) => a + num(c.loan && c.loan.rest), 0); if (r) parts = `<span class="v13-pill" style="--acc:${CATC.darlehen.c}">Restschuld ${fmt(r)}</span>`;
    }
    const note = k === 'vertraege' && live(k).some(isEnergy) ? '<span class="v13-note">Strom/Gas-Abschläge zählen unter Verbrauch</span>' : '';
    return `<div class="v13-sum"><b>${fmt(s.v)}<small> / Monat</small></b>${parts}${note}${s.miss ? `<span class="v13-chip v13-warn">${s.miss}× Betrag fehlt – Summe unvollständig</span>` : ''}</div>`;
  }

  // ---------- Details ----------
  let curOpen = null;
  function mailto(c) {
    const nd = c.nextDue ? de(c.nextDue) : 'nächstmöglichen Termin';
    const sub = `Kündigung ${c.title}`;
    const body = `Sehr geehrte Damen und Herren,\n\nhiermit kündige ich meinen Vertrag „${c.title}“ fristgerecht zum nächstmöglichen Zeitpunkt${c.nextDue ? ' (frühestens ' + nd + ')' : ''}.\n\nBitte bestätigen Sie mir die Kündigung sowie das genaue Vertragsende schriftlich.\n\nMit freundlichen Grüßen`;
    return `mailto:${encodeURIComponent(c.cancelMail)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body)}`;
  }
  function detailHtml(c) {
    const L = look(c), m = mon(c);
    const kv = [['€ / Monat', m == null ? '– €' : fmt(m)], ['Rhythmus', c.rhythm || '–'], ['Nächste Fälligkeit', c.nextDue ? de(c.nextDue) + ' · ' + eur(dueAmt(c)) + (confirmed(c) ? ' ✓' : '') : '–'],
      ['Zahlweg', c.payMethod || '–'], ['Laufzeit', c.laufzeit || c.term || '–'], ['Kündigungsfrist', c.notice || '–'], ['Quelle Betrag', c.monthlySrc || '–']];
    if (c.loan) kv.push(['Restschuld', eur(num(c.loan.rest))], ['Zins', dz(c.loan.zins) + ' %'], ['Ende', de(c.loan.ende)]);
    if (c.premiumYear) kv.push(['Beitrag / Jahr', fmt(num(c.premiumYear))]);
    if (c.meterLast4) kv.push(['Zähler', '…' + esc(c.meterLast4)]);
    const subs = (c.subs || []).length ? `<h4>Aufschlüsselung</h4><div class="v13-subs">${c.subs.map(s => `<div class="v13-subt" style="--acc:${s.water ? SP.wasser.c : CATC.gemeinde.c}"><span>${esc(s.name)}</span><b>${fmt(num(s.year) / 12)}<small> / Monat</small></b><em>${fmt(num(s.year))} / Jahr${s.due ? ' · fällig ' + esc(s.due) : ''}</em></div>`).join('')}</div>
      <div class="v13-subline">Summe ${fmt(c.subs.reduce((a, s) => a + num(s.year), 0))} / Jahr · davon Wasser ${fmt(c.subs.filter(s => s.water).reduce((a, s) => a + num(s.year), 0))}</div>` : '';
    const rec = `<h4>Belege</h4>${(c.receipts || []).length ? `<table class="v13-tbl">${c.receipts.map(r => `<tr><td>${de(r.date)}</td><td>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a>` : esc(r.name)}</td><td class="tabular">${r.amount != null ? fmt(num(r.amount)) : ''}</td></tr>`).join('')}</table>` : '<div class="v13-subline">Noch keine Belege.</div>'}
      <button class="fiori-btn ghost" onclick="V13.upload('${c.id}')">${ico('upload')} Beleg ablegen</button>`;
    const can = c.noCancel || c.cat === 'gemeinde' ? '<span class="v13-chip v13-mute">nicht kündbar</span>' :
      ended(c) ? '<span class="v13-chip v13-mute">bereits beendet</span>' :
      (c.cancelUrl ? `<a class="fiori-btn" href="${esc(c.cancelUrl)}" target="_blank" rel="noopener">Online kündigen</a>` : '') +
      (c.cancelMail ? `<a class="fiori-btn ghost" href="${mailto(c)}">Per E-Mail kündigen</a>` : '') +
      (!c.cancelUrl && !c.cancelMail ? '<span class="v13-subline">Kein Kündigungsweg hinterlegt – über „Bearbeiten“ ergänzen.</span>' : '');
    return `<div class="v13-detail" style="--acc:${L.c}"><div class="v13-dh"><div><div class="v13-band" style="border-radius:6px">${ico(L.i)}<span>${esc(L.l)}</span></div><h3>${esc(c.title)}</h3></div><button class="link-btn" onclick="V13.detail(null)">✕</button></div>
<div class="attr-grid">${kv.map(([k, v]) => `<div class="attr-box"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>
${c.note ? `<div class="v13-subline">${esc(c.note)}</div>` : ''}${subs}${rec}
<h4>Kündigen</h4><div class="v13-row">${can}</div>
<div class="v13-row" style="margin-top:12px"><button class="fiori-btn ghost" onclick="V13.form('${c.cat}','${c.id}')">Bearbeiten</button><button class="fiori-btn ghost" onclick="openMod('${c.id}')">Rechnungen & Zugang</button></div></div>`;
  }

  // ---------- Historie ----------
  let histOpen = null;
  function history() {
    const l = st.cards.filter(c => c.closed && (cat === 'home' || c.closedCat === cat)).sort((a, b) => String(b.closedAt).localeCompare(a.closedAt));
    if (!l.length) return '';
    return `<div class="section-bar"><h2 class="section-heading">Historie · abgeschlossen</h2><span class="section-meta">${l.length}</span></div>
<table class="v13-tbl v13-hist"><thead><tr><th>Abgeschlossen</th><th>Kategorie</th><th>Kachel</th><th>zuletzt / Monat</th></tr></thead><tbody>${l.map(c => `<tr onclick="V13.hist('${c.id}')"><td>${de(c.closedAt)}</td><td>${esc(CAT_SHORT[c.closedCat] || c.closedCat)}</td><td>${esc(c.title)}</td><td class="tabular">${eur(c.lastMonthly != null ? num(c.lastMonthly) : null)}</td></tr>
${histOpen === c.id ? `<tr class="v13-hx"><td colspan="4">${c.note ? esc(c.note) + '<br>' : ''}${(c.receipts || []).length} Belege · Kündigung ${esc(c.notice || '–')}<br><button class="fiori-btn" onclick="event.stopPropagation();V13.restore('${c.id}')">Als Kachel zurückholen</button></td></tr>` : ''}`).join('')}</tbody></table>`;
  }

  // ---------- Demnächst fällig ----------
  let win = 7;
  function duePanel() {
    const l = dues(win), t = today0();
    const hot = d => Math.round((d - t) / 864e5) <= 2;
    const lab = d => { const n = Math.round((d - t) / 864e5); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n === 2 ? 'übermorgen' : d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }); };
    return `<section class="fiori-panel v13-due"><div class="v13-dh"><div class="hds-title">${ico('bell')} Demnächst fällig</div>
<div class="hds-seg" style="margin:0">${[7, 30].map(d => `<button class="${win === d ? 'on' : ''}" onclick="V13.win(${d})">${d} Tage</button>`).join('')}</div></div>
<div class="hds-kpis"><div><small>Summe nächste ${win} Tage</small><b>${fmt(l.reduce((a, x) => a + x.a, 0))}</b></div><div><small>Zahlungen</small><b>${l.length}</b></div></div>
${l.map(x => `<div class="v13-dr${hot(x.d) ? ' v13-hot' : ''}" onclick="V13.detail('${x.c.id}')"><span>${lab(x.d)}</span><span>${esc(x.c.title)}<em>${esc(x.c.payMethod || '')}</em></span><b class="tabular">${fmt(x.a)}</b></div>`).join('') || '<div class="hds-empty">Keine Fälligkeiten in diesem Zeitraum. Fälligkeit & Rhythmus je Kachel unter „Bearbeiten“ eintragen.</div>'}
<div class="v13-row" style="margin-top:8px"><button class="fiori-btn ghost" onclick="V13.upload()">${ico('upload')} Beleg ablegen</button></div></section>`;
  }

  // ---------- Formular "+" / Bearbeiten ----------
  const SPEC = {
    verbrauch: [['sparte', 'Sparte', 'sel:strom,gas,wasser'], ['meterLast4', 'Zähler (letzte 4)', 'last4'], ['abschlag', 'Abschlag €', 'eur'], ['arbeitspreis', 'Arbeitspreis ct/kWh', 'num']],
    vertraege: [['sparte', 'Sparte', 'sel:strom,gas,wasser,internet,sonstige'], ['laufzeit', 'Laufzeit', 'txt'], ['notice', 'Kündigungsfrist', 'txt']],
    abos: [['provider', 'Anbieter', 'txt'], ['payMethod', 'Zahlweg', 'txt']],
    gemeinde: [['abgabenart', 'Abgabenart', 'txt'], ['yearAmount', 'Betrag / Jahr €', 'eur']],
    ausgaben: [['merchant', 'Händler', 'txt'], ['kategorie', 'Kategorie', 'txt']],
    versicherungen: [['vtype', 'Versicherungsart', 'txt'], ['premiumYear', 'Beitrag / Jahr €', 'eur'], ['notice', 'Kündigungsfrist', 'txt']],
    darlehen: [['ltype', 'Art', 'sel:Darlehen,Kredit,Ratenkauf'], ['loan.start', 'Ursprungsbetrag €', 'eur'], ['loan.rest', 'Restschuld €', 'eur'], ['loan.zins', 'Zins %', 'num'], ['loan.ende', 'Ende', 'date']]
  };
  const BASE = [['title', 'Titel (Sparte · Anbieter (Zusatz))', 'req'], ['monthly', '€ / Monat', 'eur'], ['rhythm', 'Rhythmus', 'sel:monatlich,quartal,halbjahr,jahr,einmalig'], ['nextDue', 'Nächste Fälligkeit', 'date'], ['dueAmount', 'Betrag je Fälligkeit € (leer = automatisch)', 'eur'], ['payMethod', 'Zahlweg (z. B. Lastschrift, Karte …1234)', 'txt'], ['cancelUrl', 'Kündigungslink (https://…)', 'url'], ['cancelMail', 'Kündigungs-E-Mail', 'mail'], ['note', 'Notiz', 'txt']];
  const gv = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
  const sv = (o, p, v) => { const k = p.split('.'); let x = o; k.slice(0, -1).forEach(s => { x = x[s] = x[s] || {}; }); x[k.at(-1)] = v; };
  function form(k, id) {
    if (k === 'home') k = 'vertraege';
    const c = id ? st.cards.find(x => x.id === id) : null;
    const fields = BASE.concat(SPEC[k] || []).filter((f, i, a) => a.findIndex(g => g[0] === f[0]) === i);
    const inp = ([key, lab, t]) => {
      const v = c ? gv(c, key) : '';
      if (t.startsWith('sel:')) return `<div><label>${lab}</label><select data-k="${key}"><option value="">–</option>${t.slice(4).split(',').map(o => `<option${String(v) === o ? ' selected' : ''}>${o}</option>`).join('')}</select></div>`;
      const ty = t === 'date' ? 'date' : t === 'eur' || t === 'num' ? 'text" inputmode="decimal' : t === 'mail' ? 'email' : t === 'url' ? 'url' : 'text';
      const val = v == null ? '' : (t === 'eur' && v !== '' ? String(v).replace('.', ',') : v);
      return `<div${key === 'title' || key === 'note' ? ' class="v13-wide"' : ''}><label>${lab}</label><input data-k="${key}" data-t="${t}" type="${ty}" value="${esc(val)}" ${t === 'last4' ? 'maxlength="4" inputmode="numeric"' : ''}/></div>`;
    };
    const kSel = !c ? `<div><label>Kategorie</label><select id="v13Cat">${CAT_ORDER.map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${CAT_SHORT[x]}</option>`).join('')}</select></div>` : '';
    modal(`<div class="dialog-head"><h3>${c ? 'Kachel bearbeiten' : 'Neue Kachel · ' + CAT_SHORT[k]}</h3><button class="link-btn" onclick="V13.modal()">✕</button></div>
<div class="form-grid v13-form">${kSel}${fields.map(inp).join('')}</div><div id="v13Err" class="v13-warnline"></div>
<div class="v13-row" style="justify-content:flex-end;margin-top:12px"><button class="fiori-btn ghost" onclick="V13.modal()">Abbrechen</button><button class="fiori-btn" onclick="V13.saveForm('${k}','${id || ''}')">Speichern</button></div>`);
    const cs = document.getElementById('v13Cat'); if (cs) cs.onchange = () => form(cs.value);
  }
  function saveForm(k, id) {
    const box = document.querySelector('#v13Modal .v13-form'), errs = [], vals = {};
    box.querySelectorAll('[data-k]').forEach(el => {
      const key = el.dataset.k, t = el.dataset.t || 'sel', v = el.value.trim(); el.classList.remove('v13-bad');
      const bad = m => { errs.push(m); el.classList.add('v13-bad'); };
      if (t === 'req' && v.length < 2) bad('Titel fehlt');
      if (v && (t === 'eur' || t === 'num') && !/^(\d{1,3}(\.\d{3})+(,\d+)?|\d+([.,]\d+)?)$/.test(v)) bad(el.previousElementSibling.textContent + ': keine gültige Zahl');
      if (v && t === 'url' && !/^https:\/\/[^\s]+\.[^\s]+/.test(v)) bad('Link muss mit https:// beginnen');
      if (v && t === 'mail' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) bad('E-Mail ungültig');
      if (v && t === 'last4' && !/^\d{4}$/.test(v)) bad('Zähler: genau 4 Ziffern');
      if (v && t === 'date' && isNaN(pd(v))) bad('Datum ungültig');
      vals[key] = v === '' ? null : (t === 'eur' || t === 'num') ? deNum(v) : v;
    });
    const k2 = (document.getElementById('v13Cat') || {}).value || k;
    if (k2 === 'gemeinde' && vals.monthly == null && vals.yearAmount != null) vals.monthly = n2(vals.yearAmount / 12);
    if (k2 === 'versicherungen' && vals.monthly == null && vals.premiumYear != null) vals.monthly = n2(vals.premiumYear / 12);
    if (k2 === 'verbrauch' && vals.monthly == null && vals.abschlag != null) vals.monthly = vals.abschlag;
    if (errs.length) { document.getElementById('v13Err').textContent = errs.join(' · '); return; }
    let c = id && st.cards.find(x => x.id === id);
    const prevMonthly = c ? c.monthly : undefined;
    if (!c) { c = { id: 'u' + Date.now().toString(36), cat: k2, pillClass: 'pill-info', badge: '', kpi: '', sub: '', cost: '', base: '', price: '', term: '', cancel: '', url: '', user: '', pass: '', inv: [], history: [], receipts: [], v13: 1 }; st.cards.push(c); }
    Object.entries(vals).forEach(([key, v]) => sv(c, key, v));
    if (vals.monthly !== prevMonthly) { c.monthlySrc = vals.monthly == null ? null : 'manuell ' + new Date().toLocaleDateString('de-DE'); c.manualAt = Date.now(); }
    (c.history = c.history || []).push({ ts: nowStamp(), msg: id ? 'v1.3 Bearbeitung' : 'Kachel angelegt' });
    roll(); save(); modal(); curOpen = c.id; if (cat !== 'home' && cat !== c.cat) setCat(c.cat); else renderCards(); notif();
  }

  // ---------- Modal / Toast ----------
  function modal(h) {
    let m = document.getElementById('v13Modal');
    if (!h) { if (m) m.classList.remove('open'); return; }
    if (!m) { m = document.createElement('div'); m.id = 'v13Modal'; m.className = 'dialog-backdrop'; m.onclick = e => { if (e.target === m) modal(); }; document.body.appendChild(m); }
    m.innerHTML = `<div class="dialog-sheet">${h}</div>`; m.classList.add('open');
  }
  function toast(h, ms = 9000) {
    let t = document.getElementById('v13Toast');
    if (!t) { t = document.createElement('div'); t.id = 'v13Toast'; document.body.appendChild(t); }
    t.innerHTML = h; t.classList.add('on'); clearTimeout(t._t); if (ms) t._t = setTimeout(() => t.classList.remove('on'), ms);
  }

  // ---------- Abschließen ----------
  function closeCard(id) {
    const c = st.cards.find(x => x.id === id); if (!c) return;
    Object.assign(c, { closed: true, closedAt: iso(new Date()), closedCat: c.cat, lastMonthly: c.lastMonthly ?? mon(c), cat: 'archiv' });
    (c.history = c.history || []).push({ ts: nowStamp(), msg: 'Abgeschlossen' });
    if (curOpen === id) curOpen = null; save(); renderCards(); notif();
    toast(`„${esc(c.title)}“ in die Historie verschoben <button class="link-btn" onclick="V13.restore('${id}')">Rückgängig</button>`);
  }
  function restore(id) {
    const c = st.cards.find(x => x.id === id); if (!c) return;
    c.cat = c.closedCat || 'vertraege'; c.closed = false; delete c.closedAt; histOpen = null;
    (c.history = c.history || []).push({ ts: nowStamp(), msg: 'Als Kachel zurückgeholt' });
    save(); renderCards(); notif(); toast('Kachel zurückgeholt', 3000);
  }

  // ---------- Beleg-Upload (Apps Script → Drive → Claude) ----------
  const UP_TIMEOUT = 90000;
  let undo = null;
  function upload(hint) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,application/pdf';
    i.onchange = () => i.files[0] && send(i.files[0], hint); i.click();
  }
  const toB64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  async function shrink(f) {
    if (!f.type.startsWith('image/')) return f;
    const bmp = await createImageBitmap(f); const s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
    cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
  }
  async function send(f, hint) {
    const cfg = get('hd_sync_cfg_v1');
    if (!cfg || !cfg.url || !cfg.key) { toast('Beleg-Ablage braucht den Gmail-Sync (⚙ in „Tägliche Ausgaben“).'); return; }
    if (f.type === 'application/pdf' && f.size > 15e6) { toast('PDF größer als 15 MB – bitte verkleinern.'); return; }
    if (f.type && !/^image\/|application\/pdf/.test(f.type)) { toast('Nur Foto oder PDF.'); return; }
    toast('<div class="hds-sk" style="width:220px"></div> Beleg wird abgelegt und ausgelesen …', 0);
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), UP_TIMEOUT);
    try {
      const b = await shrink(f);
      const tiles = st.cards.filter(c => !c.closed).map(c => ({ id: c.id, title: c.title, cat: c.cat, provider: c.provider || '', sparte: c.sparte || '' }));
      const r = await fetch(cfg.url, { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ key: cfg.key, action: 'beleg', name: f.name || 'Beleg.jpg', mime: b.type || f.type, data: await toB64(b), tiles, hint: hint || '' }) });
      const j = await r.json(); if (j.error) throw new Error(j.error);
      const x = j.x || {};
      if (x.tileId && st.cards.some(c => c.id === x.tileId) && (x.confidence ?? 0) >= 0.7) assign(x.tileId, j);
      else choose(j);
    } catch (e) { toast('Fehler beim Ablegen: ' + esc(e.name === 'AbortError' ? 'Zeitüberschreitung' : e.message)); }
    finally { clearTimeout(to); }
  }
  function choose(j) {
    const x = j.x || {};
    modal(`<div class="dialog-head"><h3>Welche Kachel?</h3><button class="link-btn" onclick="V13.modal()">✕</button></div>
<div class="v13-subline">${esc(x.provider || 'Unbekannter Absender')} · ${x.amount != null ? fmt(num(x.amount)) : ''} ${esc(x.period || '')}${x.reason ? '<br>' + esc(x.reason) : ''}</div>
<div class="v13-pick">${st.cards.filter(c => !c.closed).map(c => `<button class="fiori-btn ghost" onclick="V13.assign('${c.id}')">${esc(c.title)}</button>`).join('')}
<button class="fiori-btn" onclick="V13.assign('__new')">+ Neue Kachel daraus</button></div>`);
    pending = j;
  }
  let pending = null;
  function assign(id, j) {
    j = j || pending; pending = null; modal(); if (!j) return;
    const x = j.x || {};
    let c;
    if (id === '__new') { c = { id: 'u' + Date.now().toString(36), cat: x.cat && CAT_ORDER.includes(x.cat) ? x.cat : 'vertraege', title: x.title || x.provider || 'Neue Kachel', provider: x.provider || '', pillClass: 'pill-info', inv: [], history: [], receipts: [], v13: 1 }; st.cards.push(c); undo = { add: c.id }; }
    else { c = st.cards.find(y => y.id === id); undo = { id, snap: JSON.stringify(c) }; }
    c.receipts = c.receipts || [];
    c.receipts.unshift({ name: j.file?.name || 'Beleg', url: j.file?.url || '', date: x.date || iso(new Date()), amount: x.amount ?? null });
    const newer = !c.manualAt || (x.date && pd(x.date).getTime() > c.manualAt);
    if (x.monthly != null && newer) { c.monthly = num(x.monthly); c.monthlySrc = 'Beleg ' + de(x.date); }
    if (x.items && x.items.length && (c.cat === 'gemeinde' || c.subs)) c.subs = x.items.map(it => ({ name: it.name, year: num(it.year), water: /wasser|niers|verband/i.test(it.name), due: it.due || '' }));
    if (x.subsMonthly && c.subs) c.monthly = n2(c.subs.reduce((a, s) => a + num(s.year), 0) / 12);
    const fut = (x.dueDates || []).filter(d => pd(d) >= today0()).sort()[0]; if (fut) c.nextDue = fut;
    if (x.rhythm && RH[x.rhythm] != null) c.rhythm = x.rhythm;
    if (x.notice) c.notice = x.notice;
    if (x.endDate) c.endedAt = x.endDate;
    (c.history = c.history || []).push({ ts: nowStamp(), msg: 'Beleg zugeordnet: ' + (j.file?.name || '') });
    roll(); save(); curOpen = c.id; renderCards(); notif();
    toast(`Beleg → „${esc(c.title)}“${x.monthly != null ? ' · ' + fmt(num(x.monthly)) + '/Monat' : ''} <button class="link-btn" onclick="V13.reassign()">Andere Kachel</button> <button class="link-btn" onclick="V13.undo()">Rückgängig</button>`, 15000);
    lastJ = j;
  }
  let lastJ = null;
  function doUndo() {
    if (!undo) return;
    if (undo.add) st.cards = st.cards.filter(c => c.id !== undo.add);
    else { const i = st.cards.findIndex(c => c.id === undo.id); if (i >= 0) st.cards[i] = JSON.parse(undo.snap); }
    undo = null; save(); renderCards(); notif(); toast('Zuordnung rückgängig gemacht (Datei bleibt im Drive-Ordner).', 4000);
  }
  function reassign() { const j = lastJ; doUndo(); if (j) choose(j); }

  // ---------- Gmail-Sync: Abschläge automatisch übernehmen ----------
  function applyGmail() {
    const d = get('hd_sync_data_v1'); if (!d || !Array.isArray(d.monthly)) return;
    let ch = false;
    d.monthly.forEach(m => {
      const c = st.cards.find(x => !x.closed && x.provider && m.provider && (x.provider.toLowerCase().includes(m.provider.toLowerCase()) || m.provider.toLowerCase().includes(x.provider.toLowerCase())) && (!m.sparte || !x.sparte || x.sparte === m.sparte));
      if (!c || m.amount == null) return;
      const t = m.date ? pd(m.date).getTime() : 0;
      if (c.manualAt && t <= c.manualAt) return;
      if (c.monthly !== m.amount) { c.monthly = m.amount; c.monthlySrc = 'Gmail ' + de(m.date); ch = true; }
      if (m.nextDue && !c.nextDue) { c.nextDue = m.nextDue; ch = true; }
      if (m.rhythm && !c.rhythm) { c.rhythm = m.rhythm; ch = true; }
    });
    if (ch) { roll(); save(); }
  }

  // ---------- Benachrichtigungen (Capacitor Local Notifications) ----------
  async function notif() {
    const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (!LN) return;
    try {
      let p = await LN.checkPermissions(); if (p.display !== 'granted') p = await LN.requestPermissions(); if (p.display !== 'granted') return;
      const pend = await LN.getPending(); const mine = (pend.notifications || []).filter(n => n.id >= 13000 && n.id < 14000);
      if (mine.length) await LN.cancel({ notifications: mine.map(n => ({ id: n.id })) });
      const l = dues(60), w = dues(7);
      const list = [{ id: 13000, title: 'Diese Woche fällig', body: w.length ? `${w.length} Zahlungen · ${fmt(w.reduce((a, x) => a + x.a, 0))}` : 'Keine Zahlungen in den nächsten 7 Tagen', schedule: { on: { weekday: 2, hour: 8, minute: 0 } } }];
      l.filter(x => x.a >= 50).slice(0, 60).forEach((x, i) => {
        const at = new Date(x.d); at.setDate(at.getDate() - 1); at.setHours(8, 0, 0, 0);
        if (at > new Date()) list.push({ id: 13001 + i, title: 'Morgen fällig: ' + fmt(x.a), body: x.c.title + (x.c.payMethod ? ' · ' + x.c.payMethod : ''), schedule: { at, allowWhileIdle: true } });
      });
      await LN.schedule({ notifications: list });
    } catch (e) { console.warn('[V13] Benachrichtigungen', e); }
  }

  // ---------- Rendering ----------
  function thermo() {
    const el = document.getElementById('costThermo'); if (!el) return;
    el.style.display = cat === 'home' ? '' : 'none'; if (cat !== 'home') return;
    const mN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    const parts = {}; CAT_ORDER.forEach(k => { parts[k] = catSum(k); });
    const tot = CAT_ORDER.reduce((a, k) => a + parts[k].v, 0), miss = CAT_ORDER.reduce((a, k) => a + parts[k].miss, 0);
    const budget = Number(st.budget || 1200), pct = Math.min(1, tot / budget);
    const col = pct < 0.7 ? '#256f3a' : pct < 0.9 ? '#e76500' : '#aa0808';
    const pill = pct < 0.7 ? ['pill-ok', 'Im Rahmen'] : pct < 0.9 ? ['pill-warn', 'Knapp'] : ['pill-err', 'Über Budget'];
    const H = 150, f = Math.round(H * pct);
    const ticks = [0, .25, .5, .75, 1].map(t => { const y = 14 + H - H * t; return `<line x1="49" x2="55" y1="${y}" y2="${y}" stroke="#B8C4D0"/><text x="58" y="${y + 3}" font-size="8" fill="#5A6B7C">${Math.round(budget * t)}</text>`; }).join('');
    el.innerHTML = `<svg viewBox="0 0 80 200" width="80" height="200" aria-hidden="true"><rect x="23" y="8" width="24" height="${H + 12}" rx="12" fill="#F8F9FA" stroke="#D9E0E6"/><rect x="29" y="${14 + H - f}" width="12" height="${f + 20}" rx="6" fill="${col}"/><circle cx="35" cy="178" r="18" fill="${col}" stroke="#D9E0E6"/>${ticks}</svg>
<div style="min-width:0"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
<div><label>Laufende Kosten ${mN[new Date().getMonth()]}</label><div class="tile-kpi tabular" style="margin:2px 0">${fmt(tot)}</div><div class="section-meta tabular">${Math.round(tot / budget * 100)} % von Budget ${fmt(budget)}${miss ? ` · <span class="v13-chip v13-warn">${miss}× Betrag fehlt</span>` : ''}</div></div>
<div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px"><span class="status-pill ${pill[0]}">${pill[1]}</span><div style="display:flex;align-items:center;gap:6px"><label style="margin:0">Budget €</label><input id="budgetIn" type="number" step="10" value="${budget}" onchange="setBudget(this.value)" style="width:100px" /></div></div></div>
<div style="margin-top:10px">${CAT_ORDER.map(k => `<div class="thermo-row" onclick="setCat('${k}')"><strong>${CAT_SHORT[k]}</strong><div style="min-width:0"><div class="thermo-bar"><div style="width:${tot ? Math.round(parts[k].v / tot * 100) : 0}%"></div></div></div><strong class="tabular" style="text-align:right">${fmt(parts[k].v)}</strong></div>`).join('')}</div></div>`;
  }

  function decorate() {
    const v = document.getElementById('catView'); if (!v) return;
    const list = cat === 'home' ? CAT_ORDER : [cat];
    v.querySelectorAll(':scope > .section-bar').forEach((bar, i) => {
      const k = list[i]; if (!k || bar.dataset.v13) return; bar.dataset.v13 = k;
      const b = document.createElement('button'); b.className = 'v13-plus'; b.title = 'Neue Kachel in ' + CAT_SHORT[k]; b.innerHTML = ico('plus', 16);
      b.onclick = () => form(k); bar.appendChild(b);
      const grid = bar.nextElementSibling;
      bar.insertAdjacentHTML('afterend', summary(k));
      if (grid && !grid.children.length) grid.innerHTML = `<div class="v13-empty" onclick="V13.form('${k}')">${ico('plus', 18)} Noch keine Kacheln – mit + anlegen</div>`;
      const c = curOpen && st.cards.find(x => x.id === curOpen && x.cat === k);
      if (c && grid) grid.insertAdjacentHTML('afterend', detailHtml(c));
    });
    if (cat === 'home' && !document.getElementById('v13Due')) { const d = document.createElement('div'); d.id = 'v13Due'; d.innerHTML = duePanel(); v.prepend(d); }
    v.insertAdjacentHTML('beforeend', history());
  }

  // ---------- Einhängen ----------
  function hook() {
    window.tileHtml = tileHtml = function (c) { return tile(c) + subTiles(c); };
    window.renderThermo = renderThermo = thermo;
    const orig = renderCards;
    window.renderCards = renderCards = function () { roll(); const r = orig.apply(this, arguments); decorate(); return r; };
    renderCards.__hds = true;
    const o2 = setCat;
    window.setCat = setCat = function (k) { if (k !== cat) curOpen = null; return o2(k); };
  }
  const css = `.v13-tile{display:flex;flex-direction:column;padding:0;overflow:hidden;border-top:3px solid var(--acc)}
.tile-grid{align-items:stretch}.v13-band{display:flex;align-items:center;gap:6px;background:var(--acc);color:var(--acct,#fff);font-size:11px;font-weight:600;letter-spacing:.02em;padding:4px 12px;text-transform:uppercase}
.v13-body{padding:12px 16px 8px;flex:1}.v13-tile .tile-kpi small,.v13-sum small,.v13-subt small{font-size:12px;font-weight:400;color:var(--horizon-muted)}
.v13-chips{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.v13-chip{font-size:11px;padding:2px 8px;border-radius:10px;white-space:nowrap}
.v13-ok{background:var(--horizon-ok-bg);color:var(--horizon-ok-fg)}.v13-warn{background:var(--horizon-warn-bg);color:var(--horizon-warn-fg)}.v13-mute{background:#eaecee;color:#475e75}
.v13-warnline{font-size:12px;color:var(--horizon-warn-fg);margin:2px 0}.v13-subline{font-size:12px;color:var(--horizon-muted);margin:4px 0}
.v13-foot{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px 16px;border-top:1px solid var(--horizon-border);margin-top:auto}
.v13-foot .fiori-btn{width:100%;height:36px;padding:0 8px}.fiori-btn.ghost{background:#fff;color:var(--horizon-brand)}
.v13-pos{cursor:pointer}.v13-pos .tile-kpi{font-size:22px}
.v13-sel{box-shadow:0 0 0 2px var(--acc)}.v13-loan{height:6px;background:#eef1f4;border-radius:3px;margin:6px 0 2px}.v13-loan i{display:block;height:6px;border-radius:3px;background:var(--acc)}
.v13-plus{margin-left:auto;width:32px;height:32px;border-radius:8px;border:1px solid var(--horizon-border);background:#fff;color:var(--horizon-brand);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.section-bar{gap:8px}.v13-sum{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:-4px 0 10px;font-size:13px}.v13-sum b{font-size:16px;margin-right:6px}
.v13-pill{border-left:3px solid var(--acc);background:#fff;border-radius:6px;padding:2px 8px;font-size:12px}.v13-pill em{font-style:normal;color:var(--horizon-muted);font-size:11px}
.v13-note{font-size:11px;color:var(--horizon-muted)}.v13-empty{border:1px dashed var(--horizon-border);border-radius:12px;padding:20px;color:var(--horizon-muted);cursor:pointer;display:flex;gap:8px;align-items:center}
.v13-detail{background:#fff;border:1px solid var(--horizon-border);border-top:3px solid var(--acc);border-radius:12px;padding:14px 16px;margin:12px 0}
.v13-detail .v13-band{display:inline-flex}.v13-detail h3{margin:6px 0 10px;font-size:17px}.v13-detail h4{margin:14px 0 6px;font-size:13px;color:var(--horizon-muted);text-transform:uppercase;letter-spacing:.03em}
.v13-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.v13-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.v13-row a.fiori-btn{text-decoration:none;display:inline-flex;align-items:center}
.v13-subs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}.v13-subt{border:1px solid var(--horizon-border);border-left:4px solid var(--acc);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:2px;font-size:13px}
.v13-subt b{font-size:15px}.v13-subt em{font-style:normal;font-size:11px;color:var(--horizon-muted)}
.v13-tbl{width:100%;border-collapse:collapse;font-size:13px}.v13-tbl td,.v13-tbl th{padding:7px 8px;border-bottom:1px solid var(--horizon-border);text-align:left}
.v13-hist tbody tr{cursor:pointer}.v13-hist tbody tr:hover{background:var(--horizon-subtle)}.v13-hx td{background:var(--horizon-subtle)}
.v13-due{margin-bottom:12px}.v13-dr{display:grid;grid-template-columns:90px 1fr auto;gap:8px;padding:7px 6px;border-top:1px solid #eee;font-size:13px;cursor:pointer;border-radius:6px}
.v13-dr em{display:block;font-style:normal;font-size:11px;color:var(--horizon-muted)}.v13-hot{background:#fff3b8}
.v13-form{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}.v13-form .v13-wide{grid-column:1/-1}.v13-form input,.v13-form select{width:100%}.v13-bad{border-color:#aa0808!important;background:#fdecec}
.v13-pick{display:flex;flex-direction:column;gap:6px;max-height:55vh;overflow:auto;margin-top:8px}.v13-pick .fiori-btn{text-align:left}
#v13Toast{position:fixed;left:50%;bottom:16px;transform:translate(-50%,150%);background:#1d2d3e;color:#fff;padding:10px 14px;border-radius:10px;font-size:13px;z-index:9999;transition:transform .2s;max-width:92vw;display:flex;gap:10px;align-items:center}
#v13Toast.on{transform:translate(-50%,0)}#v13Toast .link-btn{color:#9fd0ff}`;
  function init() {
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    cats(); migrate13(); applyGmail(); roll(); hook();
    const ver = [...document.querySelectorAll('.shell-ver')]; ver.forEach(e => { e.textContent = e.textContent.replace(/v1\.\d+(\.\d+)?/, 'v' + VER); });
    renderCards(); notif();
    window.addEventListener('storage', e => { if (e.key === 'hd_sync_data_v1') { applyGmail(); renderCards(); } });
    setInterval(() => { const d = get('hd_sync_data_v1'); if (d && d.generated !== init._g) { init._g = d.generated; applyGmail(); if (!document.querySelector('.dialog-backdrop.open')) renderCards(); } }, 30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  return {
    detail: id => { curOpen = curOpen === id ? null : id; renderCards(); if (curOpen) setTimeout(() => document.querySelector('.v13-detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 30); },
    close: closeCard, restore, hist: id => { histOpen = histOpen === id ? null : id; renderCards(); },
    form, saveForm, modal, win: d => { win = d; renderCards(); }, upload, assign, undo: doUndo, reassign, remigrate: migrate13, version: VER
  };
})();
