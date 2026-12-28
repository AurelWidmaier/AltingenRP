// Flammen, Rauch, Wasser, Dampf und Funken in einem einzigen Zeichenaufruf
import * as THREE from 'three';
export const FLAMME = 0, RAUCH = 1, WASSER = 2, DAMPF = 3, FUNKE = 4, SPLITTER = 5, LAUB = 6;
export function partikel(scene, max = 1500) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  // Wolkige Vorlage: viele weiche Kreise, zum Rand hin ausgeblendet
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 38, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 10 + r() * 20, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const tex = new THREE.CanvasTexture(c), geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(max * 4), B = new Float32Array(max * 4), C = new Float32Array(max * 3), at = (n, a, k) => { const b = new THREE.InstancedBufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; }, bA = at('aA', A, 4), bB = at('aB', B, 4), bC = at('aC', C, 3);
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: tex }, uTag: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aA,aB;attribute vec3 aC;varying vec2 vU;varying vec4 vB;varying float vW;void main(){vB=aB;vec4 m=viewMatrix*vec4(aA.xyz,1.);vec2 p=position.xy;vU=p*.5+.5;
      if(aB.x>1.5&&aB.x<2.5||aB.x>3.5&&aB.x<4.5){vec3 v=(viewMatrix*vec4(aC,0.)).xyz;float l=length(v.xy);vec2 d=l>.01?v.xy/l:vec2(0.,1.),n=vec2(d.y,-d.x);m.xy+=n*p.x*aA.w+d*p.y*(aA.w+l*.034);}
      else{float w=aB.z+(aB.x>4.5?aB.y*14.:0.),s=sin(w),c=cos(w);if(aB.x>4.5&&aB.x<5.5)p.x*=.28;vec2 q=mat2(c,s,-s,c)*p;if(aB.x<.5)q=vec2(p.x*.8,p.y*1.45);m.xy+=q*aA.w;}
      vW=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `uniform sampler2D t;uniform float uTag;varying vec2 vU;varying vec4 vB;varying float vW;void main(){float a=vB.y,k=vB.x,z=vB.w;vec2 q=vU*2.-1.;float r=1.-smoothstep(.35,1.,length(q));vec4 o;
      if(k<.5){float n=texture2D(t,vU*vec2(.75,.6)+vec2(z,z*.7-a*.5)).r+texture2D(t,vU*1.4+vec2(-z,-a*.9)).r*.5;float f=(1.-smoothstep(.1,1.,abs(q.x)*(1.15+vU.y*1.3)))*smoothstep(0.,.22,vU.y)*(1.-smoothstep(.25,1.,vU.y));float d=smoothstep(.12+a*.55,.6+a*.55,f*(.35+n));vec3 c=mix(vec3(3.4,.5,.04),vec3(7.5,3.1,.55),smoothstep(.35,.95,d)*(1.-a));o=vec4(c*d*(1.-a*.55),d*.22);}
      else if(k<1.5){float n=texture2D(t,vU*.8+z).r;float d=r*smoothstep(.05,.6,n)*(1.-a)*smoothstep(0.,.12,a)*.5;vec3 c=mix(vec3(.05,.045,.04),vec3(.34,.34,.35),a)*(.12+uTag);o=vec4(c*d,d);}
      else if(k<2.5){float d=(1.-smoothstep(.2,1.,length(q)))*(.95-.5*a);o=vec4(vec3(.86,1.,1.14)*(.25+uTag*1.75)*d,d*.85);}
      else if(k<3.5){float d=r*(.35+texture2D(t,vU*.7+z).r)*(1.-a)*.3;o=vec4(vec3(1.15)*(.15+uTag)*d,d);}
      else if(k>4.5){float d=(k>5.5?step(length(q*vec2(1.,1.7)),1.):1.)*(1.-smoothstep(.8,1.,a));vec3 c=k>5.5?mix(vec3(.05,.13,.02),vec3(.14,.27,.05),z):mix(vec3(.13,.07,.035),vec3(.3,.19,.1),z);o=vec4(c*(.06+uTag*1.7)*d,d);}
      else{float d=(1.-smoothstep(.1,1.,length(q)))*(1.-a);o=vec4(vec3(12.,4.5,.9)*d,0.);}
      o*=smoothstep(.25,1.1,vW);gl_FragColor=o;}`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh); const L = [];
  // Neues Teilchen: Art, Ort, Geschwindigkeit, Lebensdauer, Größe; extra: g Schwerkraft, w Wachstum, z2 Luftwiderstand, treffer(p) -> true löscht es
  const neu = (art, x, y, z, vx, vy, vz, leben, gr, o = {}) => { if (L.length < max) L.push({ art, x, y, z, vx, vy, vz, t: 0, leben, gr, rot: Math.random() * 6.28, s: Math.random(), g: 0, w: 0, z2: 0, ...o }); };
  function tick(dt, tag, wind = 0) {
    mat.uniforms.uTag.value = tag; let n = 0; const zwei = dt / 2;
    for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; let tot = p.t >= p.leben; for (let k = 0; k < 2 && !tot; k++) { p.vy -= p.g * zwei; p.x += p.vx * zwei; p.y += p.vy * zwei; p.z += p.vz * zwei; if (p.treffer?.(p)) tot = true; } if (p.z2) { const f = Math.max(0, 1 - p.z2 * dt); p.vx = p.vx * f + wind * dt * .5; p.vz *= f; } if (tot) { L[i] = L.at(-1); L.pop(); } }
    for (const p of L) { const a = p.t / p.leben; A.set([p.x, p.y, p.z, p.gr * (1 + p.w * a)], n * 4); B.set([p.art, a, p.rot + p.t * .4, p.s], n * 4); C.set([p.vx, p.vy, p.vz], n * 3); n++; }
    geo.instanceCount = n; bA.needsUpdate = bB.needsUpdate = bC.needsUpdate = true; mesh.visible = n > 0;
  }
  return { neu, tick, leeren() { L.length = 0; }, get zahl() { return L.length; } };
}
