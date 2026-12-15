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

  root.FAControle = { colNum, colLetter, addr, cell, num, text, findRow, refs, literals, deps, calls, near, eur, dec, norm };
})(typeof window !== 'undefined' ? window : globalThis);
