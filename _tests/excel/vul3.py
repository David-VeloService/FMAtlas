"""Week 3: vult het sjabloon met een goede uitwerking en varianten. python3 vul3.py <sjabloon> <uitmap> <casus.json>"""
import sys, json, openpyxl
src, out, info = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
p = info['p']; C = ['E', 'F', 'G', 'H', 'I', 'J']; Y = C[1:]
GEG = [('Bouw en plaatsing paviljoen', p['pav']), ('Inrichting', p['inr']), ('Dagdelen jaar 1', p['d1']), ('Extra dagdelen per jaar', p['groei']),
       ('Prijs per dagdeel', p['prijs']), ('Schoonmaak per jaar', p['schoon']), ('Energie en onderhoud per jaar', p['energie']), ('Restwaarde', p['rest']),
       ('Looptijd', 5), ('Vermogenskostenvoet', p['vkv'] / 100)]
def goed():
    f = {}
    for i, (l, v) in enumerate(GEG): f[f'B{7+i}'] = l; f[f'E{7+i}'] = v
    for c in Y: f[c + '30'] = f'=$E$11*($E$9+$E$10*({c}$28-1))'
    f['B30'] = 'Verhuur'; f['B31'] = 'Restwaarde'; f['J31'] = '=$E$14'
    f['B35'] = 'Paviljoen'; f['E35'] = '=$E$7'; f['B36'] = 'Inrichting'; f['E36'] = '=$E$8'
    f['B37'] = 'Schoonmaak'; f['B38'] = 'Energie en onderhoud'
    for c in Y: f[c + '37'] = '=$E$12'; f[c + '38'] = '=$E$13'
    for c in C: f[c + '41'] = f'=SUM({c}30:{c}33)-SUM({c}35:{c}39)'
    f['E42'] = '=SUM(E41:J41)'
    return f
V = {
  'goed': {},
  'G1_negatief': {'E12': -p['schoon'], **{c + '37': '=-$E$12' for c in Y}},
  'G2_gerekend': {'E7': f"={p['pav']}+{p['inr']}", 'E8': None, 'B8': None, 'E35': '=$E$7', 'E36': None},
  'G3_sunk_in_tabel': {'B17': 'Schetsontwerp', 'E17': p['schets']},
  'G4_salaris_in_tabel': {'B17': 'Salaris beheerder', 'E17': p['salaris']},
  'G6_afschr_in_tabel': {'B17': 'Afschrijving', 'E17': p['afschr']},
  'K1_sunk': {'B17': 'Schetsontwerp', 'E17': p['schets'], 'E39': '=$E$17'},
  'KB_salaris': {'B17': 'Salaris beheerder', 'E17': p['salaris'], **{c + '39': '=$E$17' for c in Y}},
  'K2_afschr': {'B17': 'Afschrijving', 'E17': p['afschr'], **{c + '39': '=$E$17' for c in Y}},
  'KI_geen_inrichting': {'E36': None},
  'KS_geen_schoonmaak': {c + '37': None for c in Y},
  'KG_geen_groei': {c + '30': '=$E$11*$E$9' for c in Y},
  'KG2_groei_te_vroeg': {c + '30': f'=$E$11*($E$9+$E$10*{c}$28)' for c in Y},
  'K5_geen_rest': {'J31': None},
  'F4_getypt': {c + '37': p['schoon'] for c in Y},
  'F1_getal_in_formule': {c + '37': f"={p['schoon']}" for c in Y},
  'F2_relatief': {c + '37': '=E12' for c in Y},
  'TT_totaal_fout': {'E42': '=SUM(F41:J41)'},
  'G5_groei_niet_in_tabel': {'B10': None, 'E10': None, **{c + '30': f"=$E$11*($E$9+{p['groei']}*({c}$28-1))" for c in Y}},
  # Correcte uitwerkingen met een andere opbouw
  'OK_dagdelen_hulprij': {'B33': 'Aantal dagdelen (hulp)', 'F33': '=$E$9', **{c: f'={prev}33+$E$10' for c, prev in []},
                          **{Y[i] + '33': f'={Y[i-1]}33+$E$10' for i in range(1, 5)},
                          **{c + '30': f'=$E$11*{c}33' for c in Y}, **{c + '41': f'={c}30+{c}31-SUM({c}35:{c}39)' for c in C}},
  'OK_een_formule': {**{c + '41': f'=$E$11*($E$9+$E$10*({c}$28-1))-$E$12-$E$13' for c in Y}, 'J41': '=$E$11*($E$9+$E$10*(J$28-1))-$E$12-$E$13+$E$14', 'E41': '=-($E$7+$E$8)'},
  'OK_jaartal_hulprij': {'B32': 'Kalenderjaar (hulp)', **{c + '32': f'=2027+{c}$28' for c in C}, **{c + '41': f'={c}30+{c}31-SUM({c}35:{c}39)' for c in C}},
  'OK_andere_volgorde': {'E7': p['inr'], 'E8': p['pav']},
  'OK_labels_anders': {'B41': 'Netto kasstroom', 'B42': 'Totaal', 'B28': 'Jaar'},
  'OK_dagdelen_per_jaar': {'B10': 'Dagdelen jaar 2', 'E10': p['d1'] + p['groei'], 'B17': 'Dagdelen jaar 3', 'E17': p['d1'] + 2 * p['groei'],
                           'B18': 'Dagdelen jaar 4', 'E18': p['d1'] + 3 * p['groei'], 'B19': 'Dagdelen jaar 5', 'E19': p['d1'] + 4 * p['groei'],
                           'F30': '=$E$11*$E$9', 'G30': '=$E$11*$E$10', 'H30': '=$E$11*$E$17', 'I30': '=$E$11*$E$18', 'J30': '=$E$11*$E$19'},
  'OK_zonder_vkv': {'B16': None, 'E16': None, 'B15': None, 'E15': None},
}
for naam, w in V.items():
    wb = openpyxl.load_workbook(src); ws = wb['Businesscase']
    f = goed(); f.update(w)
    for a, v in f.items(): ws[a].value = v
    wb.save(f'{out}/{naam}.xlsx')
