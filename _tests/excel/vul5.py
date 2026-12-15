"""Week 5: vult het sjabloon met een goede uitwerking en varianten. python3 vul5.py <sjabloon> <uitmap> <casus.json>"""
import sys, json, openpyxl
from openpyxl.chart import BarChart, Reference
src, out, info = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
p = info['p']
TEKST = 'Het duurdere onderhoud heeft de meeste invloed op de NCW. De terugverdientijd blijft bij beide wijzigingen rond de norm van 4 jaar, dus de businesscase is gevoelig voor deze aannames.'

def maak(naam, A=None, B=None, cel=None, grafiek=True, basis=None):
    wb = openpyxl.load_workbook(src); ws = wb['Businesscase']
    A = A if A is not None else {'E16': p['onderh'] * 1.15}
    B = B if B is not None else {'E14': p['b2'] * 0.75, 'E15': p['b3'] * 0.75}
    for titel, wijz in (('A kopie', A), ('B kopie', B)):
        k = wb.copy_worksheet(ws); k.title = titel
        for a, v in wijz.items(): k[a].value = v
    f = {'E43': "='A kopie'!E38", 'F43': "='A kopie'!E39", 'G43': '=F43-F42',
         'E44': "='B kopie'!E38", 'F44': "='B kopie'!E39", 'G44': '=F44-F42',
         'E47': round(info['prijsMax'], 2), 'E48': round(info['irr'], 6), 'B52': TEKST}
    f.update(cel or {})
    for a, v in (basis or {}).items(): ws[a].value = v
    for a, v in f.items(): ws[a].value = v
    if grafiek:
        ch = BarChart(); ch.title = 'NCW per scenario'
        ch.add_data(Reference(ws, min_col=6, min_row=42, max_row=44)); ch.set_categories(Reference(ws, min_col=2, min_row=42, max_row=44))
        ws.add_chart(ch, 'L41')
    wb.save(f'{out}/{naam}.xlsx')

beide = {'E16': p['onderh'] * 1.15, 'E14': p['b2'] * 0.75, 'E15': p['b3'] * 0.75}
maak('goed')
maak('L1_beide_tegelijk', A=beide)
maak('A1_15_procent', A={'E16': p['onderh'] * 0.15})
maak('B1_alleen_vol', B={'E15': p['b3'] * 0.75})
maak('B2_25_procent', B={'E14': p['b2'] * 0.25, 'E15': p['b3'] * 0.25})
maak('TN_tvt_basis', cel={'E43': '=E38'})
maak('VX_verandering_fout', cel={'G43': '=F43'})
maak('VL_verandering_leeg', cel={'G43': None, 'G44': None})
maak('C1_totaal', cel={'E47': round(info['prijsMax'] * p['n'], 2)})
maak('C2_ncw', cel={'E47': round(info['basis']['ncw'], 2)})
maak('C3_niet_gedeeld', cel={'E47': round(p['prijs'] + info['basis']['ncw'], 2)})
maak('D2_zonder_rest', cel={'E48': round(info['pat']['D2'], 6)})
maak('D3_basis_vkv', cel={'E48': p['vkv'] / 100})
maak('DP_als_getal', cel={'E48': round(info['irr'] * 100, 4)})
maak('G0_geen_grafiek', grafiek=False)
maak('TL0_geen_toelichting', cel={'B52': None})
maak('TL1_geen_invloed', cel={'B52': 'Bij beide wijzigingen blijft de terugverdientijd rond de norm van 4 jaar, dus de businesscase blijft verdedigbaar.'})
maak('BW_basis_veranderd', basis={'E16': p['onderh'] * 1.15})
maak('AF_getypt', cel={'E43': round(info['A']['tvt'], 2) if info['A']['tvt'] is not None else 'niet', 'F43': round(info['A']['ncw'], 2), 'G43': round(info['A']['ncw'] - info['basis']['ncw'], 2)})
# Correcte varianten
maak('OK_verandering_omgekeerd', cel={'G43': '=F42-F43', 'G44': '=F42-F44'})
maak('OK_irr_functie', cel={'E48': '=IRR(E33:J33)'})
maak('OK_ncw_afgerond', cel={'F43': "=ROUND('A kopie'!E39,0)", 'F44': "=ROUND('B kopie'!E39,0)"})
maak('OK_tvt_tekst_nooit', cel={'E44': 'nooit'} if info['B']['tvt'] is None else {})
maak('OK_toelichting_naast_grafiek', cel={'B52': None, 'L60': TEKST})
maak('OK_andere_kopienaam', cel={})
maak('OK_toelichting_anders', cel={'B52': 'Optie B weegt het zwaarst: de NCW daalt dan het meest. De BTP blijft onder de vier jaar die de zorggroep hanteert.'})
maak('OK_labels_anders', cel={'B38': 'TVT basis', 'B39': 'NCW basis', 'B43': 'A. Onderhoud duurder', 'B44': 'B. Inhuur lager', 'B47': 'C. Maximale prijs per robot', 'B48': 'D. IRR'})
