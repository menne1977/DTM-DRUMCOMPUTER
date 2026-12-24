'use strict';{
const $=i=>document.getElementById(i),plug=window.DTM||null,native=window.native||(plug?plug.nat={}:null),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// id, Name, GM-Note, Grundpegel dB, weitere Noten
const P=[['crashL','Crash 1',49,-9],['crashR','Crash 2',57,-9],['china','China',52,-10],['splash','Splash',55,-11],['ride','Ride',51,-11,[59]],['bell','Ride-Glocke',53,-12],['hho','Hi-Hat offen',46,-12,[26]],['hhc','Hi-Hat zu',42,-13,[22]],['hhp','Hi-Hat Fu\u00df',44,-17],['tom1','Tom 1',50,-3,[48]],['tom2','Tom 2',47,-3],['tom3','Tom 3',45,-3],['tom4','Standtom',41,-2,[43]],['snare','Snare',38,-1,[40]],['side','Rimclick',37,-9],['kickR','Kick 1',36,0],['kickL','Kick 2',35,0],['cowbell','Cowbell',56,-13],['tamb','Tamburin',54,-15],['clap','Clap',39,-8],['shaker','Shaker',82,-16,[69,70]],['conga','Conga hoch',63,-8,[62,60]],['tumba','Conga tief',64,-6,[61]]];
const PI={};P.forEach((p,i)=>PI[p[0]]={i,name:p[1],note:p[2],db:p[3],alt:p[4]||[]});const IDS=P.map(p=>p[0]);
const CH={vol:0,pan:0,tune:0,len:100,lo:0,hi:0,rev:100,mute:0,solo:0,kit:''};
const MA={vol:0,rev:12,size:35,comp:35,sat:15,low:0,mid:0,high:0};
const SOUNDS={
'Death Metal':{kit:'metal',ma:{rev:7,size:25,comp:50,sat:28,low:1,mid:-2,high:2},ch:{kickR:{lo:2,hi:7},kickL:{lo:2,hi:7},snare:{hi:3,vol:1},tom1:{hi:3},tom2:{hi:3},tom3:{hi:3},tom4:{hi:3,lo:2}}},
'Metal Studio':{kit:'metal',ma:{},ch:{kickR:{hi:3},kickL:{hi:3}}},
'Metal trocken':{kit:'metal',ma:{rev:0,comp:25,sat:8},ch:{}},
'Gro\u00dfe Halle':{kit:'metal',ma:{rev:38,size:75,comp:40},ch:{kickR:{rev:35},kickL:{rev:35},snare:{vol:1,rev:140}}},
'Vintage':{kit:'vintage',ma:{rev:10,comp:35,sat:20},ch:{}},
'Blues-Club':{kit:'vintage',ma:{rev:22,size:30,comp:20,sat:12,high:-2},ch:{kickR:{vol:-2},snare:{vol:-2}}},
'Garage':{kit:'vintage',ma:{rev:18,size:20,comp:85,sat:75,mid:4,low:-2},ch:{}},
'Modern Rock':{kit:'drs',ma:{rev:12,comp:40},ch:{kickR:{hi:3},kickL:{hi:3}}},
'Stadion-Rock':{kit:'drs',ma:{rev:32,size:70,comp:50,sat:20},ch:{kickR:{rev:40},kickL:{rev:40},snare:{vol:1,rev:150}}},
'80er Riesen-Kit':{kit:'rusty',ma:{rev:16,size:45,comp:45,sat:20},ch:{}},
'Doom tief':{kit:'rusty',ma:{rev:22,size:55,comp:55,sat:40,low:2},ch:{kickR:{tune:-2},kickL:{tune:-2},snare:{tune:-3},tom1:{tune:-2},tom2:{tune:-2},tom3:{tune:-2},tom4:{tune:-2}}},
'Jazz & Percussion':{kit:'swirly',ma:{rev:14,size:35,comp:15,sat:5},ch:{}},
'Studio trocken':{kit:'studio',ma:{rev:5,size:25,comp:30,sat:10},ch:{}},
'Studio gro\u00df':{kit:'studio',ma:{rev:24,size:60,comp:45,sat:18},ch:{snare:{rev:140}}},
'Naked Rock':{kit:'naked',ma:{rev:8,size:30,comp:35,sat:15},ch:{}},
'Groove Metal':{kit:'naked',ma:{rev:7,size:25,comp:55,sat:32,low:1,mid:-2,high:2},ch:{snare:{kit:'snj',hi:2},kickR:{lo:2,hi:6},kickL:{lo:2,hi:6}}},
'Jazz mit Besen':{kit:'besen',ma:{rev:16,size:35,comp:12,sat:5},ch:{}},
'Dreckiger Keller':{kit:'keller',ma:{rev:12,size:22,comp:70,sat:50},ch:{}},
'Lo-Fi':{kit:'lofi',ma:{rev:12,size:25,comp:60,sat:45,high:-4},ch:{}},
'Elektro':{kit:'elektro',ma:{rev:10,size:30,comp:20,sat:10},ch:{}},
'Analog tief':{kit:'tr8',ma:{rev:6,size:25,comp:20,sat:20},ch:{}},
'Techno':{kit:'tr9',ma:{rev:10,size:30,comp:35,sat:25},ch:{}}};
// Alle Klangquellen: ganze Kits, einzelne Snares und eigene Erweiterungen
const KITS=[['metal','Metal'],['vintage','Vintage'],['drs','Modern Rock'],['rusty','80er Riesen-Kit'],['swirly','Jazz & Percussion'],['studio','Studio'],['naked','Naked Rock'],['besen','Jazz-Besen'],['keller','Dreckiger Keller'],['lofi','Lo-Fi'],['elektro','Elektro'],['tr8','Analog tief'],['tr9','Techno'],['perc','Percussion'],['sn10','Snare 10 Zoll'],['sn12','Snare 12 Zoll'],['sn13','Snare 13 Zoll Rimshot'],['sn14a','Snare 14 Zoll Rimshot'],['sn14d','Snare 14 Zoll hell'],['sn14p','Snare 14 Zoll voll'],['sn14m','Snare 14 Zoll ged\u00e4mpft'],['sn16','Snare 16 Zoll'],['sn20','Snare 20 Zoll'],['snj','Snare 13 Zoll Black Metal'],['sn65','Snare Studio Rimshot'],['sn67','Snare Studio ohne Teppich'],['sn22','Snare 22 Zoll'],['snb','Snare 13 Zoll mit Besen']].map(([id,name])=>({id,name}));
const HAS={elektro:['kickR','kickL','snare','side','hhc','hhp','hho','tom1','tom2','tom3','tom4','crashL','crashR','china','splash','ride','bell','cowbell','tamb','clap'],tr8:IDS,tr9:IDS,...window.KITHAS};
for(const n in SOUNDS)if(!HAS[SOUNDS[n].kit])delete SOUNDS[n];for(let i=KITS.length;i--;)if(!HAS[KITS[i].id])KITS.splice(i,1); // nicht in jeder Ausgabe stecken alle Kits
const FULLNESS={kickR:.25,kickL:.24,snare:.25,side:.13,hhc:.19,hhp:.19,hho:.22,tom1:.21,tom2:.21,tom3:.28,tom4:.22,crashL:.2,crashR:.22,china:.21,splash:.21,ride:.2,bell:.17,cowbell:.3,tamb:.2,clap:.17,shaker:.17,conga:.35,tumba:.35};
const newPat=()=>({name:'',sig:'4/4',bars:1,t:{}});
const fresh=()=>({v:1,bpm:118,swing:0,hum:25,cur:0,pats:Array.from({length:8},newPat),song:[],songmode:false,sound:'Metal Studio',ch:{},ma:{...MA},fillev:4,filltype:'mix',count:true,click:false,tr:{on:false,add:2,bars:4,max:180},own:{}});
const addUser=k=>{KITS.push({id:k.id,name:k.name,user:true});HAS[k.id]=k.has;SOUNDS[k.name]={kit:k.id,ma:{},ch:{},user:true}};
let used=false,S=fresh(),bar=0,tool='x',sel='kickR',clip=null,undo=[],redo=[],styleSel='',cat='Rock',notes={};
const store=plug?{get:(k,d)=>k==='state'?plug.state??d:k in plug.store?JSON.parse(plug.store[k]):d,set(k,v){if(k==='state')plug.push();else{const s=JSON.stringify(v);plug.store[k]=s;plug.send('store',{k,v:s});if(k==='notes')plug.push()}return true}}:{get(k,d){try{return JSON.parse(localStorage.getItem('dtmdc_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('dtmdc_'+k,JSON.stringify(v));return true}catch{return false}}};
const ch=p=>({...CH,...S.ch[p]});
const TOOL={x:['Normal',100],X:['Akzent',127],o:['Leise',42],d:['Doppelt',228],m:['Dreifach',356],f:['Flam',484],'-':['L\u00f6schen',0]}; // Wert = St\u00e4rke + 128 * Art
// ---------- Muster
function fromStyle(s){const p=newPat(),sg=SIGS[s[3]];p.name=s[1];p.sig=s[3];let L=0;
 const put=(id,a)=>{p.t[id]=a;L=Math.max(L,a.length)};
 for(const[k,str]of Object.entries(s[5])){const a=[...str].map(c=>c==='-'?0:TOOL[c][1]);
  if(k==='kk'){let n=0;const r=[],l=[];a.forEach((v,i)=>{const u=v&&n++%2;r[i]=u?0:v;l[i]=u?v:0});put('kickR',r);put('kickL',l)}else put(SHORT[k],a)}
 p.bars=L/sg.n;return p}
const pat=()=>S.pats[S.cur],hasHits=p=>Object.values(p.t).some(a=>a.some(Boolean));
function setStep(p,id,i,v){const N=SIGS[p.sig].n*p.bars;let a=p.t[id];if(!a)a=p.t[id]=Array(N).fill(0);while(a.length<N)a.push(0);a[i]=v}
function genFill(p,type){const g=SIGS[p.sig],q=g.s===.125?2:1,bt=g.b/q,n=g.n/q,h={};
 if(type==='mix')type=['tom','wirbel','dbl','kurz','drei','tom'][Math.random()*6|0];
 const len=type==='kurz'?bt:Math.min(n,bt*2),st=n-len,add=(i,id,v)=>(h[i*q]??=[]).push([id,v]);
 for(let j=0;j<len;j++){const i=st+j,beat=j%bt===0,f=j/len,v=beat?122:98;
  if(type==='tom'||type==='kurz'){add(i,['snare','tom1','tom2','tom4'][f*4|0],v);if(beat)add(i,'kickR',105)}
  if(type==='wirbel'){add(i,'snare',50+f*75|0);if(beat)add(i,'kickR',105)}
  if(type==='dbl'){add(i,j%2?'kickL':'kickR',104);if(j%2===0)add(i,['snare','tom1','tom3','tom4'][f*4|0],118)}
  if(type==='drei'){const m=j%3;add(i,m===0?['tom1','tom2','tom4'][(j/3|0)%3]:m===1?'kickR':'kickL',m?100:120)}}
 return{st:st*q,h}}
// ---------- Ablauf (f\u00fcr Live und Export gleich)
class Seq{constructor(t,get,once){Object.assign(this,{t,get,once,step:0,b:0,si:0,sr:0,count:0,bpm:get().bpm,end:false,crash:false,fillNow:false,plan:null})}
 begin(){const s=this.get();this.song=s.songmode&&s.song.length>0;
  if(this.b===0){if(this.song){if(this.si>=s.song.length)this.si=0;this.pi=s.song[this.si].p}else this.pi=s.cur}
  const p=s.pats[this.pi];if(this.b>=p.bars)this.b=0;
  const ev=+s.fillev;this.plan=ev&&(this.count+1)%ev===0?genFill(p,s.filltype):null;this.cr=this.crash;this.crash=!!this.plan}
 next(){if(this.step===0)this.begin();const s=this.get(),p=s.pats[this.pi],g=SIGS[p.sig];
  if(this.step>=g.n){this.step=0;return this.next()}
  if(this.fillNow&&!this.plan){const f=genFill(p,s.filltype);if(this.step<=f.st){this.plan=f;this.crash=true;this.fillNow=false}}
  const i=this.step,dur=60/this.bpm*g.s,abs=this.b*g.n+i,sub=g.s===.125?i>>1:i,hits=[];
  const off=(g.s<.3&&sub%2)?s.swing/100*.66*60/this.bpm*.25:0;
  if(this.plan&&i>=this.plan.st){for(const[id,v]of this.plan.h[i]||[])hits.push({p:id,v,r:0})}
  else for(const id of IDS){const v=p.t[id]?.[abs];if(v&&!(this.cr&&i===0&&/hh|ride|bell/.test(id)))hits.push({p:id,v:v%128,r:v>>7})}
  if(this.cr&&i===0){if(!hits.some(h=>/crash|china/.test(h.p)))hits.push({p:'crashL',v:118,r:0});if(!hits.some(h=>/kick/.test(h.p)))hits.push({p:'kickR',v:118,r:0})}
  const e={t:this.t+off,t0:this.t,dur,hits,i,abs,pi:this.pi,bar:this.b,si:this.song?this.si:-1,beat:i%g.b===0,bpm:this.bpm};
  this.t+=dur;if(++this.step>=g.n){this.step=0;this.count++;if(s.tr.on&&!this.once&&this.count%s.tr.bars===0&&this.bpm<s.tr.max)this.bpm=Math.min(s.tr.max,this.bpm+s.tr.add);
   if(++this.b>=p.bars){this.b=0;if(this.song&&++this.sr>=(s.song[this.si]?.n||1)){this.sr=0;if(++this.si>=s.song.length){this.si=0;this.end=true}}}}
  return e}}
// Einzelschl\u00e4ge eines Ereignisses
function* strikes(e,hum){for(const h of e.hits){const j=hum?(Math.random()-.5)*hum/100*.016:0,k=hum?1+(Math.random()-.5)*hum/100*.3:1,v=clamp(h.v*k,1,127);
 if(h.r===3){yield[h.p,Math.max(0,e.t+j-.028),v*.45];yield[h.p,e.t+j,v]}else for(let n=0;n<=h.r;n++)yield[h.p,Math.max(0,e.t+j+n*e.dur/(h.r+1)),n?v*.82:v]}}
// ---------- Klang
let ownBufs={};
const db=x=>10**(x/20);
function analyse(b){let pk=0;const d=[b.getChannelData(0),b.numberOfChannels>1?b.getChannelData(1):b.getChannelData(0)];const N=Math.min(b.length,b.sampleRate);
 for(let i=0;i<N;i++)pk=Math.max(pk,Math.abs(d[0][i]),Math.abs(d[1][i]));let on=0;while(on<N&&Math.abs(d[0][on])<pk*.05&&Math.abs(d[1][on])<pk*.05)on++;let q=0;const Q=Math.min(b.length-on,b.sampleRate*.08|0);for(let i=on;i<on+Q;i++)q+=d[0][i]**2+d[1][i]**2;
 return{b,rms:pk&&Q>0?Math.sqrt(q/Q/2)/pk*(b.numberOfChannels>1?1:.9):.2,g:pk?.94/pk:1,o:Math.max(0,on/b.sampleRate-.0012),pk}}
class Engine{
 constructor(c){this.c=c;const G=(v=1)=>{const g=c.createGain();g.gain.value=v;return g},F=(t,f,q)=>{const x=c.createBiquadFilter();x.type=t;x.frequency.value=f;if(q)x.Q.value=q;return x};
  this.dry=G(.42);this.send=G();this.conv=c.createConvolver();this.wet=G();this.hp=F('highpass',180);
  this.lo=F('lowshelf',95);this.mi=F('peaking',750,.8);this.hi=F('highshelf',6500);this.sg=G(.5);this.ws=c.createWaveShaper();this.ws.oversample='2x';this.sp=G(2);
  this.cp=c.createDynamicsCompressor();this.cg=G();this.vol=G();this.lim=c.createDynamicsCompressor();
  Object.assign(this.lim.threshold,{value:-3});this.lim.knee.value=2;this.lim.ratio.value=20;this.lim.attack.value=.001;this.lim.release.value=.07;
  this.clip=c.createWaveShaper();const cu=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1,a=Math.abs(x);cu[i]=Math.sign(x)*(a<.85?a:.85+.12*Math.tanh((a-.85)/.12))}this.clip.curve=cu;
  this.send.connect(this.hp).connect(this.conv).connect(this.wet).connect(this.dry);
  this.dry.connect(this.lo).connect(this.mi).connect(this.hi).connect(this.sg).connect(this.ws).connect(this.sp).connect(this.cp).connect(this.cg).connect(this.vol).connect(this.lim).connect(this.clip);
  this.out=G();this.clip.connect(this.out).connect(c.destination);this.clk=G(.5);this.clk.connect(c.destination);
  this.chn={};this.live={};this.last={};
  for(const id of IDS){const i=G(),l=F('lowshelf',id.startsWith('kick')?75:160),h=F('highshelf',id.startsWith('kick')?3200:5000),p=c.createStereoPanner(),v=G(),s=G();i.connect(l).connect(h).connect(p).connect(v);v.connect(this.dry);v.connect(s).connect(this.send);this.chn[id]={i,l,h,p,v,s};this.live[id]=[]}
  this.apply()}
 apply(only){const solo=IDS.some(p=>S.ch[p]?.solo),t=this.c.currentTime,set=(a,v)=>{if(this.ready)a.setTargetAtTime(v,t,.015);else a.value=v};
  for(const id of IDS){const c=ch(id),n=this.chn[id];set(n.l.gain,c.lo);set(n.h.gain,c.hi);set(n.p.pan,c.pan/100);set(n.s.gain,c.rev/100);const off=c.mute||(solo&&!c.solo)||(only&&only!==id)||c.vol<=-40;set(n.v.gain,off?0:db(c.vol+PI[id].db))}
  const m=S.ma;set(this.wet.gain,(m.rev/100)*1.6);set(this.lo.gain,m.low);set(this.mi.gain,m.mid);set(this.hi.gain,m.high);
  const a=m.comp/100,thr=-4-22*a,ra=1+5*a;set(this.cp.threshold,thr);set(this.cp.ratio,ra);this.cp.attack.value=.012;this.cp.release.value=.11;const red=(thr-thr/ra);set(this.cg.gain,db(red*.6*.45));
  set(this.vol.gain,db(m.vol+5));
  if(this.sat!==m.sat){this.sat=m.sat;const k=.001+m.sat/100*5,u=new Float32Array(4097);for(let i=0;i<4097;i++){const x=i/2048-1;u[i]=Math.tanh(k*x)/k*(1+k*.18)}this.ws.curve=u}
  if(this.size!==m.size){this.size=m.size;const sr=this.c.sampleRate,T=.25+m.size/100*2.6,N=sr*T*1.2|0,b=this.c.createBuffer(2,N,sr);let sd=7;const R=()=>(sd=sd*16807%2147483647)/1073741823.5-1;
   for(let q=0;q<2;q++){const d=b.getChannelData(q);let y=0;const pre=sr*(.004+.018*m.size/100)|0;for(let i=pre;i<N;i++){const u=(i-pre)/sr;y+=(R()-y)*(.75-.55*Math.min(1,u/T));d[i]=y*10**(-3*u/T)}for(let e=0;e<9;e++)d[(sr*(.003+(e+1+q*.4)*(.004+.008*m.size/100)))|0]+=(e%2?-1:1)*(1.2-e*.12)}
   let en=0;for(const x of b.getChannelData(0))en+=x*x;const g=1/Math.sqrt(en);for(let q=0;q<2;q++){const d=b.getChannelData(q);for(let i=0;i<N;i++)d[i]*=g}this.conv.normalize=false;this.conv.buffer=b}
  this.ready=true}
 hit(id,t,v){const set=ownBufs[id]?.length?ownBufs[id]:active[id];if(!set?.length)return;const n=set.length,c=ch(id);
  let k=Math.round(clamp((v-15)/108,0,1)*(n-1)+(Math.random()-.5)*Math.max(1,n*.16));k=clamp(k,0,n-1);if(k===this.last[id]&&n>1)k=k?k-1:1;this.last[id]=k;
  const s=set[k],x=this.c.createBufferSource(),g=this.c.createGain(),rate=2**(c.tune/12);x.buffer=s.b;x.playbackRate.value=rate;t=Math.max(t,this.c.currentTime);const a=s.g*(v/127)**1.55*(set.even??=clamp((FULLNESS[id]||.2)/(set[n-1].rms||.2),.63,2));g.gain.setValueAtTime(a,t);
  if(c.len<100)g.gain.setTargetAtTime(0,t+.01+(c.len/100)**2*1.2,.02+c.len/100*.15);
  const fade=(q,tc)=>{for(const o of this.live[q])if(o.t<t&&!o.f){o.f=1;try{o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,tc)}catch{}o.x.stop(t+tc*9)}this.live[q]=[]};
  if(id==='hhc'||id==='hhp'||id==='hho'){fade('hho',.018);if(id!=='hhc')fade('hhc',.02)}else if(id.startsWith('kick'))fade(id,.03);else if(/crash|china|ride|bell|splash/.test(id))fade(id,.25);else fade(id,.06);
  x.connect(g).connect(this.chn[id].i);x.start(t,s.o);this.live[id].push({x,g,t})}
 click(t,hi){const o=this.c.createOscillator(),g=this.c.createGain();o.frequency.value=hi?1760:1180;g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g).connect(this.clk);o.start(t);o.stop(t+.06)}
 hush(){for(const id of IDS){for(const o of this.live[id])try{o.g.gain.cancelScheduledValues(0);o.g.gain.setTargetAtTime(0,this.c.currentTime,.05);o.x.stop(this.c.currentTime+.6)}catch{}this.live[id]=[]}}
}
// Elektro-Kits: eigene Synthese (elektro, tr8 = tiefer Analog-Klang, tr9 = harter Techno-Klang)
function synthKit(c,kind='elektro'){const sr=c.sampleRate,k={},mk=(T,f)=>{const b=c.createBuffer(1,sr*T|0,sr),d=b.getChannelData(0);const st={ph:0,lp:0,l2:0};for(let i=0;i<d.length;i++)d[i]=f(i/sr,st)*Math.min(1,(T-i/sr)/.01);return[analyse(b)]},N=()=>Math.random()*2-1,S1=(s,f)=>Math.sin(s.ph+=2*Math.PI*f/sr),HP=(s,x,a)=>{s.lp+=(x-s.lp)*a;return x-s.lp},BP=(s,x,a,b)=>{const h=HP(s,x,a);return s.l2+=(h-s.l2)*b},E=Math.exp,W=(f,t)=>Math.sin(t*2*Math.PI*f);
 const met=(t,q=2.1)=>{let v=0;for(const f of[205.3,304.4,369.6,522.7,540,800])v+=Math.sign(W(f*q,t));return v/6};
 const burst=t=>{let v=0;for(const o of[0,.011,.022])if(t>=o)v=E(-(t-o)*160);if(t>=.03)v=Math.max(v,E(-(t-.03)*(kind==='tr9'?22:16)));return v};
 const A=kind==='tr8',B=kind==='tr9',cym=A?1.65:B?2.6:2.1;
 k.kickR=k.kickL=A?mk(2.2,(t,s)=>Math.tanh(S1(s,46+70*E(-t*55))*1.5)*E(-t*2.1)+N()*E(-t*700)*.18):B?mk(.75,(t,s)=>Math.tanh(S1(s,49+190*E(-t*42)+30*E(-t*9))*2.2)*E(-t*6.5)+N()*E(-t*420)*.5):mk(1.1,(t,s)=>S1(s,48+110*E(-t*38))*E(-t*4.2)+N()*E(-t*500)*.35);
 k.snare=A?mk(.4,(t,s)=>(S1(s,178)*.8+W(331,t)*.45)*E(-t*20)+HP(s,N(),.35)*E(-t*17)*.55):B?mk(.4,(t,s)=>S1(s,190+130*E(-t*70))*E(-t*18)*.75+HP(s,N(),.18)*(E(-t*14)*.75+E(-t*90)*.4)):mk(.45,(t,s)=>S1(s,185+90*E(-t*60))*E(-t*22)*.8+HP(s,N(),.25)*E(-t*15)*.7);
 k.side=A||B?mk(.07,(t,s)=>(W(B?1950:1667,t)+W(B?620:455,t)*.8)*E(-t*(B?110:85))):mk(.08,(t,s)=>(S1(s,1700)+W(480,t))*E(-t*90));
 const len=A?{hhc:[.1,60],hhp:[.08,75],hho:[.75,6],crashL:[2.4,2],crashR:[2.8,1.6],china:[1.6,3],splash:[.8,6],ride:[1.8,2.6]}:B?{hhc:[.13,42],hhp:[.08,70],hho:[.55,8],crashL:[2,2.4],crashR:[2.4,2],china:[1.4,3.6],splash:[.7,7],ride:[1.7,2.8]}:{hhc:[.12,45],hhp:[.09,60],hho:[.7,6.5],crashL:[2.2,2.1],crashR:[2.6,1.8],china:[1.4,3.4],splash:[.8,6],ride:[1.6,3]};
 for(const id in len){const[T,d]=len[id];k[id]=mk(T,(t,s)=>HP(s,met(t,cym*(id==='crashR'||id==='china'?.86:1))*(id==='ride'?1.4:A?1.1:.8)+N()*(/cr|ch|spl/.test(id)?.9:A?.12:.35),.55)*E(-t*d))}
 k.bell=mk(1.2,t=>(W(1310,t)+W(1975,t)*.6)*E(-t*4));
 [['tom1',210],['tom2',165],['tom3',130],['tom4',95]].forEach(([id,f])=>k[id]=mk(A?1:.7,(t,s)=>Math.tanh(S1(s,f*(A?.8:1)*(1+(B?.9:.5)*E(-t*(B?32:25))))*(B?1.8:1))*E(-t*(A?5:7))+N()*E(-t*300)*(B?.25:.05)));
 k.cowbell=mk(.4,t=>(Math.sign(W(540,t))+Math.sign(W(800,t)))*.4*E(-t*12));k.tamb=mk(.2,(t,s)=>HP(s,N(),.7)*E(-t*24));
 k.clap=mk(.45,(t,s)=>BP(s,N(),.09,.35)*burst(t));
 if(A||B){k.shaker=mk(.12,(t,s)=>HP(s,N(),.6)*Math.min(1,t/.012)*E(-Math.max(0,t-.012)*45));k.conga=mk(.35,(t,s)=>S1(s,370*(1+.12*E(-t*60)))*E(-t*15));k.tumba=mk(.5,(t,s)=>S1(s,215*(1+.12*E(-t*60)))*E(-t*10))}return k}
const script=src=>new Promise((r,j)=>{const s=document.createElement('script');s.src=src;s.onload=r;s.onerror=j;document.head.append(s)});
const b64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
const say=t=>$('status').textContent=t;let ctx,eng;
function audio(){if(plug)return plug.audio();if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});eng=new Engine(ctx);an=ctx.createAnalyser();an.fftSize=1024;eng.out.connect(an);const d=store.get('dev','');if(d&&ctx.setSinkId)ctx.setSinkId(d).catch(()=>{})}if(ctx.state!=='running')ctx.resume();return ctx}
let an;
let active={},gen=0;const pieces={},scripts={};
const srcOf=id=>[S.ch[id]?.kit,SOUNDS[S.sound].kit,'perc','metal'].find(k=>k&&HAS[k]?.includes(id));
const order=a=>{const p=a.map(x=>x.pk);return Math.max(...p)>Math.min(...p)*1.4?a.sort((x,y)=>x.pk-y.pk):a};
async function mapLim(a,n,f){let q=0;await Promise.all(Array.from({length:n},async()=>{while(q<a.length)await f(a[q++])}))}
function piece(k,id){return pieces[k+'|'+id]??=(async()=>{const dc=ctx||new OfflineAudioContext(2,1,48000);
 if(/^(elektro|tr[89])$/.test(k))return((piece.syn??={})[k]??=synthKit(dc,k))[id];
 if(KITS.find(x=>x.id===k)?.user){const d=await(piece[k]??=idb('get','kit:'+k));const o=[];for(const ab of d?.[id]||[])try{o.push(analyse(await dc.decodeAudioData(ab.slice(0))))}catch{}return order(o)}
 const f=native?'manifest':k.startsWith('sn')?'snares':k;if(!window.KITS?.[k])await(scripts[f]??=script('kits/'+f+'.js'));
 return Promise.all(window.KITS[k][id].map(async s=>analyse(await dc.decodeAudioData(s.d?b64(s.d):await native.read(s.f)))))})().catch(e=>{delete pieces[k+'|'+id];throw e})}
