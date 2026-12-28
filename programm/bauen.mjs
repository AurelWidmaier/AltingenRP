// npm install && npm run bauen -> programm/fertig/Altingen-win32-x64/Altingen.exe
import { packager } from '@electron/packager'; import { fileURLToPath } from 'url'; import path from 'path';
const hier = path.dirname(fileURLToPath(import.meta.url));
const [o] = await packager({ dir: hier, out: path.join(hier, 'fertig'), overwrite: true, platform: 'win32', arch: 'x64', electronVersion: '45.8.2', name: 'Altingen', icon: path.join(hier, 'altingen.ico'), extraResource: [path.join(hier, '..', 'game')], ignore: [/^\/fertig/, /^\/node_modules/, /^\/bauen\.mjs$/, /^\/package-lock\.json$/], prune: false });
console.log('Fertig: ' + path.join(o, 'Altingen.exe'));
