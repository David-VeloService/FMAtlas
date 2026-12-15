/* FM Atlas: Excel-oefening WPMBEC01 week 3 · het financiële model (gegevenstabel en rekenmodel).
 * Fictieve casus met de opbouw van het Textielmuseum: oplopende ontvangsten (extra dagdelen per jaar),
 * vaste jaarlijkse uitgaven, een restwaarde, en drie valkuilen: een al betaald schetsontwerp (sunk
 * cost), een beheerder die al in dienst is (geen extra uitgave) en afschrijving (geen kasstroom).
 * Regels uit theoriecollege 3 "Maken": alleen in de gegevenstabel staan gegevens, niet rekenen in
 * de gegevenstabel, alle bedragen positief, geen sunk costs, alleen kasstromen die direct door de
 * investering ontstaan; in het rekenmodel alleen formules en celverwijzingen.
 */
(function (root) {
  'use strict';
  const C = root.FAControle;
  const ID = 'wpmbec01-wk3';
  const VERSIE = 1;
  const LOOPTIJD = 5;
  const COLS = ['E', 'F', 'G', 'H', 'I', 'J'];

  function model(p) {
    const inv = p.pav + p.inr;
    const ks = [-inv];
    const verhuur = [0];
    for (let t = 1; t <= LOOPTIJD; t++) {
      const v = p.prijs * (p.d1 + (t - 1) * p.groei);
      verhuur.push(v);
      ks.push(v - p.schoon - p.energie + (t === LOOPTIJD ? p.rest : 0));
    }
    return { inv, ks, verhuur, totaal: ks.reduce((a, b) => a + b, 0) };
  }

  function genereer(seed) {
    const rand = C.rng(seed);
    const pick = (lo, hi, step) => lo + step * Math.floor(rand() * (Math.round((hi - lo) / step) + 1));
    for (let poging = 0; poging < 500; poging++) {
      const p = {
        pav: pick(60000, 120000, 5000), inr: pick(8000, 20000, 1000), schets: pick(3000, 8000, 500),
        d1: pick(120, 240, 10), groei: pick(20, 60, 5), prijs: pick(150, 300, 10),
        schoon: pick(4000, 9000, 500), energie: pick(3000, 8000, 500), salaris: pick(38000, 48000, 1000),
        rest: pick(10000, 30000, 2500), vkv: pick(5, 8, 1),
      };
      p.afschr = Math.round((p.pav + p.inr - p.rest) / LOOPTIJD);
      const m = model(p);
      if (m.ks[1] < 3000 || m.totaal <= 0) continue;
      const waarden = [p.pav, p.inr, p.schets, p.d1, p.groei, p.prijs, p.schoon, p.energie, p.salaris, p.rest, p.afschr, p.pav + p.inr, p.schoon + p.energie];
      if (new Set(waarden).size !== waarden.length) continue;
      p.seed = seed;
      return p;
    }
    throw new Error('Geen geldige casus voor code ' + seed);
  }

  const eur = C.eur;
  function casusTekst(p) {
    return [
      `Hogeschool Lindenhorst (fictief) wil op het eigen terrein een vergaderpaviljoen neerzetten dat het facilitair bedrijf verhuurt aan externe partijen. Bouw en plaatsing van het paviljoen kosten ${eur(p.pav)}, de inrichting met meubilair en audiovisuele middelen ${eur(p.inr)}. Een architect heeft vorig jaar al een schetsontwerp gemaakt voor ${eur(p.schets)}; die factuur is betaald.`,
      `Het facilitair bedrijf verwacht in het eerste jaar ${p.d1} dagdelen te verhuren tegen ${eur(p.prijs)} per dagdeel. Doordat het paviljoen bekender wordt, komen er elk volgend jaar ${p.groei} dagdelen bij. De schoonmaak kost ${eur(p.schoon)} per jaar, energie en onderhoud ${eur(p.energie)} per jaar. Sleutels en ontvangst regelt een beheerder die al in dienst is en daar geen extra uren voor krijgt; zijn salaris is ${eur(p.salaris)} per jaar.`,
      `De controller schrijft paviljoen en inrichting in vijf jaar af (${eur(p.afschr)} per jaar). Na vijf jaar kan het paviljoen voor ${eur(p.rest)} worden verkocht. De hogeschool rekent met een vermogenskostenvoet van ${p.vkv}%.`,
    ];
  }
  const OPDRACHT = 'Maak het financiële model voor deze investering. 1. Zet in de gegevenstabel alle gegevens die je nodig hebt om de kasstromen te berekenen: één gegeven per regel, met een omschrijving in kolom B en de waarde in kolom E. Reken niet in de gegevenstabel, zet alle bedragen positief en neem alleen gegevens op die bij de investering horen. 2. Vul het rekenmodel in de gele cellen met alleen formules en celverwijzingen naar de gegevenstabel, zodat je per jaar de differentiële vrije kasstroom krijgt (eindejaars geldstromen). 3. Zet aannames in de tabel Aannames. Laat de labels in kolom B van het rekenmodel staan, sla op als .xlsx en upload het bestand op FM Atlas.';

  const LABEL = {
    gegevens: 'GEGEVENSTABEL', aannames: 'AANNAMES', periode: 'Periode',
    kasstroom: 'Kasstroom per jaar', totaal: 'Totale kasstroom over de looptijd',
  };
  const GEGEVENS_RIJEN = 14;
  // Plek van de rijen in het sjabloon: de terugval als de student een label heeft weggehaald
  const POS = { gegevens: 6, aannames: 22, periode: 28, kasstroom: 41, totaal: 42 };

  function sjabloon(p) {
    const S = root.FAXlsx.STYLE; const cells = {}; const merges = []; const rowHeights = {};
    const put = (a, v, s) => { cells[a] = { v, s }; };
    const kop = (r, tekst, extra = {}) => { put('B' + r, tekst, S.kop); ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].forEach(c => put(c + r, extra[c] || '', S.kop)); };
    put('B1', 'Vergaderpaviljoen Hogeschool Lindenhorst · Excel-oefening week 3', S.titel);
    put('B2', `FM Atlas · fictieve casus · pogingcode ${p.seed}`, S.cursief);
    put('B3', casusTekst(p).join('\n\n'), S.cursief); merges.push('B3:J3'); rowHeights[3] = 250;
    put('B4', OPDRACHT, S.cursief); merges.push('B4:J4'); rowHeights[4] = 130;
    let r = 6;
    kop(r, LABEL.gegevens, { E: 'Gegevens', F: 'Toelichting' }); r++;
    for (let i = 0; i < GEGEVENS_RIJEN; i++, r++) { put('B' + r, '', S.invul); put('E' + r, '', S.invul); put('F' + r, '', S.invul); }
    r++;
    kop(r, LABEL.aannames); r++;
    for (let i = 0; i < 3; i++, r++) { put('B' + r, '', S.tekstInvul); merges.push(`B${r}:J${r}`); }
    r++;
    kop(r, 'REKENMODEL'); r++;
    put('B' + r, LABEL.periode, S.vet); COLS.forEach((c, i) => put(c + r, i, S.periode)); r++;
    put('B' + r, 'Ontvangsten:', S.vet); r++;
    for (let i = 0; i < 4; i++, r++) { put('B' + r, '', S.invul); COLS.forEach(c => put(c + r, '', S.euroInvul)); }
    put('B' + r, 'Uitgaven:', S.vet); r++;
    for (let i = 0; i < 5; i++, r++) { put('B' + r, '', S.invul); COLS.forEach(c => put(c + r, '', S.euroInvul)); }
    r++;
    put('B' + r, LABEL.kasstroom, S.vet); COLS.forEach(c => put(c + r, '', S.euroInvul)); r++;
    put('B' + r, LABEL.totaal, S.vet); put('E' + r, '', S.euroInvul);
    const blad = { name: 'Businesscase', cols: { A: 2, B: 46, C: 2, D: 2, E: 14, F: 14, G: 14, H: 14, I: 14, J: 14 }, cells, merges, rowHeights };
    const meta = { name: '_fa', hidden: true, cells: { A1: { v: 'fmatlas-excel' }, A2: { v: ID }, A3: { v: p.seed }, A4: { v: VERSIE } } };
    return root.FAXlsx.schrijf([blad, meta]);
  }

  const T = {
    G1: ['Er staan negatieve bedragen in de gegevenstabel', 'Welk teken hebben bedragen in de gegevenstabel, ook als het uitgaven zijn?', 'In de gegevenstabel zijn alle bedragen positief, ook kosten en uitgaven (dia 21). Of iets eraf gaat, regel je in het rekenmodel met de formule.'],
    G2: ['Er wordt gerekend in de gegevenstabel', 'De gegevenstabel is een opsomming van gegevens. Waar hoort een berekening thuis?', 'Ga niet rekenen in de gegevenstabel: zet elk gegeven apart op een regel en reken in het rekenmodel (dia 21). Dan kun je later één gegeven veranderen en ziet je hele model het effect.'],
    G3: ['Het schetsontwerp staat in de gegevenstabel', 'Is het schetsontwerp nog een uitgave die door deze investering ontstaat?', 'Het schetsontwerp is vorig jaar betaald. Sunk costs neem je niet op in de gegevenstabel (dia 21) en ook niet in de kasstromen.'],
    G4: ['Het salaris van de beheerder staat in de gegevenstabel', 'Kost de beheerder de hogeschool extra geld door het paviljoen?', 'De beheerder is al in dienst en krijgt geen extra uren. Zijn salaris wordt toch al betaald, ook zonder paviljoen. Alleen kasstromen die direct door de investering ontstaan horen in de gegevenstabel (dia 21).'],
    G6: ['De afschrijving staat in de gegevenstabel', 'Is afschrijving een kasstroom?', 'Afschrijving is een kostenpost, geen uitgave. In een kasstroommodel heb je hem niet nodig; de uitgave zit in de investering in jaar 0.'],
    G5: ['Er ontbreken gegevens in de gegevenstabel', 'Elk getal dat je in het rekenmodel gebruikt, hoort als gegeven in de gegevenstabel.', 'Alleen in de gegevenstabel staan gegevens; in het rekenmodel staan alleen formules en verwijzingen (dia 20 en 25).'],
    GOK: ['De gegevenstabel is volledig en zuiver', '', ''],
    K0: ['De investering staat niet als uitgave in jaar 0', 'Een investering is geld dat de organisatie uitgeeft. Welk teken hoort daar dan bij in het rekenmodel?', 'In jaar 0 staat de investering als negatief bedrag: paviljoen en inrichting.'],
    K1: ['Het schetsontwerp telt mee in de kasstromen', 'Wanneer is het schetsontwerp betaald?', 'Het schetsontwerp is vorig jaar al betaald, wat er nu ook besloten wordt. Zo\'n sunk cost hoort niet in de kasstromen.'],
    KB: ['Het salaris van de beheerder telt mee', 'Moet de hogeschool door het paviljoen meer salaris betalen?', 'De beheerder is al in dienst en krijgt geen extra uren. Zijn salaris verandert niet door de investering, dus het is geen differentiële kasstroom.'],
    K2: ['Afschrijving staat als uitgave in de kasstroom', 'Gaat er bij afschrijving echt geld de deur uit?', 'Afschrijving is een kostenpost, geen uitgave. Het geld ging de deur uit in jaar 0; tel je de afschrijving ook mee, dan reken je het paviljoen twee keer.'],
    KI: ['De inrichting ontbreekt in jaar 0', 'Welke eenmalige uitgaven noemt de casus naast het paviljoen zelf?', 'Meubilair en audiovisuele middelen zijn een eenmalige uitgave in jaar 0, net als het paviljoen.'],
    KS: ['De schoonmaak ontbreekt', 'Welke jaarlijkse uitgaven horen bij het paviljoen?', 'De schoonmaak is een uitgave in jaar 1 tot en met 5.'],
    KE: ['Energie en onderhoud ontbreken', 'Welke jaarlijkse uitgaven horen bij het paviljoen?', 'Energie en onderhoud zijn een uitgave in jaar 1 tot en met 5.'],
    KG: ['De groei van het aantal dagdelen ontbreekt', 'Verhuurt het facilitair bedrijf elk jaar evenveel dagdelen?', 'Elk jaar komen er dagdelen bij. Jaar t: (dagdelen jaar 1 + (t − 1) × groei) × prijs per dagdeel. Gebruik het periodenummer uit de rij Periode of tel per jaar de groei op bij het vorige jaar.'],
    KG2: ['De groei begint een jaar te vroeg', 'Hoeveel dagdelen verhuur je in jaar 1?', 'In jaar 1 verhuur je het aantal uit de casus. De groei komt er pas vanaf jaar 2 bij.'],
    K5: ['De restwaarde ontbreekt in het laatste jaar', 'Wat gebeurt er met het paviljoen aan het einde van jaar 5?', 'De verkoop na vijf jaar is een ontvangst in het laatste jaar.'],
    KX: ['Een of meer kasstromen wijken af', 'Vergelijk per jaar wat er binnenkomt en wat er uitgaat met de casus.', ''],
    KOK: ['Je kasstromen kloppen', '', ''],
    TT: ['De totale kasstroom klopt niet', 'Tel de kasstromen van jaar 0 tot en met 5 op, bijvoorbeeld met SOM.', ''],
    TOK: ['De totale kasstroom klopt', '', ''],
    TD: ['Je totale kasstroom volgt uit je eigen kasstromen', 'De optelling zelf is goed; de fout zit in de kasstromen erboven.', ''],
    F1: ['Er staan getallen in je formules', 'Zet elk getal in de gegevenstabel en verwijs ernaar.', 'In het rekenmodel gebruik je alleen celverwijzingen en formules, geen nieuwe gegevens (dia 25). Een getal in een formule beweegt niet mee als je een gegeven verandert. Alleen een jaartal of een periodenummer mag als getal.'],
    F2: ['Tip: zet $ in de verwijzing naar de gegevenstabel', 'Met $E$7 blijft de verwijzing staan als je de formule naar rechts doortrekt.', 'Een absolute celverwijzing ($) blijft vast staan als je een formule kopieert of doortrekt (dia 28). Met F4 zet Excel de $-tekens erin.'],
    F4: ['Er staan ingetypte getallen in het rekenmodel', 'Gebruik in elke gele cel een formule met een celverwijzing.', 'In het rekenmodel staan alleen formules en celverwijzingen (dia 20 en 25).'],
    W2: ['Er staan foutmeldingen in je bestand', 'Een cel geeft #WAARDE!, #VERW! of iets vergelijkbaars.', ''],
  };

  function controleer(wb, XLSX) {
    const meta = wb.Sheets['_fa'];
    if (!meta || !meta.A2 || meta.A2.v !== ID) return { fatal: 'Dit is niet het sjabloon van deze oefening. Download het sjabloon op deze pagina, werk daarin en upload dat bestand.' };
    const seed = +meta.A3.v; const p = genereer(seed); const m = model(p);
    const ws = wb.Sheets['Businesscase'] || wb.Sheets[wb.SheetNames[0]];
    const B = [];
    const say = (code, status, extra = {}) => { const [titel, hint, uitleg] = T[code]; B.push({ code, status, titel, hint, uitleg: extra.uitleg ?? uitleg, detail: extra.detail || '' }); };

    // Rijen terugvinden, ook als een label anders is geschreven of rijen zijn ingevoegd
    const rPer = C.periodeRij(ws, COLS) || C.findRow(ws, LABEL.periode) || POS.periode;
    const d = rPer - POS.periode;
    const rij = { periode: rPer, ...C.zoekRijen(ws, {
      gegevens: { label: LABEL.gegevens, woorden: /^gegevens/, tot: rPer - 1, standaard: POS.gegevens },
      aannames: { label: LABEL.aannames, woorden: /^aanname/, tot: rPer - 1, standaard: POS.aannames },
      totaal: { label: LABEL.totaal, woorden: /totaal|totale|\bsom\b/, van: rPer + 1, standaard: POS.totaal + d },
      kasstroom: { label: LABEL.kasstroom, woorden: /kasstroom|kas stroom|cash ?flow|geldstroom/, niet: /totaal|totale|cumul|contant/, van: rPer + 1, standaard: POS.kasstroom + d },
    }) };
    if (rij.aannames <= rij.gegevens) rij.aannames = rij.gegevens + GEGEVENS_RIJEN + 1;

    const ksCellen = COLS.map(c => C.cell(ws, c + rij.kasstroom));
    if (ksCellen.some(c => c.f && c.v === null)) return { fatal: 'Je formules hebben nog geen uitkomst in het bestand. Open het in Excel, laat het rekenen en sla het daar op als .xlsx.', seed };
    const fouten = [];
    for (let r = rij.periode; r <= (rij.totaal || rij.kasstroom); r++) COLS.forEach(c => { if (C.cell(ws, c + r).fout) fouten.push(c + r); });
    if (fouten.length) say('W2', 'fout', { detail: 'In ' + fouten.slice(0, 6).join(', ') + (fouten.length > 6 ? ' en meer' : '') + '.' });

    // ── Gegevenstabel ──
    const gRijen = new Set(); const g = [];
    for (let r = rij.gegevens + 1; r < rij.aannames; r++) {
      gRijen.add(r);
      for (const c of ['C', 'D', 'E', 'F']) { const cel = C.cell(ws, c + r); if (typeof cel.v === 'number' && !cel.fout) g.push({ a: c + r, v: cel.v, f: cel.f }); }
    }
    const heeft = x => g.some(e => Math.abs(e.v - x) < 1e-6);
    const waar = x => g.filter(e => Math.abs(e.v - x) < 1e-6).map(e => e.a);
    let gFout = false;
    const neg = g.filter(e => e.v < 0);
    if (neg.length) { say('G1', 'fout', { detail: 'In ' + neg.map(e => e.a).join(', ') + '.' }); gFout = true; }
    const metFormule = g.filter(e => e.f);
    const opgeteld = [p.pav + p.inr, p.schoon + p.energie].filter(heeft);
    if (metFormule.length || opgeteld.length) { say('G2', 'fout', { detail: metFormule.length ? 'Formule in ' + metFormule.map(e => e.a).join(', ') + '.' : 'Je hebt bedragen al bij elkaar opgeteld.' }); gFout = true; }
    if (heeft(p.schets)) { say('G3', 'fout', { detail: 'In ' + waar(p.schets).join(', ') + '.' }); gFout = true; }
    if (heeft(p.salaris)) { say('G4', 'fout', { detail: 'In ' + waar(p.salaris).join(', ') + '.' }); gFout = true; }
    if (heeft(p.afschr)) { say('G6', 'fout', { detail: 'In ' + waar(p.afschr).join(', ') + '.' }); gFout = true; }
    const nodig = [['bouw paviljoen', p.pav], ['inrichting', p.inr], ['dagdelen in jaar 1', p.d1], ['extra dagdelen per jaar', p.groei], ['prijs per dagdeel', p.prijs], ['schoonmaak per jaar', p.schoon], ['energie en onderhoud per jaar', p.energie], ['restwaarde', p.rest]];
    const heeftAbs = x => g.some(e => Math.abs(Math.abs(e.v) - x) < 1e-6);
    // Ook goed: de dagdelen per jaar los in de tabel in plaats van jaar 1 plus de groei
    const dagdelenPerJaar = Array.from({ length: LOOPTIJD }, (_, t) => p.d1 + t * p.groei).every(heeftAbs);
    const mist = nodig.filter(([l, v]) => !heeftAbs(v) && !(opgeteld.length && (v === p.pav || v === p.inr || v === p.schoon || v === p.energie))
      && !(dagdelenPerJaar && l === 'extra dagdelen per jaar'));
    if (mist.length) { say('G5', 'fout', { detail: 'Niet gevonden: ' + mist.map(([l]) => l).join(', ') + '.' }); gFout = true; }
    if (!gFout) say('GOK', 'goed');

    // ── Kasstromen ──
    const ks = ksCellen.map(C.num);
    const tekst = arr => arr.map((v, i) => `jaar ${i}: ${C.eur(v)}`).join(' · ');
    const kasOk = ks.every((v, i) => C.near(v, m.ks[i], 1));
    if (kasOk) say('KOK', 'goed');
    else if (ks.some(v => v === null)) say('KX', 'fout', { detail: 'Niet elke cel in de rij "Kasstroom per jaar" heeft een getal.', uitleg: 'Goede kasstromen: ' + tekst(m.ks) + '.' });
    else {
      const codes = new Set(); const onverklaard = [];
      ks.forEach((v, t) => {
        const diff = v - m.ks[t];
        if (Math.abs(diff) <= 1) return;
        if (t === 0 && C.near(v, -m.ks[0], 1)) { codes.add('K0'); return; }
        const k = t === 0 ? [['K1', -p.schets], ['KI', p.inr]]
          : [['KB', -p.salaris], ['K2', -p.afschr], ['KS', p.schoon], ['KE', p.energie], ['KG2', p.groei * p.prijs], ...(t > 1 ? [['KG', -(t - 1) * p.groei * p.prijs]] : []), ...(t === LOOPTIJD ? [['K5', -p.rest]] : [])];
        const hit = C.verklaar(diff, k);
        if (hit) hit.forEach(c => codes.add(c)); else onverklaard.push(t);
      });
      const dep = new Set(); COLS.forEach(c => C.deps(ws, c + rij.kasstroom).forEach(a => dep.add(a)));
      const raakt = x => waar(x).some(a => dep.has(a));
      if (raakt(p.schets)) codes.add('K1');
      if (raakt(p.salaris)) codes.add('KB');
      if (raakt(p.afschr)) codes.add('K2');
      ['K0', 'K1', 'KB', 'K2', 'KI', 'KS', 'KE', 'KG', 'KG2', 'K5'].forEach(c => { if (codes.has(c)) say(c, 'fout'); });
      if (onverklaard.length || !codes.size) say('KX', 'fout', { detail: onverklaard.length ? 'Afwijkend zonder bekende oorzaak: jaar ' + onverklaard.join(', ') + '.' : '', uitleg: 'Goede kasstromen: ' + tekst(m.ks) + '.' });
    }

    // ── Totale kasstroom ──
    if (rij.totaal) {
      const tv = C.num(C.cell(ws, 'E' + rij.totaal));
      if (tv !== null) {
        const eigen = ks.every(v => v !== null) ? ks.reduce((a, b) => a + b, 0) : null;
        if (C.near(tv, m.totaal, 1)) say('TOK', 'goed');
        else if (!kasOk && C.near(tv, eigen, 1)) say('TD', 'goed', { detail: T.TD[1] });
        else say('TT', 'fout', { detail: `Jouw totaal: ${C.eur(tv)}.` });
      }
    }

    // ── Opbouw van het rekenmodel ──
    const h = C.hygiene(ws, rij.periode + 1, rij.kasstroom, COLS, gRijen);
    if (h.getypt.length) say('F4', 'fout', { detail: 'Bijvoorbeeld ' + h.getypt.slice(0, 5).join(', ') + '.' });
    if (h.literal.length) say('F1', 'fout', { detail: 'Bijvoorbeeld ' + h.literal.slice(0, 5).join(', ') + '.' });
    if (h.relatief) say('F2', 'tip');

    return { seed, p, model: m, bevindingen: B };
  }

  function uitwerking(p) {
    const m = model(p);
    const nul = Array(LOOPTIJD + 1).fill(0);
    const rij = (label, f) => ({ label, waarden: nul.map((_, t) => f(t)) });
    return {
      rijen: [
        rij('Verhuur (dagdelen × prijs per dagdeel)', t => m.verhuur[t]),
        rij('Restwaarde', t => (t === LOOPTIJD ? p.rest : 0)),
        rij('Bouw en plaatsing paviljoen', t => (t === 0 ? -p.pav : 0)),
        rij('Inrichting', t => (t === 0 ? -p.inr : 0)),
        rij('Schoonmaak', t => (t ? -p.schoon : 0)),
        rij('Energie en onderhoud', t => (t ? -p.energie : 0)),
        { label: 'Kasstroom per jaar', waarden: m.ks, som: true },
      ],
      regels: [
        `Gegevenstabel: bouw paviljoen ${C.eur(p.pav)}, inrichting ${C.eur(p.inr)}, dagdelen jaar 1 ${p.d1}, extra dagdelen per jaar ${p.groei}, prijs per dagdeel ${C.eur(p.prijs)}, schoonmaak ${C.eur(p.schoon)}, energie en onderhoud ${C.eur(p.energie)}, restwaarde ${C.eur(p.rest)} (looptijd en vermogenskostenvoet mogen erbij).`,
        `Totale kasstroom over de looptijd: ${C.eur(m.totaal)}.`,
      ],
      niet: [`Schetsontwerp ${C.eur(p.schets)}: al betaald (sunk cost)`, `Salaris beheerder ${C.eur(p.salaris)}: al in dienst, geen extra uitgave`, `Afschrijving ${C.eur(p.afschr)} per jaar: geen kasstroom`],
    };
  }

  root.FAExcelOefeningen = root.FAExcelOefeningen || {};
  root.FAExcelOefeningen[ID] = {
    id: ID, titel: 'Het financiële model', week: 3, vak: 'facilitaire-economie-veranderingen',
    bestandsnaam: p => `FM Atlas week 3 vergaderpaviljoen ${p.seed}.xlsx`,
    nieuweCode: C.nieuweCode, genereer, model, casusTekst, opdracht: OPDRACHT, sjabloon, controleer, uitwerking,
    stappen: ['Download het sjabloon. De gegevenstabel is leeg: die maak je zelf.', 'Zet de gegevens in de gegevenstabel en vul het rekenmodel in de gele cellen met formules en celverwijzingen.', 'Sla op als Excel-werkmap (.xlsx) en upload het bestand hieronder. Je krijgt per onderdeel feedback.'],
  };
})(typeof window !== 'undefined' ? window : globalThis);