async function loadKit(){if(plug)return plug.ready();const g=++gen,want=IDS.map(id=>[id,srcOf(id)]).filter(x=>x[1]),keep=new Set(want.map(([id,k])=>k+'|'+id));let n=0,bad=0;const todo=want.filter(([id,k])=>active[id]?.src!==k);if(!todo.length)return;
 await mapLim(todo,4,async([id,k])=>{if(g!==gen)return;try{const a=await piece(k,id);if(g!==gen)return;if(a?.length){a.src=k;active[id]=a}else bad++}catch(e){console.error(e);bad++;delete scripts[k]}if(++n<todo.length)say(`Drum-Sounds werden geladen: ${n} von ${todo.length}`)});
 if(g!==gen)return loadKit.last;say(bad?`${bad} Sounds konnten nicht geladen werden. Bitte Kit neu w\u00e4hlen oder neu laden.`:'');for(const k in pieces)if(!keep.has(k))delete pieces[k]}
// ---------- Transport
let seq=null,queue=[],playing=false,timer=null,recOn=false,midiOut=null;
try{timer=new Worker(URL.createObjectURL(new Blob(['let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),25)}'])));timer.onmessage=()=>pump()}catch{let i;timer={postMessage(x){clearInterval(i);if(x)i=setInterval(pump,25)}}}
function noteOut(id,t,v){if(!midiOut)return;const at=performance.now()+(t-ctx.currentTime)*1000,n=notes[id]??PI[id].note;try{midiOut.send([0x99,n,Math.round(v)],at);midiOut.send([0x89,n,0],at+60)}catch{}}
function pump(){if(!playing||!seq)return;const now=ctx.currentTime;if(seq.t<now-.15)seq.t=now+.03;
 while(seq.t<now+.14){const e=seq.next();queue.push(e);for(const[p,t,v]of strikes(e,S.hum)){if(!intMute)eng.hit(p,t,v);noteOut(p,t,v)}if(S.click&&e.beat)eng.click(e.t0,e.i===0)}
 if(queue.length>60)queue.splice(0,20)}
