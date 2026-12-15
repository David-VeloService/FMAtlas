const ctx = require('./laad'); const fs = require('fs');
const O = ctx.FAExcelOefeningen['wpmbec01-wk4'];
const seed = +(process.argv[2] || 123456); const out = process.argv[3] || `/tmp/sjabloon-${seed}.xlsx`;
const p = O.genereer(seed); const m = O.model(p);
fs.writeFileSync(out, Buffer.from(O.sjabloon(p)));
console.log(JSON.stringify({ seed, p, ks: m.ks, tvt: +m.tvt.toFixed(4), ncw: +m.ncw.toFixed(2) }));
