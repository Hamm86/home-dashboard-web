/* Home Dashboard v1.3 – Startwerte je Kachel (Web-Demo, Dummy-Daten). */
window.V13_SEED = (() => {
  const gem = [['Grundsteuer', 240.00], ['Abfallentsorgung', 280.00], ['Schmutzwasser', 480.00, 1], ['Regenwasser', 120.00, 1]]
    .map(([name, year, w]) => ({ name, year, water: !!w }));
  return {
    'gas': { title: 'Gas · Zähler (Sensor)', sparte: 'gas', meter: 'gas' },
    'strom-zaehler': { title: 'Strom · Zähler', sparte: 'strom', meter: 'strom' },
    'wasser-zaehler': { title: 'Wasser · Zähler', sparte: 'wasser', meter: 'wasser' },
    'nw': { title: 'Strom · Musterstrom (Ökostrom)', sparte: 'strom', provider: 'Musterstrom', notice: '1 Monat', rhythm: 'monatlich', nextDue: '2026-12-01', monthly: 78, payMethod: 'Lastschrift' },
    'eins': { title: 'Gas · Mustergas (Erdgas)', sparte: 'gas', provider: 'Mustergas', notice: '1 Monat', rhythm: 'monatlich', nextDue: '2026-12-05', monthly: 95, payMethod: 'Lastschrift' },
    'gruen': { title: 'Strom · Altanbieter (beendet)', sparte: 'strom', provider: 'Altanbieter', endedAt: '2026-10-31', lastMonthly: 64 },
    'dgf': { title: 'Internet · Musternetz (Glasfaser)', sparte: 'internet', provider: 'Musternetz', notice: '1 Monat', rhythm: 'monatlich' },
    'yt': { title: 'Abo · YouTube Premium', provider: 'YouTube', brand: 'youtube', cancelUrl: 'https://www.youtube.com/paid_memberships', rhythm: 'monatlich' },
    'nf': { title: 'Abo · Netflix', provider: 'Netflix', brand: 'netflix', cancelUrl: 'https://www.netflix.com/cancelplan', rhythm: 'monatlich' },
    'amazon': { title: 'Ausgaben · Amazon.de (Bestellungen)', provider: 'Amazon', brand: 'amazon', noCancel: 1 },
    'alltag': { title: 'Ausgaben · Täglich (Gmail-Sync)', noCancel: 1 },
    'gemeinde-abgaben': { title: 'Gemeinde · Musterstadt (Grundbesitzabgaben)', provider: 'Gemeinde Musterstadt', noCancel: 1, rhythm: 'quartal', subs: gem, note: 'Demo-Werte' }
  };
})();