let intMute=false,shown=null;
async function start(){if(plug){plug.push(true);plug.send('play',{on:true});return}audio();$('play').textContent='L\u00e4dt \u2026';playing=true;await loadKit();if(!playing)return;let t=ctx.currentTime+.08;
 if(S.count){const p=S.pats[S.songmode&&S.song.length?S.song[0].p:S.cur],g=SIGS[p.sig],d=60/S.bpm*g.s;for(let i=0;i<g.n;i+=g.b)eng.click(t+i*d,i===0);t+=g.n*d}
 seq=new Seq(t,()=>S,false);queue=[];$('play').textContent='Stopp';$('play').classList.add('on');timer.postMessage(1);pump();requestAnimationFrame(draw)}
function stop(){if(plug){plug.send('play',{on:false});return}playing=false;seq=null;timer.postMessage(0);eng?.hush();$('play').textContent='Start';$('play').classList.remove('on');mark(null);$('bpm').value=S.bpm;$('meter').firstChild.style.transform='scaleX(0)'}
const toggle=()=>playing?stop():start();
function mark(e){document.querySelectorAll('.now').forEach(x=>x.classList.remove('now'));document.querySelectorAll('.live').forEach(x=>x.classList.remove('live'));if(!e)return;
 $('pats').children[e.pi]?.classList.add('live');if(e.si>=0)$('song').children[e.si]?.classList.add('live');
 if(e.pi===S.cur){if($('follow')?.checked!==false&&follow&&e.bar!==bar){bar=e.bar;drawGrid();drawTabs()}if(e.bar===bar)document.querySelectorAll(`[data-i="${e.abs}"]`).forEach(x=>x.classList.add('now'))}
 if(document.activeElement!==$('bpm'))$('bpm').value=Math.round(e.bpm)}
let follow=true;
function draw(){if(!playing)return;const lat=ctx.outputLatency||0,now=ctx.currentTime-lat;let e=null;for(const q of queue)if(q.t<=now&&!q.done){q.done=1;e=q;q.hits.forEach(h=>flash(h.p,h.v))}if(e)mark(e);meter();requestAnimationFrame(draw)}
const md=new Float32Array(1024);function meter(){an.getFloatTimeDomainData(md);let m=0;for(const x of md)m=Math.max(m,Math.abs(x));$('meter').firstChild.style.transform=`scaleX(${m.toFixed(3)})`}
async function strike(id,v=110){if(plug){plug.push(true);plug.send('hit',{p:PI[id].i,v});return}audio();await loadKit();if(!intMute)eng.hit(id,ctx.currentTime,v);noteOut(id,ctx.currentTime,v);flash(id,v);
 if(recOn&&playing&&queue.length){const t=ctx.currentTime-(ctx.outputLatency||0);const e=queue.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a);if(e.pi===S.cur){snap('rec');setStep(pat(),id,e.abs,Math.round(v));styleSel='';drawGrid();save()}}}
// ---------- Bild vom Schlagzeug
const KIT=[['crashL',150,92,80],['hho',76,232,66],['splash',292,52,46],['china',724,98,74],['crashR',560,78,80],['ride',700,262,92],['tom1',290,172,56],['tom2',405,142,60],['tom3',524,186,66],['snare',232,330,68],['tom4',600,372,82],['kickR',455,315,0],['kickL',365,315,0]];
{const cy=(id,x,y,r)=>{let s=`<ellipse cx="${x+6}" cy="${y+12}" rx="${r}" ry="${r*.93}" fill="#17040a" opacity=".45"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#br)"/><path d="M${x} ${y}L${x-r*.5} ${y-r*.86}A${r} ${r} 0 0 1 ${x} ${y-r}ZM${x} ${y}L${x+r*.5} ${y+r*.86}A${r} ${r} 0 0 1 ${x} ${y+r}Z" fill="#fff6d8" opacity=".38"/>`;for(let q=.92;q>.35;q-=.095)s+=`<circle cx="${x}" cy="${y}" r="${r*q}" fill="none" stroke="#7a4e12" stroke-opacity=".35"/>`;return s+`<circle cx="${x}" cy="${y}" r="${r*.25}" fill="url(#br)" stroke="#8a5a18"/><circle cx="${x}" cy="${y}" r="5" fill="#2a1408"/>`};
 const dr=(x,y,r)=>{let s=`<ellipse cx="${x+7}" cy="${y+15}" rx="${r+4}" ry="${r+2}" fill="#17040a" opacity=".5"/><circle cx="${x}" cy="${y}" r="${r+7}" fill="#8f1026"/><circle cx="${x}" cy="${y}" r="${r+5}" fill="none" stroke="#d9dde0" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#hd)"/>`;for(let a=0;a<8;a++){const c=Math.cos(a*.785+.39),q=Math.sin(a*.785+.39);s+=`<rect x="${x+c*(r+5)-4}" y="${y+q*(r+5)-4}" width="8" height="8" rx="2" fill="#eef1f2" stroke="#6b7074"/>`}return s};
 const ki=(x,y)=>`<rect x="${x-40}" y="${y-78}" width="80" height="150" rx="9" fill="url(#sh)"/><rect x="${x-44}" y="${y-84}" width="88" height="12" rx="4" fill="#d9dde0"/><rect x="${x-44}" y="${y+66}" width="88" height="12" rx="4" fill="#d9dde0"/><rect x="${x-15}" y="${y+84}" width="30" height="60" rx="5" fill="#aeb4b8"/><path d="M${x-9} ${y+96}h18M${x-9} ${y+108}h18M${x-9} ${y+120}h18" stroke="#4a5054" stroke-width="3"/>`;
 const isD=/tom|snare/;let o=`<defs><radialGradient id="br"><stop offset="0" stop-color="#f7dc8f"/><stop offset=".55" stop-color="#d9a545"/><stop offset="1" stop-color="#a9721f"/></radialGradient><radialGradient id="hd" cx=".42" cy=".38"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#d8cdb8"/></radialGradient><linearGradient id="sh"><stop offset="0" stop-color="#5e0818"/><stop offset=".3" stop-color="#d32743"/><stop offset=".55" stop-color="#8f1026"/><stop offset="1" stop-color="#4b0612"/></linearGradient></defs><rect x="6" y="26" width="788" height="448" rx="26" fill="#571421"/><rect x="26" y="46" width="748" height="408" rx="14" fill="none" stroke="#7d2f38" stroke-width="3"/>`;
 for(const[id,x,y,r]of[...KIT].sort((a,b)=>(b[3]===0)-(a[3]===0)||isD.test(b[0])-isD.test(a[0]))){const kk=r===0;const nm={hho:'Hi-Hat',kickR:'Kick 1',kickL:'Kick 2'}[id]||PI[id].name;o+=`<g data-p="${id==='hho'?'hhc':id}">${kk?ki(x,y):isD.test(id)?dr(x,y,r):cy(id,x,y,r)}<circle class="fl" cx="${x}" cy="${y}" r="${kk?38:r}" fill="#ff6a3d" opacity="0"/><text x="${x}" y="${y+(kk?20:isD.test(id)?6:r*.62)}" ${kk?'class="l"':''}>${nm}</text></g>`}
 const b=[['bell',700,262,24]];for(const[id,x,y,r]of b)o+=`<g data-p="${id}"><circle cx="${x}" cy="${y}" r="${r}" fill="transparent"/><circle class="fl" cx="${x}" cy="${y}" r="${r}" fill="#ff6a3d" opacity="0"/></g>`;
 [['hho','offen',76,322],['side','Rim',150,412],['cowbell','Cowbell',742,404],['tamb','Tamb.',742,440],['clap','Clap',72,412],['shaker','Shaker',72,448],['conga','Conga 1',146,448],['tumba','Conga 2',220,448]].forEach(([id,n,x,y])=>o+=`<g data-p="${id}"><rect x="${x-34}" y="${y-16}" width="68" height="32" rx="8" fill="#3d0a14"/><rect class="fl" x="${x-34}" y="${y-16}" width="68" height="32" rx="8" fill="#ff6a3d" opacity="0"/><text class="l" x="${x}" y="${y+5}">${n}</text></g>`);
 $('kit').innerHTML=o;$('kit').addEventListener('pointerdown',e=>{const g=e.target.closest('[data-p]');if(!g)return;e.preventDefault();strike(g.dataset.p,e.shiftKey?45:112)})}
