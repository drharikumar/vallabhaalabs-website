/* Vallabhaa Labs Chinese lunisolar calendar engine (needs Astronomy Engine as window.Astronomy / globalThis.Astronomy).
   Rules of the modern Chinese calendar (GB/T 33661-2017): days counted in China Standard Time (UTC+8; Beijing local mean time before 1929); a month starts on the
   day of the new moon; the month that contains the winter solstice is month 11; when there are 13 new moons from one month 11
   to the next, the first month without a principal solar term (zhongqi, Sun at a multiple of 30 deg) is the leap month.
   Checked against the Hong Kong Observatory based tables for 1901-2099 (see test_chinese.py). */
(function (root) {
  const A = root.Astronomy;
  const DAY = 864e5, OFF = 8 * 3600e3, OFF_OLD = (7 * 3600 + 45 * 60 + 40) * 1e3, CUT = Date.UTC(1928, 11, 31, 16);
  // Before 1929 the calendar used Beijing local mean time (116 deg 25 min E, UTC+7:45:40).
  const off = ms => ms < CUT ? OFF_OLD : OFF;
  // Beijing calendar-day number (days since 1970-01-01 in UTC+8) for a Date
  const bday = d => Math.floor((d.getTime() + off(d.getTime())) / DAY);
  const dayToYMD = n => { const d = new Date(n * DAY); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; };
  const ymdToDay = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / DAY);
  function newMoonOnOrBefore(dayNum) { // returns Beijing day number of the last new moon whose Beijing date <= dayNum
    let t = new Date((dayNum + 1) * DAY - off(dayNum * DAY) - 35 * DAY), best = null;
    for (let i = 0; i < 3; i++) { const r = A.SearchMoonPhase(0, t, 40); if (!r) break; const b = bday(r.date); if (b > dayNum) break; best = b; t = new Date(r.date.getTime() + DAY); }
    return best;
  }
  function nextNewMoon(dayNum) { // Beijing day of the first new moon with Beijing date > dayNum
    const r = A.SearchMoonPhase(0, new Date((dayNum + 1) * DAY - off(dayNum * DAY)), 40); return bday(r.date);
  }
  const cacheWS = {};
  function winterSolstice(y) { // Beijing day number of the December solstice of Gregorian year y
    if (cacheWS[y] === undefined) cacheWS[y] = bday(A.SearchSunLongitude(270, new Date(Date.UTC(y, 11, 15)), 20).date);
    return cacheWS[y];
  }
  function hasZhongqi(start, end) { // any principal term (Sun lon multiple of 30) with Beijing date in [start, end)
    const lonAt = n => A.SunPosition(new Date(n * DAY - off(n * DAY))).elon; // Sun longitude at 00:00 Beijing of day n
    const a = lonAt(start), b = lonAt(end);
    const k = Math.floor(a / 30), kb = Math.floor(((b < a ? b + 360 : b)) / 30);
    return kb > k;
  }
  const cacheSui = {};
  function sui(y) { // months from month 11 of (y-1) up to (not incl.) month 11 of y. y = Gregorian year whose Dec solstice ends it
    if (cacheSui[y]) return cacheSui[y];
    const m11a = newMoonOnOrBefore(winterSolstice(y - 1)), m11b = newMoonOnOrBefore(winterSolstice(y));
    const starts = [m11a]; while (true) { const n = nextNewMoon(starts[starts.length - 1]); if (n > m11b) break; starts.push(n); }
    // starts now holds month starts from m11a to m11b inclusive
    const count = starts.length - 1; let leapDone = count !== 13; const months = []; let num = 11;
    for (let i = 0; i < count; i++) {
      let leap = false;
      if (!leapDone && i > 0 && !hasZhongqi(starts[i], starts[i + 1])) { leap = true; leapDone = true; }
      if (!leap && i > 0) num = num % 12 + 1;
      months.push({ start: starts[i], end: starts[i + 1], month: num, leap });
    }
    return (cacheSui[y] = months);
  }
  function fromGregorian(y, m, d) {
    const n = ymdToDay(y, m, d);
    let s = sui(y); if (n >= s[s.length - 1].end) s = sui(y + 1); else if (n < s[0].start) s = sui(y - 1);
    const mo = s.find(x => n >= x.start && n < x.end);
    const gy = y; const ly = n >= newYearDay(gy)[0] ? gy : gy - 1;
    return { year: ly, month: mo.month, day: n - mo.start + 1, leap: mo.leap, monthDays: mo.end - mo.start, nearMidnight: nearMidnight(mo.start) || nearMidnight(mo.end) };
  }
  function newYearDay(gy) { // [Beijing day number of Chinese New Year falling in Gregorian year gy]
    const s = sui(gy); let i = s.findIndex(x => x.month === 1 && !x.leap);
    if (i >= 0 && dayToYMD(s[i].start)[0] === gy) return [s[i].start];
    const s2 = sui(gy + 1); i = s2.findIndex(x => x.month === 1 && !x.leap); return [s2[i].start];
  }
  // true when the new moon that starts this month falls within 2 minutes of midnight (China time): published tables
  // can then differ by one day, because of rounding and the small uncertainty in Earth's rotation.
  function nearMidnight(n) { const r = A.SearchMoonPhase(0, new Date(n * DAY - off(n * DAY) - 2 * DAY), 5); if (!r) return false;
    const t = r.date.getTime(), local = t + off(t), m = ((local % DAY) + DAY) % DAY; return m < 2 * 6e4 || m > DAY - 2 * 6e4; }
  function newYear(gy) { return dayToYMD(newYearDay(gy)[0]); }
  function toGregorian(ly, lm, ld, leap) { // lunar year ly (the one starting at New Year in Gregorian year ly)
    const months = monthsRaw(ly); const mo = months.find(x => x.month === lm && !!x.leap === !!leap);
    if (!mo || ld < 1 || ld > mo.end - mo.start) return null; return dayToYMD(mo.start + ld - 1);
  }
  function monthsRaw(ly) {
    const ny = newYearDay(ly)[0], nyNext = newYearDay(ly + 1)[0];
    const all = sui(ly).concat(sui(ly + 1)).filter((x, i, a) => a.findIndex(z => z.start === x.start) === i);
    return all.filter(x => x.start >= ny && x.start < nyNext);
  }
  function monthsOfYear(ly) { // all months of the lunar year that starts in Gregorian year ly
    return monthsRaw(ly).map(x => ({ month: x.month, leap: x.leap, start: dayToYMD(x.start), days: x.end - x.start, nearMidnight: nearMidnight(x.start) }));
  }
  const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  const STEMS = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
  const BRANCHES = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
  const ELEMENTS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
  function yearInfo(ly) { const s = ((ly - 4) % 10 + 10) % 10, b = ((ly - 4) % 12 + 12) % 12;
    return { animal: ANIMALS[b], animalIndex: b, element: ELEMENTS[Math.floor(s / 2)], yin: s % 2 === 1, stem: STEMS[s], branch: BRANCHES[b], cycle: (((ly - 4) % 60) + 60) % 60 + 1 }; }
  // Solar term (Lichun, Sun at 315 deg) date for Gregorian year y, Beijing date; used by Four Pillars (BaZi) for the year pillar.
  function lichun(y) { return dayToYMD(bday(A.SearchSunLongitude(315, new Date(Date.UTC(y, 0, 25)), 20).date)); }
  root.ChineseCal = { fromGregorian, toGregorian, newYear, monthsOfYear, yearInfo, lichun, ANIMALS };
})(typeof window !== 'undefined' ? window : globalThis);
