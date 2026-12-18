/* Vallabhaa Labs Ashtakoota (guna milan) engine. Input: Moon sidereal longitude of boy and girl.
   Tables: classical Ashtakoota tables as used by most Indian panchang software. Match.score(boyLon, girlLon). */
(function (root) {
  const norm = x => ((x % 360) + 360) % 360;
  const VARNA = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3]; // 3 Brahmin, 2 Kshatriya, 1 Vaishya, 0 Shudra
  const VARNA_N = ['Shudra', 'Vaishya', 'Kshatriya', 'Brahmin'];
  const VASHYA_N = ['Chatushpada (quadruped)', 'Manava (human)', 'Jalachara (water)', 'Vanachara (wild)', 'Keeta (insect)'];
  function vashya(lon) { const s = Math.floor(lon / 30), d = lon % 30;
    return [0, 0, 1, 2, 3, 1, 1, 4, d < 15 ? 1 : 0, d < 15 ? 0 : 2, 1, 2][s]; }
  const VASHYA_T = [[2, 1, 1, 0, 1], [1, 2, 0.5, 0, 1], [1, 0.5, 2, 1, 1], [0, 0, 1, 2, 0], [1, 1, 1, 0, 2]]; // [boy][girl]
  const YONI_OF = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
  const YONI_N = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'];
  const YONI_T = [ // [boy][girl], checked against drikpanchang.com (not fully symmetric: Buffalo boy/Deer girl 3, reverse 2)
    [4, 2, 3, 1, 2, 3, 3, 3, 0, 1, 3, 2, 2, 1], [2, 4, 2, 2, 2, 3, 2, 2, 3, 1, 2, 2, 2, 0], [3, 2, 4, 1, 2, 3, 2, 3, 3, 1, 3, 0, 3, 1],
    [1, 2, 1, 4, 1, 1, 1, 1, 2, 2, 1, 1, 0, 2], [2, 2, 2, 1, 4, 1, 1, 1, 2, 1, 0, 2, 1, 1], [3, 3, 3, 1, 1, 4, 0, 2, 2, 2, 2, 2, 2, 2],
    [3, 2, 2, 1, 1, 0, 4, 2, 2, 2, 2, 2, 2, 1], [3, 2, 3, 1, 1, 2, 2, 4, 3, 0, 2, 2, 2, 1], [0, 3, 3, 2, 2, 2, 2, 3, 4, 1, 3, 2, 2, 1],
    [1, 1, 1, 2, 1, 2, 2, 0, 1, 4, 1, 1, 2, 2], [3, 2, 3, 1, 0, 2, 2, 2, 2, 1, 4, 2, 2, 1], [2, 2, 0, 1, 2, 2, 2, 2, 2, 1, 2, 4, 2, 2],
    [2, 2, 3, 0, 1, 2, 2, 2, 2, 2, 2, 2, 4, 2], [1, 0, 1, 2, 1, 2, 1, 1, 1, 2, 1, 2, 2, 4]];
  const LORD = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4]; // 0 Sun 1 Moon 2 Mars 3 Mercury 4 Jupiter 5 Venus 6 Saturn
  const LORD_N = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const MAITRI_T = [[5, 5, 5, 4, 5, 0, 0], [5, 5, 4, 1, 4, 0.5, 0.5], [5, 4, 5, 0.5, 5, 3, 0.5], [4, 1, 0.5, 5, 0.5, 5, 4],
    [5, 4, 5, 0.5, 5, 0.5, 3], [0, 0.5, 3, 5, 0.5, 5, 5], [0, 0.5, 0.5, 4, 3, 5, 5]];
  const GANA_OF = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]; // 0 Deva 1 Manushya 2 Rakshasa
  const GANA_N = ['Deva', 'Manushya', 'Rakshasa'];
  const GANA_T = [[6, 6, 0], [5, 6, 0], [1, 0, 6]]; // [boy][girl]
  const NADI_OF = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2];
  const NADI_N = ['Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)'];
  function score(boyLon, girlLon) {
    boyLon = norm(boyLon); girlLon = norm(girlLon);
    const bs = Math.floor(boyLon / 30), gs = Math.floor(girlLon / 30), bn = Math.floor(boyLon / (360 / 27)), gn = Math.floor(girlLon / (360 / 27));
    const k = [];
    k.push({ id: 'varna', name: 'Varna', max: 1, pts: VARNA[bs] >= VARNA[gs] ? 1 : 0, boy: VARNA_N[VARNA[bs]], girl: VARNA_N[VARNA[gs]] });
    const vb = vashya(boyLon), vg = vashya(girlLon);
    k.push({ id: 'vashya', name: 'Vashya', max: 2, pts: VASHYA_T[vb][vg], boy: VASHYA_N[vb], girl: VASHYA_N[vg] });
    const t1 = ((bn - gn + 27) % 27 + 1) % 9, t2 = ((gn - bn + 27) % 27 + 1) % 9, good = r => ![3, 5, 7].includes(r);
    k.push({ id: 'tara', name: 'Tara', max: 3, pts: (good(t1) ? 1.5 : 0) + (good(t2) ? 1.5 : 0), boy: 'Tara ' + (t2 || 9), girl: 'Tara ' + (t1 || 9) });
    k.push({ id: 'yoni', name: 'Yoni', max: 4, pts: YONI_T[YONI_OF[bn]][YONI_OF[gn]], boy: YONI_N[YONI_OF[bn]], girl: YONI_N[YONI_OF[gn]] });
    k.push({ id: 'maitri', name: 'Graha Maitri', max: 5, pts: MAITRI_T[LORD[bs]][LORD[gs]], boy: LORD_N[LORD[bs]], girl: LORD_N[LORD[gs]] });
    k.push({ id: 'gana', name: 'Gana', max: 6, pts: GANA_T[GANA_OF[bn]][GANA_OF[gn]], boy: GANA_N[GANA_OF[bn]], girl: GANA_N[GANA_OF[gn]] });
    const d1 = (bs - gs + 12) % 12 + 1, d2 = (gs - bs + 12) % 12 + 1, badB = [[2, 12], [12, 2], [5, 9], [9, 5], [6, 8], [8, 6]].some(([a, b]) => a === d1 && b === d2);
    // Same nakshatra and same rashi with the two Moons less than one pada (3deg20') apart: treated as one birth star
    // and pada, so Bhakoot and Nadi both score 0 (drikpanchang.com convention, checked on test cases).
    const samePada = bn === gn && bs === gs && Math.abs(boyLon - girlLon) < 10 / 3;
    k.push({ id: 'bhakoot', name: 'Bhakoot', max: 7, pts: (badB || samePada) ? 0 : 7, boy: String(d1), girl: String(d2) });
    // Nadi dosha (same Nadi) is cancelled when the rashi is the same but the nakshatra differs, the nakshatra is the
    // same but the rashi differs, or the nakshatra and rashi are the same but the pada differs.
    const sameNadi = NADI_OF[bn] === NADI_OF[gn];
    const nadiCancel = sameNadi && ((bs === gs && bn !== gn) || (bn === gn && bs !== gs) || (bn === gn && bs === gs && !samePada));
    k.push({ id: 'nadi', name: 'Nadi', max: 8, pts: sameNadi && !nadiCancel ? 0 : 8, boy: NADI_N[NADI_OF[bn]], girl: NADI_N[NADI_OF[gn]], cancelled: nadiCancel });
    const total = k.reduce((a, x) => a + x.pts, 0);
    return { kootas: k, total, boySign: bs, girlSign: gs, boyNak: bn, girlNak: gn, nadiDosha: k[7].pts === 0, bhakootDosha: badB || samePada, samePada, nadiCancelled: nadiCancel };
  }
  root.Match = { score, YONI_OF, GANA_OF, NADI_OF, VASHYA_T, YONI_T, MAITRI_T, GANA_T };
})(typeof window !== 'undefined' ? window : globalThis);
