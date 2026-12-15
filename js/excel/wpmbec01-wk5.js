/* FM Atlas: Excel-oefening WPMBEC01 week 5 · sensitiviteitsanalyse en doelzoeken.
 * Bouwt voort op de casus van week 4 (schoonmaakrobots, zelfde pogingcode geeft dezelfde getallen).
 * Het basismodel staat met formules in het sjabloon. De student berekent de losse impact van twee
 * wijzigingen op TVT en NCW (zoals het werkcollege: kosten +15%, opbrengst −25%), zoekt met
 * Doelzoeken twee break-evenwaarden (NCW = 0) en maakt een grafiek met toelichting.
 * Bron: theoriecollege 5 "Versterken", dia 10-17.
 */
(function (root) {
  'use strict';
  const C = root.FAControle;
  const W4 = root.FAExcelOefeningen['wpmbec01-wk4'];
  const I4 = W4._intern;
  const ID = 'wpmbec01-wk5';
  const VERSIE = 1;
  const COLS = ['E', 'F', 'G', 'H', 'I', 'J'];
  const ONDERH = 0.15, INHUUR = 0.25;

  const genereer = seed => W4.genereer(seed);
  const model = p => W4.model(p);

  function antwoorden(p) {
    const m = model(p);
    const mA = model({ ...p, onderh: p.onderh * (1 + ONDERH) });
    const mB = model({ ...p, b2: p.b2 * (1 - INHUUR), b3: p.b3 * (1 - INHUUR) });
    const mAB = model({ ...p, onderh: p.onderh * (1 + ONDERH), b2: p.b2 * (1 - INHUUR), b3: p.b3 * (1 - INHUUR) });
    return {
      basis: { tvt: m.tvt, ncw: m.ncw },
      A: { tvt: mA.tvt, ncw: mA.ncw }, B: { tvt: mB.tvt, ncw: mB.ncw }, AB: { tvt: mAB.tvt, ncw: mAB.ncw },
      prijsMax: p.prijs + m.ncw / p.n,
      irr: C.irr(m.ks),
      pat: {
        A1: model({ ...p, onderh: p.onderh * ONDERH }).ncw,
        B1: model({ ...p, b3: p.b3 * (1 - INHUUR) }).ncw,
        B2: model({ ...p, b2: p.b2 * INHUUR, b3: p.b3 * INHUUR }).ncw,
        B3: model({ ...p, b2: p.b2 * (1 - INHUUR) }).ncw,
        D2: C.irr(m.ksTvt),
      },
    };
  }

  function casusTekst(p) {
    return [...W4.casusTekst(p),
      `Het model uit week 4 staat in het sjabloon al ingevuld. De controller twijfelt aan twee aannames: het onderhoudscontract kan bij verlenging ${ONDERH * 100}% duurder worden, en de besparing op inhuur valt misschien ${INHUUR * 100}% lager uit (in beide jaren met een besparing), omdat er af en toe toch uitzendkrachten nodig blijven.`];
  }
  const OPDRACHT = 'Het model van week 4 staat hieronder al ingevuld (basis). Versterk de businesscase. A en B: bereken de losse impact van elke wijziging op de TVT en de NCW: verander één gegeven tegelijk. Werk in een kopie van dit tabblad (rechtsklik op het tabblad > Verplaatsen of kopiëren > kopie maken), pas daar het gegeven aan en zet de uitkomsten met een celverwijzing in de gele cellen. C en D: zoek met Doelzoeken (Gegevens > Wat-als-analyse > Doelzoeken) de waarde waarbij de NCW precies € 0 is, zet de gevonden waarde in de gele cel en zet het gegeven daarna terug. Maak een staafgrafiek van de NCW bij Basis, A en B en schrijf een toelichting. Laat het basismodel en de labels in kolom B staan, sla op als .xlsx en upload het bestand op FM Atlas.';

  const LABEL = {
    gegevens: 'GEGEVENSTABEL', kasstroom: 'Kasstroom per jaar',
    tvtBasis: 'Terugverdientijd in jaren (basis)', ncwBasis: 'Netto contante waarde (basis)',
    basis: 'Basis', A: `A. Onderhoudscontract ${ONDERH * 100}% duurder`, B: `B. Besparing op inhuur ${INHUUR * 100}% lager`,
    C: 'C. Maximale aanschafprijs per robot bij NCW = € 0', D: 'D. Vermogenskostenvoet waarbij NCW = € 0',
    toelichting: 'GRAFIEK EN TOELICHTING',
  };

  // Plek van de rijen in het sjabloon: de terugval als de student een label heeft weggehaald
  const POS = { gegevens: 6, periode: 25, kasstroom: 33, tvtBasis: 38, ncwBasis: 39, basis: 42, A: 43, B: 44, C: 47, D: 48, toelichting: 50 };

  function sjabloon(p) {
    const S = root.FAXlsx.STYLE; const cells = {}; const merges = []; const rowHeights = {};
    const put = (a, v, s) => { cells[a] = { v, s }; };
    const fx = (a, f, s) => { cells[a] = { f, s }; };
    const kop = (r, tekst, extra = {}) => { put('B' + r, tekst, S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, extra[c] || '', S.kop)); };
    put('B1', 'Schoonmaakrobots bij Zorggroep Oosterveld · Excel-oefening week 5', S.titel);
    put('B2', `FM Atlas · fictieve casus · pogingcode ${p.seed}`, S.cursief);
    put('B3', casusTekst(p).join('\n\n'), S.cursief); merges.push('B3:J3'); rowHeights[3] = 330;
    put('B4', OPDRACHT, S.cursief); merges.push('B4:J4'); rowHeights[4] = 140;
    kop(6, LABEL.gegevens, { E: 'Gegevens', F: 'Toelichting' });
    I4.GEGEVENS.forEach(([k, label, toel, stijl], i) => {
      const r = 7 + i; put('B' + r, label);
      put('E' + r, I4.gegevensWaarde(p, k), stijl === 'euro' ? S.euro : stijl === 'pct' ? S.procent : 0);
      if (toel) put('F' + r, toel, S.cursief);
    });
    // Gegevens staan in E7..E22: n 7, prijs 8, inst 9, uren 10, tarief 11, sunk 12, mid 13, b2 14, b3 15, onderh 16, rest 17, afschr 18, rente 19, looptijd 20, vkv 21, norm 22
    kop(24, 'REKENMODEL (BASIS)');
    put('B25', 'Periode', S.vet); COLS.forEach((c, i) => put(c + 25, i, S.periode));
    put('B26', 'Besparing schoonmaakmiddelen en water'); COLS.slice(1).forEach(c => fx(c + 26, '$E$13', S.euro));
    put('B27', 'Besparing inhuur'); fx('G27', '$E$14', S.euro); ['H', 'I', 'J'].forEach(c => fx(c + 27, '$E$15', S.euro));
    put('B28', 'Restwaarde (aantal × restwaarde per robot)'); fx('J28', '$E$7*$E$17', S.euro);
    put('B29', 'Aanschaf robots (aantal × prijs)'); fx('E29', '$E$7*$E$8', S.euro);
    put('B30', 'Installatie en training'); fx('E30', '$E$9', S.euro);
    put('B31', 'Uren facilitair manager (uren × tarief)'); fx('E31', '$E$10*$E$11', S.euro);
    put('B32', 'Onderhoud (aantal × bedrag per robot)'); COLS.slice(1).forEach(c => fx(c + 32, '$E$7*$E$16', S.euro));
    put('B33', LABEL.kasstroom, S.vet); COLS.forEach(c => fx(c + 33, `SUM(${c}26:${c}28)-SUM(${c}29:${c}32)`, S.euro));
    put('B34', I4.LABEL.kasTvt, S.vet); COLS.forEach(c => fx(c + 34, c === 'J' ? 'J33-J28' : c + '33', S.euro));
    put('B35', I4.LABEL.cum, S.vet); fx('E35', 'E34', S.euro); COLS.slice(1).forEach((c, i) => fx(c + 35, `${COLS[i]}35+${c}34`, S.euro));
    kop(37, 'UITKOMSTEN (BASIS)');
    const n = 'COUNTIF(F35:J35,"<0")';
    put('B38', LABEL.tvtBasis, S.vet); fx('E38', `IFERROR(ROUND(${n}+(-INDEX(E35:J35,${n}+1))/INDEX(F34:J34,${n}+1),2),"niet binnen looptijd")`, 0);
    put('B39', LABEL.ncwBasis, S.vet); fx('E39', 'NPV($E$21,F33:J33)+E33', S.euro);
    kop(41, 'SENSITIVITEITSANALYSE', { E: 'TVT (jaren)', F: 'NCW', G: 'Verandering NCW' });
    put('B42', LABEL.basis, S.vet); fx('E42', 'E38', 0); fx('F42', 'E39', S.euro); put('G42', 0, S.euro);
    put('B43', LABEL.A, S.vet); put('E43', '', S.decInvul); put('F43', '', S.euroInvul); put('G43', '', S.euroInvul);
    put('B44', LABEL.B, S.vet); put('E44', '', S.decInvul); put('F44', '', S.euroInvul); put('G44', '', S.euroInvul);
    kop(46, 'DOELZOEKEN');
    put('B47', LABEL.C, S.vet); put('E47', '', S.euroInvul);
    put('B48', LABEL.D, S.vet); put('E48', '', S.pctInvul);
    kop(50, LABEL.toelichting);
    put('B51', 'Maak een staafgrafiek van de NCW bij Basis, A en B (F42:F44) en zet hem op dit tabblad. Licht hieronder toe: welke wijziging heeft de meeste invloed, voldoet de terugverdientijd dan nog aan de norm, en wat betekent dat voor de businesscase?', S.cursief);
    merges.push('B51:J51'); rowHeights[51] = 48;
    put('B52', '', S.tekstInvul); merges.push('B52:J56'); rowHeights[52] = 30;
    const blad = { name: 'Businesscase', cols: { A: 2, B: 46, C: 2, D: 2, E: 14, F: 14, G: 16, H: 14, I: 14, J: 14 }, cells, merges, rowHeights };
    const meta = { name: '_fa', hidden: true, cells: { A1: { v: 'fmatlas-excel' }, A2: { v: ID }, A3: { v: p.seed }, A4: { v: VERSIE } } };
    return root.FAXlsx.schrijf([blad, meta]);
  }

  const T = {
    BW: ['Het basismodel klopt niet meer', 'Heb je een gegeven in het basismodel veranderd en niet teruggezet?', 'Laat het basismodel staan en reken elke wat-als-vraag in een kopie van het tabblad. Dan blijft de basis je vergelijkingspunt.'],
    W1: ['Je hebt de gegevenstabel van de basis veranderd', 'Zet het gegeven terug naar de waarde uit de casus.', ''],
    AOK: ['A klopt: TVT en NCW bij duurder onderhoud', '', ''],
    BOK: ['B klopt: TVT en NCW bij een lagere besparing op inhuur', '', ''],
    L1: ['Je hebt beide wijzigingen tegelijk doorgerekend', 'De vraag is de losse impact van elke wijziging. Hoeveel gegevens verander je per wat-als-vraag?', 'Bij een sensitiviteitsanalyse verander je één gegeven tegelijk en laat je de rest gelijk. Alleen dan zie je welke aanname de meeste invloed heeft (dia 10-14).'],
    A0: ['Bij A is de NCW gelijk aan de basis', 'Heb je het onderhoud in je kopie echt veranderd, en verwijst de cel naar de kopie?', ''],
    A1: ['Het onderhoud is op 15% gezet in plaats van 15% hoger', '15% duurder betekent: het oude bedrag plus 15%.', 'Vermenigvuldig het onderhoud per robot met 1,15, niet met 0,15.'],
    B0: ['Bij B is de NCW gelijk aan de basis', 'Heb je de besparing in je kopie echt veranderd, en verwijst de cel naar de kopie?', ''],
    B1: ['Alleen de volle besparing op inhuur is verlaagd', 'Er zijn twee bedragen voor de besparing op inhuur. Geldt de daling voor allebei?', 'De besparing valt in beide jaren met een besparing 25% lager uit: verlaag zowel het bedrag van het eerste jaar na opzeggen als het volle bedrag.'],
    B3: ['Alleen de besparing van het eerste jaar is verlaagd', 'Er zijn twee bedragen voor de besparing op inhuur. Geldt de daling voor allebei?', 'Verlaag zowel het bedrag van het eerste jaar na opzeggen als het volle bedrag met 25%.'],
    B2: ['De besparing is op 25% gezet in plaats van 25% lager', '25% lager betekent: het oude bedrag min 25%.', 'Vermenigvuldig de besparing met 0,75, niet met 0,25.'],
    NX: ['De NCW klopt niet', 'Verander in je kopie alleen dit ene gegeven en kijk welke NCW het model dan geeft.', ''],
    TN: ['De TVT is niet opnieuw berekend', 'Je NCW is goed, maar de TVT is die van de basis. Verwijst de cel naar de TVT in je kopie?', ''],
    TX: ['De TVT klopt niet', 'Lees de TVT af in je kopie, na het veranderen van het gegeven.', ''],
    VX: ['De verandering van de NCW klopt niet', 'Verandering = NCW bij de wat-als-vraag min de NCW van de basis.', ''],
    VL: ['De verandering van de NCW ontbreekt', 'Vul de kolom Verandering NCW: NCW wat-als min NCW basis.', ''],
    AF: ['Tip: verwijs naar je kopie in plaats van te typen', 'Met een celverwijzing naar de kopie (bijvoorbeeld =\'Businesscase (2)\'!E39) blijft de tabel kloppen als je iets aanpast.', ''],
    LEEG: ['Nog niet ingevuld', 'Vul de gele cellen van deze rij.', ''],
    COK: ['C klopt: de maximale aanschafprijs per robot', '', ''],
    C1: ['Je hebt de totale aanschaf gegeven, niet de prijs per robot', 'De vraag is de prijs per robot.', 'Doelzoeken op het gegeven Aanschafprijs per robot geeft direct de prijs per robot. Deel je totaal door het aantal robots.'],
    C2: ['Je hebt de NCW gegeven, niet de aanschafprijs', 'De NCW is de ruimte die er is. Hoe hoog mag de prijs per robot dan worden?', 'Bij NCW = € 0 is de prijs per robot: huidige prijs + NCW ÷ aantal robots. Met Doelzoeken: doelcel de NCW, waarde 0, veranderende cel de aanschafprijs per robot.'],
    C3: ['De NCW is niet over de robots verdeeld', 'De extra ruimte geldt voor alle robots samen.', 'Prijs per robot bij NCW = € 0 = huidige prijs + NCW ÷ aantal robots.'],
    CX: ['C klopt niet', 'Doelzoeken: doelcel de NCW (basis), te bereiken waarde 0, veranderende cel de aanschafprijs per robot.', ''],
    DOK: ['D klopt: de vermogenskostenvoet waarbij de NCW € 0 is', '', ''],
    DP: ['Tip: geef de vermogenskostenvoet als percentage', 'Je waarde klopt, maar staat als heel getal. In Excel is 7% gelijk aan 0,07.', ''],
    D2: ['De restwaarde ontbreekt in je berekening van D', 'Doelzoek je op de NCW of op iets anders?', 'Zoek op de NCW van de basis: daarin telt de restwaarde mee.'],
    D3: ['D is de vermogenskostenvoet van de basis', 'Bij welke vermogenskostenvoet wordt de NCW precies € 0?', 'Doelzoeken: doelcel de NCW, te bereiken waarde 0, veranderende cel de vermogenskostenvoet. Zet daarna de oorspronkelijke waarde terug.'],
    DX: ['D klopt niet', 'Doelzoeken: doelcel de NCW (basis), te bereiken waarde 0, veranderende cel de vermogenskostenvoet.', ''],
    GOK: ['Er staat een grafiek in je bestand', '', ''],
    G0: ['Er staat geen grafiek in je bestand', 'Maak een staafgrafiek van de NCW bij Basis, A en B.', 'Selecteer B42:B44 en F42:F44 (met Ctrl of Cmd) en kies Invoegen > Grafiek > Staaf of Kolom.'],
    TL0: ['De toelichting ontbreekt', 'Schrijf onder de grafiek wat de uitkomsten betekenen.', 'Licht toe welke wijziging de meeste invloed heeft, of de TVT dan nog aan de norm voldoet en wat dat betekent voor de businesscase.'],
    TL1: ['Tip: noem welke wijziging de meeste invloed heeft', 'Dat is de kern van een sensitiviteitsanalyse.', 'Een analyse zegt pas iets als je benoemt welke aanname het kwetsbaarst is (dia 10).'],
    TL2: ['Tip: toets de TVT aan de norm', 'Voldoet de terugverdientijd bij A en B nog aan de norm van 4 jaar?', ''],
    TOK: ['De toelichting noemt de invloed en de norm', '', ''],
  };

  function controleer(wb, XLSX, bytes) {
    const meta = wb.Sheets['_fa'];
    if (!meta || !meta.A2 || meta.A2.v !== ID) return { fatal: 'Dit is niet het sjabloon van deze oefening. Download het sjabloon op deze pagina, werk daarin en upload dat bestand.' };
    const seed = +meta.A3.v; const p = genereer(seed); const a = antwoorden(p);
    const ws = wb.Sheets['Businesscase'];
    if (!ws) return { fatal: 'Ik vind het tabblad "Businesscase" niet meer. Laat het originele tabblad staan en werk in een kopie.', seed };
    const B = [];
    const say = (code, status, extra = {}) => { const [titel, hint, uitleg] = T[code]; B.push({ code, status, titel, hint, uitleg: extra.uitleg ?? uitleg, detail: extra.detail || '' }); };
    // Rijen terugvinden, ook als een label anders is geschreven of rijen zijn ingevoegd
    const rPer = C.periodeRij(ws, COLS) || POS.periode;
    const d = rPer - POS.periode;
    const W = (label, woorden, niet, k, extra = {}) => ({ label, woorden, niet, standaard: POS[k] + (POS[k] > POS.periode ? d : 0), ...extra });
    const rij = C.zoekRijen(ws, {
      gegevens: W(LABEL.gegevens, /^gegevens/, null, 'gegevens', { tot: rPer - 1 }),
      kasstroom: W(LABEL.kasstroom, /kasstroom|cash ?flow/, /tvt|terugverdien|cumul|contant/, 'kasstroom', { van: rPer + 1 }),
      tvtBasis: W(LABEL.tvtBasis, /terugverdien|tvt|btp/, /kasstroom|cumul/, 'tvtBasis', { van: rPer + 1 }),
      ncwBasis: W(LABEL.ncwBasis, /netto contante|ncw|nhw|npv/, null, 'ncwBasis', { van: rPer + 1 }),
      A: W(LABEL.A, /onderhoud/, null, 'A', { van: POS.ncwBasis + d + 1 }),
      B: W(LABEL.B, /inhuur/, null, 'B', { van: POS.ncwBasis + d + 1 }),
      C: W(LABEL.C, /aanschaf|prijs/, null, 'C', { van: POS.ncwBasis + d + 1 }),
      D: W(LABEL.D, /vermogenskosten|vkv|rente|irr|\bier\b/, null, 'D', { van: POS.ncwBasis + d + 1 }),
      basis: W(LABEL.basis, /^basis/, null, 'basis', { van: POS.ncwBasis + d + 1 }),
      toelichting: W(LABEL.toelichting, /toelichting|grafiek/, null, 'toelichting', { van: POS.ncwBasis + d + 1 }),
    });
    const basisNcwCel = C.cell(ws, 'E' + rij.ncwBasis);
    if (basisNcwCel.f && basisNcwCel.v === null) return { fatal: 'De formules hebben nog geen uitkomst in het bestand. Open het in Excel, laat het rekenen en sla het daar op als .xlsx.', seed };

    // ── Basis ──
    const veranderd = [];
    const gl = I4.GEGEVENS.map(([k, label], i) => ({ k, label, want: I4.gegevensWaarde(p, k), standaard: rij.gegevens + 1 + i }));
    veranderd.push(...C.gegevensRijen(ws, gl, rij.gegevens + 1, rij.gegevens + gl.length + 1).veranderd);
    if (veranderd.length) say('W1', 'let op', { detail: 'Veranderd: ' + veranderd.join(', ') + '.' });
    const tvtB = C.num(C.cell(ws, 'E' + rij.tvtBasis)), ncwB = C.num(basisNcwCel);
    if (!C.near(ncwB, a.basis.ncw, 2) || !C.near(tvtB, a.basis.tvt, 0.0101)) say('BW', 'fout', { detail: `Basis nu: TVT ${C.dec(tvtB)} jaar, NCW ${C.eur(ncwB)}. Hoort: TVT ${C.dec(a.basis.tvt)} jaar, NCW ${C.eur(a.basis.ncw)}.` });

    const tolN = 1 + 0.0001 * Math.abs(a.basis.ncw) + 5;
    // ── A en B ──
    function watAls(sleutel, goed, patronen) {
      const r = rij[sleutel];
      const tc = C.cell(ws, 'E' + r), nc = C.cell(ws, 'F' + r), vc = C.cell(ws, 'G' + r);
      const tv = C.num(tc), nv = C.num(nc), vv = C.num(vc);
      if (nv === null && tv === null && !tc.fout && !(typeof tc.v === 'string' && tc.v.trim())) { say('LEEG', 'fout', { detail: LABEL[sleutel] + '.' }); return; }
      const fouten = [];
      let ncwOk = C.near(nv, goed.ncw, tolN);
      if (!ncwOk) {
        const hit = patronen.find(([, v]) => C.near(nv, v, tolN));
        if (hit) fouten.push([hit[0], `Jouw NCW: ${C.eur(nv)}.`]);
        else fouten.push(['NX', `Jouw NCW: ${C.eur(nv)}.`, `Goed is ${C.eur(goed.ncw)}.`]);
      }
      // TVT; bij geen terugverdienen binnen de looptijd is een foutmelding of tekst als "niet" ook goed
      const tekst = typeof tc.v === 'string' ? C.norm(tc.v) : '';
      // Niet terugverdiend binnen de looptijd: elke tekst ("niet binnen looptijd", "nooit", "n.v.t.", "5+"), een foutmelding of een getal boven 5 is goed
      const tvtOk = goed.tvt === null ? (tc.fout || (tv === null && tekst.length > 0) || (tv !== null && tv > 5)) : C.near(tv, goed.tvt, 0.0101);
      const metAB = fouten.some(f => f[0] !== 'NX'); // bekende oorzaak: de TVT wijkt dan vanzelf ook af
      if (!tvtOk && !metAB) {
        if (ncwOk && C.near(tv, a.basis.tvt, 0.0101)) fouten.push(['TN', '']);
        else fouten.push(['TX', `Jouw TVT: ${tv === null ? (tekst || 'leeg') : C.dec(tv)}.`, goed.tvt === null ? 'Met deze wijziging is de investering binnen vijf jaar niet terugverdiend. De formule in het sjabloon toont dan "niet binnen looptijd"; verwijs naar die cel in je kopie of schrijf het zelf in de cel.' : `Goed is ${C.dec(goed.tvt)} jaar.`]);
      }
      if (vv === null) { if (ncwOk) say('VL', 'let op', { detail: LABEL[sleutel] + '.' }); }
      else if (!C.near(Math.abs(vv), Math.abs(goed.ncw - a.basis.ncw), tolN) && !(nv !== null && C.near(Math.abs(vv), Math.abs(nv - a.basis.ncw), tolN)) && !(nv !== null && ncwB !== null && C.near(Math.abs(vv), Math.abs(nv - ncwB), tolN))) fouten.push(['VX', `Jouw verandering: ${C.eur(vv)}.`, `Goed is ${C.eur(goed.ncw - a.basis.ncw)}.`]);
      if (!fouten.length) say(sleutel === 'A' ? 'AOK' : 'BOK', 'goed');
      fouten.forEach(([code, detail, uitleg]) => say(code, 'fout', { detail: (code === 'TN' || code === 'TX' || code === 'NX' || code === 'VX' ? LABEL[sleutel] + '. ' : '') + (detail || ''), ...(uitleg ? { uitleg } : {}) }));
      if (!nc.f && nv !== null) return 'getypt';
      return null;
    }
    const gA = watAls('A', a.A, [['L1', a.AB.ncw], ['A1', a.pat.A1], ['A0', a.basis.ncw]]);
    const gB = watAls('B', a.B, [['L1', a.AB.ncw], ['B1', a.pat.B1], ['B3', a.pat.B3], ['B2', a.pat.B2], ['B0', a.basis.ncw]]);
    if (gA || gB) say('AF', 'tip');
    // Dubbele melding "beide tegelijk" bij A en B samenvoegen
    const l1 = B.filter(b => b.code === 'L1'); if (l1.length > 1) B.splice(B.indexOf(l1[1]), 1);

    // ── C: maximale prijs per robot ──
    const cv = C.num(C.cell(ws, 'E' + rij.C));
    if (cv === null) say('LEEG', 'fout', { detail: LABEL.C + '.' });
    else if (C.near(cv, a.prijsMax, 10)) say('COK', 'goed');
    else if (C.near(cv, a.prijsMax * p.n, 10 * p.n)) say('C1', 'fout', { detail: `Jouw waarde: ${C.eur(cv)}.` });
    else if (C.near(cv, a.basis.ncw, 10)) say('C2', 'fout', { detail: `Jouw waarde: ${C.eur(cv)}.` });
    else if (C.near(cv, p.prijs + a.basis.ncw, 10)) say('C3', 'fout', { detail: `Jouw waarde: ${C.eur(cv)}.` });
    else say('CX', 'fout', { detail: `Jouw waarde: ${C.eur(cv)}.`, uitleg: `Goed is ${C.eur(a.prijsMax)} per robot.` });

    // ── D: vermogenskostenvoet bij NCW = 0 ──
    let dv = C.num(C.cell(ws, 'E' + rij.D));
    const pct = x => (x === null ? '–' : C.dec(x * 100) + '%');
    if (dv === null) say('LEEG', 'fout', { detail: LABEL.D + '.' });
    else {
      let alsGetal = false;
      if (dv > 1.5 && a.irr !== null && C.near(dv / 100, a.irr, 0.0005)) { dv /= 100; alsGetal = true; }
      if (a.irr !== null && C.near(dv, a.irr, 0.0005)) { say('DOK', 'goed'); if (alsGetal) say('DP', 'tip'); }
      else if (a.pat.D2 !== null && C.near(dv, a.pat.D2, 0.0005)) say('D2', 'fout', { detail: `Jouw waarde: ${pct(dv)}.` });
      else if (C.near(dv, p.vkv / 100, 1e-6)) say('D3', 'fout', { detail: `Jouw waarde: ${pct(dv)}.` });
      else say('DX', 'fout', { detail: `Jouw waarde: ${pct(dv)}.`, uitleg: `Goed is ${pct(a.irr)}.` });
    }

    // ── Grafiek en toelichting ──
    const g = C.heeftGrafiek(bytes);
    if (g === true) say('GOK', 'goed'); else if (g === false) say('G0', 'fout');
    if (rij.toelichting) {
      let tekst = '';
      // Ook naast of onder de grafiek: rijen tot 40 onder de kop, kolommen B tot en met Z
      const kolommen = Array.from({ length: 25 }, (_, i) => C.colLetter(i + 2));
      for (let r = rij.toelichting + 1; r <= rij.toelichting + 40; r++) for (const c of kolommen) { const cel = C.cell(ws, c + r); if (typeof cel.v === 'string' && !cel.v.startsWith('Maak een staafgrafiek')) tekst += ' ' + cel.v; }
      const t = C.norm(tekst);
      if (t.length < 40) say('TL0', 'fout');
      else {
        // Ruim in woorden: "B weegt het zwaarst", "de NCW daalt het meest bij A", "A raakt de NCW harder"
        const invloed = /(meest|meeste|grootst|groter|sterkst|sterker|zwaarst|zwaarder|minst|kleinst|meer|minder|grote|kleine) .{0,30}(invloed|impact|effect|gevolg|verschil|daling|verandering)|(invloed|impact|effect|gevolg|verschil|daling|verandering) .{0,30}(meest|grootst|groter|sterkst|sterker|zwaarst|zwaarder|kleinst|kleiner)|gevoelig|kwetsbaar|zwaarder|zwaarst|harder|het meest|het minst|het sterkst/.test(t);
        const norm = /\bnorm|\beis\b|vereist|gewenst|maxim|termijn|(4|vier)(,0+)? jaar|terugverdien|\btvt\b|\bbtp\b/.test(t);
        if (!invloed) say('TL1', 'tip');
        if (!norm) say('TL2', 'tip');
        if (invloed && norm) say('TOK', 'goed');
      }
    }
    return { seed, p, model: model(p), bevindingen: B };
  }

  function uitwerking(p) {
    const a = antwoorden(p);
    const tvt = x => (x === null ? 'niet binnen 5 jaar' : C.dec(x) + ' jaar');
    return {
      kop: 'Wat als', kolommen: ['TVT', 'NCW', 'Verandering NCW'],
      rijen: [
        { label: 'Basis', waarden: [tvt(a.basis.tvt), a.basis.ncw, '–'] },
        { label: LABEL.A, waarden: [tvt(a.A.tvt), a.A.ncw, a.A.ncw - a.basis.ncw] },
        { label: LABEL.B, waarden: [tvt(a.B.tvt), a.B.ncw, a.B.ncw - a.basis.ncw] },
      ],
      regels: [
        `C. Maximale aanschafprijs per robot bij NCW = € 0: ${C.eur(a.prijsMax)} (nu ${C.eur(p.prijs)}; huidige prijs + NCW ÷ ${p.n} robots).`,
        `D. Vermogenskostenvoet waarbij NCW = € 0: ${a.irr === null ? '–' : C.dec(a.irr * 100) + '%'} (nu ${p.vkv}%).`,
        `Meeste invloed: ${Math.abs(a.A.ncw - a.basis.ncw) > Math.abs(a.B.ncw - a.basis.ncw) ? 'A, het duurdere onderhoud' : 'B, de lagere besparing op inhuur'}. Norm terugverdientijd: maximaal ${I4.NORM} jaar.`,
      ],
      niet: [],
    };
  }

  root.FAExcelOefeningen[ID] = {
    id: ID, titel: 'Sensitiviteitsanalyse en doelzoeken', week: 5, vak: 'facilitaire-economie-veranderingen',
    bestandsnaam: p => `FM Atlas week 5 schoonmaakrobots ${p.seed}.xlsx`,
    nieuweCode: C.nieuweCode, genereer, model, casusTekst, opdracht: OPDRACHT, sjabloon, controleer, uitwerking, antwoorden,
    stappen: ['Download het sjabloon. Het model van week 4 staat er al in, met formules.', 'Reken de wat-als-vragen door in een kopie van het tabblad, gebruik Doelzoeken voor C en D, en maak een grafiek met toelichting.', 'Sla op als Excel-werkmap (.xlsx) en upload het bestand hieronder. Je krijgt per onderdeel feedback.'],
  };
})(typeof window !== 'undefined' ? window : globalThis);
