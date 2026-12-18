/* © 2026 Vallabhaa Labs. Festival dates (v17). Needs astronomy-engine and panchang-engine.js.
   Hindu festivals: the tithi (in its amanta month) must run during the festival's time of day (kala) at your place.
   Islamic (Umm al-Qura), Jewish (Hebrew), Chinese and Christian dates use the browser's built-in calendars (ICU) and the Easter rules. */
(function (root) {
  const A = root.Astronomy, P = root.Panchang, MS = 864e5;
  const norm = x => ((x % 360) + 360) % 360;
  const ymd = (tz, t) => { const p = P.localParts(tz, t); return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; };
  const addDays = (s, n) => new Date(Date.parse(s + 'T12:00:00Z') + n * MS).toISOString().slice(0, 10);
  // All tithis that start in [from, to): {n (1-30), start, end, masa (amanta index), adhika}
  function tithis(from, to) {
    const out = []; let t = from;
    let n = Math.floor(P.elong(t) / 12); let start = null;
    // move to the start of the next tithi
    t = P.nextCross(P.elong, t, ((n + 1) * 12) % 360, 12.19);
    while (t < to) {
      n = Math.floor(P.elong(new Date(t.getTime() + 60000)) / 12);
      const end = P.nextCross(P.elong, new Date(t.getTime() + 60000), ((n + 1) * 12) % 360, 12.19);
      const mid = new Date((t.getTime() + end.getTime()) / 2), lm = P.lunarMonth(mid);
      out.push({ n: n + 1, start: t, end, masa: lm.index, adhika: lm.adhika });
      t = end;
    }
    return out;
  }
  const sunCache = {};
  function sun(place, s) {
    const k = place.lat + ',' + place.lon + ',' + s;
    if (sunCache[k]) return sunCache[k];
    const [y, m, d] = s.split('-').map(Number), obs = new A.Observer(place.lat, place.lon, 0);
    const mid = P.localToUtc(place.tz, y, m, d, 0, 0);
    const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, mid, 1.2).date;
    const set = A.SearchRiseSet(A.Body.Sun, obs, -1, rise, 1).date;
    const next = A.SearchRiseSet(A.Body.Sun, obs, +1, new Date(set.getTime() + 60000), 1.2).date;
    const mr = A.SearchRiseSet(A.Body.Moon, obs, +1, new Date(set.getTime() - 3 * 3600e3), 1);
    return (sunCache[k] = { rise, set, next, moonrise: mr ? mr.date : null });
  }
  // Time windows (kala) of a local day
  function kala(place, s, k) {
    const S = sun(place, s), day = S.set - S.rise, night = S.next - S.set, r = S.rise.getTime(), st = S.set.getTime();
    switch (k) {
      case 'sunrise': return [r, r + 1];
      case 'purvahna': return [r, r + day / 2];
      case 'madhyahna': return [r + 2 * day / 5, r + 3 * day / 5];
      case 'aparahna': return [r + 3 * day / 5, r + 4 * day / 5];
      case 'pradosh': return [st, st + night / 5];
      case 'nishita': return [st + 7 * night / 15, st + 8 * night / 15];
      case 'moonrise': return S.moonrise ? [S.moonrise.getTime(), S.moonrise.getTime() + 1] : null;
    }
  }
  const overlap = (a, b) => b ? Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) : 0;
  // Pick the local day for a tithi: the day whose kala it covers. tie: 'first' | 'second' | 'more'.
  function pickDay(place, ti, k, tie) {
    if (k === 'rakhi') { // Purnima after Bhadra (its first half): aparahna, else pradosh, of the first day that has one; else the day Purnima is current at sunrise
      const half = [(ti.start.getTime() + ti.end.getTime()) / 2, ti.end.getTime()], d1 = ymd(place.tz, ti.start);
      for (const s of [d1, addDays(d1, 1)]) for (const kk of ['aparahna', 'pradosh']) if (overlap(half, kala(place, s, kk)) > 0) return s;
      return pickDay(place, ti, 'sunrise', 'first');
    }
    const span = [ti.start.getTime(), ti.end.getTime()];
    const d0 = addDays(ymd(place.tz, ti.start), -1), days = [d0, addDays(d0, 1), addDays(d0, 2), addDays(d0, 3)];
    const hits = days.map(s => ({ s, o: overlap(span, kala(place, s, k)) })).filter(x => x.o > 0);
    if (!hits.length) { // the tithi misses the kala on every day: the day it is current at sunrise, else the day it starts
      const sr = days.find(s => { const r = sun(place, s).rise.getTime(); return r >= span[0] && r < span[1]; });
      return sr || ymd(place.tz, ti.start);
    }
    if (hits.length === 1 || tie === 'first') return hits[0].s;
    if (tie === 'second') return hits[hits.length - 1].s;
    return hits.reduce((a, b) => b.o > a.o ? b : a).s;
  }
  // Hindu festival rules: amanta month index (Chaitra = 0), tithi 1-30, kala, tie rule
  const HINDU = [
    ['vasant', 'Vasant Panchami', 10, 5, 'purvahna', 'more'],
    ['shivaratri', 'Maha Shivaratri', 10, 29, 'nishita', 'more'],
    ['holika', 'Holika Dahan', 11, 15, 'pradosh', 'first'],
    ['holi', 'Holi', 11, 15, 'pradosh', 'first', 1],
    ['gudi', 'Ugadi / Gudi Padwa (Hindu New Year)', 0, 1, 'sunrise', 'first'],
    ['ramnavami', 'Rama Navami', 0, 9, 'madhyahna', 'more'],
    ['hanuman', 'Hanuman Jayanti (North India)', 0, 15, 'sunrise', 'first'],
    ['akshaya', 'Akshaya Tritiya', 1, 3, 'purvahna', 'more'],
    ['buddha', 'Buddha Purnima (Vesak, India)', 1, 15, 'sunrise', 'first', 0, 'buddhist'],
    ['gurupurnima', 'Guru Purnima', 3, 15, 'sunrise', 'first'],
    ['rakhi', 'Raksha Bandhan', 4, 15, 'rakhi', 'first'],
    ['janmashtami', 'Krishna Janmashtami', 4, 23, 'sunrise', 'first'],
    ['ganesh', 'Ganesh Chaturthi', 5, 4, 'madhyahna', 'more'],
    ['navratri', 'Navratri begins', 6, 1, 'sunrise', 'first'],
    ['durgaashtami', 'Durga Ashtami', 6, 8, 'sunrise', 'first'],
    ['dussehra', 'Dussehra (Vijayadashami)', 6, 10, 'aparahna', 'more'],
    ['karwa', 'Karwa Chauth', 6, 19, 'moonrise', 'more'],
    ['dhanteras', 'Dhanteras', 6, 28, 'pradosh', 'more'],
    ['diwali', 'Diwali (Lakshmi Puja)', 6, 30, 'pradosh', 'more'],
    ['bhaidooj', 'Bhai Dooj', 7, 2, 'aparahna', 'more'],
  ];
  // Sankranti (Sun enters a sidereal sign). Day: the local date, or the next day if it happens after sunset.
  function sankranti(place, year, sign) {
    let t = new Date(Date.UTC(year, 0, 1));
    const f = d => P.sunLon(d) - P.ayanamsa(d);
    const target = sign * 30;
    let e = P.nextCross(d => norm(f(d)), t, target, 0.9856);
    if (e.getUTCFullYear() !== year) e = P.nextCross(d => norm(f(d)), new Date(Date.UTC(year, 0, 1) - 40 * MS), target, 0.9856);
    const s = ymd(place.tz, e), S = sun(place, s);
    return { at: e, day: e > S.set ? addDays(s, 1) : s };
  }
  function hindu(place, year) {
    const from = new Date(Date.UTC(year - 1, 11, 1)), to = new Date(Date.UTC(year + 1, 0, 31));
    const T = tithis(from, to), out = [];
    for (const [id, name, masa, n, k, tie, plus, trad] of HINDU) {
      for (const ti of T) {
        if (ti.masa !== masa || ti.n !== n || ti.adhika) continue;
        let day = pickDay(place, ti, k, tie);
        if (plus) day = addDays(day, plus);
        if (day.startsWith(String(year))) out.push({ id, name, date: day, trad: trad || 'hindu' });
      }
    }
    const mk = sankranti(place, year, 9);
    out.push({ id: 'makar', name: 'Makar Sankranti / Pongal', date: mk.day, trad: 'hindu' });
    const mesha = sankranti(place, year, 0);
    out.push({ id: 'vaisakhi', name: 'Vaisakhi / Mesha Sankranti (solar new year)', date: mesha.day, trad: 'sikh' });
    return out;
  }
  // Built-in calendars: find the Gregorian date for (calendar, month code, day) within the year
  function icuDates(cal, year, test) {
    const f = new Intl.DateTimeFormat('en-u-ca-' + cal, { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
    const out = [];
    for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += MS) {
      const p = f.formatToParts(new Date(t)), g = k => (p.find(x => x.type === k) || {}).value;
      const r = test(g('month'), +g('day'), g('relatedYear') || g('year'));
      if (r) out.push(Object.assign({ date: new Date(t).toISOString().slice(0, 10) }, r));
    }
    return out;
  }
  function islamic(year) {
    // month numbers in islamic-umalqura: 1 Muharram ... 9 Ramadan, 10 Shawwal, 12 Dhu al-Hijjah
    const L = { '1-1': 'Islamic New Year', '1-10': 'Ashura', '3-12': 'Mawlid an-Nabi', '7-27': "Isra and Mi'raj", '8-15': "Mid-Sha'ban", '9-1': 'Ramadan begins', '9-27': 'Laylat al-Qadr (27th night, from the evening before)', '10-1': 'Eid al-Fitr', '12-9': 'Day of Arafah', '12-10': 'Eid al-Adha' };
    return icuDates('islamic-umalqura', year, (m, d) => { const k = `${+m}-${d}`; return L[k] ? { id: 'isl-' + k, name: L[k], trad: 'islamic', moon: 1 } : null; });
  }
  function jewish(year) {
    // Hebrew months in ICU 'en' names: Tishri, Heshvan, Kislev, Tevet, Shevat, Adar I, Adar, Adar II, Nisan, Iyar, Sivan, Tamuz, Av, Elul
    const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: 'UTC', month: 'long', day: 'numeric' });
    const L = { 'Tishri 1': 'Rosh Hashanah', 'Tishri 10': 'Yom Kippur', 'Tishri 15': 'Sukkot', 'Tishri 22': 'Shemini Atzeret', 'Tishri 23': 'Simchat Torah (outside Israel)', 'Kislev 25': 'Hanukkah (first day)', 'Shevat 15': 'Tu BiShvat', 'Nisan 15': 'Passover (first day)', 'Iyar 18': "Lag BaOmer", 'Sivan 6': 'Shavuot', 'Av 9': "Tisha B'Av" };
    const out = [];
    for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += MS) {
      const s = fmt.format(new Date(t)).replace(/^(\d+) (.+)$/, '$2 $1'), k = s.replace(/\s+/g, ' ');
      let name = L[k];
      if (!name && /^Adar( II)? 14$/.test(k)) { // Purim: Adar 14, or Adar II 14 in a leap year
        const leap = new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: 'UTC', month: 'long' }).format(new Date(t - 30 * MS)).includes('Adar I');
        if (k === 'Adar II 14' || (k === 'Adar 14' && !leap)) name = 'Purim';
      }
      if (name) out.push({ id: 'jew-' + k, name, date: new Date(t).toISOString().slice(0, 10), trad: 'jewish', eve: 1 });
    }
    return out;
  }
  // Chinese calendar computed from the Sun and Moon in China Standard Time (UTC+8), as the official Chinese and Hong Kong calendars do:
  // a month starts on the day of the new moon; month 11 contains the December solstice; in a year with 13 months, the first month
  // without a principal solar term (zhongqi, Sun at a multiple of 30 deg) is the leap month.
  const cst = t => new Date(t.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
  function newMoonsFrom(t, n) { const out = []; let x = t; for (let i = 0; i < n; i++) { const r = A.SearchMoonPhase(0, x, 40).date; out.push(r); x = new Date(r.getTime() + MS); } return out; }
  function solstice(y) { return A.Seasons(y).dec_solstice.date; }
  const dayStart = s => Date.parse(s + 'T00:00:00+08:00');
  function lunarYearMonths(y) { // months from month 11 of year y-1 to month 11 of year y (exclusive of the last)
    const s1 = solstice(y - 1), s2 = solstice(y);
    const nm = newMoonsFrom(new Date(s1.getTime() - 35 * MS), 16).map(cst);
    // month 11 = last new moon (CST day) on or before the solstice day
    let i11 = 0; for (let i = 0; i < nm.length; i++) if (dayStart(nm[i]) <= dayStart(cst(s1))) i11 = i;
    let j11 = 0; for (let i = 0; i < nm.length; i++) if (dayStart(nm[i]) <= dayStart(cst(s2))) j11 = i;
    const starts = nm.slice(i11, j11 + 1); // starts[0] = month 11 (y-1), last = month 11 (y)
    const leapYear = starts.length - 1 === 13;
    const hasZhongqi = (a, b) => { // a principal term (tropical Sun longitude multiple of 30) on a CST day in [a, b)
      let t = new Date(dayStart(a)); const end = dayStart(b);
      const lon = d => A.SunPosition(d).elon; const k = Math.floor(lon(t) / 30) + 1;
      const c = P.nextCross(d => ((lon(d) % 360) + 360) % 360, t, (k * 30) % 360, 0.9856);
      return dayStart(cst(c)) < end;
    };
    const months = []; let num = 11, leapUsed = false;
    for (let i = 0; i < starts.length - 1; i++) {
      let leap = false;
      if (i > 0) {
        if (leapYear && !leapUsed && !hasZhongqi(starts[i], starts[i + 1])) { leap = true; leapUsed = true; }
        else num = num % 12 + 1;
      }
      months.push({ num, leap, start: starts[i] });
    }
    return months;
  }
  function chinese(year) {
    const L = { '1-1': 'Lunar New Year (Spring Festival)', '1-15': 'Lantern Festival', '5-5': 'Dragon Boat Festival', '7-7': 'Qixi', '8-15': 'Mid-Autumn Festival', '9-9': 'Double Ninth Festival' };
    const out = [];
    for (const yy of [year, year + 1]) for (const m of lunarYearMonths(yy)) {
      if (m.leap) continue;
      for (const [k, name] of Object.entries(L)) {
        const [mn, dn] = k.split('-').map(Number);
        if (mn !== m.num) continue;
        const date = addDays(m.start, dn - 1);
        if (date.startsWith(String(year)) && !out.some(x => x.date === date && x.name === name)) out.push({ id: 'chn-' + k, name, date, trad: 'chinese' });
      }
    }
    // Qingming (Sun at 15 deg) and Dongzhi (winter solstice), China time
    const qm = P.nextCross(d => A.SunPosition(d).elon, new Date(Date.UTC(year, 2, 20)), 15, 0.9856);
    out.push({ id: 'chn-qm', name: 'Qingming (Tomb-Sweeping Day)', date: cst(qm), trad: 'chinese' });
    out.push({ id: 'chn-dz', name: 'Dongzhi (Winter Solstice Festival)', date: cst(solstice(year)), trad: 'chinese' });
    return out.sort((a, b) => a.date < b.date ? -1 : 1);
  }
  // Easter: Gregorian (Western) and Julian (Orthodox, shown in Gregorian dates)
  function easterW(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da); }
  function easterO(y) { const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, mo = Math.floor((d + e + 114) / 31), da = ((d + e + 114) % 31) + 1; const jd = Date.UTC(y, mo - 1, da); return jd + (Math.floor(y / 100) - Math.floor(y / 400) - 2) * MS; }
  function christian(year) {
    const iso = t => new Date(t).toISOString().slice(0, 10), W = easterW(year), O = easterO(year);
    return [['Epiphany', Date.UTC(year, 0, 6)], ['Orthodox Christmas', Date.UTC(year, 0, 7)], ['Ash Wednesday', W - 46 * MS], ['Palm Sunday', W - 7 * MS], ['Good Friday', W - 2 * MS], ['Easter Sunday', W],
      ['Ascension Day', W + 39 * MS], ['Pentecost', W + 49 * MS], ['Orthodox Good Friday', O - 2 * MS], ['Orthodox Easter', O], ['All Saints\u2019 Day', Date.UTC(year, 10, 1)], ['Christmas Day', Date.UTC(year, 11, 25)]]
      .map(([name, t]) => ({ id: 'chr-' + name, name, date: iso(t), trad: 'christian' }));
  }
  function all(place, year, trads) {
    let out = [];
    const want = t => !trads || trads.includes(t);
    if (want('hindu') || want('sikh') || want('jain') || want('buddhist')) out = out.concat(hindu(place, year).filter(x => want(x.trad)));
    if (want('islamic')) out = out.concat(islamic(year));
    if (want('jewish')) out = out.concat(jewish(year));
    if (want('chinese')) out = out.concat(chinese(year));
    if (want('christian')) out = out.concat(christian(year));
    return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.name < b.name ? -1 : 1);
  }
  root.Festivals = { all, hindu, islamic, jewish, chinese, christian, easterW, easterO, tithis, sankranti, HINDU };
})(typeof window !== 'undefined' ? window : globalThis);