const FL={};document.querySelectorAll('#kit g[data-p]').forEach(g=>FL[g.dataset.p]=g.querySelector('.fl'));FL.hhp=FL.hhc;
function flash(id,v){FL[id]?.animate?.([{opacity:.25+v/127*.6},{opacity:0}],{duration:220,easing:'ease-out'})}
// ---------- R\u00fcckg\u00e4ngig, Speichern
let lastSnap=0;const snap=tag=>{const n=Date.now();if(tag&&n-lastSnap<900)return;lastSnap=tag?n:0;undo.push(JSON.stringify(S));if(undo.length>80)undo.shift();redo=[];hist()};
const hist=()=>{$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;for(const i of['undo','redo'])$(i).style.opacity=$(i).disabled?.45:1};
const jump=(a,b)=>{if(!a.length)return;b.push(JSON.stringify(S));S=JSON.parse(a.pop());all();hist()};
let sv;const save=()=>{if(plug){plug.push();return}clearTimeout(sv);sv=setTimeout(()=>store.set('state',S),250)};
addEventListener('pagehide',()=>plug?plug.push(true):store.set('state',S));
function sane(o){const f=fresh();if(!o||!Array.isArray(o.pats))return f;const r={...f,...o,ma:{...MA,...o.ma},tr:{...f.tr,...o.tr}};const num=(x,a,b,d)=>Number.isFinite(+x)?clamp(+x,a,b):d;
 r.bpm=num(r.bpm,30,320,120);r.swing=num(r.swing,0,100,0);r.hum=num(r.hum,0,100,25);r.cur=num(r.cur,0,7,0)|0;if(!SOUNDS[r.sound])r.sound=f.sound;
 r.pats=f.pats.map((d,i)=>{const p=o.pats[i];if(!p||!SIGS[p.sig]||![1,2,4].includes(p.bars))return d;const t={},N=SIGS[p.sig].n*p.bars;for(const id of IDS)if(Array.isArray(p.t?.[id]))t[id]=Array.from({length:N},(_,k)=>num(p.t[id][k],0,511,0)|0);return{name:String(p.name||'').slice(0,40),sig:p.sig,bars:p.bars,t}});
 r.song=(Array.isArray(o.song)?o.song:[]).slice(0,99).map(x=>({p:num(x.p,0,7,0)|0,n:num(x.n,1,64,1)|0}));const c={};for(const id of IDS)if(o.ch?.[id]){c[id]={};if(HAS[o.ch[id].kit]?.includes(id))c[id].kit=o.ch[id].kit;for(const k in CH)if(k!=='kit'&&k in o.ch[id])c[id][k]=num(o.ch[id][k],-100,200,CH[k])}r.ch=c;for(const k in MA)r.ma[k]=num(r.ma[k],-24,100,MA[k]);r.own=o.own&&typeof o.own==='object'?o.own:{};return r}
// ---------- Oberfl\u00e4che
const el=(t,a={},...k)=>{const e=document.createElement(t);for(const x in a)x==='on'?Object.entries(a.on).forEach(([n,f])=>e.addEventListener(n,f)):x in e?e[x]=a[x]:e.setAttribute(x,a[x]);e.append(...k);return e};
function drawStyles(){const own=store.get('tpl',[]),cs=[...new Set(STYLES.map(s=>s[0])),'Eigene'];$('cats').replaceChildren(...cs.map(c=>el('button',{textContent:c,className:c===cat?'on':'',on:{click(){cat=c;drawStyles()}}})));
 if(cat==='Eigene'){$('styles').replaceChildren(...(own.length?own.map((t,i)=>{const go=el('button',{className:t.name===styleSel?'on':'',style:'flex:1',on:{click(){snap();const x=sane({...S,pats:[t.pat]}).pats[0];x.name=t.name;S.pats[S.cur]=x;S.bpm=clamp(+t.bpm||120,30,320);S.swing=clamp(+t.swing||0,0,100);if(seq)seq.bpm=S.bpm;styleSel=t.name;bar=0;all()}}},t.name,el('span',{textContent:t.bpm+' BPM'}));return el('div',{style:'display:flex'},go,el('button',{textContent:'\u00d7',ariaLabel:t.name+' l\u00f6schen',style:'flex:none;width:44px;justify-content:center',on:{click(e){if(e.target.textContent==='\u00d7'){e.target.textContent='Weg?';e.target.style.width='64px';return}own.splice(i,1);store.set('tpl',own);drawStyles()}}}))}):[el('p',{className:'muted',style:'padding:12px',textContent:'Noch keine. Unten beim Muster auf \u201eAls Vorlage merken\u201c tippen oder MIDI-Grooves \u00f6ffnen.'})]));return}
 $('styles').replaceChildren(...STYLES.filter(s=>s[0]===cat).map(s=>el('button',{className:s[1]===styleSel?'on':'',on:{click(){snap();S.pats[S.cur]=fromStyle(s);S.bpm=s[2];S.swing=s[4];if(seq){seq.bpm=S.bpm}styleSel=s[1];bar=0;all()}}},s[1],el('span',{textContent:`${s[2]} BPM`}))))}
function drawSounds(){$('sounds').replaceChildren(...Object.keys(SOUNDS).map(n=>el('button',{textContent:n,className:n===S.sound?'on':'',title:SOUNDS[n].user?'Eigene Erweiterung':'',on:{async click(){snap();const p=SOUNDS[n];S.sound=n;S.ma={...MA,vol:S.ma.vol,...p.ma};const keep=S.ch;S.ch={};for(const id of IDS){const o={...(p.ch[id]||{})};if(keep[id]?.mute)o.mute=1;if(keep[id]?.solo)o.solo=1;if(keep[id]?.kit&&!p.user)o.kit=keep[id].kit;if(Object.keys(o).length)S.ch[id]=o}all();await loadKit();if(!playing){strike('kickR');setTimeout(()=>strike('snare'),260);setTimeout(()=>strike('crashL',100),520)}}}})))}
function drawPats(){$('pats').replaceChildren(...S.pats.map((p,i)=>el('button',{textContent:'ABCDEFGH'[i],title:p.name,'aria-label':'Muster '+'ABCDEFGH'[i],className:(i===S.cur?'on ':'')+(hasHits(p)?'has':''),on:{click(){S.cur=i;bar=0;styleSel=p.name;all()}}})));$('sig').value=pat().sig;$('bars').value=pat().bars}
function drawTabs(){const b=pat().bars;$('bartabs').replaceChildren(...(b<2?[]:[...Array.from({length:b},(_,i)=>el('button',{textContent:'Takt '+(i+1),className:i===bar?'on':'',on:{click(){bar=i;follow=false;drawTabs();drawGrid()}}})),el('button',{textContent:'Mitlaufen',className:follow?'on':'',on:{click(){follow=!follow;drawTabs()}}})]))}
function drawTools(){$('tools').replaceChildren(...Object.entries(TOOL).map(([k,[n]])=>el('button',{textContent:n,className:k===tool?'on':'',on:{click(){tool=k;drawTools()}}})))}
function cell(c,v){const b=v%128,r=v>>7;c.className='st'+(c.dataset.b?' b':'')+(v&&b>115?' acc':'');c.innerHTML=v?`<i style="--v:${Math.round(b/1.27)}"></i>${r?`<b>${r===3?'F':r+1}</b>`:''}`:'';c.setAttribute('aria-pressed',!!v)}
function drawGrid(){const p=pat(),g=SIGS[p.sig];if(bar>=p.bars)bar=0;const col=`var(--nm) repeat(${g.n},minmax(${g.n>20?28:34}px,1fr))`,off=bar*g.n,rows=[];
 const h=el('div',{className:'gr hd'},el('div',{className:'nm'}));h.style.gridTemplateColumns=col;for(let i=0;i<g.n;i++){const s=el('span',{textContent:i%g.b===0?i/g.b+1:'\u00b7'});s.dataset.i=off+i;h.append(s)}rows.push(h);
 $('used').classList.toggle('on',used);const show=used?IDS.filter(id=>p.t[id]?.some(Boolean)):IDS;for(const id of(show.length?show:IDS)){const r=el('div',{className:'gr'},el('button',{className:'nm',textContent:PI[id].name,on:{click(){sel=id;strike(id);drawMix()}}}));r.style.gridTemplateColumns=col;for(let i=0;i<g.n;i++){const c=el('button',{'aria-label':`${PI[id].name}, Schritt ${i+1}`});c.dataset.p=id;c.dataset.i=off+i;if((i/g.b|0)%2===0)c.dataset.b=1;cell(c,p.t[id]?.[off+i]||0);r.append(c)}rows.push(r)}
 const sl=$('grid').parentNode.scrollLeft;$('grid').replaceChildren(...rows);$('grid').parentNode.scrollLeft=sl}
let paint=null;function edit(c,first){const p=pat(),id=c.dataset.p,i=+c.dataset.i,cur=p.t[id]?.[i]||0,v=TOOL[tool][1];if(first){snap();paint=cur===v?0:v}if(cur===paint)return;setStep(p,id,i,paint);cell(c,paint);if(first&&paint&&!playing)strike(id,paint%128);if(styleSel){styleSel='';p.name='';drawStyles()}$('pats').children[S.cur].classList.toggle('has',hasHits(p));save()}
{const g=$('grid');let mouse=false;g.addEventListener('pointerdown',e=>{const c=e.target.closest('.st');if(c&&e.pointerType==='mouse'&&e.button===0){mouse=true;edit(c,true)}});g.addEventListener('pointerover',e=>{const c=e.target.closest('.st');if(c&&mouse&&e.buttons&1)edit(c)});addEventListener('pointerup',()=>setTimeout(()=>{mouse=false}));g.addEventListener('click',e=>{const c=e.target.closest('.st');if(c&&!mouse)edit(c,true)})}
function knob(label,min,max,val,def,unit,fn){const o=el('output',{textContent:val+unit}),i=el('input',{type:'range',min,max,step:1,'aria-label':label,title:'Doppelklick: Grundwert'});i.value=val;const set=v=>{o.textContent=v+unit;fn(v);eng?.apply();save()};i.addEventListener('pointerdown',()=>snap());i.addEventListener('input',()=>set(+i.value));i.addEventListener('dblclick',()=>{i.value=def;set(def)});return el('label',{className:'k'},label,o,i)}
const setCh=(id,k,v)=>{(S.ch[id]??={})[k]=v};
function drawMix(){$('strips').replaceChildren(...IDS.map(id=>{const c=ch(id),o=el('output',{textContent:c.vol<=-40?'aus':(c.vol>0?'+':'')+c.vol+' dB'}),f=el('input',{type:'range',min:-40,max:12,step:1,'aria-label':'Lautst\u00e4rke '+PI[id].name});f.value=c.vol;const up=v=>{setCh(id,'vol',v);o.textContent=v<=-40?'aus':(v>0?'+':'')+v+' dB';eng?.apply();save()};f.addEventListener('pointerdown',()=>snap());f.addEventListener('input',()=>up(+f.value));f.addEventListener('dblclick',()=>{f.value=0;up(0)});
  const tg=(k,t,l)=>el('button',{className:(k==='mute'?'m':'s')+(c[k]?' on':''),textContent:t,'aria-label':l+' '+PI[id].name,'aria-pressed':!!c[k],on:{click(e){setCh(id,k,ch(id)[k]?0:1);e.target.classList.toggle('on');e.target.setAttribute('aria-pressed',!!ch(id)[k]);eng?.apply();save()}}});
  return el('div',{className:'strip'+(id===sel?' sel':'')},el('button',{className:'n',textContent:PI[id].name,on:{click(){sel=id;strike(id);const s=$('strips').scrollLeft;drawMix();$('strips').scrollLeft=s}}}),f,o,el('div',{className:'ms'},tg('mute','M','Stumm'),tg('solo','S','Solo')))}));
 const id=sel,c=ch(id),K=(l,k,a,b,u)=>knob(l,a,b,c[k],CH[k],u,v=>setCh(id,k,v)),fi=el('input',{type:'file',accept:'audio/*,.wav',multiple:true,on:{change(){ownLoad(id,[...fi.files])}}});
 const ks=el('select',{'aria-label':'Klangquelle '+PI[id].name},el('option',{value:'',textContent:'Aus dem gew\u00e4hlten Drum-Sound'}),...KITS.filter(k=>HAS[k.id]?.includes(id)).map(k=>el('option',{value:k.id,textContent:k.name})));ks.value=c.kit||'';ks.onchange=async()=>{snap();setCh(id,'kit',ks.value);save();await loadKit();strike(id)};
 const row=el('div',{className:'row'},ks,el('button',{textContent:'Anh\u00f6ren',on:{click(){strike(id)}}}),el('label',{className:'file'},'Eigene WAVs laden',fi));
 if(ownBufs[id]?.length)row.append(el('span',{textContent:`${ownBufs[id].length} eigene Sounds aktiv`}),el('button',{textContent:'Original zur\u00fcck',on:{async click(){delete ownBufs[id];await idb('del',id);drawMix()}}}));
 if(midiAcc)row.append(el('button',{textContent:learn===id?'Jetzt Pad schlagen \u2026':`MIDI-Note ${notes[id]??PI[id].note} \u00e4ndern`,on:{click(){learn=learn===id?null:id;drawMix()}}}));
 $('detail').replaceChildren(el('h3',{textContent:'Klang: '+PI[id].name}),el('div',{className:'knobs'},K('Links/Rechts','pan',-100,100,''),K('Tonh\u00f6he','tune',-12,12,' HT'),K('Ausklang','len',5,100,' %'),K('Bass','lo',-15,15,' dB'),K('H\u00f6hen','hi',-15,15,' dB'),K('Hall-Anteil','rev',0,200,' %')),row)}
