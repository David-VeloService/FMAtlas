// node maak-sjabloon.js <oefening-id> <pogingcode> <uitbestand>  → schrijft het sjabloon en print de casus als JSON
const ctx = require('./laad'); const fs = require('fs');
const [id, code, out] = [process.argv[2], +process.argv[3], process.argv[4]];
const O = ctx.FAExcelOefeningen[id];
const p = O.genereer(code); const m = O.model(p);
fs.writeFileSync(out, Buffer.from(O.sjabloon(p)));
const extra = O.antwoorden ? O.antwoorden(p) : {};
console.log(JSON.stringify({ seed: code, p, ks: m.ks, tvt: m.tvt, ncw: m.ncw, ...extra }));
