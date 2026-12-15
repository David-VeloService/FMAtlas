/* FM Atlas: Excel-oefening WPMBEC01 week 4 · terugverdientijd (BTP) en netto contante waarde.
 * Fictieve tweelingcasus met de opbouw van de CentraZorg-opdracht: een al betaald onderzoek, een
 * contract dat pas aan het einde van jaar 1 opzegbaar is, eigen projecturen, een restwaarde, en
 * afschrijving en rente als valkuil. De getallen hangen af van een pogingcode (seed).
 * Regels uit theoriecollege 4 "Doen": TVT met cumulatieve kasstroom zonder restwaarde, deel van
 * het jaar = restbedrag / kasstroom van dat jaar; NCW = som contante kasstromen min investering,
 * restwaarde telt mee; afschrijving, rente en aflossing zijn geen kasstroom.
 */
(function (root) {
  'use strict';
  const C = root.FAControle;
  const ID = 'wpmbec01-wk4';
  const VERSIE = 1;
  const NORM = 4;
  const LOOPTIJD = 5;
  const TARIEF = 50;
  const COLS = ['E', 'F', 'G', 'H', 'I', 'J']; // periode 0 t/m 5

  // ── Toeval met pogingcode ──
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const nieuweCode = () => 100000 + Math.floor(Math.random() * 900000);

  // ── Rekenen ──
  function tvt(ks) {
    let cum = ks[0];
    if (cum >= 0) return 0;
    for (let n = 1; n < ks.length; n++) {
      if (cum + ks[n] >= 0) return (n - 1) + (-cum) / ks[n];
      cum += ks[n];
    }
    return null;
  }
  const cumul = ks => ks.reduce((acc, k, i) => (acc.push((i ? acc[i - 1] : 0) + k), acc), []);
  const ncw = (ks, r) => ks.reduce((s, k, t) => s + k / Math.pow(1 + r, t), 0);

  function model(p) {
    const inv = p.n * p.prijs + p.inst + p.uren * TARIEF;
    const ks = [-inv];
    for (let t = 1; t <= LOOPTIJD; t++) {
      const inhuur = t === 1 ? 0 : t === 2 ? p.b2 : p.b3;
      ks.push(p.mid + inhuur - p.n * p.onderh + (t === LOOPTIJD ? p.n * p.rest : 0));
    }
    const ksTvt = ks.slice(); ksTvt[LOOPTIJD] -= p.n * p.rest;
    const r = p.vkv / 100;
    const n = ncw(ks, r);
    return { inv, ks, ksTvt, cum: cumul(ksTvt), tvt: tvt(ksTvt), ncw: n, cw: n + inv, r };
  }

  function genereer(seed) {
    const rand = rng(seed);
    const pick = (lo, hi, step) => lo + step * Math.floor(rand() * (Math.round((hi - lo) / step) + 1));
    for (let poging = 0; poging < 500; poging++) {
      const n = pick(4, 8, 1);
      const p = {
        n, prijs: pick(9000, 14000, 500), inst: pick(2500, 6000, 500), uren: pick(40, 120, 20),
        sunk: pick(2000, 5000, 500), mid: pick(1000, 3000, 250), onderh: pick(400, 900, 50),
        rest: pick(500, 1500, 250), vkv: pick(4, 9, 1),
      };
      p.b3 = Math.round(n * pick(3500, 7000, 250) / 500) * 500;
      p.b2 = Math.round(p.b3 * (0.55 + 0.25 * rand()) / 500) * 500;
      p.afschr = Math.round(p.n * (p.prijs - p.rest) / LOOPTIJD);
      p.rente = Math.round(p.n * p.prijs * 0.04);
      const m = model(p);
      if (m.tvt === null || m.tvt < 2.2 || m.tvt > 4.8) continue;
      const frac = m.tvt % 1;
      if (frac < 0.08 || frac > 0.92) continue;
      if (Math.abs(m.ncw) < 500) continue;
      p.seed = seed;
      return p;
    }
    throw new Error('Geen geldige casus voor code ' + seed);
  }

  // ── Teksten ──
  const eur = C.eur;
  function casusTekst(p) {
    return [
      `Zorggroep Oosterveld (fictief) wil op haar locaties ${p.n} schoonmaakrobots inzetten voor de gangen en de algemene ruimtes. Een robot kost ${eur(p.prijs)}. Installatie en training van het personeel kosten eenmalig ${eur(p.inst)}. De facilitair manager begeleidt het project zelf en schat daarvoor ${p.uren} uur à ${eur(TARIEF)} in; die uren neem je mee als uitgave in jaar 0. Vorig jaar is al een haalbaarheidsonderzoek gedaan van ${eur(p.sunk)}; die factuur is betaald.`,
      `Met de robots bespaart de zorggroep vanaf jaar 1 ${eur(p.mid)} per jaar op schoonmaakmiddelen en water. De grootste besparing zit in de inhuur van uitzendkrachten, maar het contract met het uitzendbureau is pas aan het einde van jaar 1 opzegbaar. In het eerste jaar na het opzeggen is de besparing op inhuur ${eur(p.b2)}, daarna ${eur(p.b3)} per jaar, omdat het personeel dan goed met de robots werkt. Het onderhoudscontract kost ${eur(p.onderh)} per robot per jaar.`,
      `De robots worden in vijf jaar afgeschreven (${eur(p.afschr)} per jaar) en gefinancierd met een lening waarover ${eur(p.rente)} rente per jaar wordt betaald. Na vijf jaar neemt de leverancier de robots terug voor ${eur(p.rest)} per stuk. De zorggroep rekent met een vermogenskostenvoet van ${p.vkv}% en wil dat een investering zich in maximaal ${NORM} jaar terugverdient.`,
    ];
  }
  const OPDRACHT = 'Maak het financiële model in dit tabblad. De gegevenstabel is ingevuld; vul het rekenmodel in de gele cellen met formules en celverwijzingen naar de gegevenstabel. Neem alleen kasstromen op die bij deze investering horen en werk met eindejaars geldstromen. Bereken de terugverdientijd (BTP) in jaren op 2 decimalen, zonder restwaarde en met een gelijke verdeling van de kasstromen over het jaar. Bereken de NCW, met de hand of met de functie NHW (in Engelstalige Excel: NPV). Schrijf onderaan een conclusie: toets de terugverdientijd aan de norm en zeg wat de NCW betekent. Aannames zet je in de tabel Aannames. Laat de labels in kolom B staan, sla op als .xlsx en upload het bestand op FM Atlas.';

  // Gegevenstabel: [sleutel, label, eenheid/toelichting, stijl]
  const GEGEVENS = [
    ['n', 'Aantal robots', 'stuks', 'num'],
    ['prijs', 'Aanschafprijs per robot', '', 'euro'],
    ['inst', 'Installatie en training (eenmalig)', '', 'euro'],
    ['uren', 'Uren facilitair manager voor het project', 'uur, als uitgave in jaar 0', 'num'],
    ['tarief', 'Uurtarief facilitair manager', '', 'euro'],
    ['sunk', 'Haalbaarheidsonderzoek (vorig jaar betaald)', '', 'euro'],
    ['mid', 'Besparing schoonmaakmiddelen en water per jaar', 'vanaf jaar 1', 'euro'],
    ['b2', 'Besparing inhuur, eerste jaar na opzeggen', 'contract opzegbaar eind jaar 1', 'euro'],
    ['b3', 'Besparing inhuur per jaar, daarna', '', 'euro'],
    ['onderh', 'Onderhoudscontract per robot per jaar', '', 'euro'],
    ['rest', 'Restwaarde per robot na 5 jaar', '', 'euro'],
    ['afschr', 'Afschrijving per jaar', 'volgens de boekhouding', 'euro'],
    ['rente', 'Rente op de lening per jaar', '', 'euro'],
    ['looptijd', 'Looptijd', 'jaar', 'num'],
    ['vkv', 'Vermogenskostenvoet', '', 'pct'],
    ['norm', 'Norm terugverdientijd (maximaal)', 'jaar', 'num'],
  ];
  const gegevensWaarde = (p, k) => ({ tarief: TARIEF, looptijd: LOOPTIJD, norm: NORM, vkv: p.vkv / 100 })[k] ?? p[k];

  const LABEL = {
    periode: 'Periode',
    kasstroom: 'Kasstroom per jaar',
    kasTvt: 'Kasstroom voor de TVT (zonder restwaarde)',
    cum: 'Cumulatieve kasstroom (voor de TVT)',
    cwJaar: 'Contante waarde per jaar',
    tvt: 'Terugverdientijd in jaren',
    cw: 'Contante waarde kasstromen jaar 1 t/m 5',
    ncw: 'Netto contante waarde',
    conclusie: 'CONCLUSIE',
    gegevens: 'GEGEVENSTABEL',
  };

  // Plek van de rijen in het sjabloon: de laatste terugval als de student een label heeft weggehaald
  const POS = { gegevens: 6, periode: 30, kasstroom: 45, kasTvt: 46, cum: 47, cwJaar: 48, uitkomsten: 50, tvt: 51, cw: 52, ncw: 53, conclusie: 55 };

  // Labels precies zoals het sjabloon ze schrijft (met toevoeging)
  const VOL = { cwJaar: LABEL.cwJaar + ' (niet nodig als je NHW gebruikt)', tvt: LABEL.tvt + ' (2 decimalen)' };

  // ── Sjabloon ──
  function sjabloon(p) {
    const S = root.FAXlsx.STYLE; const cells = {}; const merges = []; const rowHeights = {};
    const put = (a, v, s) => { cells[a] = { v, s }; };
    put('B1', 'Schoonmaakrobots bij Zorggroep Oosterveld · Excel-oefening week 4', S.titel);
    put('B2', `FM Atlas · fictieve casus · pogingcode ${p.seed}`, S.cursief);
    put('B3', casusTekst(p).join('\n\n'), S.cursief); merges.push('B3:J3'); rowHeights[3] = 270;
    put('B4', OPDRACHT, S.cursief); merges.push('B4:J4'); rowHeights[4] = 120;

    let r = 6;
    put('B' + r, LABEL.gegevens, S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, c === 'E' ? 'Gegevens' : c === 'F' ? 'Toelichting' : '', S.kop));
    r++;
    for (const [k, label, toel, stijl] of GEGEVENS) {
      put('B' + r, label);
      put('E' + r, gegevensWaarde(p, k), stijl === 'euro' ? S.euro : stijl === 'pct' ? S.procent : 0);
      if (toel) put('F' + r, toel, S.cursief);
      r++;
    }
    r++;
    put('B' + r, 'AANNAMES', S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, '', S.kop)); r++;
    for (let i = 0; i < 3; i++, r++) { put('B' + r, '', S.tekstInvul); merges.push(`B${r}:J${r}`); }
    r++;
    put('B' + r, 'REKENMODEL', S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, '', S.kop)); r++;
    put('B' + r, LABEL.periode, S.vet); COLS.forEach((c, i) => put(c + r, i, S.periode)); r++;
    put('B' + r, 'Ontvangsten en besparingen:', S.vet); r++;
    for (let i = 0; i < 5; i++, r++) { put('B' + r, '', S.invul); COLS.forEach(c => put(c + r, '', S.euroInvul)); }
    put('B' + r, 'Uitgaven:', S.vet); r++;
    for (let i = 0; i < 6; i++, r++) { put('B' + r, '', S.invul); COLS.forEach(c => put(c + r, '', S.euroInvul)); }
    r++;
    for (const k of ['kasstroom', 'kasTvt', 'cum', 'cwJaar']) {
      put('B' + r, VOL[k] || LABEL[k], S.vet);
      COLS.forEach(c => put(c + r, '', S.euroInvul)); r++;
    }
    r++;
    put('B' + r, 'UITKOMSTEN', S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, '', S.kop)); r++;
    put('B' + r, VOL.tvt, S.vet); put('E' + r, '', S.decInvul); r++;
    put('B' + r, LABEL.cw, S.vet); put('E' + r, '', S.euroInvul); r++;
    put('B' + r, LABEL.ncw, S.vet); put('E' + r, '', S.euroInvul); r++;
    r++;
    put('B' + r, LABEL.conclusie, S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, '', S.kop)); r++;
    put('B' + r, '', S.tekstInvul); merges.push(`B${r}:J${r + 4}`); rowHeights[r] = 30;

    const blad = { name: 'Businesscase', cols: { A: 2, B: 46, C: 2, D: 2, E: 14, F: 14, G: 14, H: 14, I: 14, J: 14 }, cells, merges, rowHeights };
    const meta = { name: '_fa', hidden: true, cells: { A1: { v: 'fmatlas-excel' }, A2: { v: ID }, A3: { v: p.seed }, A4: { v: VERSIE } } };
    return root.FAXlsx.schrijf([blad, meta]);
  }

  // ── Foutpatronen voor de terugverdientijd en de NCW, op een gegeven kasstroomrij ──
  function tvtPatronen(ksTvt, ksVol) {
    const out = [];
    const goed = tvt(ksTvt);
    const add = (code, v) => { if (v !== null && Number.isFinite(v)) out.push({ code, v }); };
    add('T1', tvt(ksVol));
    if (goed !== null) { add('T2', Math.floor(goed)); add('T2', Math.ceil(goed)); add('T5', goed + 1); add('T7', Math.round(goed * 10) / 10); }
    const gem = ksTvt.slice(1).reduce((a, b) => a + b, 0) / (ksTvt.length - 1);
    add('T3', -ksTvt[0] / gem);
    const gemVol = ksVol.slice(1).reduce((a, b) => a + b, 0) / (ksVol.length - 1);
    add('T3', -ksTvt[0] / gemVol);
    // T4: deel van het jaar met de cumulatieve stand in plaats van de kasstroom van dat jaar
    let cum = ksTvt[0];
    for (let n = 1; n < ksTvt.length; n++) { if (cum + ksTvt[n] >= 0) { add('T4', (n - 1) + (-cum) / (cum + ksTvt[n])); break; } cum += ksTvt[n]; }
    // T6: negatieve jaren na jaar 0 overgeslagen
    const zonderNeg = ksTvt.map((k, i) => (i > 0 && k < 0 ? 0 : k));
    if (zonderNeg.some((k, i) => k !== ksTvt[i])) add('T6', tvt(zonderNeg));
    return out;
  }
  function ncwPatronen(ks, ksTvt, r) {
    const inv = -ks[0]; const out = [];
    const add = (code, v) => { if (Number.isFinite(v)) out.push({ code, v }); };
    const n1 = ks.reduce((s, k, t) => s + k / Math.pow(1 + r, t + 1), 0);
    add('N1', n1);
    add('N2', ks.reduce((s, k, t) => s + (t ? k / Math.pow(1 + r * 100, t) : k), 0));
    add('N3', ncw(ksTvt, r));
    add('N4', ks.reduce((a, b) => a + b, 0));
    add('N5', ncw(ks, r) + inv);
    add('N6', n1 - inv);
    add('N7', ks.reduce((s, k, t) => s + (t ? k / Math.pow(1 + r, t - 1) : k), 0));
    return out;
  }

  // ── Teksten van de bevindingen ──
  const T = {
    K0: ['De investering staat niet als uitgave in jaar 0', 'Een investering is geld dat de organisatie uitgeeft. Welk teken hoort daar dan bij?', 'In jaar 0 hoort de initiële uitgave als negatief bedrag: aanschaf van de robots, installatie en training, en de uren van de facilitair manager.'],
    K1: ['Het haalbaarheidsonderzoek telt mee', 'Kijk nog eens wanneer het haalbaarheidsonderzoek betaald is. Verandert die uitgave door het besluit over de robots?', 'Het onderzoek is vorig jaar al betaald. Of de robots er nu komen of niet, dat geld is weg. Zo\'n al gedane uitgave (sunk cost) hoort niet in de kasstromen van de businesscase.'],
    K2: ['Afschrijving staat als uitgave in de kasstroom', 'Gaat er bij afschrijving echt geld de deur uit?', 'Afschrijving is een kostenpost uit de boekhouding, geen uitgave. Het geld ging de deur uit bij de aanschaf in jaar 0. Tel je de afschrijving ook mee, dan reken je de robots twee keer.'],
    K3: ['Rente staat als uitgave in de kasstroom', 'Hoort de financiering bij de kasstromen van het project zelf?', 'Rente en aflossing zijn secundaire geldstromen: ze gaan over hoe je de investering betaalt, niet over wat het project oplevert. In de businesscase laat je ze weg (theoriecollege 4, dia 13). De tijdwaarde van geld zit al in de vermogenskostenvoet.'],
    K4: ['De besparing op inhuur begint te vroeg', 'Lees nog eens wanneer het contract met het uitzendbureau opzegbaar is.', 'Het contract is pas aan het einde van jaar 1 opzegbaar. In jaar 1 betaal je de uitzendkrachten dus nog: de besparing op inhuur begint in jaar 2 (het eerste jaar na opzeggen) en wordt pas daarna het volle bedrag.'],
    K5: ['De restwaarde ontbreekt in het laatste jaar', 'Wat gebeurt er met de robots aan het einde van jaar 5?', 'De leverancier neemt de robots terug: dat is een ontvangst in het laatste jaar (aantal robots × restwaarde per robot). Bij de NCW tel je die mee; alleen bij de terugverdientijd laat je hem weg.'],
    K6: ['De uren van de facilitair manager ontbreken in jaar 0', 'Welke eenmalige uitgaven noemt de casus nog meer, naast de robots zelf?', 'De casus zegt dat je de uren van de facilitair manager meeneemt als uitgave in jaar 0: uren × uurtarief.'],
    K7: ['Installatie en training ontbreken in jaar 0', 'Welke eenmalige uitgaven noemt de casus nog meer, naast de robots zelf?', 'Installatie en training zijn een eenmalige uitgave in jaar 0.'],
    K8: ['De aanschaf is niet vermenigvuldigd met het aantal robots', 'Hoeveel robots koopt de zorggroep?', 'De prijs in de gegevenstabel is per robot. De investering is aantal × prijs per robot.'],
    K9: ['De besparing op schoonmaakmiddelen en water ontbreekt', 'Welke besparingen noemt de casus vanaf jaar 1?', 'Vanaf jaar 1 bespaart de zorggroep elk jaar op schoonmaakmiddelen en water. Die hoort in alle vijf jaren.'],
    K10: ['Het onderhoudscontract ontbreekt', 'Welke jaarlijkse uitgaven horen bij de robots?', 'Het onderhoudscontract is een jaarlijkse uitgave in jaar 1 tot en met 5: aantal robots × bedrag per robot.'],
    K11: ['Het onderhoud is niet vermenigvuldigd met het aantal robots', 'Het onderhoudsbedrag in de gegevenstabel geldt per robot.', 'Het onderhoud per jaar is aantal robots × bedrag per robot.'],
    K12: ['De restwaarde is niet vermenigvuldigd met het aantal robots', 'De restwaarde in de gegevenstabel geldt per robot.', 'De ontvangst in jaar 5 is aantal robots × restwaarde per robot.'],
    K13: ['De besparing op inhuur klopt niet over de jaren', 'Er zijn twee bedragen voor de inhuur: het eerste jaar na opzeggen en de jaren daarna. Welke hoort in welk jaar?', 'Jaar 1: nog geen besparing op inhuur (het contract loopt). Jaar 2: het bedrag voor het eerste jaar na opzeggen. Jaar 3 tot en met 5: het volle bedrag.'],
    KX: ['Een of meer kasstromen wijken af', 'Vergelijk per jaar wat er binnenkomt en wat er uitgaat met de casus.', ''],
    KOK: ['Je kasstromen kloppen', '', ''],
    TR: ['De kasstroom voor de TVT klopt niet', 'Deze rij is je kasstroom per jaar, maar dan zonder restwaarde.', ''],
    CR: ['De cumulatieve kasstroom klopt niet', 'Elk jaar is de stand van vorig jaar plus de kasstroom van dit jaar, en je begint bij jaar 0.', ''],
    T0: ['De terugverdientijd klopt', '', ''],
    TD: ['Je terugverdientijd volgt uit je eigen kasstromen', 'De berekening van de terugverdientijd zelf is goed; de fout zit in de kasstromen erboven.', ''],
    T1: ['De restwaarde telt mee in de terugverdientijd', 'Welke rij gebruik je voor de terugverdientijd: met of zonder restwaarde?', 'Bij de terugverdientijd laat je de restwaarde weg: je wilt weten hoe snel het project de investering terugverdient met wat het jaarlijks oplevert. Bij de NCW tel je de restwaarde wel mee.'],
    T2: ['De terugverdientijd is afgerond op hele jaren', 'In welk jaar gaat de cumulatieve kasstroom van min naar plus, en welk deel van dat jaar heb je nodig?', 'Een antwoord in hele jaren is te grof. Zoek het jaar waarin de stand van min naar plus gaat en reken het deel van dat jaar uit: restbedrag ÷ kasstroom van dat jaar.'],
    T3: ['De terugverdientijd is berekend met een gemiddelde kasstroom', 'Zijn de kasstromen elk jaar even groot?', 'Investering ÷ jaarlijkse kasstroom mag alleen bij gelijke kasstromen. Hier verschillen ze per jaar, dus tel je cumulatief op en reken je het deel van het laatste jaar uit (dia 21).'],
    T4: ['Het deel van het jaar is gedeeld door de verkeerde kasstroom', 'Waardoor deel je het restbedrag: door de cumulatieve stand of door de kasstroom van dat jaar?', 'Deel van het jaar = restbedrag na het vorige jaar ÷ de kasstroom van het jaar waarin je het terugverdient (dia 21 en 24). Niet door de cumulatieve stand aan het einde van dat jaar.'],
    T5: ['De terugverdientijd is een jaar te lang', 'Tel nog eens hoeveel hele jaren er voorbij zijn vóór het jaar waarin je het terugverdient.', 'Gaat de stand in jaar n van min naar plus, dan zijn er n − 1 hele jaren voorbij. De terugverdientijd is (n − 1) + restbedrag ÷ kasstroom van jaar n.'],
    T6: ['Een negatieve kasstroom is overgeslagen', 'Kijk naar jaar 1: is de kasstroom daar positief?', 'Een jaar met een negatieve kasstroom vergroot het bedrag dat je nog moet terugverdienen. Je telt elk jaar mee in de cumulatieve stand, ook als het negatief is.'],
    T7: ['De terugverdientijd staat op 1 decimaal', 'De opdracht vraagt 2 decimalen.', 'Rond af op 2 decimalen, bijvoorbeeld met AFRONDEN(...;2), of laat de celopmaak 2 decimalen tonen.'],
    TF: ['De terugverdientijd is ingetypt', 'Laat Excel het uitrekenen met een formule die naar je cumulatieve kasstroom verwijst.', 'De opdracht vraagt dat je met formules werkt, zodat het model meebeweegt als een gegeven verandert.'],
    TL: ['De terugverdientijd ontbreekt', 'Vul de gele cel bij de terugverdientijd.', ''],
    TX: ['De terugverdientijd klopt niet', 'Zoek het jaar waarin de cumulatieve kasstroom van min naar plus gaat en reken het deel van dat jaar uit.', ''],
    N0: ['De NCW klopt', '', ''],
    ND: ['Je NCW volgt uit je eigen kasstromen', 'De NCW-berekening zelf is goed; de fout zit in de kasstromen erboven.', ''],
    N1: ['Jaar 0 staat binnen de NHW-functie', 'Welke jaren zet je in de NHW-functie?', 'NHW gaat ervan uit dat de eerste waarde aan het einde van jaar 1 valt. Neem je jaar 0 mee in het bereik, dan verdisconteert Excel de investering een jaar. Zet alleen jaar 1 tot en met 5 in NHW en trek de investering er daarna af: =NHW(vkv;F..:J..) + E.. (jaar 0 is al negatief).'],
    N2: ['De vermogenskostenvoet staat als heel getal', 'Wat vul je in als rente: 6 of 6%?', 'Excel rekent met 6% = 0,06. Vul je 6 in, dan rekent NHW met 600% en wordt bijna alles weggedisconteerd.'],
    N3: ['De restwaarde ontbreekt in de NCW', 'Welke kasstroomrij gebruik je voor de NCW?', 'Bij de NCW tel je de restwaarde wel mee: het is een ontvangst in jaar 5. Gebruik de rij Kasstroom per jaar, niet de rij voor de TVT.'],
    N4: ['De kasstromen zijn niet contant gemaakt', 'Mag je euro\'s uit verschillende jaren zomaar optellen?', 'Een euro over vijf jaar is minder waard dan een euro nu. Maak elke kasstroom contant met 1 ÷ (1 + vkv)^n, tel ze op en trek de investering eraf.'],
    N5: ['De investering is niet afgetrokken', 'Je getal is de contante waarde van de kasstromen. Wat moet er nog af?', 'NCW = contante waarde van de kasstromen in jaar 1 tot en met 5 min de investering in jaar 0.'],
    N6: ['De investering zit twee keer in de NCW', 'Staat jaar 0 in je NHW-bereik en trek je de investering daarna nog eens af?', 'Zet alleen jaar 1 tot en met 5 in de NHW-functie en tel daarna één keer het bedrag van jaar 0 erbij op.'],
    N7: ['De contante-waardefactoren zijn een jaar verschoven', 'Met welke n verdisconteer je jaar 1?', 'Jaar 1 krijgt factor 1 ÷ (1 + vkv)^1, jaar 2 factor 1 ÷ (1 + vkv)^2, enzovoort. Alleen jaar 0 heeft factor 1.'],
    NF: ['De NCW is ingetypt', 'Laat Excel het uitrekenen met een formule.', 'De opdracht vraagt dat je met formules werkt.'],
    NL: ['De NCW ontbreekt', 'Vul de gele cel bij de netto contante waarde.', ''],
    NX: ['De NCW klopt niet', 'Maak elke kasstroom van jaar 1 tot en met 5 contant, tel op en trek de investering eraf.', ''],
    CW: ['De contante waarde van de kasstromen klopt niet', 'Dit is de NCW plus de investering: alleen jaar 1 tot en met 5, contant gemaakt.', ''],
    F1: ['Er staan getallen in je formules', 'Zet elk getal in de gegevenstabel of de aannames en verwijs ernaar.', 'Een getal in een formule zie je niet en past niet mee aan als een gegeven verandert. Verwijs naar de cel in de gegevenstabel. Alleen een jaartal of 1 in (1 + vkv) mag als getal.'],
    F2: ['Tip: zet $ in de verwijzing naar de gegevenstabel', 'Met $E$7 blijft de verwijzing staan als je de formule naar rechts doortrekt.', 'Je verwijst naar de gegevenstabel zonder $. Dat werkt zolang je elke cel apart typt, maar trek je de formule door, dan schuift de verwijzing mee. Met F4 zet Excel de $-tekens erin.'],
    F4: ['Er staan ingetypte getallen in het rekenmodel', 'Gebruik in elke gele cel een formule met een celverwijzing.', 'Een ingetypt getal beweegt niet mee als een gegeven verandert. De opdracht vraagt een model met formules.'],
    C0: ['De conclusie ontbreekt', 'Schrijf onder het model wat de uitkomsten betekenen voor de zorggroep.', 'Een businesscase eindigt nooit met alleen een getal: je legt de terugverdientijd naast de norm en zegt wat de NCW betekent.'],
    C1: ['De conclusie noemt de norm niet', 'Voldoet de terugverdientijd aan de eis van de zorggroep?', 'Een terugverdientijd is op zichzelf niet goed of slecht. Leg hem naast de norm van maximaal 4 jaar (dia 27).'],
    C2: ['De conclusie zegt niet wat de NCW betekent', 'Is de NCW groter of kleiner dan nul, en wat betekent dat?', 'NCW > 0: de investering levert meer op dan de rendementseis. NCW < 0: de eis wordt niet gehaald. Een negatieve NCW betekent niet automatisch "niet doen" (dia 49).'],
    COK: ['De conclusie noemt de norm en de NCW', '', ''],
    W1: ['Je hebt de gegevenstabel veranderd', 'De controle rekent met de oorspronkelijke gegevens van deze pogingcode.', ''],
    W2: ['Er staan foutmeldingen in je bestand', 'Een cel geeft #WAARDE!, #DEEL/0! of iets vergelijkbaars.', ''],
  };

  // ── Controle van een ingeleverd bestand ──
  function controleer(wb, XLSX) {
    const meta = wb.Sheets['_fa'];
    if (!meta || !meta.A2 || meta.A2.v !== ID) return { fatal: 'Dit is niet het sjabloon van deze oefening. Download het sjabloon op deze pagina, werk daarin en upload dat bestand.' };
    const seed = +meta.A3.v;
    const p = genereer(seed); const m = model(p);
    const ws = wb.Sheets['Businesscase'] || wb.Sheets[wb.SheetNames[0]];
    const B = []; // bevindingen
    const say = (code, status, extra = {}) => {
      const [titel, hint, uitleg] = T[code];
      B.push({ code, status, titel, hint, uitleg: extra.uitleg ?? uitleg, detail: extra.detail || '' });
    };

    // Rijen terugvinden, ook als de student een label anders heeft geschreven of rijen heeft ingevoegd
    const rPer = C.periodeRij(ws, COLS) || C.findRow(ws, LABEL.periode) || POS.periode;
    const d = rPer - POS.periode;
    const kop = C.zoekRijen(ws, {
      gegevens: { label: LABEL.gegevens, woorden: /^gegevens/, tot: rPer - 1, standaard: POS.gegevens },
      uitkomsten: { label: 'UITKOMSTEN', woorden: /^uitkomst|^resultat/, van: rPer + 1, standaard: POS.uitkomsten + d },
      conclusie: { label: LABEL.conclusie, woorden: /conclusie|advies/, van: rPer + 1, standaard: POS.conclusie + d },
    });
    const rUit = kop.uitkomsten, rCon = kop.conclusie > rUit ? kop.conclusie : POS.conclusie + d;
    const rij = { periode: rPer, gegevens: kop.gegevens, conclusie: rCon, ...C.zoekRijen(ws, {
      cum: { label: LABEL.cum, woorden: /cumul|opgeteld|optelling/, niet: /contant/, van: rPer + 1, tot: rUit - 1, standaard: POS.cum + d },
      kasTvt: { label: LABEL.kasTvt, woorden: /^(?=.*(kas|stroom|cash))(?=.*(tvt|btp|terugverdien|zonder rest)).*/, niet: /cumul|contant/, van: rPer + 1, tot: rUit - 1, standaard: POS.kasTvt + d },
      cwJaar: { label: VOL.cwJaar, kort: LABEL.cwJaar, woorden: /contant|factor/, niet: /netto|ncw|1 t|totaal|som/, van: rPer + 1, tot: rUit - 1, standaard: POS.cwJaar + d },
      kasstroom: { label: LABEL.kasstroom, woorden: /kasstroom|kas stroom|cash ?flow|geldstroom/, niet: /tvt|btp|terugverdien|zonder rest|cumul|contant|totaal/, van: rPer + 1, tot: rUit - 1, standaard: POS.kasstroom + d },
      tvt: { label: VOL.tvt, kort: LABEL.tvt, woorden: /terugverdien|tvt|btp|payback/, niet: /kasstroom|cumul/, van: rUit + 1, tot: rCon - 1, standaard: POS.tvt + d },
      ncw: { label: LABEL.ncw, woorden: /netto contante|ncw|nhw|npv|netto huidige/, van: rUit + 1, tot: rCon - 1, standaard: POS.ncw + d },
      cw: { label: LABEL.cw, woorden: /contant/, niet: /netto|ncw|nhw/, van: rUit + 1, tot: rCon - 1, standaard: POS.cw + d },
    }) };

    // Gegevenstabel: plek van elke sleutel, op label of op waarde, en controle op wijzigingen
    const rAan = C.findRow(ws, 'AANNAMES');
    const eindG = Math.max(rAan && rAan > rij.gegevens ? rAan - 1 : 0, rij.gegevens + GEGEVENS.length);
    const gt = C.gegevensRijen(ws, GEGEVENS.map(([k, label], i) => ({ k, label, want: gegevensWaarde(p, k), standaard: rij.gegevens + 1 + i })), rij.gegevens + 1, eindG);
    const gRij = gt.rij, veranderd = gt.veranderd;
    if (veranderd.length) say('W1', 'let op', { detail: 'Veranderd: ' + veranderd.join(', ') + '.' });

    // Formules zonder opgeslagen waarde (bestand niet in Excel opgeslagen)
    const leesRij = r => COLS.map(c => C.cell(ws, c + r));
    const ksCellen = leesRij(rij.kasstroom);
    if (ksCellen.some(c => c.f && c.v === null)) return { fatal: 'Je formules hebben nog geen uitkomst in het bestand. Open het in Excel, laat het rekenen en sla het daar op als .xlsx.', seed };
    const fouten = [];
    for (let r = rij.periode; r <= (rij.conclusie || rij.ncw); r++) COLS.forEach(c => { if (C.cell(ws, c + r).fout && c + r !== 'E' + rij.tvt) fouten.push(c + r); });
    if (fouten.length) say('W2', 'fout', { detail: 'In ' + fouten.slice(0, 6).join(', ') + (fouten.length > 6 ? ' en meer' : '') + '.' });

    // ── Kasstromen ──
    const ks = ksCellen.map(C.num);
    const ksTekst = arr => arr.map((v, i) => `jaar ${i}: ${C.eur(v)}`).join(' · ');
    const kasOk = ks.every((v, i) => C.near(v, m.ks[i], 1));
    const kasCodes = new Set();
    if (kasOk) say('KOK', 'goed');
    else if (ks.some(v => v === null)) say('KX', 'fout', { detail: 'Niet elke cel in de rij "Kasstroom per jaar" heeft een getal.', uitleg: 'Goede kasstromen: ' + ksTekst(m.ks) + '.' });
    else {
      const kand = t => {
        const c = [];
        if (t === 0) c.push(['K1', -p.sunk], ['K6', p.uren * TARIEF], ['K7', p.inst], ['K8', (p.n - 1) * p.prijs]);
        else c.push(['K2', -p.afschr], ['K3', -p.rente], ['K9', -p.mid], ['K10', p.n * p.onderh], ['K11', (p.n - 1) * p.onderh]);
        if (t === 1) c.push(['K4', p.b2], ['K4', p.b3]);
        if (t === 2) c.push(['K4', p.b3 - p.b2], ['K13', p.b3 - p.b2], ['K13', -p.b2]);
        if (t >= 3) c.push(['K13', p.b2 - p.b3], ['K13', -p.b3]);
        if (t === LOOPTIJD) c.push(['K5', -p.n * p.rest], ['K12', -(p.n - 1) * p.rest]);
        return c;
      };
      const onverklaard = [];
      ks.forEach((v, t) => {
        const diff = v - m.ks[t];
        if (Math.abs(diff) <= 1) return;
        if (t === 0 && C.near(v, -m.ks[0], 1)) { kasCodes.add('K0'); return; }
        const c = kand(t); let hit = null;
        // Eerst één oorzaak proberen, dan twee, dan drie: de eenvoudigste verklaring wint.
        const zoek = (start, som, gekozen, max) => {
          if (hit) return;
          if (gekozen.length === max) { if (Math.abs(som - diff) <= 1) hit = gekozen.slice(); return; }
          for (let i = start; i < c.length; i++) { gekozen.push(c[i][0]); zoek(i + 1, som + c[i][1], gekozen, max); gekozen.pop(); }
        };
        for (let max = 1; max <= 3 && !hit; max++) zoek(0, 0, [], max);
        if (hit) hit.forEach(code => kasCodes.add(code)); else onverklaard.push(t);
      });
      // Zelfde besluit via de formules: verwijst de kasstroom naar het onderzoek, de afschrijving of de rente?
      const dep = new Set(); COLS.forEach(c => C.deps(ws, c + rij.kasstroom).forEach(a => dep.add(a)));
      if (gRij.sunk && dep.has('E' + gRij.sunk)) kasCodes.add('K1');
      if (gRij.afschr && dep.has('E' + gRij.afschr)) kasCodes.add('K2');
      if (gRij.rente && dep.has('E' + gRij.rente)) kasCodes.add('K3');
      if (kasCodes.has('K4')) kasCodes.delete('K13');
      ['K0', 'K1', 'K2', 'K3', 'K4', 'K13', 'K5', 'K12', 'K6', 'K7', 'K8', 'K9', 'K10', 'K11'].forEach(code => { if (kasCodes.has(code)) say(code, 'fout'); });
      if (onverklaard.length || !kasCodes.size) say('KX', 'fout', { detail: onverklaard.length ? 'Afwijkend zonder bekende oorzaak: jaar ' + onverklaard.join(', ') + '.' : '', uitleg: 'Goede kasstromen: ' + ksTekst(m.ks) + '.' });
    }

    // Rij voor de TVT en de cumulatieve rij, gemeten aan de eigen kasstromen
    const eigenTvtRij = ks.every(v => v !== null) ? ks.map((v, t) => (t === LOOPTIJD ? v - p.n * p.rest : v)) : m.ksTvt;
    const kt = rij.kasTvt ? leesRij(rij.kasTvt).map(C.num) : null;
    let tvtRij = eigenTvtRij;
    if (kt && kt.every(v => v !== null)) {
      tvtRij = kt;
      const okEigen = kt.every((v, i) => C.near(v, eigenTvtRij[i], 1));
      const okGoed = kt.every((v, i) => C.near(v, m.ksTvt[i], 1));
      const metRest = kt.every((v, i) => C.near(v, ks[i], 1)) && p.rest > 0;
      if (metRest && !okGoed) say('T1', 'fout', { detail: 'De rij "Kasstroom voor de TVT" bevat in jaar 5 nog de restwaarde.' });
      else if (!okEigen && !okGoed) say('TR', 'fout', { uitleg: 'Goed: ' + ksTekst(m.ksTvt) + '.' });
    }
    const cu = rij.cum ? leesRij(rij.cum).map(C.num) : null;
    if (cu && cu.some(v => v !== null)) {
      const want = cumul(tvtRij);
      if (!cu.every((v, i) => C.near(v, want[i], 1))) say('CR', 'fout', { uitleg: 'Bij jouw rij voor de TVT hoort: ' + ksTekst(want) + '.' });
    }

    // ── Terugverdientijd ──
    const tCel = C.cell(ws, 'E' + rij.tvt); const tv = C.num(tCel);
    const r2 = x => Math.round(x * 100) / 100;
    const tvtEigen = tvt(eigenTvtRij);
    const tvtUitleg = `Goed is ${C.dec(m.tvt)} jaar: de stand gaat in jaar ${Math.floor(m.tvt) + 1} van min naar plus.`;
    if (tv === null && tCel.fout && !kasOk && tvtEigen === null) say('TD', 'let op', { detail: 'Met jouw kasstromen is de investering na vijf jaar nog niet terugverdiend, daarom geeft je formule een foutmelding. Zoek de fout in de kasstromen.' });
    else if (tv === null) say('TL', 'fout', tCel.fout ? { detail: 'De cel geeft een foutmelding.' } : {});
    else {
      if (!tCel.f) say('TF', 'fout');
      // Afgerond op 1 decimaal (AFRONDEN(...;1)): valt soms binnen de marge, dus herken het aan de formule.
      const eenDecimaal = !!tCel.f && ['ROUND', 'ROUNDUP', 'ROUNDDOWN'].some(fn => C.calls(tCel.f, fn).some(args => args[args.length - 1] === '1'));
      if (eenDecimaal) say('T7', 'fout', { detail: `Jouw uitkomst: ${C.dec(tv, 1)} jaar.` });
      else if (C.near(tv, m.tvt, 0.0101)) say('T0', 'goed');
      else if (!kasOk && tvtEigen !== null && C.near(tv, tvtEigen, 0.0101)) say('TD', 'goed', { detail: T.TD[1] });
      else {
        const pats = [...tvtPatronen(m.ksTvt, m.ks), ...(kasOk ? [] : tvtPatronen(eigenTvtRij, ks))];
        const hit = pats.find(x => C.near(tv, x.v, x.code === 'T7' || x.code === 'T2' ? 1e-9 : 0.0051));
        if (hit && !B.some(b => b.code === hit.code)) say(hit.code, 'fout', { detail: `Jouw uitkomst: ${C.dec(tv)} jaar.` });
        else if (!hit) say('TX', 'fout', { detail: `Jouw uitkomst: ${C.dec(tv)} jaar.`, uitleg: tvtUitleg });
      }
    }

    // ── NCW ──
    const nCel = C.cell(ws, 'E' + rij.ncw); const nv = C.num(nCel);
    const ncwEigen = ks.every(v => v !== null) ? ncw(ks, m.r) : null;
    // Marge: factoren op 4 decimalen (zoals de tabel in de dia's) wijken per jaar tot 0,00005 × kasstroom af.
    const tolN = som => 1 + 0.0001 * som.slice(1).reduce((x, k) => x + Math.abs(k || 0), 0);
    if (nv === null) say('NL', 'fout');
    else {
      if (!nCel.f) say('NF', 'fout');
      // Formule bekijken (ook via de cel voor de contante waarde)
      const nf = [nCel.f, rij.cw ? C.cell(ws, 'E' + rij.cw).f : null].filter(Boolean).join('+');
      const npv = C.calls(nf, 'NPV');
      const npvJaar0 = npv.some(args => args.slice(1).some(a => C.refs(a).some(rf => rf.c1 <= C.colNum('E') && rf.c2 >= C.colNum('E') && rf.r1 >= rij.periode)));
      const vkvGroot = npv.some(args => { const rf = C.refs(args[0])[0]; const v = rf ? C.num(C.cell(ws, C.addr(rf.c1, rf.r1))) : parseFloat(args[0]); return v > 1; });
      if (C.near(nv, m.ncw, tolN(m.ks))) say('N0', 'goed');
      else if (!kasOk && C.near(nv, ncwEigen, tolN(ks))) say('ND', 'goed', { detail: T.ND[1] });
      else {
        const pats = [...ncwPatronen(m.ks, m.ksTvt, m.r), ...(kasOk || ncwEigen === null ? [] : ncwPatronen(ks, eigenTvtRij, m.r))];
        let hit = pats.find(x => C.near(nv, x.v, 1.5));
        if (!hit && npvJaar0) hit = { code: 'N1' };
        if (!hit && vkvGroot) hit = { code: 'N2' };
        if (hit) say(hit.code, 'fout', { detail: `Jouw NCW: ${C.eur(nv)}.` });
        else say('NX', 'fout', { detail: `Jouw NCW: ${C.eur(nv)}.`, uitleg: `Goed is ${C.eur(m.ncw)}.` });
      }
      if (rij.cw && B.some(b => b.code === 'N0' || b.code === 'ND')) {
        const cv = C.num(C.cell(ws, 'E' + rij.cw));
        if (cv !== null && !C.near(cv, m.cw, tolN(m.ks)) && !(ncwEigen !== null && C.near(cv, ncwEigen + (-ks[0]), tolN(ks)))) say('CW', 'fout', { detail: `Jouw contante waarde: ${C.eur(cv)}.` });
      }
    }

    // ── Opbouw van het model ──
    const getypt = [], literal = []; let relatief = false;
    const gegevensRijen = new Set(Object.values(gRij));
    const eindModel = rij.cwJaar || rij.cum || rij.kasTvt || rij.kasstroom;
    for (let r = rij.periode + 1; r <= eindModel; r++) COLS.forEach(c => {
      const cel = C.cell(ws, c + r);
      if (cel.leeg) return;
      if (!cel.f && typeof cel.v === 'number' && cel.v !== 0) getypt.push(c + r);
      if (cel.f) {
        if (C.literals(cel.f).some(x => x > 12 || (x % 1 !== 0 && x !== 0.5))) literal.push(c + r);
        if (C.refs(cel.f).some(rf => !rf.sheet && rf.c1 === 5 && gegevensRijen.has(rf.r1) && !rf.absCol)) relatief = true;
      }
    });
    const nCel2 = [C.cell(ws, 'E' + rij.tvt), C.cell(ws, 'E' + rij.ncw)];
    nCel2.forEach((cel, i) => { if (cel.f && C.literals(cel.f).some(x => x > 12 || (x % 1 !== 0 && x !== 0.5))) literal.push('E' + (i ? rij.ncw : rij.tvt)); });
    if (getypt.length) say('F4', 'fout', { detail: 'Bijvoorbeeld ' + getypt.slice(0, 5).join(', ') + '.' });
    if (literal.length) say('F1', 'fout', { detail: 'Bijvoorbeeld ' + literal.slice(0, 5).join(', ') + '.' });
    if (relatief) say('F2', 'tip');

    // ── Conclusie ──
    if (rij.conclusie) {
      let tekst = '';
      for (let r = rij.conclusie + 1; r <= rij.conclusie + 8; r++) for (const c of ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']) { const cel = C.cell(ws, c + r); if (typeof cel.v === 'string') tekst += ' ' + cel.v; }
      const t = C.norm(tekst);
      if (t.length < 40) say('C0', 'fout');
      else {
        // Ruim in woorden: een student schrijft "de gewenste vier jaar" of "de NHW is € 12.000, dus rendabel"
        const norm = /\bnorm|\beis\b|\beisen\b|vereist|gewenst|\bwil(de)? (dat|binnen)|maxim|termijn|grens|streef|(4|vier)(,0+)? jaar|voldoe|overschrijd|(korter|langer|sneller|later|eerder) dan/.test(t);
        const ncwB = /(ncw|nhw|npv|netto contante|netto huidige|contante waarde|contant)/.test(t) && /(positief|negatief|groter|kleiner|hoger|lager|boven|onder|meer dan|minder dan|[<>]=? ?[-−]?€? ?0|\bnul\b|rendabel|winstgevend|lonend|\bloont|verlies|winst|rendementseis|vermogenskosten|levert .{0,40}op|[-−] ?€|€ ?[-−])/.test(t);
        if (!norm) say('C1', 'fout');
        if (!ncwB) say('C2', 'fout');
        if (norm && ncwB) say('COK', 'goed');
      }
    }

    return { seed, p, model: m, bevindingen: B };
  }

  function uitwerking(p) {
    const m = model(p);
    const posten = [
        ['Besparing schoonmaakmiddelen en water', [0, p.mid, p.mid, p.mid, p.mid, p.mid]],
        ['Besparing inhuur', [0, 0, p.b2, p.b3, p.b3, p.b3]],
        ['Restwaarde (aantal × restwaarde per robot)', [0, 0, 0, 0, 0, p.n * p.rest]],
        ['Aanschaf robots (aantal × prijs)', [-p.n * p.prijs, 0, 0, 0, 0, 0]],
        ['Installatie en training', [-p.inst, 0, 0, 0, 0, 0]],
        ['Uren facilitair manager (uren × tarief)', [-p.uren * TARIEF, 0, 0, 0, 0, 0]],
        ['Onderhoud (aantal × bedrag per robot)', [0, ...Array(LOOPTIJD).fill(-p.n * p.onderh)]],
    ];
    return {
      rijen: [...posten.map(([label, waarden]) => ({ label, waarden })),
        { label: 'Kasstroom per jaar', waarden: m.ks, som: true },
        { label: 'Kasstroom voor de TVT (zonder restwaarde)', waarden: m.ksTvt },
        { label: 'Cumulatieve kasstroom', waarden: m.cum }],
      regels: [`Terugverdientijd: ${C.dec(m.tvt)} jaar`, `Contante waarde jaar 1 t/m 5: ${C.eur(m.cw)}`, `NCW: ${C.eur(m.ncw)}`],
      niet: [`Haalbaarheidsonderzoek ${C.eur(p.sunk)}: al betaald (sunk cost)`, `Afschrijving ${C.eur(p.afschr)} per jaar: geen kasstroom`, `Rente ${C.eur(p.rente)} per jaar: secundaire geldstroom`],
    };
  }

  root.FAExcelOefeningen = root.FAExcelOefeningen || {};
  root.FAExcelOefeningen[ID] = {
    id: ID, titel: 'Terugverdientijd en NCW', week: 4, vak: 'facilitaire-economie-veranderingen',
    bestandsnaam: p => `FM Atlas week 4 schoonmaakrobots ${p.seed}.xlsx`,
    nieuweCode, genereer, model, casusTekst, opdracht: OPDRACHT, sjabloon, controleer, uitwerking,
    stappen: ['Download het sjabloon. De gegevenstabel is al ingevuld.', 'Maak het model in Excel, in de gele cellen, met formules en celverwijzingen.', 'Sla op als Excel-werkmap (.xlsx) en upload het bestand hieronder. Je krijgt per onderdeel feedback.'],
    _intern: { tvt, ncw, cumul, tvtPatronen, ncwPatronen, LABEL, VOL, GEGEVENS, gegevensWaarde, rng, NORM, LOOPTIJD, TARIEF },
  };
})(typeof window !== 'undefined' ? window : globalThis);
