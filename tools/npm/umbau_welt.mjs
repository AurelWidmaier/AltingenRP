import fs from 'fs'; const f='../../game/js/world.js'; let s=fs.readFileSync(f,'utf8'); let n=0;
const R=(a,b)=>{const i=s.indexOf(a); if(i<0||s.indexOf(a,i+1)>=0) throw Error('nicht eindeutig: '+a.slice(0,80)); s=s.replace(a,()=>b); n++;};
R("const UP = V(0, 1, 0);", `const UP = V(0, 1, 0);
// Gemeinsame Werte für alle Materialien: Nacht 0..1 (Fensterlicht), Wind (Laub, Gras), Nässe 0..1 (Straße)
export const UMWELT = { nacht: { value: 0 }, wind: { value: 0 }, zeit: { value: 0 }, nass: { value: 0 } };
const wiegen = (s, staerke) => { s.uniforms.uZeit = UMWELT.zeit; s.uniforms.uWind = UMWELT.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nuniform float uZeit,uWind;').replace('#include <begin_vertex>', \`#include <begin_vertex>
  #ifdef USE_INSTANCING
  { vec3 wp=(instanceMatrix*vec4(position,1.)).xyz; float h=\${staerke}; transformed.x+=sin(uZeit*1.7+wp.x*.35+wp.z*.2)*h*uWind+sin(uZeit*4.3+wp.x*1.9+wp.y*2.)*h*.35*uWind; transformed.z+=cos(uZeit*1.3+wp.z*.4)*h*.7*uWind; }
  #endif\`); };
const nassMat = m => { m.onBeforeCompile = s => { s.uniforms.uNass = UMWELT.nass; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nuniform float uNass;').replace('#include <roughnessmap_fragment>', \`#include <roughnessmap_fragment>
  { float pf=smoothstep(.30,.62,sin(vMapUv.x*1.9+sin(vMapUv.y*1.3))*.25+sin(vMapUv.y*2.3+vMapUv.x*.7)*.25+.4); roughnessFactor=mix(roughnessFactor,mix(.42,.07,pf),uNass); diffuseColor.rgb*=1.-.45*uNass; }\`); }; return m; };`);
R("  const pave = (col) => (g, s) => {", `  // Straßenbelag: feines Korn, helle und dunkle Steinchen, wenige Flickstellen
  T.strasse = canvasTex(1024, (g, s) => { noise(g, s, 206, 16, 15); const r = rng(29); for (let i = 0; i < 26000; i++) { const v = r() < .5 ? 120 + r() * 50 : 225 + r() * 30; g.fillStyle = \`rgba(\${v | 0},\${v | 0},\${v * .98 | 0},.55)\`; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1 + r() * 2); } g.fillStyle = 'rgba(95,95,98,.16)'; g.fillRect(120, 300, 210, 150); g.strokeStyle = 'rgba(40,40,42,.4)'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); let x = r() * s, y = r() * s; g.moveTo(x, y); for (let k = 0; k < 16; k++) g.lineTo(x += (r() - .5) * 26, y += r() * 34); g.stroke(); } });
  const pave = (col) => (g, s) => {`);
R("quadMesh(quads.asphalt, std({ map: T.asphalt, bumpMap: T.asphalt, bumpScale: .6, side: 2 }), .25);","quadMesh(quads.asphalt, nassMat(std({ map: T.strasse, bumpMap: T.strasse, bumpScale: .5, side: 2 })), .25);");
R("quadMesh(quads.pave, std({ map: T.pave, bumpMap: T.paveB, bumpScale: .8, side: 2 }), .6);","quadMesh(quads.pave, nassMat(std({ map: T.pave, bumpMap: T.paveB, bumpScale: .8, side: 2 })), .6);");
// Kacheln
R("  const box = (w, h, d, x = 0, y = 0, z = 0) =>", `  // Kleinteile in Kacheln: was hinter der Kamera oder weit weg ist, wird nicht gezeichnet
  const kacheln = [], kachel = (geo, mat, list, weit) => { const t = new Map(); for (const l of list) push(t, Math.floor(l[0].elements[12] / 90) + ':' + Math.floor(l[0].elements[14] / 90), l); for (const a of t.values()) { const m = instMesh(geo, mat, a); m.computeBoundingSphere(); m.frustumCulled = true; m.weit = weit; kacheln.push(m); } };
  const box = (w, h, d, x = 0, y = 0, z = 0) =>`);
