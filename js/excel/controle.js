/* FM Atlas: hulpfuncties om een ingeleverd Excel-bestand te lezen en formules te ontleden.
 * Werkt op een SheetJS-werkblad (cellen met .v voor de waarde en .f voor de formule).
 */
(function (root) {
  'use strict';

  function colNum(letters) { let n = 0; for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
  function colLetter(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  const addr = (col, row) => (typeof col === 'number' ? colLetter(col) : col) + row;

  function cell(ws, a) {
    const c = ws[a];
    if (!c) return { leeg: true, v: null, f: null, fout: false };
    return { leeg: c.v === undefined && !c.f, v: c.v === undefined ? null : c.v, f: c.f || null, fout: c.t === 'e', t: c.t };
  }
  const num = c => (typeof c.v === 'number' && !c.fout ? c.v : null);
  const text = c => (c.v === null || c.v === undefined ? '' : String(c.v));

  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  // Zoek de rij met dit label in kolom `col` (hoofdletterongevoelig). Eerst exact het label uit het
  // sjabloon, pas daarna een cel die ermee begint: zo wint een aanname als "Kasstroom per jaar: ..."
  // het niet van de echte rij.
  function findRow(ws, label, col = 'B', max = 200, kort = label) {
    const want = norm(label), begin = norm(kort);
    for (let r = 1; r <= max; r++) { const c = ws[col + r]; if (c && typeof c.v === 'string' && norm(c.v) === want) return r; }
    for (let r = 1; r <= max; r++) { const c = ws[col + r]; if (c && typeof c.v === 'string' && norm(c.v).startsWith(begin)) return r; }
    return null;
  }

  // De rij met de periodenummers 0, 1, 2, ... in de kolommen `cols`. Zo vind je de rij Periode ook als
  // de student het label heeft veranderd of rijen heeft ingevoegd.
  function periodeRij(ws, cols, max = 200) {
    for (let r = 1; r <= max; r++) if (cols.every((c, i) => { const x = ws[c + r]; return x && x.v === i; })) return r;
    return null;
  }

  // Zoek de rijen van het rekenmodel. Per rij een spec: { label, kort, woorden, niet, van, tot, standaard }.
  // Eerst in rondes over alle rijen tegelijk: precies het label uit het sjabloon, dan een cel die ermee
  // begint, dan een omschrijving met dezelfde kernwoorden ("Netto kasstroom" in plaats van "Kasstroom per
  // jaar"), en als laatste de plek waar de rij in het sjabloon stond. Een rij wordt maar één keer gebruikt.
  function zoekRijen(ws, specs, col = 'B') {
    const uit = {}, bezet = new Set();
    const lees = r => { const c = ws[col + r]; return c && typeof c.v === 'string' ? norm(c.v) : null; };
    const ronde = test => {
      for (const [k, s] of Object.entries(specs)) {
        if (uit[k]) continue;
        for (let r = s.van || 1; r <= (s.tot || 200); r++) {
          if (bezet.has(r)) continue;
          const t = lees(r);
          if (t && test(s, t)) { uit[k] = r; bezet.add(r); break; }
        }
      }
    };
    ronde((s, t) => t === norm(s.label));
    ronde((s, t) => t.startsWith(norm(s.kort || s.label)));
    ronde((s, t) => !!s.woorden && s.woorden.test(t) && !(s.niet && s.niet.test(t)));
    for (const [k, s] of Object.entries(specs)) if (!uit[k] && s.standaard && !bezet.has(s.standaard)) { uit[k] = s.standaard; bezet.add(s.standaard); }
    return uit;
  }

  // Vind per gegeven de rij in een ingevulde gegevenstabel: op label met de goede waarde, anders op de
  // waarde zelf (de student heeft de omschrijving veranderd of de volgorde omgegooid), anders de plek uit
  // het sjabloon. Alleen een waarde die nergens in de tabel staat, telt als veranderd.
  // lijst: [{ k, label, want, standaard }]
  function gegevensRijen(ws, lijst, van, tot, col = 'E') {
    const rij = {}, veranderd = [], bezet = new Set();
    const past = (r, w) => { const v = num(cell(ws, col + r)); return v !== null && Math.abs(v - w) <= 1e-6; };
    const neem = (g, r) => { rij[g.k] = r; bezet.add(r); };
    lijst.forEach(g => { const r = findRow(ws, g.label); if (r && r >= van && r <= tot && past(r, g.want)) neem(g, r); });
    lijst.forEach(g => { if (!rij[g.k] && !bezet.has(g.standaard) && past(g.standaard, g.want)) neem(g, g.standaard); });
    lijst.forEach(g => { if (rij[g.k]) return; for (let r = van; r <= tot; r++) if (!bezet.has(r) && past(r, g.want)) { neem(g, r); return; } });
    lijst.forEach(g => { if (!rij[g.k]) { veranderd.push(g.label); rij[g.k] = findRow(ws, g.label) || g.standaard; } });
    return { rij, veranderd };
  }

  // Haal strings weg zodat er niets binnen aanhalingstekens als verwijzing wordt gelezen.
  const stripStrings = f => String(f || '').replace(/"(?:[^"]|"")*"/g, '""');
  const REF = /(?:(?:'[^']+'|[A-Za-z0-9_]+)!)?(\$?)([A-Z]{1,3})(\$?)(\d+)(?::(\$?)([A-Z]{1,3})(\$?)(\d+))?(?![A-Za-z0-9_(])/g;

  // Alle verwijzingen in een formule, met $-vlaggen. Een bereik wordt één verwijzing met r1..r2/c1..c2.
  function refs(formula) {
    const out = []; const f = stripStrings(formula).replace(/[A-Z][A-Z0-9.]*\(/g, m => m.toLowerCase());
    let m; REF.lastIndex = 0;
    while ((m = REF.exec(f))) {
      const sheet = m[0].includes('!') ? m[0].split('!')[0].replace(/'/g, '') : null;
      const c1 = colNum(m[2]), r1 = +m[4];
      const c2 = m[6] ? colNum(m[6]) : c1, r2 = m[8] ? +m[8] : r1;
      out.push({ sheet, c1: Math.min(c1, c2), c2: Math.max(c1, c2), r1: Math.min(r1, r2), r2: Math.max(r1, r2),
        absCol: !!m[1], absRow: !!m[3], range: !!m[6], text: m[0] });
    }
    return out;
  }

  // Losse getallen in een formule (dus niet in een verwijzing of functienaam).
  function literals(formula) {
    let f = stripStrings(formula).replace(/[A-Za-z_][A-Za-z0-9_.]*\(/g, '(');
    f = f.replace(REF, ' ');
    const out = []; let m; const re = /(^|[^A-Za-z0-9_.$])(\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)(%?)/g;
    while ((m = re.exec(f))) out.push(parseFloat(m[2]) / (m[3] ? 100 : 1));
    return out;
  }

  // Alle cellen (zelfde blad) waar een cel direct of indirect naar verwijst.
  function deps(ws, start, maxDepth = 12) {
    const seen = new Set(); const stack = [[start, 0]];
    while (stack.length) {
      const [a, d] = stack.pop();
      const c = ws[a]; if (!c || !c.f || d > maxDepth) continue;
      for (const r of refs(c.f)) {
        if (r.sheet) continue;
        for (let row = r.r1; row <= r.r2; row++) for (let col = r.c1; col <= r.c2; col++) {
          const b = addr(col, row);
          if (!seen.has(b)) { seen.add(b); stack.push([b, d + 1]); }
        }
      }
    }
    return seen;
  }

  // Functieaanroepen met hun argumenten op het hoogste niveau, bv. NPV(E11,F26:J26).
  function calls(formula, name) {
    const f = stripStrings(formula); const out = []; const re = new RegExp('(?:_xlfn\\.)?' + name + '\\(', 'gi'); let m;
    while ((m = re.exec(f))) {
      let depth = 1, i = m.index + m[0].length, arg = '', args = [];
      for (; i < f.length && depth > 0; i++) {
        const ch = f[i];
        if (ch === '(') depth++;
        if (ch === ')') { depth--; if (depth === 0) break; }
        if ((ch === ',' || ch === ';') && depth === 1) { args.push(arg); arg = ''; } else arg += ch;
      }
      args.push(arg); out.push(args.map(a => a.trim()));
    }
    return out;
  }

  const near = (a, b, tol) => a !== null && b !== null && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol;

  const eur = x => (x === null || x === undefined || !Number.isFinite(x)) ? '–'
    : (x < 0 ? '−€ ' : '€ ') + Math.abs(Math.round(x)).toLocaleString('nl-NL');
  const dec = (x, n = 2) => (x === null || !Number.isFinite(x)) ? '–' : x.toLocaleString('nl-NL', { minimumFractionDigits: n, maximumFractionDigits: n });

  // ── Gedeeld door de oefeningen ──
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const nieuweCode = () => 100000 + Math.floor(Math.random() * 900000);

  // Welke combinatie van bekende fouten (1 tot 3) verklaart dit verschil? Eenvoudigste eerst.
  function verklaar(diff, kandidaten, tol = 1) {
    let hit = null;
    const zoek = (start, som, gekozen, max) => {
      if (hit) return;
      if (gekozen.length === max) { if (Math.abs(som - diff) <= tol) hit = gekozen.slice(); return; }
      for (let i = start; i < kandidaten.length; i++) { gekozen.push(kandidaten[i][0]); zoek(i + 1, som + kandidaten[i][1], gekozen, max); gekozen.pop(); }
    };
    for (let max = 1; max <= 3 && !hit; max++) zoek(0, 0, [], max);
    return hit;
  }

  // Getypte getallen en losse getallen in formules in een blok van het rekenmodel.
  function hygiene(ws, r1, r2, cols, gegevensRijen, gegevensKol = 5) {
    const getypt = [], literal = []; let relatief = false;
    for (let r = r1; r <= r2; r++) cols.forEach(c => {
      const cel = cell(ws, c + r);
      if (cel.leeg) return;
      if (!cel.f && typeof cel.v === 'number' && cel.v !== 0) getypt.push(c + r);
      if (cel.f) {
        // Jaartallen (2000-2100) mogen, net als periodenummers en 0,5
        if (literals(cel.f).some(x => (x > 12 && !(x >= 2000 && x <= 2100 && x % 1 === 0)) || (x % 1 !== 0 && x !== 0.5))) literal.push(c + r);
        if (refs(cel.f).some(rf => !rf.sheet && rf.c1 === gegevensKol && gegevensRijen.has(rf.r1) && !rf.absCol)) relatief = true;
      }
    });
    return { getypt, literal, relatief };
  }

  // Staat er een grafiek in het bestand? De bestandsnamen in een zip staan onversleuteld.
  function heeftGrafiek(bytes) {
    if (!bytes || !bytes.length) return null;
    const zoek = 'xl/charts/chart'; const n = zoek.length;
    outer: for (let i = 0; i + n <= bytes.length; i++) {
      for (let j = 0; j < n; j++) if (bytes[i + j] !== zoek.charCodeAt(j)) continue outer;
      return true;
    }
    return false;
  }

  function irr(ks) {
    const f = r => ks.reduce((s, k, t) => s + k / Math.pow(1 + r, t), 0);
    let lo = -0.9, hi = 1.5;
    if (f(lo) * f(hi) > 0) return null;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  }

  root.FAControle = { colNum, colLetter, addr, cell, num, text, findRow, periodeRij, zoekRijen, gegevensRijen, refs, literals, deps, calls, near, eur, dec, norm, rng, nieuweCode, verklaar, hygiene, heeftGrafiek, irr };
})(typeof window !== 'undefined' ? window : globalThis);
