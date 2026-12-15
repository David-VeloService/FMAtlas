// Draait de controle op alle .xlsx in een map en vergelijkt met de verwachte codes.
const ctx = require('./laad'); const fs = require('fs'); const path = require('path');
const O = ctx.FAExcelOefeningen['wpmbec01-wk4'];
const dir = process.argv[2];
const VERWACHT = {
  goed: ['KOK', 'T0', 'N0', 'COK'],
  K1_sunk: ['K1', 'TD', 'ND'], K2_afschr: ['K2', 'TD', 'ND'], K3_rente: ['K3', 'TD', 'ND'],
  K4_inhuur_jaar1: ['K4', 'TD', 'ND'], K5_geen_rest: ['K5', 'T0', 'ND'], K6_geen_uren: ['K6', 'TD', 'ND'],
  K11_onderhoud_1x: ['K11', 'TD', 'ND'],
  T1_rest_in_tvt: ['KOK', 'T1', 'N0'], T2_hele_jaren: ['T2'], T3_gemiddelde: ['T3'], T4_cum_deler: ['T4'],
  T5_jaar_te_veel: ['T5'], T7_een_decimaal: ['T7'], TF_getypt: ['TF', 'T0'],
  N1_jaar0_in_npv: ['N1'], N2_zes: ['N2'], N3_npv_zonder_rest: ['N3'], N4_niet_contant: ['N4'],
  N5_inv_vergeten: ['N5'], N6_dubbel: ['N6'],
  F1_getal_in_formule: ['F1', 'KOK'], F4_getypt: ['F4', 'KOK'], F2_relatief: ['F2', 'KOK'],
  C0_geen_conclusie: ['C0'], C1_geen_norm: ['C1'],
};
let fouten = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.xlsx')).sort()) {
  const naam = f.replace('.xlsx', '');
  const wb = ctx.XLSX.read(fs.readFileSync(path.join(dir, f)), { type: 'buffer', cellFormula: true });
  const res = O.controleer(wb, ctx.XLSX);
  if (res.fatal) { console.log('✗', naam, 'FATAAL', res.fatal); fouten++; continue; }
  const codes = res.bevindingen.map(b => b.code);
  const want = VERWACHT[naam] || [];
  const mist = want.filter(c => !codes.includes(c));
  const fout = res.bevindingen.filter(b => b.status === 'fout').map(b => b.code);
  const extra = naam === 'goed' || naam.startsWith('OK_') ? fout : fout.filter(c => !want.includes(c));
  const ok = !mist.length && !extra.length;
  if (!ok) fouten++;
  console.log(ok ? '✓' : '✗', naam.padEnd(22), codes.join(' '), mist.length ? ' MIST ' + mist : '', extra.length ? ' EXTRA ' + extra : '');
}
console.log(fouten ? `${fouten} mislukt` : 'alles goed'); process.exit(fouten ? 1 : 0);
