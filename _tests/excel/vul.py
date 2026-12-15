"""Vult het sjabloon met een goede uitwerking en met varianten met één bekende fout.
Gebruik: python3 -I vul.py <sjabloon.xlsx> <uitmap> <tvt_jaar_k> <tvt>
(tvt_jaar_k = aantal hele jaren voor het terugverdienjaar, uit maak-sjabloon.js)"""
import sys, copy, json, openpyxl
src, out, k = sys.argv[1], sys.argv[2], int(sys.argv[3])
C = ['E', 'F', 'G', 'H', 'I', 'J']
CONCL = 'De terugverdientijd ligt boven de norm van maximaal 4 jaar. De NCW is positief, dus de investering haalt de rendementseis.'

def goed():
    f = {}
    for c in C[1:]: f[c + '32'] = '=$E$13'
    f['G33'] = '=$E$14'
    for c in 'HIJ': f[c + '33'] = '=$E$15'
    f['J34'] = '=$E$7*$E$17'
    f['E38'] = '=$E$7*$E$8'; f['E39'] = '=$E$9'; f['E40'] = '=$E$10*$E$11'
    for c in C[1:]: f[c + '41'] = '=$E$7*$E$16'
    for c in C:
        f[c + '45'] = f'=SUM({c}32:{c}36)-SUM({c}38:{c}43)'
        f[c + '46'] = f'={c}45' if c != 'J' else '=J45-J34'
    f['E47'] = '=E46'
    for i, c in enumerate(C[1:], 1): f[c + '47'] = f'={C[i-1]}47+{c}46'
    cum, nxt = C[k] + '47', C[k + 1] + '46'
    n = 'COUNTIF(F47:J47,"<0")'
    f['E51'] = f'=ROUND({n}+(-INDEX(E47:J47,{n}+1))/INDEX(F46:J46,{n}+1),2)'
    f['E52'] = '=NPV(E21,F45:J45)'
    f['E53'] = '=E52+E45'
    f['B56'] = CONCL
    return f

