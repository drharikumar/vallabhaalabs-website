/* Vallabhaa Labs prayer-time engine (needs Astronomy Engine as Astronomy). Sun positions from Astronomy Engine; method angles,
   method minute adjustments and high-latitude rules as in the open-source Adhan libraries (MIT), so results can be checked
   against them. Times are rounded to the nearest minute. */
(function (root) {
  const A = root.Astronomy, MIN = 6e4;
  const METHODS = {
    mwl: { name: 'Muslim World League', fajr: 18, isha: 17, adj: { dhuhr: 1 } },
    isna: { name: 'ISNA (North America)', fajr: 15, isha: 15, adj: { dhuhr: 1 } },
    egypt: { name: 'Egyptian General Authority of Survey', fajr: 19.5, isha: 17.5, adj: { dhuhr: 1 } },
    makkah: { name: 'Umm al-Qura, Makkah', fajr: 18.5, ishaMin: 90, adj: {} },
    karachi: { name: 'University of Islamic Sciences, Karachi', fajr: 18, isha: 18, adj: { dhuhr: 1 } },
    dubai: { name: 'Dubai (UAE)', fajr: 18.2, isha: 18.2, adj: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    kuwait: { name: 'Kuwait', fajr: 18, isha: 17.5, adj: {} },
    qatar: { name: 'Qatar', fajr: 18, ishaMin: 90, adj: {} },
    singapore: { name: 'Singapore, Malaysia, Indonesia', fajr: 20, isha: 18, adj: { dhuhr: 1 } },
    uoif: { name: 'UOIF (France)', fajr: 12, isha: 12, adj: {} },
  };
  const COUNTRY = { US: 'isna', CA: 'isna', EG: 'egypt', SD: 'egypt', LY: 'egypt', SY: 'egypt', LB: 'egypt', IQ: 'egypt', SA: 'makkah', YE: 'makkah', AE: 'dubai', KW: 'kuwait', QA: 'qatar', BH: 'qatar', OM: 'qatar',
    PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi', LK: 'karachi', NP: 'karachi', SG: 'singapore', MY: 'singapore', ID: 'singapore', BN: 'singapore', FR: 'uoif' };
  const HANAFI_DEFAULT = new Set(['PK', 'IN', 'BD', 'AF']);
  function sunEq(t, obs) { return A.Equator('Sun', t, obs, true, true); }
  // dayStartUtc: Date of local midnight (UTC instant). Returns times as Date objects (or null) for that local day.
  function times(dayStartUtc, lat, lon, methodKey, opts) {
    opts = opts || {}; const M = METHODS[methodKey] || METHODS.mwl, adj = M.adj, shadow = opts.hanafi ? 2 : 1, rule = opts.highLat || 'middle';
    const obs = new A.Observer(lat, lon, 0), t0 = new Date(dayStartUtc);
    const noonT = A.SearchHourAngle('Sun', obs, 0, t0, +1); const noon = noonT.time.date;
    const rise = A.SearchRiseSet('Sun', obs, +1, t0, 1), set = A.SearchRiseSet('Sun', obs, -1, noon, 1);
    if (!rise || !set) return { polar: true, dhuhr: round(new Date(noon.getTime() + (adj.dhuhr || 0) * MIN)) };
    const rise2 = A.SearchRiseSet('Sun', obs, +1, new Date(t0.getTime() + 864e5), 1);
    const night = rise2.date - set.date;
    const portion = a => rule === 'seventh' ? 1 / 7 : rule === 'angle' ? a / 60 : 0.5;
    let fajr = A.SearchAltitude('Sun', obs, +1, t0, 1, -M.fajr); fajr = fajr && fajr.date < rise.date ? fajr.date : null;
    const safeF = new Date(rise.date - portion(M.fajr) * night); if (!fajr || fajr < safeF) fajr = safeF;
    let isha;
    if (M.ishaMin) isha = new Date(set.date.getTime() + (M.ishaMin + (opts.ramadan && methodKey === 'makkah' ? 30 : 0)) * MIN);
    else { const r = A.SearchAltitude('Sun', obs, -1, noon, 1, -M.isha); isha = r && r.date > set.date ? r.date : null;
      const safeI = new Date(set.date.getTime() + portion(M.isha) * night); if (!isha || isha > safeI) isha = safeI; }
    const dec = sunEq(noon, obs).dec, alt = Math.atan(1 / (shadow + Math.tan(Math.abs(lat - dec) * Math.PI / 180))) * 180 / Math.PI;
    const asrR = A.SearchAltitude('Sun', obs, -1, noon, 1, alt);
    const out = (d, k) => d ? round(new Date(d.getTime() + (adj[k] || 0) * MIN)) : null;
    return { fajr: out(fajr, 'fajr'), sunrise: out(rise.date, 'sunrise'), dhuhr: out(noon, 'dhuhr'), asr: out(asrR && asrR.date, 'asr'), maghrib: out(set.date, 'maghrib'), isha: out(isha, 'isha'),
      fajrRule: fajr === safeF, ishaRule: !M.ishaMin && +isha === +new Date(set.date.getTime() + portion(M.isha) * night) };
  }
  const round = d => new Date(Math.round(d.getTime() / MIN) * MIN);
  function defaults(country) { return { method: COUNTRY[country] || 'mwl', hanafi: HANAFI_DEFAULT.has(country) }; }
  root.Prayer = { times, defaults, METHODS };
})(typeof window !== 'undefined' ? window : globalThis);
