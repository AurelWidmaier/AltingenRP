// npm install && npm run bauen -> programm/fertig/Altingen-win32-x64/Altingen.exe und Altingen-Windows.zip. Anderer Zielordner: node bauen.mjs <Ordner>
import { packager } from '@electron/packager'; import { fileURLToPath } from 'url'; import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process'; import { createRequire } from 'module';
const hier = path.dirname(fileURLToPath(import.meta.url)), ziel = path.resolve(process.argv[2] || path.join(hier, 'fertig')), spiel = path.join(hier, '..', 'game'), { pruefsumme } = createRequire(import.meta.url)('./aktuell.cjs');
// Mitgelieferter Stand mit Prüfsummen, damit das Programm später nur Geändertes lädt
const git = (...a) => execFileSync('git', a, { cwd: hier, encoding: 'utf8' }).trim(), geaendert = !!git('status', '--porcelain', '--', '../game'), dateien = {};
for (const e of fs.readdirSync(spiel, { recursive: true, withFileTypes: true })) if (e.isFile()) { const f = path.join(e.parentPath, e.name); dateien[path.relative(spiel, f).split(path.sep).join('/')] = pruefsumme(fs.readFileSync(f)); }
fs.mkdirSync(ziel, { recursive: true }); const stand = path.join(ziel, 'stand.json'); fs.writeFileSync(stand, JSON.stringify({ commit: geaendert ? '' : git('rev-parse', 'HEAD'), zeit: geaendert ? Date.now() : +git('log', '-1', '--format=%ct') * 1000, dateien }));
const [o] = await packager({ dir: hier, out: ziel, overwrite: true, platform: 'win32', arch: 'x64', electronVersion: '45.8.2', name: 'Altingen', icon: path.join(hier, 'altingen.ico'), extraResource: [spiel, stand], ignore: [/^\/fertig/, /^\/node_modules/, /^\/bauen\.mjs$/, /^\/package-lock\.json$/], prune: false });
console.log('Fertig: ' + path.join(o, 'Altingen.exe'));
const zip = path.join(ziel, 'Altingen-Windows.zip'); fs.rmSync(zip, { force: true }); execFileSync(path.join(process.env.SystemRoot || 'C:/Windows', 'System32', 'tar.exe'), ['-a', '-c', '-f', zip, '-C', ziel, path.basename(o)]);
console.log(`Zum Weitergeben: ${zip} (${Math.round(fs.statSync(zip).size / 1048576)} MB)`);
