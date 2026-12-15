// Laadt de browserbestanden van de Excel-oefening in node (zelfde globale namen als in de browser).
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const root = path.resolve(__dirname, '../..');
const ctx = { TextEncoder, console, Math, Number, String, Object, Array, Set, Map, Uint8Array, Uint32Array, DataView, ArrayBuffer, JSON, RegExp, Error, parseFloat, Date };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['js/vendor/xlsx.mini.min.js', 'js/excel/xlsx-schrijver.js', 'js/excel/controle.js', 'js/excel/wpmbec01-wk4.js', 'js/excel/wpmbec01-wk3.js', 'js/excel/wpmbec01-wk5.js'])
  if (fs.existsSync(path.join(root, f))) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8') + (f.includes('vendor') ? ';globalThis.XLSX=XLSX;' : ''), ctx, { filename: f });
module.exports = ctx;
