// Fensterglas mit Blick ins Zimmer: Der Shader rechnet hinter jeder Scheibe einen Raum mit Boden, Wänden, Möbeln, Vorhang und Lampe aus.
import * as THREE from 'three';
export function raumGlas(UMWELT) {
  const m = new THREE.MeshStandardMaterial({ roughness: .05, metalness: 0, envMapIntensity: 2.2 });
  m.onBeforeCompile = s => {
    s.uniforms.uNacht = UMWELT.nacht;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHaus;varying vec2 vGl;varying vec3 vBlick;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 M=modelMatrix*instanceMatrix; vec3 a=M[0].xyz,b=M[1].xyz,c=M[2].xyz; float la=length(a),lb=length(b); vec3 w=(M*vec4(position,1.)).xyz-cameraPosition;
      vHaus=fract(sin(dot(floor(instanceMatrix[3].xyz*3.),vec3(12.99,78.23,37.72)))*43758.5); vGl=vec2(position.x*la,position.y*lb); vBlick=vec3(dot(w,a/la),dot(w,b/lb),dot(w,normalize(c))); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uNacht;varying float vHaus;varying vec2 vGl;varying vec3 vBlick;
      float kst(vec2 p,vec2 a,vec2 b){vec2 q=step(a,p)*step(p,b);return q.x*q.y;}
      vec3 zimmer(){
        float h=vHaus,h1=fract(h*17.3),h2=fract(h*57.7),h3=fract(h*131.9); vec3 d=normalize(vBlick); d.z=min(d.z,-.02);
        vec3 lo=vec3(-1.35-h1*.8,-1.5,-2.6-h2*1.6),hi=vec3(1.35+h3*.8,1.05,0.),o=vec3(vGl,0.);
        vec3 t3=vec3((d.x>0.?hi.x-o.x:lo.x-o.x)/d.x,(d.y>0.?hi.y-o.y:lo.y-o.y)/d.y,lo.z/d.z); float t=min(t3.x,min(t3.y,t3.z)); vec3 p=o+d*t;
        vec3 wand=mix(mix(vec3(.82,.76,.64),vec3(.60,.70,.66),step(.5,h1)),mix(vec3(.80,.66,.58),vec3(.72,.74,.80),step(.5,h2)),step(.5,h3)),c; float tiefe=clamp(-p.z/4.2,0.,1.);
        if(t==t3.y){ if(d.y<0.){ float b=step(.06,fract(p.x*4.)); c=mix(vec3(.34,.21,.12),vec3(.46,.30,.18),fract(sin(floor(p.x*4.)*91.7)*43.7))*(.75+.25*b); c=mix(c,mix(vec3(.55,.18,.16),vec3(.22,.32,.42),step(.5,h2)),kst(p.xz,vec2(-.8,-2.2),vec2(.8,-.7))); } else c=vec3(.88)+vec3(.4)*kst(p.xz,vec2(-.25,lo.z*.5-.25),vec2(.25,lo.z*.5+.25)); }
        else { vec2 q=t==t3.z?p.xy:p.zy; c=wand*(.92+.08*step(.5,fract(q.y*1.5+h)));
          if(t==t3.z){
            float r=kst(q,vec2(-1.1+h1*.5,-1.5),vec2(-.15+h1*.5,.55)); vec2 f=fract(q*vec2(9.,2.6)); vec3 buch=mix(vec3(.55,.16,.13),mix(vec3(.16,.30,.42),vec3(.72,.62,.36),fract(h1*7.+floor(q.x*9.)*.37)),fract(floor(q.x*9.)*.618)); c=mix(c,mix(vec3(.30,.19,.11),buch,step(.14,f.y)*step(.1,f.x)*step(f.y,.6+.35*fract(floor(q.x*9.)*.77))),r*step(.35,h2));
            c=mix(c,vec3(.36,.24,.15),kst(q,vec2(.35,-1.5),vec2(1.15,.5))*step(h2,.35)); c=mix(c,vec3(.75,.68,.5),kst(q,vec2(.98,-.55),vec2(1.05,-.48))*step(h2,.35));
            c=mix(c,vec3(.16,.13,.11),kst(q,vec2(.25,-.35),vec2(1.0,.3))*step(.35,h2)); c=mix(c,mix(vec3(.35,.52,.62),vec3(.62,.55,.33),h3)+.12*sin(q.x*13.)*sin(q.y*9.),kst(q,vec2(.31,-.29),vec2(.94,.24))*step(.35,h2));
          } else c=mix(c,vec3(.42,.28,.17),kst(q,vec2(-1.9,-1.5),vec2(-.9,-.55))); }
        // Tisch oder Sofa mitten im Raum
        float zt=-1.35-h2*.5,tt=zt/d.z; vec3 q=o+d*tt; if(tt<t){ vec3 mo=mix(vec3(.40,.22,.20),vec3(.28,.33,.38),step(.5,h1)); float k=kst(q.xy,vec2(-.85+h3*.4,-1.5),vec2(.65+h3*.4,-.72)); c=mix(c,mo*(.8+.2*step(.04,fract((q.x+h3)*1.35))),k*step(.3,h3)); float la=smoothstep(.17,.15,length((q.xy-vec2(.1,.62))*vec2(1.,1.4))); c=mix(c,vec3(1.,.86,.6)*(1.+uNacht*2.),la); c=mix(c,vec3(.12),kst(q.xy,vec2(.09,.7),vec2(.11,1.05))); }
        float licht=mix(.95,.32,tiefe)*(.55+.45*smoothstep(-1.6,.6,p.y)); vec3 tag=c*licht; float an=step(h,.4); vec3 nacht=c*(an*mix(vec3(1.9,1.2,.6),vec3(1.7,1.4,1.),h2)+.012);
        c=mix(tag,nacht,uNacht);
        // Vorhang an beiden Seiten, unten manchmal Blumen
        float vo=.17+.16*h1,falte=.72+.28*sin(vGl.x*70.); vec3 stoff=mix(vec3(.92,.90,.84),mix(vec3(.72,.40,.34),vec3(.55,.62,.50),h3),step(.6,h2)); float an2=smoothstep(vo,vo-.03,.47-abs(vGl.x))*0.+step(.47-abs(vGl.x),vo*.8); c=mix(c,stoff*falte*mix(.8,an*.9+.02,uNacht),an2*step(.22,h3)*.94);
        float bl=step(vGl.y,-.36+.05*sin(vGl.x*31.+h*20.))*step(abs(vGl.x+.05),.3); c=mix(c,mix(vec3(.16,.30,.12),vec3(.75,.18,.24),step(.62,fract(sin(dot(floor(vGl*22.),vec2(12.9,78.2)))*437.))),bl*step(.62,h1)*(1.-uNacht*.8));
        return c; }`).replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=vec3(.015);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=zimmer()*mix(.62,.85,uNacht);');
  };
  return m;
}