cum, nxt, nxtcum = C[k] + '47', C[k + 1] + '46', C[k + 1] + '47'
V = {
  'goed': {},
  'K1_sunk': {'B42': 'onderzoek', 'E42': '=$E$12'},
  'K2_afschr': {'B42': 'afschrijving', **{c + '42': '=$E$18' for c in C[1:]}},
  'K3_rente': {'B42': 'rente', **{c + '42': '=$E$19' for c in C[1:]}},
  'K4_inhuur_jaar1': {'F33': '=$E$14', 'G33': '=$E$15'},
  'K5_geen_rest': {'J34': None, 'J46': '=J45'},
  'K6_geen_uren': {'E40': None},
  'K11_onderhoud_1x': {c + '41': '=$E$16' for c in C[1:]},
  'T1_rest_in_tvt': {'J46': '=J45'},
  'T2_hele_jaren': {'E51': f'=ROUNDUP({k}+(-{cum})/{nxt},0)'},
  'T3_gemiddelde': {'E51': '=ROUND(-E46/AVERAGE(F46:J46),2)'},
  'T4_cum_deler': {'E51': f'=ROUND({k}+(-{cum})/{nxtcum},2)'},
  'T5_jaar_te_veel': {'E51': f'=ROUND({k+1}+(-{cum})/{nxt},2)'},
  'T7_een_decimaal': {'E51': f'=ROUND({k}+(-{cum})/{nxt},1)'},
  'TF_getypt': {'E51': 'TYPED_TVT'},
  'N1_jaar0_in_npv': {'E52': None, 'E53': '=NPV(E21,E45:J45)'},
  'N2_zes': {'E52': '=NPV(E21*100,F45:J45)'},
  'N3_npv_zonder_rest': {'E52': '=NPV(E21,F46:J46)'},
  'N4_niet_contant': {'E52': None, 'E53': '=SUM(E45:J45)'},
  'N5_inv_vergeten': {'E53': '=E52'},
  'N6_dubbel': {'E52': None, 'E53': '=NPV(E21,E45:J45)+E45'},
  'F1_getal_in_formule': {c + '41': '=$E$7*' + 'ONDERH' for c in C[1:]},
  'F4_getypt': {c + '32': 'MID' for c in C[1:]},
  'F2_relatief': {c + '32': '=E13' for c in C[1:]},
  'C0_geen_conclusie': {'B56': None},
  # Correcte uitwerkingen met een andere opbouw (uit de controle van 15-12-2026): geen enkele fout verwacht
  'OK_hand_factor': {**{c+'48': f'={c}45/(1+$E$21)^{c}30' for c in C}, 'E52': '=SUM(F48:J48)', 'E53': '=SUM(E48:J48)'},
  'OK_factor_4dec': {**{c+'48': f'={c}45*ROUND(1/(1+$E$21)^{c}30,4)' for c in C}, 'E52': '=SUM(F48:J48)', 'E53': '=SUM(E48:J48)'},
  'OK_cw_hele_euro': {**{c+'48': f'=ROUND({c}45/(1+$E$21)^{c}30,0)' for c in C}, 'E52': '=SUM(F48:J48)', 'E53': '=SUM(E48:J48)'},
  'OK_tvt_rounddown': {'E51': f'=ROUNDDOWN({k}+(-{cum})/{nxt},2)'},
  'OK_tvt_onafgerond': {'E51': f'={k}+(-{cum})/{nxt}'},
  'OK_tvt_roundup': {'E51': f'=ROUNDUP({k}+(-{cum})/{nxt},2)'},
  'OK_gecombineerd': {**{a: None for a in ['F32','G32','H32','I32','J32','G33','H33','I33','J33','J34','E38','E39','E40','F41','G41','H41','I41','J41']},
    'E45': '=-($E$7*$E$8+$E$9+$E$10*$E$11)',
    'F45': '=$E$13-$E$7*$E$16', 'G45': '=$E$13+$E$14-$E$7*$E$16', 'H45': '=$E$13+$E$15-$E$7*$E$16', 'I45': '=$E$13+$E$15-$E$7*$E$16',
    'J45': '=$E$13+$E$15-$E$7*$E$16+$E$7*$E$17', 'J46': '=J45-$E$7*$E$17'},
  'OK_npv_min_inv': {'E52': None, 'E53': '=NPV($E$21,F45:J45)-($E$7*$E$8+$E$9+$E$10*$E$11)'},
  'OK_concl_hoger': {'B56': 'De terugverdientijd haalt de norm van maximaal 4 jaar niet. De NCW is hoger dan 0, dus de investering levert meer op dan de vermogenskostenvoet.'},
  'OK_concl_boven0': {'B56': 'De terugverdientijd is langer dan de norm van 4 jaar. De NCW ligt boven 0: de investering verdient meer dan de vermogenskosten terug.'},
  'OK_concl_termijn': {'B56': 'De terugverdientijd overschrijdt de maximale termijn die de zorggroep hanteert. De NCW is positief, dus de investering haalt de rendementseis.'},
  'OK_aanname_kasstroom': {'B25': 'Kasstroom per jaar: alle bedragen zijn eindejaars geldstromen.'},
  'OK_aanname_tvt': {'B25': 'Terugverdientijd in jaren: gelijke verdeling over het jaar.'},
  'OK_eigen_vkv': {'E52': '=NPV(1*$E$21,F45:J45)'},
  # Andere woorden en een andere volgorde (gesprek 15-12-2026): geen enkele fout verwacht
  'OK_labels_anders': {'B45': 'Netto kasstroom', 'B46': 'Kasstroom zonder restwaarde (TVT)', 'B47': 'Cumulatief', 'B48': 'Contante waarde per jaar',
                       'B51': 'TVT', 'B52': 'Contante waarde jaar 1-5', 'B53': 'NCW'},
  'OK_labels_weg': {a: None for a in ['B45', 'B46', 'B47', 'B48', 'B51', 'B52', 'B53']},
  'OK_gegevens_volgorde': {'B7': 'Robots (stuks)'},
  'OK_concl_andere_woorden': {'B56': 'De TVT ligt binnen de gewenste vier jaar. De netto huidige waarde is € 12.000, de investering is dus rendabel.'},
  'C1_geen_norm': {'B56': 'De NCW is positief, dus de investering haalt de rendementseis van de zorggroep ruim.'},
}
wb0 = openpyxl.load_workbook(src); ws0 = wb0['Businesscase']
waarde = {'MID': ws0['E13'].value, 'ONDERH': ws0['E16'].value}
for naam, wijz in V.items():
    wb = openpyxl.load_workbook(src); ws = wb['Businesscase']
    f = goed(); f.update(wijz)
    for a, v in f.items():
        if v is None: ws[a].value = None; continue
        if v == 'MID': v = waarde['MID']
        if isinstance(v, str) and 'ONDERH' in v: v = v.replace('ONDERH', str(waarde['ONDERH']))
        if v == 'TYPED_TVT': v = round(float(sys.argv[4]), 2)
        ws[a].value = v
    if naam == 'OK_gegevens_volgorde':
        # Rij 13 (schoonmaakmiddelen) en rij 16 (onderhoud) omgewisseld, formules mee
        for c in 'BEF': ws[c + '13'].value, ws[c + '16'].value = ws[c + '16'].value, ws[c + '13'].value
        ws['B13'].value = 'Onderhoud per robot'; ws['B16'].value = 'Besparing middelen en water'
        for row in ws.iter_rows(min_row=30):
            for cel in row:
                if isinstance(cel.value, str) and cel.value.startswith('='):
                    cel.value = cel.value.replace('$E$13', '#X#').replace('$E$16', '$E$13').replace('#X#', '$E$16')
    wb.save(f'{out}/{naam}.xlsx')
print(json.dumps(list(V)))
