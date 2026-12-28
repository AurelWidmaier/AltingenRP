// node autoroh.mjs name… : Rohmodell -> geodata/autos/z/<name>.glb (Specular-Glossiness umgerechnet, flach, je Material+Knoten), ohne Vereinfachung
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { metalRough, flatten, dedup, prune, unpartition } from '@gltf-transform/functions'; import fs from 'fs';
const A = '../../geodata/autos/'; fs.mkdirSync(A + 'z', { recursive: true }); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const n of process.argv.slice(2)) { const d = await io.read(A + 'roh/' + n + '/m.glb'); await d.transform(metalRough(), dedup(), flatten(), prune(), unpartition()); await io.write(A + 'z/' + n + '.glb', d); console.log(n, 'ok'); }