function drawMaster(){const M=(l,k,a,b,u)=>knob(l,a,b,S.ma[k],MA[k],u,v=>S.ma[k]=v);$('master').replaceChildren(knob('Swing',0,100,S.swing,0,' %',v=>S.swing=v),knob('Menschlich (locker)',0,100,S.hum,25,' %',v=>S.hum=v),M('Gesamtlautst\u00e4rke','vol',-24,6,' dB'),M('Hall','rev',0,100,' %'),M('Raumgr\u00f6\u00dfe','size',0,100,' %'),M('Kompressor','comp',0,100,' %'),M('R\u00f6hren-S\u00e4ttigung','sat',0,100,' %'),M('Bass','low',-12,12,' dB'),M('Mitten','mid',-12,12,' dB'),M('H\u00f6hen','high',-12,12,' dB'))}
function drawSong(){$('songmode').checked=S.songmode;$('song').replaceChildren(...(S.song.length?S.song.map((x,i)=>el('div',{},el('b',{textContent:'ABCDEFGH'[x.p]+(S.pats[x.p].name?' \u00b7 '+S.pats[x.p].name:'')}),el('button',{textContent:'\u2212',ariaLabel:'Weniger Wiederholungen',on:{click(){snap();x.n=Math.max(1,x.n-1);drawSong();save()}}}),el('span',{textContent:x.n+' \u00d7'}),el('button',{textContent:'+',ariaLabel:'Mehr Wiederholungen',on:{click(){snap();x.n=Math.min(64,x.n+1);drawSong();save()}}}),el('button',{textContent:'\u2191',ariaLabel:'Nach oben',on:{click(){if(!i)return;snap();S.song.splice(i-1,0,S.song.splice(i,1)[0]);drawSong();save()}}}),el('button',{textContent:'\u00d7',ariaLabel:'Entfernen',on:{click(){snap();S.song.splice(i,1);drawSong();save()}}}))):[el('p',{className:'muted',textContent:'Noch leer. Muster A bis H bauen und hier nacheinander anh\u00e4ngen, z. B. Strophe, Refrain, Break.'})]))}
function drawProj(){const o=store.get('proj',{});$('projs').replaceChildren(...Object.keys(o).sort().map(n=>el('div',{},el('button',{textContent:n,on:{click(){snap();S=sane(o[n]);$('pname').value=n;bar=0;all()}}}),el('button',{textContent:'\u00d7',ariaLabel:n+' l\u00f6schen',on:{click(e){if(e.target.textContent==='\u00d7'){e.target.textContent='L\u00f6schen?';return}delete o[n];store.set('proj',o);drawProj()}}}))))}
function drawOpts(){plug?.opts();$('bpm').value=S.bpm;$('fillev').value=S.fillev;$('filltype').value=S.filltype;$('count').checked=S.count;$('click').checked=S.click;$('trOn').checked=S.tr.on;$('trAdd').value=S.tr.add;$('trBars').value=S.tr.bars;$('trMax').value=S.tr.max;$('trbox').hidden=!S.tr.on}
function all(){drawStyles();drawSounds();drawPats();drawTabs();drawTools();drawGrid();drawMix();drawMaster();drawSong();drawOpts();eng?.apply();loadKit();save()}
// Bedienung
const setBpm=v=>{S.bpm=clamp(Math.round(v)||120,30,320);$('bpm').value=S.bpm;if(seq)seq.bpm=S.bpm;save()};
$('play').onclick=toggle;$('bm').onclick=()=>setBpm(S.bpm-1);$('bp').onclick=()=>setBpm(S.bpm+1);$('bpm').onchange=e=>setBpm(+e.target.value);
for(const[i,d]of[['bm',-1],['bp',1]]){let h;$(i).addEventListener('pointerdown',()=>{h=setTimeout(function r(){setBpm(S.bpm+d*2);h=setTimeout(r,90)},450)});for(const e of['pointerup','pointerleave','pointercancel'])$(i).addEventListener(e,()=>clearTimeout(h))}
let taps=[];$('tap').addEventListener('pointerdown',()=>{const n=performance.now();if(n-taps.at(-1)>2000)taps=[];taps.push(n);taps=taps.slice(-6);if(taps.length>1)setBpm(60000*(taps.length-1)/(n-taps[0]))});
const fill=()=>{if(plug)plug.send('fill',{});if(seq)seq.fillNow=true};$('fillnow').onclick=fill;$('rec').onclick=()=>{recOn=!recOn;$('rec').classList.toggle('on',recOn);$('rec').setAttribute('aria-pressed',recOn);if(recOn&&!playing)start()};
$('undo').onclick=()=>jump(undo,redo);$('redo').onclick=()=>jump(redo,undo);
$('copy').onclick=()=>{clip=JSON.stringify(pat())};$('paste').onclick=()=>{if(clip){snap();S.pats[S.cur]=JSON.parse(clip);all()}};$('clear').onclick=()=>{snap();pat().t={};pat().name='';styleSel='';all()};
$('vary').onclick=()=>{snap();const p=pat(),g=SIGS[p.sig],N=g.n*p.bars,R=n=>Math.random()*n|0;for(let k=0;k<p.bars;k++){const o=k*g.n;for(let j=0;j<2;j++){const i=o+R(g.n);if(!p.t.snare?.[i]&&i%g.b)setStep(p,'snare',i,38+R(14))}const i=o+1+R(g.n-1);if(!p.t.snare?.[i])setStep(p,'kickR',i,p.t.kickR?.[i]?0:96)}if(p.t.hhc?.some(Boolean)&&Math.random()<.6){const i=N-2;if(p.t.hhc[i]){setStep(p,'hhc',i,0);setStep(p,'hho',i,105)}}styleSel='';all()};
$('tpl').onclick=()=>{const p=pat();if(!hasHits(p))return;const a=store.get('tpl',[]);let n=p.name||'Eigener Rhythmus',b=n,i=2;while(a.some(t=>t.name===n)||STYLES.some(s=>s[1]===n))n=b+' '+i++;p.name=n;a.push({name:n,bpm:S.bpm,swing:S.swing,pat:JSON.parse(JSON.stringify(p))});if(!store.set('tpl',a)){say('Der Speicher ist voll oder gesperrt.');return}cat='Eigene';styleSel=n;drawStyles();save();say(`\u201e${n}\u201c liegt jetzt unter Rhythmus w\u00e4hlen, Eigene.`)};
used=store.get('used',false);$('used').onclick=()=>{used=!used;store.set('used',used);drawGrid()};
$('gosearch').onclick=()=>$('online').scrollIntoView();
$('sig').replaceChildren(...Object.keys(SIGS).map(k=>el('option',{value:k,textContent:k})));
$('sig').onchange=e=>{snap();const p=pat(),a=SIGS[p.sig],b=SIGS[e.target.value],t={};for(const id in p.t){t[id]=Array(b.n*p.bars).fill(0);p.t[id].forEach((v,i)=>{if(!v)return;const k=i/a.n|0,q=Math.round((i%a.n)*a.s/b.s);if(q<b.n)t[id][k*b.n+q]=v})}p.t=t;p.sig=e.target.value;all()};
$('bars').onchange=e=>{snap();const p=pat(),n=SIGS[p.sig].n,o=p.bars;p.bars=+e.target.value;for(const id in p.t)p.t[id]=Array.from({length:n*p.bars},(_,i)=>p.t[id][i%(n*o)]||0);all()};
$('songadd').onclick=()=>{snap();const l=S.song.at(-1);if(l?.p===S.cur)l.n++;else S.song.push({p:S.cur,n:4});drawSong();save()};$('songclr').onclick=()=>{snap();S.song=[];drawSong();save()};$('songmode').onchange=e=>{S.songmode=e.target.checked;save()};
$('fillev').onchange=e=>{S.fillev=+e.target.value;save()};$('filltype').onchange=e=>{S.filltype=e.target.value;save()};$('count').onchange=e=>{S.count=e.target.checked;save()};$('click').onchange=e=>{S.click=e.target.checked;save()};
$('trOn').onchange=e=>{S.tr.on=e.target.checked;drawOpts();save()};for(const[i,k,a,b]of[['trAdd','add',1,20],['trBars','bars',1,64],['trMax','max',40,320]])$(i).onchange=e=>{S.tr[k]=clamp(+e.target.value||1,a,b);drawOpts();save()};
$('psave').onclick=()=>{const n=$('pname').value.trim()||'Projekt '+new Date().toLocaleDateString('de-DE'),o=store.get('proj',{});o[n]=S;if(!store.set('proj',o))$('xmsg').textContent='Speichern ging hier nicht. Bitte \u201eAls Datei sichern\u201c benutzen.';$('pname').value=n;drawProj()};
$('pimp').onchange=async e=>{try{const o=JSON.parse(await e.target.files[0].text());snap();S=sane(o);bar=0;all()}catch{$('xmsg').textContent='Das ist keine Projektdatei vom Drumcomputer.'}e.target.value=''};
const KEYS={a:'kickR',y:'kickL',s:'snare',d:'hhc',g:'hho',h:'tom1',j:'tom2',k:'tom3',l:'tom4',q:'crashL',w:'crashR',e:'ride',r:'china',t:'splash'};
addEventListener('keydown',e=>{if(/text|number/.test(e.target.type)||e.target.tagName==='SELECT')return;const k=e.key.toLowerCase();if(e.ctrlKey||e.metaKey){if(k==='z'){e.preventDefault();e.shiftKey?jump(redo,undo):jump(undo,redo)}return}if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle();return}if(e.repeat||e.altKey)return;if(k==='f')fill();else if(k==='z')jump(undo,redo);else if(KEYS[k])strike(KEYS[k],e.shiftKey?50:112)});
addEventListener('keyup',e=>{if(e.code==='Space'&&e.target.tagName==='BUTTON')e.preventDefault()});
// ---------- Eigene Sounds (bleiben auf diesem Ger\u00e4t)
const idb=plug?async(op,k,v)=>{await 0;return plug.idb(op,k,v)}:(op,k,v)=>new Promise(r=>{try{const q=indexedDB.open('dtmdc',1);q.onupgradeneeded=()=>q.result.createObjectStore('own');q.onerror=()=>r(null);q.onsuccess=()=>{const s=q.result.transaction('own',op==='get'?'readonly':'readwrite').objectStore('own'),x=op==='get'?s.get(k):op==='put'?s.put(v,k):s.delete(k);x.onsuccess=()=>r(x.result??(op==='get'?null:true));x.onerror=()=>r(null)}}catch{r(null)}});
async function ownDecode(abs){const o=[];for(const a of abs)try{o.push(analyse(await(ctx||new OfflineAudioContext(2,1,48000)).decodeAudioData(a.slice(0))))}catch{}return o.sort((a,b)=>a.pk-b.pk)}
async function ownLoad(id,files){const abs=await Promise.all(files.slice(0,40).map(f=>f.arrayBuffer())),o=await ownDecode(abs);if(!o.length){say('Diese Datei l\u00e4sst sich nicht als Sound \u00f6ffnen.');return}ownBufs[id]=o;await idb('put',id,abs);drawMix();strike(id)}
if(!plug)(async()=>{for(const id of IDS){const a=await idb('get',id);if(a?.length)ownBufs[id]=await ownDecode(a)}if(Object.keys(ownBufs).length)drawMix()})();
// ---------- Erweiterungen: Kits und MIDI
const xs=t=>$('extmsg').textContent=t;let draft=null;
function saveUsers(){store.set('kits',KITS.filter(k=>k.user).map(k=>({id:k.id,name:k.name,has:HAS[k.id]})))}
function drawUsers(){const u=KITS.filter(k=>k.user);$('userkits').replaceChildren(...u.map(k=>el('div',{},el('b',{textContent:k.name}),el('span',{className:'muted',textContent:HAS[k.id].length+' Trommeln'}),el('button',{textContent:'\u00d7',ariaLabel:k.name+' l\u00f6schen',on:{async click(e){if(e.target.textContent==='\u00d7'){e.target.textContent='L\u00f6schen?';e.target.style.width='auto';return}KITS.splice(KITS.indexOf(k),1);delete HAS[k.id];delete SOUNDS[k.name];if(S.sound===k.name)S.sound='Metal Studio';for(const c of Object.values(S.ch))if(c.kit===k.id)c.kit='';undo=[];redo=[];hist();await idb('del','kit:'+k.id);saveUsers();drawUsers();all()}}}))))}
function midiPat(m,name,map){const sg=Object.keys(SIGS).filter(k=>SIGS[k].m[0]===m.sig[0]&&SIGS[k].m[1]===m.sig[1]);const cand=sg.length?sg:['4/4'];
 // passendes Raster suchen: das gr\u00f6bste, das die Noten gut trifft
 const err=k=>{const s=SIGS[k].s;return m.notes.reduce((a,n)=>a+Math.abs(n[0]/s-Math.round(n[0]/s))*s,0)/m.notes.length};let key=cand[0],e0=err(key);for(const k of cand.slice(1)){const e=err(k);if(e<e0*.6&&e0>.012){key=k;e0=e}}
 const g=SIGS[key],first=Math.floor(m.notes[0][0]/(g.n*g.s)+.01),N=g.n,bars=[];let miss=0;for(const[t,n,v]of m.notes){const id=map?map[n]:IDS.find(p=>notes[p]===n)||IDS.find(p=>PI[p].note===n||PI[p].alt.includes(n));if(!id){miss++;continue}const st=Math.max(0,Math.round(t/g.s)-first*N),b=st/N|0;if(b>511)continue;const B=bars[b]??={};(B[id]??=Array(N).fill(0))[st%N]=Math.max(B[id][st%N],v)}
 for(let i=0;i<bars.length;i++)bars[i]??={};const ch=[];for(let i=0;i<bars.length;i+=4){let c=bars.slice(i,i+4);while(c.length===3)c.push({});if(c.length>1&&c.every(x=>JSON.stringify(x)===JSON.stringify(c[0]))&&i+4>=bars.length&&!i)c=[c[0]];const p=newPat();p.sig=key;p.bars=c.length;c.forEach((B,b)=>{for(const id in B)B[id].forEach((v,k)=>v&&setStep(p,id,b*N+k,v))});for(const id in p.t)while(p.t[id].length<N*p.bars)p.t[id].push(0);ch.push(p)}
 ch.forEach((p,i)=>p.name=(name+(ch.length>1?' '+(i+1):'')).slice(0,40));return{ch,miss,bars:bars.length}}
