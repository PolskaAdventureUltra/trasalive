// Kopiuje ../rolnik (ta sama aplikacja co na trasalive.pl/rolnik) do www i dopasowuje ją do sklepów.
// Lista plików = FILES z rolnik/sw.js. Każda podmiana musi trafić dokładnie raz, inaczej przerywamy.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const tu = dirname(fileURLToPath(import.meta.url)), web = resolve(tu, "../../rolnik"), out = resolve(tu, "../www");
const FILES = JSON.parse(readFileSync(join(web, "sw.js"), "utf8").match(/const FILES = (\[[\s\S]*?\]);/)[1]).filter((f) => f !== "./" && !f.endsWith(".webmanifest"));
rmSync(out, { recursive: true, force: true });
for (const f of FILES) { mkdirSync(dirname(join(out, f)), { recursive: true }); copyFileSync(join(web, f), join(out, f)); }
copyFileSync(resolve(tu, "../node_modules/@capacitor/core/dist/capacitor.js"), join(out, "capacitor.js"));
for (const f of ["stary.js", "natywne.js"]) copyFileSync(resolve(tu, "../src", f), join(out, f));
function zmien(plik, pary) {
  let s = readFileSync(join(out, plik), "utf8").replace(/\r\n/g, "\n");
  for (const [a, b, ile = 1] of pary) {
    const n = s.split(a).length - 1; if (n !== ile) throw new Error(`${plik}: ${n}x zamiast ${ile}x: ${a}`);
    s = s.split(a).join(b);
  }
  writeFileSync(join(out, plik), s);
}
const html = readFileSync(join(web, "index.html"), "utf8"), app = html.match(/<script src="app\.js[^>]*><\/script>/)[0];
zmien("index.html", [
  [app, '<script src="stary.js"></script>\n<script src="capacitor.js"></script>\n<script src="natywne.js"></script>'], // natywne.js samo dołącza app.js
  ['<link rel="manifest" href="manifest.webmanifest">\n', ""],
  ["script-src 'self'; style-src 'self'; img-src 'self' data:", "script-src 'self' capacitor://localhost; style-src 'self' capacitor://localhost; img-src 'self' capacitor://localhost data:"],
  ['class="brand" href="../"', 'class="brand" href="https://trasalive.pl/" target="_blank"'],
  // zasady płatności sklepów: w aplikacji nie ma ceny ani drogi do zakupu poza sklepem
  ['<h2>Pełna wersja: <span id="price">', '<h2>Pełna wersja<span id="price" hidden>'],
  ['<div id="licBuy"><ul class="steps">', '<div id="licBuy"><ul class="steps" hidden>'],
  ['<a class="btn primary" id="buyMail">', '<a class="btn primary" id="buyMail" hidden>'],
  ['<p class="hint">Płacisz przelewem dopiero po naszej odpowiedzi. <a href="../regulamin.html">Regulamin i dane osobowe</a></p>', ""],
  ['<a href="../regulamin.html#karta">Zasady</a>', "Zasady wyślemy w odpowiedzi."],
  ["jeśli zgubisz telefon lub wyczyścisz przeglądarkę", "jeśli zgubisz telefon lub usuniesz aplikację"],
  ['<a class="btn" id="fbMail">Napisz opinię</a>', '<a class="btn" id="fbMail">Napisz opinię</a><p class="hint"><a href="https://trasalive.pl/rolnik/prywatnosc.html" target="_blank" rel="noopener">Polityka prywatności</a> · wersja <span id="wersja"></span></p>'],
]);
if (readFileSync(join(out, "index.html"), "utf8").includes('"../')) throw new Error("Został link względny ../");
let css = readFileSync(join(out, "style.css"), "utf8");
css = css.replace(/env\(safe-area-inset-(top|bottom)\)/g, "var(--safe-area-inset-$1, env(safe-area-inset-$1))");
// Android: pasek systemowy na dole zielony jak nagłówek, bo jego ikony są białe
css += "\nhtml.android .tabs { padding-bottom: 0; border-bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom)) solid var(--green); }\n";
css += `
#stary { position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 100; overflow: auto; background: #f3f1e7; color: #1d2a20; padding: 56px 24px 40px; font-size: 18px; }
#stary h1 { font-size: 26px; margin: 0 0 12px; } #stary p { margin: 0 0 20px; } #stary .btn { display: block; margin: 0 0 12px; text-align: center; }
`;
writeFileSync(join(out, "style.css"), css);
console.log(`www gotowe: ${FILES.length} plików`);
