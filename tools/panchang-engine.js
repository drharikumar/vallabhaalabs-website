/* © 2026 Vallabhaa Labs. Panchang engine (v17). Runs in the browser; needs astronomy-engine (MIT, Don Cross) as global Astronomy.
   Method: tropical Sun and Moon longitudes of date from astronomy-engine; sidereal = tropical minus Lahiri (Chitrapaksha) ayanamsa,
   defined as 23 deg 15' 00.658" at JD 2435553.5 (21 Mar 1956, Indian Astronomical Ephemeris) plus IAU 2006 general precession in
   longitude plus nutation (true ayanamsa, to match positions of the true equinox of date).
   Sunrise and sunset: upper limb with standard refraction (as almost all printed panchangs). Tithi, nakshatra, yoga, karana are
   those running at local sunrise, with their end times. */
(function (root) {
  const A = root.Astronomy || (typeof require === 'function' ? require('astronomy-engine') : null);
  const D2R = Math.PI / 180, MS_DAY = 864e5;
  const norm = x => ((x % 360) + 360) % 360;
  const T0 = (2435553.5 - 2451545.0) / 36525;
  const pA = T => 5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T * T * T; // arcsec, IAU 2006 (Capitaine et al.)
  function ayanamsa(date) { const T = (date.getTime() / MS_DAY + 2440587.5 - 2451545.0) / 36525; return 23.250182778 + (pA(T) - pA(T0)) / 3600 + A.e_tilt(A.MakeTime(date)).dpsi / 3600; }
  function sunLon(date) { return A.SunPosition(date).elon; }            // apparent, true ecliptic of date
  function moonLon(date) { return A.EclipticGeoMoon(date).lon; }         // geocentric, true ecliptic of date
  const sid = (lon, date) => norm(lon - ayanamsa(date));
  const elong = d => norm(moonLon(d) - sunLon(d));
  const yogaAng = d => norm(sid(sunLon(d), d) + sid(moonLon(d), d));
  const moonSid = d => sid(moonLon(d), d);
  // Time when angle f (increasing ~steadily, wrapping at 360) next reaches `target`, searching from t.
  function nextCross(f, t, target, rate) {
    const dist = x => norm(f(new Date(x)) - target + 180) - 180; // signed: <0 before target, >=0 after (valid near target)
    const a = t.getTime(), go = norm(target - f(t)) || 360;
    let lo = a, hi = a + (go / rate + 0.5) * MS_DAY, k = 0;
    while (dist(hi) < 0 && k++ < 20) hi += MS_DAY / 4;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (dist(m) >= 0) hi = m; else lo = m; }
    return new Date(hi);
  }
  const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
    'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya'];
  const NAK = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha',
    'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
  const YOGA = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi',
    'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
  const KAR7 = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
  const karanaName = k => k === 0 ? 'Kimstughna' : k <= 56 ? KAR7[(k - 1) % 7] : ['Shakuni', 'Chatushpada', 'Naga'][k - 57];
  const RASHI = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
  const MASA = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
  const VARA = ['Ravivara (Sunday)', 'Somavara (Monday)', 'Mangalavara (Tuesday)', 'Budhavara (Wednesday)', 'Guruvara (Thursday)', 'Shukravara (Friday)', 'Shanivara (Saturday)'];
  // Time zone helpers: offset (minutes) of zone at instant, and the UTC instant of local wall time.
  function tzOffset(tz, date) {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date);
    const g = t => +p.find(x => x.type === t).value;
    return (Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - Math.floor(date.getTime() / 1000) * 1000) / 60000;
  }
  function localToUtc(tz, y, m, d, hh = 0, mm = 0) {
    let t = Date.UTC(y, m - 1, d, hh, mm);
    for (let i = 0; i < 3; i++) t = Date.UTC(y, m - 1, d, hh, mm) - tzOffset(tz, new Date(t)) * 60000;
    return new Date(t);
  }
  function localParts(tz, date) {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(date);
    const g = t => p.find(x => x.type === t).value;
    return { y: +g('year'), m: +g('month'), d: +g('day'), hh: +g('hour') % 24, mm: +g('minute'), wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')) };
  }
  function riseSet(body, obs, dir, from, days = 1.2) { const r = A.SearchRiseSet(body, obs, dir, from, days); return r ? r.date : null; }
  // Previous new moon before t (elongation 0) and the next one.
  function prevNewMoon(t) { const r = A.SearchMoonPhase(0, new Date(t.getTime() - 32 * MS_DAY), 32); let x = r.date; let n; while ((n = A.SearchMoonPhase(0, new Date(x.getTime() + MS_DAY), 32)) && n.date <= t) x = n.date; return x; }
  function lunarMonth(t) {
    const nm = prevNewMoon(t), nm2 = A.SearchMoonPhase(0, new Date(nm.getTime() + MS_DAY), 32).date;
    const s1 = Math.floor(sid(sunLon(nm), nm) / 30), s2 = Math.floor(sid(sunLon(nm2), nm2) / 30);
    return { index: (s1 + 1) % 12, adhika: s1 === s2, start: nm, end: nm2 };
  }
  // Full panchang for local date y-m-d at place {lat, lon, tz, elev}
  function day(y, m, d, place) {
    const obs = new A.Observer(place.lat, place.lon, place.elev || 0);
    const mid = localToUtc(place.tz, y, m, d, 0, 0);
    const sunrise = riseSet(A.Body.Sun, obs, +1, mid), sunset = sunrise && riseSet(A.Body.Sun, obs, -1, sunrise);
    const nextMid = localToUtc(place.tz, ...(() => { const t = new Date(Date.UTC(y, m - 1, d) + MS_DAY); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; })(), 0, 0);
    const nextSunrise = sunrise && riseSet(A.Body.Sun, obs, +1, new Date(sunrise.getTime() + 60000), 2);
    const moonrise = riseSet(A.Body.Moon, obs, +1, mid, 1), moonset = riseSet(A.Body.Moon, obs, -1, mid, 1);
    const ref = sunrise || new Date(mid.getTime() + MS_DAY / 2);
    const end = nextSunrise || new Date(ref.getTime() + MS_DAY);
    // list each element running from sunrise until next sunrise
    function seq(f, size, rate, name) {
      const out = []; let t = ref;
      for (let k = 0; k < 4; k++) {
        const a = f(t), i = Math.floor(a / size), e = nextCross(f, t, ((i + 1) * size) % 360, rate);
        out.push({ i, name: name(i), end: e }); if (e >= end) break; t = new Date(e.getTime() + 1000);
      }
      return out;
    }
    const tithi = seq(elong, 12, 12.19, i => TITHI[i]).map(x => Object.assign(x, { paksha: x.i < 15 ? 'Shukla' : 'Krishna', n: x.i + 1 }));
    const nak = seq(moonSid, 360 / 27, 13.18, i => NAK[i]);
    const yoga = seq(yogaAng, 360 / 27, 14.17, i => YOGA[i]);
    const kar = seq(elong, 6, 12.19, i => karanaName(i));
    const lp = localParts(place.tz, ref), wd = lp.wd;
    const dayLen = sunset && sunrise ? sunset - sunrise : null;
    const seg = (n) => dayLen ? [new Date(sunrise.getTime() + (n - 1) * dayLen / 8), new Date(sunrise.getTime() + n * dayLen / 8)] : null;
    const RAHU = [8, 2, 7, 5, 6, 4, 3], YAMA = [5, 4, 3, 2, 1, 7, 6], GULI = [7, 6, 5, 4, 3, 2, 1];
    const abhijit = dayLen ? [new Date(sunrise.getTime() + 7 * dayLen / 15), new Date(sunrise.getTime() + 8 * dayLen / 15)] : null;
    const lm = lunarMonth(ref), pak = tithi[0].i < 15 ? 0 : 1;
    const purn = (lm.index + pak) % 12;
    const shaka = (lp.m <= 4 && lm.index >= 8) ? lp.y - 79 : lp.y - 78;
    return {
      sunrise, sunset, moonrise, moonset, nextSunrise, vara: VARA[wd], weekday: wd, tithi, nakshatra: nak, yoga, karana: kar,
      paksha: tithi[0].paksha, amanta: (lm.adhika ? 'Adhika ' : '') + MASA[lm.index], purnimanta: (lm.adhika && !pak ? 'Adhika ' : '') + MASA[purn], masaIndex: lm.index, adhika: lm.adhika,
      shaka, vikram: shaka + 135, rahu: seg(RAHU[wd]), yamaganda: seg(YAMA[wd]), gulika: seg(GULI[wd]), abhijit: wd === 3 ? null : abhijit,
      sunSign: RASHI[Math.floor(sid(sunLon(ref), ref) / 30)], moonSign: RASHI[Math.floor(moonSid(ref) / 30)], ayanamsa: ayanamsa(ref)
    };
  }
  root.Panchang = { day, ayanamsa, sunLon, moonLon, elong, moonSid, yogaAng, nextCross, localToUtc, localParts, tzOffset, lunarMonth, TITHI, NAK, YOGA, MASA, RASHI, karanaName };
})(typeof window !== 'undefined' ? window : globalThis);