async function openMidi(files){const tpl=store.get('tpl',[]);let ok=0,miss=0,last=null,bad='';for(const f of files)try{const m=Imp.midi(await f.arrayBuffer()),r=midiPat(m,f.name.replace(/\.midi?$/i,''));if(!r.ch.some(hasHits)){bad='In \u201e'+f.name+'\u201c passt keine Note zu einer Trommel.';continue}miss+=r.miss;ok++;last={m,r};if(files.length>1||r.ch.length===1)tpl.push(...r.ch.filter(hasHits).slice(0,8).map(p=>({name:p.name,bpm:m.bpm,swing:0,pat:p})))}catch(e){bad=f.name+': '+e.message}
 if(!ok){xs(bad);return}snap();S.bpm=clamp(last.m.bpm,30,320);S.swing=0;S.hum=Math.min(S.hum,15);if(seq)seq.bpm=S.bpm;const ch=last.r.ch;if(files.length===1&&ch.length>1){const uq=[],song=[];for(const p of ch){const k=JSON.stringify(p.t);let i=uq.findIndex(x=>x.k===k);if(i<0){if(uq.length>=8)continue;i=uq.length;uq.push({k,p})}if(song.at(-1)?.p===i)song.at(-1).n++;else song.push({p:i,n:1})}S.pats=Array.from({length:8},(_,i)=>uq[i]?.p||newPat());S.cur=0;S.song=song.slice(0,99);S.songmode=true;S.fillev=0;xs(`${last.r.bars} Takte geladen, verteilt auf ${uq.length} Muster samt Song-Ablauf.`)}
 else{S.pats[S.cur]=JSON.parse(JSON.stringify(ch[0]));store.set('tpl',tpl.slice(-200));cat='Eigene';xs(ok===1?'Groove ins aktuelle Muster geladen und unter \u201eEigene\u201c gemerkt.':`${ok} Grooves liegen jetzt unter Rhythmus w\u00e4hlen, Eigene.`)}
 if(miss)$('extmsg').textContent+=` ${miss} Noten passten zu keiner Trommel.`;if(bad)$('extmsg').textContent+=' '+bad;styleSel=S.pats[S.cur].name;bar=0;all()}
async function openFiles(files){files=[...files];if(!files.length)return;const mid=files.filter(f=>/\.midi?$/i.test(f.name)),rest=files.filter(f=>!mid.includes(f));xs('Wird gelesen \u2026');
 try{if(mid.length&&!rest.some(f=>/\.(sfz|zip|h2drumkit)$/i.test(f.name)||Imp.AUD.test(f.name))){await openMidi(mid);return}
  const en=await Imp.open(rest);if(en.some(e=>/(^|\/)info\.csv$/i.test(e.path))&&rest.length===1&&await libStore(await rest[0].arrayBuffer())){xs('Die Groove-Sammlung ist geladen. Du findest sie unter \u201eRhythmen suchen\u201c.');$('online').scrollIntoView();return}
  const k=await Imp.kit(en,PI,IDS);if(!k.groups.length){const m=en.filter(e=>/\.midi?$/i.test(e.path));if(m.length){await openMidi(await Promise.all(m.slice(0,100).map(async e=>new File([await e.get()],e.path.split('/').pop()))));return}throw Error('Darin sind keine lesbaren Drum-Sounds. Es gehen WAV, AIFF, FLAC, OGG, MP3, SFZ, Hydrogen-Kits, ZIP und MIDI.')}
  draft={name:(k.name||rest[0].name.replace(/\.[^.]+$/,'')).slice(0,30),groups:k.groups.map(g=>({...g,one:-1}))};xs('');drawDraft()}catch(e){console.error(e);xs(e.message||'Das lie\u00df sich nicht \u00f6ffnen.')}}
async function dgroup(g,max){let f=g.one>=0?[g.files[g.one]]:g.files;if(f.length>max)f=Array.from({length:max},(_,i)=>f[Math.round(i*(f.length-1)/(max-1))]);const o=[];for(const x of f)try{o.push(Imp.aiff(await x.e.get()))}catch{}return o}
function drawDraft(){const b=$('draft');b.hidden=!draft;if(!draft)return;const nm=el('input',{type:'text',value:draft.name,maxLength:30,'aria-label':'Name des Kits',on:{input(){draft.name=nm.value}}}),rows=draft.groups.slice(0,150).map(g=>{const s=el('select',{'aria-label':'Trommel f\u00fcr '+g.name},el('option',{value:'',textContent:'nicht benutzen'}),...IDS.map(id=>el('option',{value:id,textContent:PI[id].name})));s.value=g.piece;s.onchange=()=>g.piece=s.value;
  const n=g.files.length,o=el('select',{'aria-label':'Welche Aufnahmen'},el('option',{value:-1,textContent:`alle ${n} als Anschlagst\u00e4rken`}),...g.files.slice(0,99).map((x,i)=>el('option',{value:i,textContent:'nur '+x.e.path.split('/').pop()})));o.value=g.one;o.onchange=()=>g.one=+o.value;o.hidden=n<2;
  return el('div',{className:'dr'},el('span',{textContent:g.name}),el('button',{textContent:'Anh\u00f6ren',on:{async click(){audio();try{const a=await dgroup(g,3);if(plug){await plug.oneshot(a.at(-1));return}const q=analyse(await ctx.decodeAudioData(a.at(-1))),x=ctx.createBufferSource(),v=ctx.createGain();v.gain.value=q.g*.5;x.buffer=q.b;x.connect(v).connect(eng.clk);x.start(0,q.o)}catch{xs('Dieser Sound l\u00e4sst sich nicht abspielen.')}}}}),s,o)});
 b.replaceChildren(el('h3',{textContent:'Kit pr\u00fcfen'}),el('p',{className:'muted',textContent:'Die Trommeln sind am Namen erkannt. Stimmt etwas nicht, hier \u00e4ndern. Was fehlt, kommt aus dem Metal-Kit.'+(draft.groups.length>150?' Gezeigt werden die ersten 150 Gruppen.':'')}),nm,el('div',{className:'drs'},...rows),el('div',{className:'row'},el('button',{textContent:'Kit speichern',className:'on',on:{click:saveDraft}}),el('button',{textContent:'Abbrechen',on:{click(){draft=null;drawDraft()}}})));b.scrollIntoView({block:'nearest'})}
async function saveDraft(){const d=draft,use=d.groups.filter(g=>g.piece);if(!use.length){xs('Bitte mindestens eine Trommel zuordnen.');return}xs('Kit wird gespeichert \u2026');const out={},lim=native?24:10,dc=ctx||new OfflineAudioContext(2,1,48000);let bad=0;
 for(const g of use)for(const a of await dgroup(g,lim))try{await dc.decodeAudioData(a.slice(0));(out[g.piece]??=[]).push(a)}catch{bad++}
 const has=Object.keys(out);if(!has.length){xs('Keiner dieser Sounds l\u00e4sst sich lesen. Das Format ist vermutlich gesch\u00fctzt.');return}if(out.kickR&&!out.kickL){has.push('kickL');out.kickL=out.kickR}
 let n=(d.name.trim()||'Eigenes Kit'),b=n,i=2;while(SOUNDS[n]||n in Object.prototype)n=b+' '+i++;const k={id:'u'+Date.now().toString(36),name:n,has};const okk=await idb('put','kit:'+k.id,out);if(okk===null){xs('Das Kit konnte nicht gespeichert werden. Der Speicher ist voll oder gesperrt.');return}
 snap();addUser(k);saveUsers();S.sound=n;for(const c of Object.values(S.ch))c.kit='';draft=null;drawDraft();drawUsers();all();xs(`\u201e${n}\u201c ist fertig und unter Drum-Sound w\u00e4hlbar.`+(bad?` ${bad} Dateien waren nicht lesbar.`:''));await loadKit();if(!playing){strike('kickR');setTimeout(()=>strike('snare'),260)}}
