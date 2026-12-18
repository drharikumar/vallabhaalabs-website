/* Vallabhaa Labs kundli engine (sidereal, Lahiri). Needs astronomy.min.js and panchang-engine.js.
   Kundli.chart(utcDate, lat, lon) -> {ayanamsa, lagna, planets:[{key,name,lon,sign,deg,nak,pada,retro}], ...}
   Rahu = mean lunar node (as drikpanchang's default), Ketu = Rahu + 180. Lagna = sidereal ascendant.
   Kundli.dasha(moonLon, birthUtc) -> Vimshottari maha and antar dashas (365.25-day years). */
(function (root) {
  const A = root.Astronomy, P = root.Panchang;
  const norm = x => ((x % 360) + 360) % 360, R = Math.PI / 180;
  const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const RASHI = P.RASHI, NAK = P.NAK;
  const BODIES = [['sun', 'Sun (Surya)', 'Sun'], ['moon', 'Moon (Chandra)', 'Moon'], ['mars', 'Mars (Mangal)', 'Mars'], ['mercury', 'Mercury (Budha)', 'Mercury'],
    ['jupiter', 'Jupiter (Guru)', 'Jupiter'], ['venus', 'Venus (Shukra)', 'Venus'], ['saturn', 'Saturn (Shani)', 'Saturn']];
  function T(d) { return (d.getTime() / 864e5 + 2440587.5 - 2451545.0) / 36525 }
  function tropical(key, d) {
    if (key === 'sun') return A.SunPosition(d).elon;
    if (key === 'moon') return A.EclipticGeoMoon(d).lon;
    return A.Ecliptic(A.GeoVector(key[0].toUpperCase() + key.slice(1), d, true)).elon;
  }
  function meanNode(d) { const t = T(d); return norm(125.0445479 - 1934.1362891 * t + 0.0020754 * t * t + t * t * t / 467441 - t * t * t * t / 60616000) }
  function ascendant(d, lat, lon) {
    const tm = A.MakeTime(d), gst = A.SiderealTime(tm), eps = A.e_tilt(tm).tobl * R;
    const ramc = norm(gst * 15 + lon) * R, f = lat * R;
    return norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(f) * Math.sin(eps))) / R);
  }
  function info(l) { l = norm(l); const n = Math.floor(l / (360 / 27)); return { lon: l, sign: Math.floor(l / 30), deg: l % 30, nak: n, pada: Math.floor((l % (360 / 27)) / (360 / 108)) + 1 } }
  function chart(d, lat, lon) {
    const ay = P.ayanamsa(d), sid = x => norm(x - ay), out = [];
    for (const [k, name] of BODIES) {
      const l = sid(tropical(k, d)), l2 = sid(tropical(k, new Date(d.getTime() + 3600e3)));
      let sp = l2 - l; if (sp > 180) sp -= 360; if (sp < -180) sp += 360;
      out.push(Object.assign({ key: k, name, retro: k !== 'sun' && k !== 'moon' && sp < 0 }, info(l)));
    }
    const ra = sid(meanNode(d));
    out.push(Object.assign({ key: 'rahu', name: 'Rahu', retro: true }, info(ra)), Object.assign({ key: 'ketu', name: 'Ketu', retro: true }, info(ra + 180)));
    const lg = info(sid(ascendant(d, lat, lon)));
    return { ayanamsa: ay, lagna: lg, planets: out };
  }
  // Sidereal longitude of one body (sun..saturn, rahu, ketu) at d.
  function sidLon(key, d) { const ay = P.ayanamsa(d); if (key === 'rahu' || key === 'ketu') return norm(meanNode(d) - ay + (key === 'ketu' ? 180 : 0)); return norm(tropical(key, d) - ay); }
  // Every sidereal sign change of a slow body between two dates: [{date, from, to}] (retrograde re-entries included).
  function ingresses(key, from, to) {
    const step = key === 'jupiter' ? 2 : 3, out = []; let t = from, s = Math.floor(sidLon(key, t) / 30);
    while (t < to) { const t2 = new Date(Math.min(t.getTime() + step * 864e5, to.getTime())), s2 = Math.floor(sidLon(key, t2) / 30);
      if (s2 !== s) { let a = t, b = t2; while (b - a > 6e4) { const m = new Date((a.getTime() + b.getTime()) / 2); if (Math.floor(sidLon(key, m) / 30) === s) a = m; else b = m; } out.push({ date: b, from: s, to: s2 }); }
      s = s2; t = t2; }
    return out;
  }
  // Navamsa (D9) sign of a sidereal longitude: each 3 deg 20 min counted on from Aries.
  const navamsa = l => Math.floor(norm(l) / (30 / 9)) % 12;
  // Manglik: Mars in houses 1, 2, 4, 7, 8 or 12 counted from the lagna, the Moon or Venus (whole-sign houses).
  function manglik(c) { const sg = k => c.planets.find(p => p.key === k).sign, mars = sg('mars'), h = from => (mars - from + 12) % 12 + 1, bad = [1, 2, 4, 7, 8, 12];
    return { lagna: h(c.lagna.sign), moon: h(sg('moon')), venus: h(sg('venus')), fromLagna: bad.includes(h(c.lagna.sign)), fromMoon: bad.includes(h(sg('moon'))), fromVenus: bad.includes(h(sg('venus'))) }; }
  // Kaal Sarp: all seven planets on one side of the Rahu-Ketu axis.
  function kaalSarp(c) { const ra = c.planets.find(p => p.key === 'rahu').lon, seven = c.planets.filter(p => !['rahu', 'ketu'].includes(p.key)).map(p => norm(p.lon - ra));
    const a = seven.every(x => x > 0 && x < 180), b = seven.every(x => x > 180 && x < 360); return { full: a || b, side: a ? 'rahu-to-ketu' : b ? 'ketu-to-rahu' : null }; }
  const DL = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'], DY = [7, 20, 6, 10, 7, 18, 16, 19, 17], YR = 365.25 * 864e5;
  function dasha(moonLon, birth) {
    const span = 360 / 27, n = Math.floor(norm(moonLon) / span), frac = (norm(moonLon) % span) / span, i0 = n % 9;
    let start = new Date(birth.getTime() - frac * DY[i0] * YR); const out = [];
    for (let k = 0; k < 9; k++) {
      const i = (i0 + k) % 9, end = new Date(start.getTime() + DY[i] * YR), antar = [];
      let s = start;
      for (let j = 0; j < 9; j++) { const ii = (i + j) % 9, e = new Date(s.getTime() + DY[i] * DY[ii] / 120 * YR); antar.push({ lord: DL[ii], start: s, end: e }); s = e }
      out.push({ lord: DL[i], start, end, antar }); start = end;
    }
    return out;
  }
  root.Kundli = { chart, dasha, sidLon, ingresses, navamsa, manglik, kaalSarp, ascendant, meanNode, info, SIGNS, RASHI, NAK, DL };
})(typeof window !== 'undefined' ? window : globalThis);
