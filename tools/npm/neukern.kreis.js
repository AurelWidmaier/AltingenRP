const weg=async()=>{FA.ende();S.auto=null;S.fliegt=false;await hin(-142,232);};
// 1 Flucht über echte Straßen, zwei Tempi
for(const [tempo,n] of [[31,2],[31,4],[17,2]]){await weg();const g=autos.find(a=>!a.flug&&a.typ!=='polizei');S.auto=g;g.position.set(S.x,S.y,S.z);const r=WG.route(S.x,S.z,806,-1700);FA.setze(n,'Test');let i=1,t=0,raus=0,nie=0,mx=0;while(FA.stern&&t<75&&i<r.length){let s=tempo/30;while(s>0&&i<r.length){const dx=r[i][0]-S.x,dz=r[i][1]-S.z,l=Math.hypot(dx,dz);if(l<=s){[S.x,S.z]=r[i++];s-=l;}else{S.x+=dx/l*s;S.z+=dz/l*s;S.yaw=g.rotation.y=Math.atan2(dx,dz);s=0;}}S.y=W.groundH(S.x,S.z);g.position.set(S.x,S.y,S.z);g.v=tempo;SP.tick(1/30);t+=1/30;if(!FA.gesehen)nie+=1/30;if(Math.round(t*30)%30===0)await G.SK.sofort(S.x,S.z,120);}
R.push(`   Tempo ${(tempo*3.6).toFixed(0)} km/h, ${n} Sterne: nach ${t.toFixed(0)} s ${FA.stern?'noch gesucht':'abgehängt'}, ungesehen ${nie.toFixed(0)} s, Wegpunkt ${i}/${r.length}`);if(tempo>30&&n===2)ok('schnell abgehängt',!FA.stern);}
// 2 ausserhalb schneller als innerhalb
const lauf=async(dx)=>{await weg();FA.setze(2,'Test');T(.3);const x=S.x,z=S.z;let t=0;while(FA.stern&&t<90){S.x=x+dx;S.z=z;S.y=dx?W.groundH(S.x,S.z):-9;SP.tick(1/30);t+=1/30;}return t;};
const aus=await lauf(420);ok('ausserhalb verliert',aus<22,aus.toFixed(0)+' s');const vst=await lauf(0);ok('unter der Erde verliert',vst<16,vst.toFixed(0)+' s');
// 3 Autowechsel
await weg();FA.setze(1,'T');const c=autos.filter(a=>!a.flug);S.auto=c[0];SP.tick(.3);S.x+=300;SP.tick(.3);S.auto=c[1];SP.tick(.3);SP.tick(.3);ok('Autowechsel',/Neues Fahrzeug/.test(toast()),toast());
// 4 Hubschrauber
await weg();FA.setze(2,'T');for(let i=0;i<30;i++)SP.tick(1/30);ok('kein Heli bei 2',!FA.heli);FA.setze(3,'T');let sah=0;for(let i=0;i<30*14;i++){SP.tick(1/30);if(!FA.stern)break;if(FA.heli?.sieht)sah++;}ok('Heli bei 3 sieht mich',sah>30,sah+' Bilder');if(!FA.stern)FA.setze(3,'T');S.y=-9;for(let i=0;i<30;i++)SP.tick(1/30);ok('unter der Erde blind',!FA.heli?.sieht&&!FA.gesehen,'y '+S.y.toFixed(1)+' Sterne '+FA.stern+' Heli '+FA.heli?.sieht+' gesehen '+FA.gesehen);
// 5 in der Luft: Streifen sehen nicht hoch
await weg();FA.setze(2,'T');S.auto=SP.FP.flotte[3];S.fliegt=true;S.y=W.groundH(S.x,S.z)+140;for(let i=0;i<30;i++)SP.tick(1/30);ok('hoch oben ungesehen',!FA.gesehen);FA.ende();ok('Ende räumt auf',!FA.heli&&!FA.U.length&&!FA.kreis);