$('extf').onchange=async e=>{await openFiles(e.target.files);e.target.value=''};$('extd').onchange=async e=>{await openFiles(e.target.files);e.target.value=''};
addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files'))e.preventDefault()});
addEventListener('drop',async e=>{const it=[...e.dataTransfer?.items||[]].map(i=>i.webkitGetAsEntry?.()).filter(Boolean);if(!it.length)return;e.preventDefault();$('ext').scrollIntoView();const out=[],walk=async(n,p)=>{if(out.length>20000)return;if(n.isFile){const f=await new Promise((r,j)=>n.file(r,j));Object.defineProperty(f,'webkitRelativePath',{value:p?p+f.name:''});out.push(f)}else{const rd=n.createReader();let b;do{b=await new Promise((r,j)=>rd.readEntries(r,j));for(const x of b)await walk(x,p+n.name+'/')}while(b.length)}};for(const n of it)await walk(n,'');openFiles(out)});
// ---------- Rhythmen online suchen (Groove MIDI Dataset von Google, CC BY 4.0)
const GMD='https://storage.googleapis.com/magentadata/datasets/groove/groove-v1.0.0-midionly.zip';
const TD={36:'kickR',38:'snare',40:'snare',37:'side',48:'tom1',50:'tom1',45:'tom2',47:'tom2',43:'tom4',58:'tom4',46:'hho',26:'hho',42:'hhc',22:'hhc',44:'hhp',49:'crashL',55:'crashL',57:'crashR',52:'crashR',51:'ride',59:'ride',53:'bell'};
const STY={afrobeat:'Afrobeat',afrocuban:'Afro-Kubanisch',blues:'Blues',country:'Country',dance:'Dance',funk:'Funk',gospel:'Gospel',highlife:'Highlife',hiphop:'Hip-Hop',jazz:'Jazz',latin:'Latin',middleeastern:'Orientalisch',neworleans:'New Orleans',pop:'Pop',punk:'Punk',reggae:'Reggae',rock:'Rock',soul:'Soul'};
let lib=null,page=0,aud=null,audId='',opened=null;
const om=t=>$('omsg').textContent=t;
async function libRead(buf){const en=await Imp.open([new File([buf],'g.zip')]),csv=en.find(e=>/(^|\/)info\.csv$/i.test(e.path));if(!csv)return null;const L=new TextDecoder().decode(await csv.get()).trim().split(/\r?\n/),h=L[0].split(',');if(!h.includes('midi_filename'))return null;
 const map=new Map(en.map(e=>[e.path.replace(/^.*?(?=drummer)/i,''),e])),o=[];for(const l of L.slice(1)){const c=l.split(','),r=Object.fromEntries(h.map((k,i)=>[k,c[i]])),f=map.get(r.midi_filename);if(!f)continue;const parts=r.style.split('/'),st=parts[0];
  o.push({id:r.id,f,st,sub:parts.slice(1).join(' '),name:(STY[st]||st)+(parts.length>1?' \u00b7 '+parts.slice(1).join(' '):''),bpm:+r.bpm||120,fill:r.beat_type==='fill',sig:(r.time_signature||'4-4').split('-').map(Number),sec:+r.duration||0})}
 return o.length?o.sort((a,b)=>a.st.localeCompare(b.st)||a.bpm-b.bpm):null}
