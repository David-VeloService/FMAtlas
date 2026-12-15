/* FM Atlas: pagina van een Excel-oefening (excel-oefening.html?o=<id>). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = window.Atlas ? Atlas.esc : s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const C = window.FAControle;
  const alle = window.FAExcelOefeningen || {};
  const id = new URLSearchParams(location.search).get('o') || 'wpmbec01-wk4';
  const O = alle[id];
  if (!O) { location.replace('index.html'); return; }

  const vak = (window.ATLAS_VAKKEN || []).find(v => v.key === O.vak);
  const terug = 'vak.html?v=' + encodeURIComponent(O.vak);
  const titel = `Excel-oefening week ${O.week} · ${O.titel}`;
  if (window.Atlas) Atlas.topbar('<span class="sep">/</span><a href="' + esc(terug) + '">' + esc(vak ? vak.title : 'Vak') + '</a><span class="sep">/</span><span class="here">Excel-oefening</span>');
  $('ex-titel').textContent = titel;
  document.title = `${titel} · ${vak ? vak.title + ' · ' : ''}FM Atlas`;
  $('ex-terug').href = terug;
  if (O.stappen) $('ex-stappen').innerHTML = O.stappen.map(t => '<li>' + esc(t) + '</li>').join('');

  const sleutel = 'fa-excel-' + id;
  const leesCode = () => { try { return +localStorage.getItem(sleutel) || null; } catch (_) { return null; } };
  const bewaarCode = c => { try { localStorage.setItem(sleutel, String(c)); } catch (_) { /* privémodus */ } };

  let p = null;
  function toon(code) {
    p = O.genereer(code); bewaarCode(code);
    $('ex-code').textContent = 'Pogingcode ' + code;
    $('ex-casus').innerHTML = O.casusTekst(p).map(t => '<p>' + esc(t) + '</p>').join('');
  }
  toon(leesCode() || O.nieuweCode());

  const melding = tekst => { const m = $('ex-melding'); m.hidden = !tekst; m.textContent = tekst || ''; };

  $('ex-download').addEventListener('click', () => {
    const blob = new Blob([O.sjabloon(p)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = O.bestandsnaam(p);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  $('ex-nieuw').addEventListener('click', () => {
    toon(O.nieuweCode());
    $('ex-resultaat').hidden = true; melding('');
    $('ex-bestand').value = '';
  });

  const LABEL = { goed: 'Goed', fout: 'Fout', 'let op': 'Let op', tip: 'Tip' };
  function punt(b) {
    const uitleg = b.uitleg ? `<details><summary>Uitleg</summary><p>${esc(b.uitleg)}</p></details>` : '';
    return `<li class="excel-punt" data-status="${esc(b.status)}">
      <h3><span class="excel-label">${LABEL[b.status] || ''}</span><span>${esc(b.titel)}</span></h3>
      ${b.detail ? `<p>${esc(b.detail)}</p>` : ''}
      ${b.hint && b.status !== 'goed' ? `<p>${esc(b.hint)}</p>` : ''}
      ${b.status !== 'goed' ? uitleg : ''}
    </li>`;
  }

  function uitwerkingHtml() {
    const u = O.uitwerking(p);
    const cel = v => (typeof v === 'number' ? (v ? esc(C.eur(v)) : '') : esc(v ?? ''));
    const tabel = u.rijen && u.rijen.length ? `<div class="excel-tabel-wrap"><table class="excel-tabel">
      <tr><th>${esc(u.kop || 'Periode')}</th>${(u.kolommen || [0, 1, 2, 3, 4, 5]).map(t => `<th>${esc(t)}</th>`).join('')}</tr>
      ${u.rijen.map(r => `<tr${r.som ? ' class="som"' : ''}><td>${esc(r.label)}</td>${r.waarden.map(v => `<td>${cel(v)}</td>`).join('')}</tr>`).join('')}
    </table></div>` : '';
    const regels = (u.regels || []).length ? `<ul class="excel-niet">${u.regels.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
    const niet = (u.niet || []).length ? `<p style="margin-top:12px">Niet meegenomen:</p><ul class="excel-niet">${u.niet.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
    return tabel + regels + niet;
  }

  $('ex-bestand').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    melding('Bezig met nakijken…'); $('ex-resultaat').hidden = true;
    let wb, bytes;
    try {
      bytes = new Uint8Array(await f.arrayBuffer());
      wb = XLSX.read(bytes, { type: 'array', cellFormula: true });
    } catch (_) { melding('Dit bestand kan ik niet lezen. Sla het in Excel op als Excel-werkmap (.xlsx) en probeer het opnieuw.'); return; }
    let res;
    try { res = O.controleer(wb, XLSX, bytes); } catch (err) { console.error(err); melding('Er ging iets mis bij het nakijken van dit bestand. Controleer of je het sjabloon van deze pagina gebruikt.'); return; }
    if (res.seed && res.seed !== +leesCode()) toon(res.seed);
    if (res.fatal) { melding(res.fatal); return; }
    melding(res.seed ? `Nagekeken: ${f.name} (pogingcode ${res.seed}).` : '');
    const fout = res.bevindingen.filter(b => b.status === 'fout').length;
    const goed = res.bevindingen.filter(b => b.status === 'goed').length;
    $('ex-score').textContent = fout ? `${goed} ${goed === 1 ? 'onderdeel' : 'onderdelen'} goed, ${fout} ${fout === 1 ? 'punt' : 'punten'} om te verbeteren.` : 'Alles klopt. Kies nieuwe getallen als je nog een keer wilt oefenen.';
    const volgorde = { fout: 0, 'let op': 1, tip: 2, goed: 3 };
    $('ex-lijst').innerHTML = res.bevindingen.slice().sort((a, b) => volgorde[a.status] - volgorde[b.status]).map(punt).join('');
    $('ex-uitwerking-inhoud').innerHTML = uitwerkingHtml();
    $('ex-uitwerking').open = false;
    $('ex-resultaat').hidden = false;
    $('ex-res-kop').focus();
  });
})();
