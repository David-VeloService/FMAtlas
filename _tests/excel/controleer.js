// Draait de controle op alle .xlsx in een map en vergelijkt met de verwachte codes.
const ctx = require('./laad'); const fs = require('fs'); const path = require('path');
const dir = process.argv[2]; const id = process.argv[3] || 'wpmbec01-wk4';
const O = ctx.FAExcelOefeningen[id];
const ALLE = {};
ALLE['wpmbec01-wk4'] = {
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
ALLE['wpmbec01-wk3'] = {
  goed: ['GOK', 'KOK', 'TOK'], G1_negatief: ['G1', 'KOK'], G2_gerekend: ['G2', 'KOK'], G3_sunk_in_tabel: ['G3', 'KOK'],
  G4_salaris_in_tabel: ['G4', 'KOK'], G6_afschr_in_tabel: ['G6', 'KOK'], K1_sunk: ['G3', 'K1'], KB_salaris: ['G4', 'KB'], K2_afschr: ['G6', 'K2'],
  KI_geen_inrichting: ['KI'], KS_geen_schoonmaak: ['KS', 'TD'], KG_geen_groei: ['KG'], KG2_groei_te_vroeg: ['KG2'], K5_geen_rest: ['K5'],
  F4_getypt: ['F4', 'KOK'], F1_getal_in_formule: ['F1', 'KOK'], F2_relatief: ['F2', 'KOK'], TT_totaal_fout: ['TT'], G5_groei_niet_in_tabel: ['G5', 'F1', 'KOK'],
};
ALLE['wpmbec01-wk5'] = {
  goed: ['AOK', 'BOK', 'COK', 'DOK', 'GOK', 'TOK'], L1_beide_tegelijk: ['L1', 'BOK'], A1_15_procent: ['A1', 'BOK'],
  B1_alleen_vol: ['B1', 'AOK'], B2_25_procent: ['B2', 'AOK'], TN_tvt_basis: ['TN', 'BOK'], VX_verandering_fout: ['VX', 'BOK'],
  VL_verandering_leeg: ['VL'], C1_totaal: ['C1'], C2_ncw: ['C2'], C3_niet_gedeeld: ['C3'], D2_zonder_rest: ['D2'], D3_basis_vkv: ['D3'],
  DP_als_getal: ['DOK', 'DP'], G0_geen_grafiek: ['G0'], TL0_geen_toelichting: ['TL0'], TL1_geen_invloed: ['TL1'],
  BW_basis_veranderd: ['W1', 'BW'], AF_getypt: ['AOK', 'AF'],
};
const VERWACHT = ALLE[id];
let fouten = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.xlsx')).sort()) {
  const naam = f.replace('.xlsx', '');
  const wb = ctx.XLSX.read(fs.readFileSync(path.join(dir, f)), { type: 'buffer', cellFormula: true });
  const res = O.controleer(wb, ctx.XLSX, new Uint8Array(fs.readFileSync(path.join(dir, f))));
  if (res.fatal) { console.log('✗', naam, 'FATAAL', res.fatal); fouten++; continue; }
  const codes = res.bevindingen.map(b => b.code);
  const want = VERWACHT[naam] || [];
  const mist = want.filter(c => !codes.includes(c));
  const fout = res.bevindingen.filter(b => b.status === 'fout').map(b => b.code);
  // Een correcte uitwerking mag ook geen "let op" krijgen (bijvoorbeeld "je hebt de gegevenstabel veranderd")
  const letOp = res.bevindingen.filter(b => b.status === 'let op').map(b => b.code);
  const extra = naam === 'goed' || naam.startsWith('OK_') ? [...fout, ...letOp] : fout.filter(c => !want.includes(c));
  const ok = !mist.length && !extra.length;
  if (!ok) fouten++;
  console.log(ok ? '✓' : '✗', naam.padEnd(22), codes.join(' '), mist.length ? ' MIST ' + mist : '', extra.length ? ' EXTRA ' + extra : '');
}
console.log(fouten ? `${fouten} mislukt` : 'alles goed'); process.exit(fouten ? 1 : 0);