async function libStore(buf){const l=await libRead(buf);if(!l)return false;lib=l;page=0;await idb('put','gmd',buf);drawLib();return true}
const getUrl=async u=>native?native.get(u):(await fetch(u).then(r=>{if(!r.ok)throw Error('Fehler '+r.status);return r.arrayBuffer()}));
$('oload').onclick=async()=>{om('Wird von Google geladen \u2026');try{if(!await libStore(await getUrl(GMD)))throw Error('Unerwarteter Inhalt.');om('')}catch(e){console.error(e);om(native?'Der Download hat nicht geklappt. Bitte Internetverbindung pr\u00fcfen.':'Hier kann die Seite nichts direkt herunterladen. Lade die Datei \u00fcber den Link und \u00f6ffne sie dann mit \u201eHeruntergeladene ZIP \u00f6ffnen\u201c.');$('ohand').hidden=false}};
$('ofile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;om('Wird gelesen \u2026');try{om(await libStore(await f.arrayBuffer())?'':'Das ist nicht die Datei \u201egroove-v1.0.0-midionly.zip\u201c.')}catch(x){om(x.message)}};
$('odel').onclick=async e=>{if(e.target.textContent!=='Wirklich l\u00f6schen?'){e.target.textContent='Wirklich l\u00f6schen?';return}stopAud();await idb('del','gmd');lib=null;opened=null;e.target.textContent='Sammlung l\u00f6schen';drawLib();om('Sammlung gel\u00f6scht. Gemerkte Vorlagen bleiben.')};
function found(){const q=$('oq').value.trim().toLowerCase(),st=$('ost').value,ty=$('oty').value,a=+$('omin').value||0,b=+$('omax').value||999;return lib.filter(x=>(!st||x.st===st)&&(!ty||(ty==='fill')===x.fill)&&x.bpm>=a&&x.bpm<=b&&(!q||(x.name+' '+x.st+' '+x.bpm+' '+x.sig.join('/')).toLowerCase().includes(q)))}
function stopAud(){if(plug&&aud)plug.send('preview',{ev:[]});clearInterval(aud);aud=null;audId=''}
async function midiOf(x){const m=Imp.midi(await x.f.get());m.bpm=x.bpm;m.sig=x.sig;return m}
async function listen(x){if(audId===x.id){stopAud();drawLib();return}stopAud();if(playing&&!plug)stop();audio();await loadKit();const m=await midiOf(x),spb=60/x.bpm,max=4*x.sig[0]*4/x.sig[1],t0=m.notes[0][0]-m.notes[0][0]%(x.sig[0]*4/x.sig[1]),ev=m.notes.filter(n=>n[0]-t0<max&&TD[n[1]]),start=plug?0:ctx.currentTime+.1;let i=0;audId=x.id;if(plug){plug.send('preview',{ev:ev.map(([t,n,v])=>[(t-t0)*spb,PI[TD[n]].i,v])});aud=setTimeout(()=>{stopAud();drawLib()},max*spb*1000+300);drawLib();return}
 aud=setInterval(()=>{while(i<ev.length&&start+(ev[i][0]-t0)*spb<ctx.currentTime+.15){const[t,n,v]=ev[i++];eng.hit(TD[n],start+(t-t0)*spb,v)}if(i>=ev.length&&ctx.currentTime>start+max*spb){stopAud();drawLib()}},25);drawLib()}
const barsOf=(m,x)=>midiPat(m,x.name+' '+x.bpm,TD);
async function take(x,from,mode){try{const m=await midiOf(x),parts=barsOf(m,x).ch;const bars=[];for(const p of parts){const n=SIGS[p.sig].n;for(let b=0;b<p.bars;b++){const t={};for(const id in p.t){const a=p.t[id].slice(b*n,(b+1)*n);if(a.some(Boolean))t[id]=a}bars.push({sig:p.sig,t})}}
 const chunk=i=>{let c=bars.slice(i,i+4);if(c.length===3)c=c.slice(0,2);const p=newPat(),n=SIGS[c[0].sig].n;p.sig=c[0].sig;p.bars=c.length;c.forEach((B,b)=>{for(const id in B.t)B.t[id].forEach((v,k)=>v&&setStep(p,id,b*n+k,v))});for(const id in p.t)while(p.t[id].length<n*p.bars)p.t[id].push(0);p.name=(x.name+' '+x.bpm).slice(0,40);return p};
 from=clamp(from,0,Math.max(0,bars.length-1));const p=chunk(from);
 if(mode==='keep'){const a=store.get('tpl',[]);let n=p.name,i=2;while(a.some(t=>t.name===n))n=p.name+' '+i++;p.name=n;a.push({name:n,bpm:x.bpm,swing:0,pat:p});if(!store.set('tpl',a.slice(-200))){om('Der Speicher ist voll.');return}drawStyles();om(`\u201e${n}\u201c liegt unter Rhythmus w\u00e4hlen, Eigene.`);return}
 stopAud();snap();S.pats[S.cur]=p;S.bpm=clamp(x.bpm,30,320);S.swing=0;S.songmode=false;S.fillev=0;S.hum=Math.min(S.hum,15);if(seq)seq.bpm=S.bpm;bar=0;styleSel=p.name;all();om(`Takt ${from+1} bis ${from+p.bars} von ${bars.length} ist jetzt in Muster ${'ABCDEFGH'[S.cur]}.`);if(!playing)start()}catch(e){console.error(e);om('Dieser Groove l\u00e4sst sich nicht lesen.')}}
function drawLib(){const has=!!lib;$('ostart').hidden=has;$('ofind').hidden=!has;if(!has){$('olist').replaceChildren();return}
 if($('ost').options.length<2)$('ost').append(...[...new Set(lib.map(x=>x.st))].map(s=>el('option',{value:s,textContent:STY[s]||s})));
 const f=found(),pages=Math.max(1,Math.ceil(f.length/20));page=clamp(page,0,pages-1);$('ocount').textContent=`${f.length} von ${lib.length} \u00b7 Seite ${page+1} von ${pages}`;
 $('olist').replaceChildren(...f.slice(page*20,page*20+20).map(x=>{const n=Math.max(1,Math.round(x.sec*x.bpm/60/(x.sig[0]*4/x.sig[1]))),from=el('input',{type:'number',min:1,max:n,value:1,'aria-label':'Ab Takt',title:'Ab welchem Takt'});
  return el('div',{className:'or'},el('span',{},el('b',{textContent:x.name}),el('small',{textContent:`${x.bpm} BPM \u00b7 ${x.sig.join('/')} \u00b7 ${x.fill?'Fill':'Groove'} \u00b7 ${n} Takte`})),el('button',{textContent:audId===x.id?'Stopp':'Anh\u00f6ren',className:audId===x.id?'on':'',on:{click(){listen(x)}}}),el('label',{},'ab Takt ',from),el('button',{textContent:'Laden',on:{click(){take(x,(+from.value||1)-1,'load')}}}),el('button',{textContent:'Merken',on:{click(){take(x,(+from.value||1)-1,'keep')}}}))}))}
for(const i of['oq','ost','oty','omin','omax'])$(i).oninput=()=>{page=0;drawLib()};
$('oprev').onclick=()=>{page--;drawLib()};$('onext').onclick=()=>{page++;drawLib()};
$('ourlgo').onclick=async()=>{const u=$('ourl').value.trim();if(!/^https?:\/\//i.test(u)){om('Bitte eine Adresse einf\u00fcgen, die mit https:// beginnt.');return}om('Wird geladen \u2026');try{const b=await getUrl(u),n=decodeURIComponent(u.split(/[?#]/)[0].split('/').pop()||'datei');await openFiles([new File([b],n)]);om('');$('ext').scrollIntoView()}catch(e){om(native?'Das lie\u00df sich nicht laden: '+e.message:'Links laden geht nur im Programm f\u00fcr Windows und Mac.')}};
(async()=>{const b=await idb('get','gmd');if(b){lib=await libRead(b).catch(()=>null);drawLib()}})();
// ---------- Export
let dl=null;async function put(name,data){if(native)return native.save(name,data);const blob=new Blob([data]);if(dl)return dl.save({filename:name,data:blob});const a=el('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove()}
if(window.claude?.use)claude.use('downloads').then(d=>{dl=d;if(!d){$('expbtns').hidden=true;$('pexp').hidden=true;$('xmsg').textContent='In dieser Vorschau ist kein Export m\u00f6glich.'}}).catch(()=>{});
function plan(){const s=S.songmode&&S.song.length,q=new Seq(0,()=>S,true),ev=[];const bars=s?S.song.reduce((n,x)=>n+x.n*S.pats[x.p].bars,0):pat().bars*clamp(+$('loops').value||1,1,64);while(q.count<bars)ev.push(q.next());return{ev,len:q.t}}
const fname=()=>($('pname').value.trim()||pat().name||'Drums').replace(/[^\p{L}\d _.-]/gu,'')+' '+S.bpm+'BPM';
async function render(pl,list,only){const sr=48000,o=new OfflineAudioContext(2,Math.ceil((pl.len+2.5)*sr),sr),e=new Engine(o);if(only){e.ready=false;e.apply(only)}for(const[p,t,v]of list)if(!only||p===only)e.hit(p,t+.0005,v);return o.startRendering()}
function wav(b){const D=Math.round(.0148*b.sampleRate),n=b.length-D,u=new DataView(new ArrayBuffer(44+n*6)),w=(o,s)=>[...s].forEach((c,i)=>u.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');u.setUint32(4,36+n*6,true);w(8,'WAVEfmt ');u.setUint32(16,16,true);u.setUint16(20,1,true);u.setUint16(22,2,true);u.setUint32(24,b.sampleRate,true);u.setUint32(28,b.sampleRate*6,true);u.setUint16(32,6,true);u.setUint16(34,24,true);w(36,'data');u.setUint32(40,n*6,true);
 const L=b.getChannelData(0),R=b.getChannelData(1);let o=44;for(let i=0;i<n;i++)for(const d of[L,R]){const x=clamp(d[i+D],-1,1)*8388607|0;u.setUint8(o,x&255);u.setUint8(o+1,x>>8&255);u.setUint8(o+2,x>>16&255);o+=3}return u.buffer}
function midi(pl){const vl=n=>{const o=[n&127];while(n>>=7)o.unshift(n&127|128);return o},k=S.bpm/60*480,ev=[];for(const e of pl.ev)for(const[p,t,v]of strikes(e,0)){const n=PI[p].note,a=Math.round(t*k);ev.push([a,[0x99,n,Math.round(v)]],[a+40,[0x89,n,0]])}ev.sort((a,b)=>a[0]-b[0]||a[1][0]-b[1][0]);
 const us=Math.round(6e7/S.bpm),sg=SIGS[S.pats[pl.ev[0].pi].sig].m,tr=[0,255,81,3,us>>16&255,us>>8&255,us&255,0,255,88,4,sg[0],Math.log2(sg[1]),24,8];let last=0;for(const[t,d]of ev){tr.push(...vl(t-last),...d);last=t}tr.push(...vl(Math.max(0,Math.round(pl.len*k)-last)),255,47,0);const L=tr.length;return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,L>>>24,L>>16&255,L>>8&255,L&255,...tr]).buffer}
const busy=async(f)=>{const m=$('xmsg');m.textContent='Wird berechnet \u2026';try{await loadKit();const r=await f();m.textContent=r===false?'Abgebrochen.':'Fertig.'}catch(e){console.error(e);m.textContent='Der Export wurde nicht gespeichert.'}};
$('xwav').onclick=()=>busy(async()=>{if(plug)return plug.wav(false);const p=plan();return put(fname()+'.wav',wav(await render(p,p.ev.flatMap(e=>[...strikes(e,S.hum)]))))});
$('xmidi').onclick=()=>busy(()=>put(fname()+'.mid',midi(plan())));
$('pexp').onclick=()=>busy(()=>put(fname()+'.json',new TextEncoder().encode(JSON.stringify(S)).buffer));
if(native){$('xstems').hidden=false;$('xstems').onclick=()=>busy(async()=>{if(plug)return plug.wav(true);const p=plan(),l=p.ev.flatMap(e=>[...strikes(e,S.hum)]),o=[];for(const id of IDS)if(l.some(x=>x[0]===id)&&!ch(id).mute)o.push([fname()+' '+PI[id].name+'.wav',wav(await render(p,l,id))]);return native.saveMany(o)})}
// ---------- MIDI und Audio-Ausgang
let midiAcc=null,learn=null;notes=store.get('notes',{});
function midiMsg(e){const[s,n,v]=e.data;if((s&240)!==144||!v)return;if(learn){notes[learn]=n;store.set('notes',notes);learn=null;drawMix();return}const id=IDS.find(p=>notes[p]===n)||IDS.find(p=>notes[p]==null&&(PI[p].note===n||PI[p].alt.includes(n)));if(id)strike(id,v)}
if(!plug&&navigator.requestMIDIAccess)navigator.requestMIDIAccess().then(a=>{midiAcc=a;$('midibox').hidden=false;const f=()=>{for(const i of a.inputs.values())i.onmidimessage=$('midiin').checked?midiMsg:null;const c=$('midiout').value||store.get('midiout','');$('midiout').replaceChildren(el('option',{value:'',textContent:'aus'}),...[...a.outputs.values()].map(o=>el('option',{value:o.id,textContent:o.name})));$('midiout').value=a.outputs.has(c)?c:'';midiOut=a.outputs.get($('midiout').value)||null};$('midiin').checked=store.get('midiin',true);f();a.onstatechange=f;$('midiin').onchange=e=>{store.set('midiin',e.target.checked);f()};$('midiout').onchange=e=>{store.set('midiout',e.target.value);midiOut=a.outputs.get(e.target.value)||null};$('intmute').onchange=e=>intMute=e.target.checked;drawMix()}).catch(()=>{});
if(native&&!plug&&window.AudioContext&&AudioContext.prototype.setSinkId)navigator.mediaDevices.enumerateDevices().then(d=>{const o=d.filter(x=>x.kind==='audiooutput'&&x.deviceId!=='default'&&x.deviceId!=='communications');$('devrow').hidden=!o.length;$('dev').append(...o.map((x,i)=>el('option',{value:x.deviceId,textContent:x.label||'Ausgang '+(i+1)})));$('dev').value=store.get('dev','');$('dev').onchange=e=>{store.set('dev',e.target.value);audio();ctx.setSinkId(e.target.value).catch(()=>say('Dieser Ausgang l\u00e4sst sich nicht \u00f6ffnen.'))}}).catch(()=>{});
// ---------- Als Plugin in der DAW: Klang und Takt kommen aus dem Plugin, hier ist nur die Bedienung
if(plug){const wait={};let rid=0,pt=0,last=0;const on=(n,f)=>window.__JUCE__.backend.addEventListener(n,m=>f(JSON.parse(m.x)));
 plug.send=(t,o)=>window.__JUCE__.backend.emitEvent('msg',{x:JSON.stringify({...o,t}).replace(/[^\x00-\x7f]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))});
 const b64of=ab=>{const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
 const rpc=plug.rpc=(f,a={})=>new Promise((r,j)=>{const id=++rid;wait[id]=[r,j];plug.send('rpc',{f,id,a})});
 on('rpc',m=>{const w=wait[m.id];if(!w)return;delete wait[m.id];m.err?w[1](Error(m.err)):w[0](m.v)});
 const blob=n=>fetch('blob/'+n).then(r=>r.arrayBuffer());
 plug.payload=()=>({json:JSON.stringify(S),r:{bpm:S.bpm,swing:S.swing,hum:S.hum,cur:S.cur,songmode:!!S.songmode,song:S.song.map(x=>[x.p,x.n]),fillev:+S.fillev,filltype:S.filltype,count:!!S.count,click:!!S.click,tr:S.tr,ma:S.ma,plug:S.plug,
  pats:S.pats.map(p=>{const g=SIGS[p.sig];return{n:g.n,b:g.b,s:g.s,m:g.m,bars:p.bars,name:p.name,t:Object.entries(p.t).filter(([,a])=>a.some(Boolean)).map(([id,a])=>[PI[id].i,a])}}),
  ch:IDS.map(id=>{const c=ch(id);return[c.vol,c.pan,c.tune,c.len,c.lo,c.hi,c.rev,+!!c.mute,+!!c.solo]}),
  src:IDS.map(id=>plug.own.includes(id)?'own':srcOf(id)||''),
  notes:IDS.map(id=>notes[id]!=null?[notes[id]]:[PI[id].note,...PI[id].alt])}});
 const flush=()=>{clearTimeout(pt);pt=0;last=Date.now();plug.send('state',plug.payload())};
 plug.push=now=>{if(now)flush();else if(!pt)pt=setTimeout(flush,Math.max(0,40-(Date.now()-last)))};
 plug.ready=()=>{flush();return rpc('ready')};
 plug.audio=()=>{eng??={hit(id,t,v){plug.send('hit',{p:PI[id].i,v})},apply(){plug.push()}};return null};plug.audio();
 const wavOf=async a=>{try{return wav16(await new OfflineAudioContext(2,1,48000).decodeAudioData(a.slice(0)))}catch{return a}};
 const wav16=b=>{const n=b.length,C=Math.min(2,b.numberOfChannels),u=new DataView(new ArrayBuffer(44+n*C*2)),w=(o,s)=>[...s].forEach((c,i)=>u.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');u.setUint32(4,36+n*C*2,true);w(8,'WAVEfmt ');u.setUint32(16,16,true);u.setUint16(20,1,true);u.setUint16(22,C,true);u.setUint32(24,b.sampleRate,true);u.setUint32(28,b.sampleRate*C*2,true);u.setUint16(32,C*2,true);u.setUint16(34,16,true);w(36,'data');u.setUint32(40,n*C*2,true);const d=[...Array(C)].map((_,c)=>b.getChannelData(c));let o=44;for(let i=0;i<n;i++)for(const x of d){u.setInt16(o,clamp(x[i],-1,1)*32767,true);o+=2}return u.buffer};
 plug.oneshot=async a=>rpc('oneshot',{d:b64of(await wavOf(a))});
 plug.wav=stems=>rpc('wav',{stems,loops:clamp(+$('loops').value||1,1,64),name:fname()});
 plug.idb=async(op,k,v)=>{const own=IDS.includes(k),kit=own?'own':k.replace(/^kit:/,'');
  if(op==='get')return k==='gmd'?(plug.gmd?blob('gmd'):null):null;
  if(op==='del'){await rpc('kitdel',{k:k==='gmd'?'gmd':kit,p:own?k:''});if(own)plug.own=plug.own.filter(x=>x!==k);if(k==='gmd')plug.gmd=false;plug.push();return true}
  if(k==='gmd'){await rpc('blob',{k,d:b64of(v)});plug.gmd=true;return true}
  try{for(const[p,l]of own?[[k,v]]:Object.entries(v)){await rpc('kitdel',{k:kit,p});for(let i=0;i<l.length;i++)await rpc('kitadd',{k:kit,p,i,d:b64of(await wavOf(l[i]))})}}catch(e){console.error(e);return null}
  if(own){if(!plug.own.includes(k))plug.own.push(k);await rpc('drop',{k:'own'});plug.push()}return true};
 for(const id of plug.own)ownBufs[id]=[1];
 Object.assign(plug.nat,{get:async u=>blob(await rpc('get',{u})),save:(name,d)=>rpc('save',{name,d:b64of(d)})});
 on('state',m=>{S=sane(m);bar=0;styleSel=pat().name;undo=[];redo=[];hist();all()});
 on('load',m=>say(m.n<m.of?`Drum-Sounds werden geladen: ${m.n} von ${m.of}`:m.bad?`${m.bad} Sounds fehlen. Bitte das Plugin neu installieren.`:''));
 on('note',m=>{if(learn){notes[learn]=m.n;store.set('notes',notes);learn=null;drawMix()}});
 let hadBpm=false;
 on('tick',m=>{if(m.play!==playing){playing=m.play;$('play').textContent=playing?'Stopp':'Start';$('play').classList.toggle('on',playing);if(!playing){mark(null);$('bpm').value=S.bpm}}
  for(const[p,v,abs,pi]of m.hits||[]){flash(IDS[p],v);if(recOn&&playing&&abs>=0&&pi===S.cur){snap('rec');setStep(pat(),IDS[p],abs,Math.round(v));styleSel='';drawGrid();save()}}
  if(m.cur>=0&&m.cur!==S.cur){S.cur=m.cur;bar=0;styleSel=pat().name;all()}for(const[p,v]of m.seq||[])flash(IDS[p],v);if(playing&&m.pos)mark({pi:m.pos[0],bar:m.pos[1],abs:m.pos[2],si:m.pos[3],bpm:m.bpm});
  $('meter').firstChild.style.transform=`scaleX(${Math.min(1,m.lv).toFixed(3)})`;const h=!!m.host;if(h!==hadBpm){hadBpm=h;$('sync').textContent=h?'L\u00e4uft mit DAW':'DAW-Sync'}});
 document.body.classList.add('plug');$('sync').hidden=false;$('plugbox').hidden=false;$('iobox').hidden=true;midiAcc={};
 plug.opts=()=>{S.plug={sync:true,multi:false,out:false,keys:true,...S.plug};$('sync').classList.toggle('on',S.plug.sync);for(const k of['multi','out','keys'])$('pl_'+k).checked=S.plug[k]};
 $('sync').onclick=()=>{S.plug.sync=!S.plug.sync;plug.opts();save()};for(const k of['multi','out','keys'])$('pl_'+k).onchange=e=>{S.plug[k]=e.target.checked;save()}}
// ---------- Start
for(const k of store.get('kits',[]))if(k?.id&&k.name&&Array.isArray(k.has)&&!SOUNDS[k.name])addUser(k);drawUsers();const was=store.get('state',null);if(was)S=sane(was);else{const f=n=>fromStyle(STYLES.find(s=>s[1]===n));S.pats[0]=f('Classic Rock');S.pats[1]=f('Hard Rock');S.pats[2]=f('Halftime-Groove');S.bpm=126;S.song=[{p:0,n:4},{p:1,n:4},{p:0,n:2},{p:2,n:2}];styleSel='Classic Rock'}
styleSel=pat().name;cat=STYLES.find(s=>s[1]===styleSel)?.[0]||'Rock';all();hist();drawProj();loadKit();
if(plug)plug.send('hello',{});
window.__t={synthKit,store,get S(){return S},set S(v){S=v},plan,render,strikes,Seq,midi,wav,fromStyle,loadKit,midiPat,openFiles,KITS,HAS,get active(){return active},SOUNDS,get eng(){return eng}};
}