R("  instMesh(frameG, new","  kachel(frameG, new"); s=s.replace("roughness: .6 }), inst.frame);","roughness: .6 }), inst.frame, 260);");
R("  instMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .06, metalness: .55, envMapIntensity: 1.3 }), inst.glass);", `  const glasM = new THREE.MeshStandardMaterial({ roughness: .06, metalness: .55, envMapIntensity: 1.3 });
  // Nachts brennt in etwa jedem dritten Fenster Licht
  glasM.onBeforeCompile = s => { s.uniforms.uNacht = UMWELT.nacht; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\\nvarying float vHaus;varying vec2 vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\\n vHaus=fract(sin(dot(floor(instanceMatrix[3].xyz*3.),vec3(12.99,78.23,37.72)))*43758.5);vGl=position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nuniform float uNacht;varying float vHaus;varying vec2 vGl;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\\n totalEmissiveRadiance+=step(vHaus,.34)*uNacht*mix(vec3(1.,.56,.22),vec3(1.,.8,.55),fract(vHaus*31.))*(1.1+.7*vGl.y)*(.6+fract(vHaus*57.));'); };
  kachel(new THREE.PlaneGeometry(1, 1), glasM, inst.glass, 1400);`);
R("roughness: .8 }), inst.shutter);","roughness: .8 }), inst.shutter, 420);"); s=s.replace("  instMesh(box(1, 1, 1), new THREE.MeshStandardMaterial({ map: T.boards, roughness: .8 }), inst.shutter, 420);","  kachel(box(1, 1, 1), new THREE.MeshStandardMaterial({ map: T.boards, roughness: .8 }), inst.shutter, 420);");
R("  instMesh(box(1, 1, 1), new THREE.MeshStandardMaterial({ map: T.boards, roughness: .8 }), inst.door);","  kachel(box(1, 1, 1), new THREE.MeshStandardMaterial({ map: T.boards, roughness: .8 }), inst.door, 500);");
R("  instMesh(box(1, 1, 1), new THREE.MeshStandardMaterial({ map: T.plaster, roughness: .9 }), inst.beam);","  kachel(box(1, 1, 1), new THREE.MeshStandardMaterial({ map: T.plaster, roughness: .9 }), inst.beam, 1400);");
// Laternen
const a=s.indexOf("  const lamp = (x, z) => {"), e=s.indexOf("\n",a); s=s.slice(0,a)+"  const lampen = [], lamp = (x, z) => lampen.push([x, groundH(x, z), z]);"+s.slice(e); n++;
R("  // Straßenschilder an den Einmündungen", `  { const kopf = new THREE.MeshStandardMaterial({ color: 0xf3efdf, emissive: 0xffc777, emissiveIntensity: 1 }); kopf.onBeforeCompile = s => { s.uniforms.uNacht = UMWELT.nacht; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\\nuniform float uNacht;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\\n totalEmissiveRadiance*=.06+uNacht*6.;'); };
    const an = (g, m, y) => { const q = new THREE.InstancedMesh(g, m, lampen.length); lampen.forEach((l, i) => q.setMatrixAt(i, new THREE.Matrix4().makeTranslation(l[0], l[1] + y, l[2]))); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; scene.add(q); };
    const eisen = new THREE.MeshStandardMaterial({ color: 0x2b3330, metalness: .5, roughness: .7 }); an(new THREE.CylinderGeometry(.05, .08, 4.2, 8), eisen, 2.1); an(new THREE.CylinderGeometry(.26, .16, .5, 4), kopf, 4.4); an(pyramid(.7, .25), eisen, 4.77); }
  // Straßenschilder an den Einmündungen`);
// Wind
R("lm.onBeforeCompile = s => { s.fragmentShader","lm.onBeforeCompile = s => { wiegen(s, '.045'); s.fragmentShader");
R("    if (quality !== 'niedrig') {","    {");
R("lim = quality === 'hoch' ? G.length : G.length / 2;","lim = G.length;");
R("gm.onBeforeCompile = lm.onBeforeCompile;","gm.onBeforeCompile = s => { wiegen(s, 'max(0.,position.y)*.35'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\\n normal=normalize(vNormal);'); }; gm.customProgramCacheKey = () => 'gras';");
R("world.grassTiles.push(m); }","m.voll = m.count; world.grassTiles.push(m); }");
R("  return { geparkt, world,","  return { geparkt, lampen, kacheln, addSeg, world,");
fs.writeFileSync(f,s); console.log('ersetzt',n);
