'use strict';
{
const $=i=>document.getElementById(i), R=Math.random, pilih=a=>a[R()*a.length|0], clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), {sin,cos,abs,PI,floor}=Math;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, UJI=location.hostname==='localhost'||location.hostname==='127.0.0.1';

/* ---------- Peraturan ---------- */
const LORONG=2.4, ZON=600, DEPAN=135, JARAK_KUASA=190, JARAK_PETI=300, HAD_GUNA=3, HAD_SIMPAN=99;
const laju=r=>13+15*(1-Math.exp(-Math.max(0,r)/1500)); // server papan skor menyemak masa larian dengan lengkung yang sama: jangan lajukan di sini sahaja
const WATAK=[ // id disimpan dalam pelayar pemain: jangan ubah
  {id:'amin',n:'Syahreel',d:'Baru balik dari masjid',p:0},{id:'mei',n:'Mei',d:'Lambat ke sekolah',p:300},{id:'kavi',n:'Kavi',d:'Penyokong Harimau',p:800},
  {id:'abang-rider',n:'Abang Rider',d:'Pesanan dah lambat',p:1500},{id:'pmx',n:'AI',d:'Lambat ke mesyuarat',p:10000}];
const KUASA={teh:{ikon:'☕',masa:6,n:'Teh tarik',d:'Laju dan kebal 6 saat',p:60,bar:'Teh tarik: kebal',sorak:'Kuasa teh tarik!'},magnet:{ikon:'🧲',masa:10,n:'Magnet',d:'Tarik syiling 10 saat',p:40,bar:'Magnet syiling',sorak:'Magnet!'},
  wau:{ikon:'🪁',masa:6.5,n:'Wau',d:'Terbang 6 saat',p:100,bar:'Terbang naik wau',sorak:'Naik wau!'},kasut:{ikon:'🥾',masa:10,n:'Kasut kebun',d:'Lompat lepas semua halangan 10 saat',p:50,bar:'Lompat tinggi',sorak:'Kasut kebun!'}};
const PETI=[['bank',25,24],['bank',50,18],['bank',100,9],['bank',250,3],['magnet',1,13],['teh',1,12],['kasut',1,12],['wau',1,9]]; // hadiah, jumlah, peluang (%)
const CAP=[{k:'kaki-lari',i:'👟',n:'Kaki Lari',d:'1,000 m dalam satu larian',m:'best',s:1000},{k:'tulen',i:'💪',n:'Tulen',d:'2,500 m tanpa kuasa dibeli',m:'tulen',s:2500},{k:'susah',i:'🔥',n:'Susah Nak Kejar',d:'3,000 m dalam satu larian',m:'best',s:3000},
  {k:'maraton',i:'📍',n:'Maraton',d:'100 km daripada semua larian',m:'jumlah',s:100000},{k:'raja',i:'👑',n:'Raja Jalanan',d:'5,000 m dalam satu larian',m:'best',s:5000}];
const NAMA_ZON=['Kampung pagi','Pekan pagi','KL pagi','Kampung malam','Pekan malam','KL malam'];

/* ---------- Simpanan (kunci lama dikekalkan supaya pemain lama tak hilang apa-apa) ---------- */
const KEY='lari-angsa-v1',OLD=['amin','mei','kavi','abang-rider','pmx'],toId=x=>typeof x==='number'?OLD[x]:x;
let save={best:0,bank:0,own:['amin'],sel:'amin',stok:{teh:0,magnet:0,wau:0,kasut:0},peti:0,jumlah:0,tulen:0,cap:[],set:null};
try{save=Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
save.own=[...new Set([].concat(save.own||[],'amin').map(toId))].filter(x=>WATAK.some(w=>w.id===x));save.sel=save.own.includes(toId(save.sel))?toId(save.sel):'amin';
save.set=Object.assign({muzik:!save.mute,kesan:!save.mute,grafik:'sederhana',bahasa:null},save.set||{});
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));if(save.best)localStorage.setItem('lari-angsa-best',save.best)}catch(e){}};
store();

/* ---------- Bahasa: Melayu untuk pelayar Melayu atau zon waktu Malaysia, selain itu Inggeris ---------- */
const autoBahasa=(()=>{let z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}return /^ms/i.test(navigator.language||'')||/Kuala_Lumpur|Kuching/.test(z)?'ms':'en'})();
const kod=()=>save.set.bahasa||autoBahasa, T=(s,...a)=>{let t=kod()==='en'?EN[s]||s:s;for(const x of a)t=t.replace('%s',x);return t}, nom=n=>n.toLocaleString('en-US');
function bahasa(){document.documentElement.lang=kod();document.title=T('Lari Dari Angsa');
  for(const e of document.querySelectorAll('[data-t]'))e.textContent=T(e.dataset.t);
  for(const e of document.querySelectorAll('[data-a]')){e.setAttribute('aria-label',T(e.dataset.a));if(e.tagName==='INPUT')e.placeholder=T(e.dataset.a)}
  $('tajuk').innerHTML=kod()==='en'?'Run From<br>The Goose':'Lari Dari<br>Angsa';
  $('hint').textContent=T(matchMedia('(pointer:coarse)').matches?'Leret: kiri, kanan, atas lompat, bawah gelongsor':'Anak panah atau WASD: kiri, kanan, lompat, gelongsor')}

/* ---------- Papan skor dalam talian. Game tetap jalan kalau API tak dapat dihubungi. ---------- */
const API=(location.hostname==='localhost'?'http://localhost:8787':'https://api.reyz.com.my')+'/v1/lari-angsa',LK='lari-angsa-lb';
let lb={id:'',name:'',all:0,week:0,pend:null},data=null,tok=null,tab='week',busy=false,sure=false;
try{lb=Object.assign(lb,JSON.parse(localStorage.getItem(LK)||'{}'))}catch(e){}
if(!/^[0-9a-f]{32}$/.test(lb.id))lb.id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
const lbSave=()=>{try{localStorage.setItem(LK,JSON.stringify(lb))}catch(e){}};lbSave();
const MSG={name_bad:'Guna 2 hingga 12 huruf atau nombor.',name_rude:'Cuba nama yang lebih sopan.',rate:'Terlalu kerap. Cuba lagi seminit lagi.',expired:'Skor ni dah terlalu lama untuk dihantar.',too_fast:'Skor ni tak dapat disahkan.',bad_token:'Skor ni tak dapat disahkan.',blocked:'Nama ni disekat dari papan skor.'};
const say=e=>T(MSG[e.code]||'Papan skor tak dapat dihubungi. Cuba lagi nanti.');
async function call(op,more){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{const r=await fetch(API,{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({op,p:lb.id,...more}),signal:c.signal}),j=await r.json();
    if(!r.ok){const e=new Error(j.error);e.code=j.error;throw e}
    data=j;tok=j.token;lb.all=j.all.me?j.all.me.score:0;lb.week=j.week.me?j.week.me.score:0;lbSave();board();return j}
  finally{clearTimeout(t)}}
// Skor dihantar hanya bila pecah rekod sendiri, untuk jimatkan had harian.
function lbEnd(d){
  if(d>=10&&G.tok&&(d>lb.all||d>lb.week)&&(!lb.pend||d>lb.pend.s)){lb.pend={s:d,t:G.tok};lbSave()}
  const lost=d>=10&&!G.tok;$('submsg').textContent=lost&&!lb.pend?T('Papan skor tak dapat dihubungi, jadi skor ni tak dihantar.'):'';$('subform').hidden=!!lb.name||!lb.pend;$('sub').hidden=!lb.pend&&!lost;
  if(lb.pend){if(lb.name)send(lb.name);else $('submsg').textContent=T('Masuk papan skor. Semua orang boleh nampak nama ni, jadi guna nama samaran.')}}
async function send(name){
  if(busy||!lb.pend)return;busy=true;const p=lb.pend;$('submsg').textContent=T('Menghantar skor...');
  try{const j=await call('submit',{name,score:p.s,token:p.t});lb.name=j.all.me.name;if(lb.pend===p)lb.pend=null;lbSave();$('subform').hidden=true;
    const m=j.week.me;$('submsg').textContent=m.rank?T('%s, kau nombor %s minggu ini.',lb.name,m.rank):T('%s, kau di luar 200 teratas minggu ini.',lb.name);board()}
  catch(e){if(['expired','too_fast','bad_token','blocked'].includes(e.code)){lb.pend=null;lbSave();$('subform').hidden=true}else if(/^name/.test(e.code||''))$('subform').hidden=false;$('submsg').textContent=say(e)}
  busy=false}
function board(){
  $('tweek').setAttribute('aria-pressed',tab==='week');$('tall').setAttribute('aria-pressed',tab==='all');
  const L=$('plist');L.textContent='';if(!data){$('mine').hidden=true;return}
  const b=data[tab],row=(n,name,score,me)=>{const li=document.createElement('li');for(const [t,x] of[['b',n],['span',name],['i',nom(score)+' m']]){const e=document.createElement(t);e.textContent=x;li.append(e)}if(me)li.className='me';L.append(li)};
  b.top.forEach((x,i)=>row(i+1,x.name,x.score,b.me&&b.me.rank===i+1));
  if(b.me&&!(b.me.rank<=10&&b.me.rank))row(b.me.rank||'200+',b.me.name,b.me.score,true);
  $('pmsg').textContent=b.top.length?(tab==='week'?T('Papan ni bermula semula setiap Isnin.'):''):T('Belum ada skor. Jadi yang pertama!');
  $('mine').hidden=!data.all.me;if(data.all.me&&document.activeElement!==$('nama2'))$('nama2').value=data.all.me.name}
async function muatPapan(){sure=false;$('forget').textContent=T('Padam nama dan skor aku');board();if(!data)$('pmsg').textContent=T('Memuatkan...');
  try{await call('board')}catch(e){$('pmsg').textContent=say(e)}}
function lbControls(){
  $('tweek').onclick=()=>{tab='week';board()};$('tall').onclick=()=>{tab='all';board()};
  $('subform').onsubmit=e=>{e.preventDefault();$('nama').blur();send($('nama').value)};
  $('renform').onsubmit=async e=>{e.preventDefault();$('nama2').blur();try{const j=await call('rename',{name:$('nama2').value});if(j.all.me)lb.name=j.all.me.name;lbSave();$('pmsg').textContent=T('Nama dah ditukar.')}catch(x){$('pmsg').textContent=say(x)}};
  $('forget').onclick=async()=>{if(!sure){sure=true;$('forget').textContent=T('Tekan sekali lagi untuk padam terus');return}
    sure=false;$('forget').textContent=T('Padam nama dan skor aku');try{await call('forget');lb.name='';lb.pend=null;lbSave();$('nama').value='';$('pmsg').textContent=T('Nama dan skor kau dah dipadam dari papan skor.')}catch(x){$('pmsg').textContent=say(x)}};
  call('board').catch(()=>{})}

/* ---------- Bunyi ---------- */
let AC,master,noiseBuf;
function audioOn(){
  if(!AC){try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    master=AC.createGain();master.gain.value=save.set.kesan?.5:0;master.connect(AC.destination);
    noiseBuf=AC.createBuffer(1,AC.sampleRate*.3,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;
  }catch(e){AC=null}}
  if(AC&&AC.state==='suspended'&&!document.hidden)AC.resume().catch(()=>{});
  muzik()}
function tone(f,t,dur,vol,type='sine',f2){
  const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur)}
function hiss(t,dur,vol,f){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;b.type='bandpass';b.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(b);b.connect(g);g.connect(master);s.start(t);s.stop(t+dur)}
const sfx={
  coin(){AC&&(tone(988+Math.min(12,G.chain)*28,AC.currentTime,.1,.13,'triangle'),tone(1480+G.chain%12*36,AC.currentTime+.05,.16,.1,'triangle'))},
  jump(){AC&&tone(300,AC.currentTime,.18,.16,'triangle',640)},
  slide(){AC&&hiss(AC.currentTime,.25,.3,700)},
  hit(){AC&&(tone(150,AC.currentTime,.25,.5,'square',50),hiss(AC.currentTime,.15,.5,500))},
  pow(){AC&&[392,523,659,880].forEach((n,i)=>tone(n,AC.currentTime+i*.07,.25,.16,'triangle'))},
  honk(n=2){if(!AC)return;for(let i=0;i<n;i++){const t=AC.currentTime+i*.2,o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.setValueAtTime(330,t);o.frequency.linearRampToValueAtTime(440,t+.05);o.frequency.linearRampToValueAtTime(290,t+.16);f.type='bandpass';f.frequency.value=1100;f.Q.value=2.5;g.gain.setValueAtTime(.42,t);g.gain.exponentialRampToValueAtTime(.001,t+.17);o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+.18)}}};
// Lagu dimuat satu demi satu, hanya bila dimainkan
const LAGU=['anak-itik-tokwi','bangau-oh-bangau','chan-mali-chan','eh-wau-bulan','gelang-si-paku-gelang','ikan-kekek','jong-jong-inai','kalau-rasa-gembira','lagu-tiga-kupang','lompat-si-katak-lompat','nenek-si-bongkok-tiga','pak-ali-ada-ladang','papaku-pulang-dari-kota','rasa-sayang','sayang-semuanya','suriram','tepuk-amai-amai'];
const lagu={menu:new Audio,lari:new Audio};let giliran=[],sentuh=false;
lagu.menu.loop=true;lagu.menu.preload=lagu.lari.preload='none';lagu.menu.volume=lagu.lari.volume=.32;
function laguBaru(){if(!giliran.length)giliran=LAGU.map(x=>[R(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);lagu.lari.src='muzik/'+giliran.pop()+'.m4a'}
lagu.lari.onended=()=>{laguBaru();muzik()};
function muzik(){
  const m=!save.set.muzik||!sentuh||document.hidden?null:G.mode==='menu'?'menu':G.mode==='pause'||G.mode==='load'?null:'lari';
  for(const k in lagu)if(k!==m)lagu[k].pause();
  if(!m)return;const a=lagu[m];if(!a.src){if(m==='menu')a.src='muzik/burung-kakak-tua.m4a';else laguBaru()}
  if(a.paused)a.play().catch(()=>{})}

/* ---------- Keadaan ---------- */
const G={mode:'load',W:0,start:0,v:0,speed:9,coins:0,chain:0,lane:0,x:0,y:0,vy:0,ground:true,slide:0,buf:0,inv:0,danger:0,goose:3,kuasa:null,kuasaT:0,kuasaMaks:1,nextRow:0,nextPow:0,nextPeti:0,peti:0,guna:0,path:0,side:[0,0],zmula:0,zon:0,t:0,swing:0,overT:0,shake:0,mile:0,bx:0,gx:0,camY:0,fov:0};
let ren,adegan,cam,hero,angsa,wauT,aura,tali=[],kasut=[],bit,objs=[],hiasan=[],jalanan=[],spA,spC,spM,spT=0,spNama='';
const heroes={};
const zonPada=w=>G.mode==='menu'?0:Math.max(0,floor((w-G.zmula)/ZON));
function setHero(id){if(hero)adegan.remove(hero);hero=heroes[id]=heroes[id]||Dunia.rangka(id);hero.nama=id;adegan.add(hero);kasut.forEach((k,i)=>hero.sendi[i?'kakiR':'kakiL'].add(k))}

/* ---------- Letak benda. w = jarak dunia ke hadapan; pada skrin z = G.W - w ---------- */
function letak(nama,x,w,ry,info,kedai){
  const m=Dunia.ambil(nama,kedai),o=Object.assign({m,nama,x,w,y:0},info);
  Dunia.malam(m,info?true:zonPada(w)%6>=3);
  if(info&&(o.t==='pow'||o.t==='peti'))Dunia.sinar(m,nama);
  m.rotation.y=ry||0;m.position.set(x,o.y,G.W-w);adegan.add(m);return o}
const TEMPAT=[{low:'durian',high:'jemur',full:'upih'},{low:'kotak',high:'jualan',full:'lajak'},{low:'halang',high:'tol',full:'kapcai'}]; // Kampung, Pekan, KL
// y0, y1 = tinggi yang kena; hl = separuh panjang; hw = separuh lebar; laju = datang ke arah pemain (m/s)
const SIFAT={durian:{y0:0,y1:.8,hl:.4},kotak:{y0:0,y1:.8,hl:.4},halang:{y0:0,y1:.85,hl:.4},jemur:{y0:1.15,y1:2.6,hl:.12},jualan:{y0:1.15,y1:2.6,hl:.12},tol:{y0:1.15,y1:2.6,hl:.12},
  upih:{y0:0,y1:1.5,hl:1.35,hw:.5,laju:4},lajak:{y0:0,y1:1.4,hl:1.1,hw:.5,laju:7},kapcai:{y0:0,y1:2.5,hl:1.05,hw:.55,laju:9}};
const PUSING={kakiL:t=>sin(t*15)*.9,kakiR:t=>-sin(t*15)*.9,kibasL:t=>sin(t*7)*.1,kibasR:t=>-sin(t*7)*.1,roda:t=>t*16%(2*PI),lambai:t=>sin(t*9)*.35};
function gerakHalangan(o){const p=o.m,t=G.t;
  if(o.nama==='kapcai'){p.position.set(o.x,.385,G.W-o.w-.2);p.rotation.set(-.72+sin(t*5)*.09,0,sin(t*3.1)*.05,'ZXY')} // wheelie
  else if(o.nama==='upih'){p.position.set(o.x,0,G.W-o.w);p.rotation.set(0,sin(t*5)*.07,0)}
  else{p.position.set(o.x,0,G.W-o.w);p.rotation.set(0,sin(t*2.6)*.06,sin(t*2.6)*.1)}
  for(const g of p.userData.gerak)g.o.rotation.x=PUSING[g.jenis](t)}
function halangan(jenis,lane,w){
  const nama=TEMPAT[zonPada(w)%3][jenis],d=SIFAT[nama];let dari=w+d.hl;
  if(d.laju)dari+=50*d.laju/(laju(w-G.start)+d.laju); // mula lebih jauh, supaya bertemu pemain tepat di w
  objs.push(letak(nama,lane*LORONG,dari,0,{t:jenis,lane,y0:d.y0,y1:d.y1,hl:d.hl,hw:d.hw||.9,moto:d.laju}))}
const syiling=(lane,w,y)=>objs.push(letak('syiling',lane*LORONG,w,w*.3,{t:'coin',y}));
function baris(){
  while(G.nextRow<G.W+DEPAN-12){
    const w=G.nextRow,run=w-G.start,v=laju(run),gap=Math.max(16,v*1.02)*(1+R()*.25);
    if(run>100&&abs((w-G.zmula+ZON/2)%ZON-ZON/2)<14){G.nextRow+=16;continue} // lapang di pintu gerbang
    if(run>250&&R()<.14){const l=G.path;halangan('full',l,w+18);const c=l===0?pilih([-1,1]):0;G.path=c;for(let i=0;i<6;i++)syiling(c,w+6+i*2,.85);G.nextRow+=gap+20;continue}
    const p=clamp(G.path+(R()*3|0)-1,-1,1),r=R(),pk=r<.5?null:r<.77?'low':'high';G.path=p;
    if(pk)halangan(pk,p,w);
    for(const l of[-1,0,1])if(l!==p&&R()<clamp(.42+run/4000,0,.85)){const q=R();halangan(q<.56?'full':q<.8?'low':'high',l,w)}
    if(run>60&&w>G.nextPow){const k=pilih(Object.keys(KUASA).filter(k=>k!==G.lastP));G.lastP=k;objs.push(letak(k,p*LORONG,w+gap*.5,0,{t:'pow',kuasa:k,y:1}));G.nextPow=w+JARAK_KUASA+R()*110}
    else if(w>G.nextPeti){objs.push(letak('peti',p*LORONG,w+gap*.5,0,{t:'peti',y:1}));G.nextPeti=w+gap*.5+JARAK_PETI+R()*200}
    else if(R()<.8){if(pk==='low')for(let i=-3;i<=3;i++)syiling(p,w+.4-i*1.5*v/15,1+1.75*(1-(i/3.4)**2));else if(pk==='high')for(let i=-2;i<=2;i++)syiling(p,w-i*1.6,.5);else for(let i=0;i<6;i++)syiling(p,w-3+i*1.9,.85)}
    G.nextRow+=gap}}

/* ---------- Pemandangan: petak [nama, lebar, jarak dari jalan, putaran] ---------- */
const beg=()=>({beg:{},sisi:{'-1':{},'1':{}}});
const KL={...beg(),tinggi:[['kondo0',8.6,6.8],['kondo1',8.6,7],['kondo2',8.6,6.8],['bulat',9,7],['menara1',8.6,7.4],['menara2',8.6,7.4],['kembar',21,9],['menarakl',15,8]],
  rendah:[['taman',12,6.3],['masjid',15.4,6.6],['sejarah',17.4,7],['mamak',10.2,6.8],['mall',15.2,7],['projek',13,7],['iklan',8,6.6],['taman',12,6.3]]};
const KAMPUNG={...beg(),petak:[['rumah0',10,11.4],['rumah1',10,11.4],['rumah2',10,11.4],['sawah',9.6,11,0],['sawah',9.6,11,0],['surau',13,6.6],['warung',9.4,6.5],['reban',9.4,6.5],['kolam',12.4,6.5],['padang',16.4,6.6],['kandang',12.4,6.5],['dusun',11.8,6.6]]};
const SUNGAI=[180,465]; // jarak sungai dari mula kawasan
const PEKAN={...beg(),petak:[['runcit',8.6,6.8],['kopitiam',9.6,6.8],['bengkel',11.6,6.8],['gunting',7,6.8],['pasar',14.6,6.8],['minyak',14.2,6.8],['dataran',10.6,6.5]]};
const kocok=a=>a.map(x=>[R(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function ambilPetak(K,jenis,sg,muat){ // setiap petak habis dipakai dulu sebelum diulang, dan tak sama dengan yang terakhir di kiri atau kanan
  for(let c=1;c<=2;c++){let b=K.beg[jenis]=K.beg[jenis]||[];if(!b.length||c===2){if(b.length<K[jenis].length)b=K.beg[jenis]=kocok(K[jenis]).concat(b)}
    for(let i=b.length-1;i>=0;i--){const d=b[i];if(d[1]<=muat&&d[0]!==K.sisi[-1].akhir&&d[0]!==K.sisi[1].akhir){b.splice(i,1);K.sisi[sg].akhir=d[0];return d}}}
  return null}
const dalamZon=w=>(((w-G.zmula)%ZON)+ZON)%ZON;
function keSungai(w){if(G.mode==='menu'||zonPada(w)%3)return null;const d=dalamZon(w);for(const s of SUNGAI)if(s+6.5>d)return s-d;return null}
const baki=w=>G.mode==='menu'?1/0:ZON-dalamZon(w);
const tanda={'-1':[],'1':[]};
function pilihKedai(sg){const l=tanda[sg],s=tanda[-sg][0],P=Dunia.PAPAN,ada=P.map((d,i)=>i).filter(i=>!(l[0]!==undefined&&P[i][6]===P[l[0]][6])&&i!==l[1]&&i!==s),d=pilih(ada.length?ada:[0]);l[1]=l[0];l[0]=d;return d}
function hias(){
  const hujung=G.W+DEPAN+20;
  [-1,1].forEach((sg,i)=>{while(G.side[i]<hujung){
    const w=G.side[i],r=R(),hadap=-sg*PI/2,k=zonPada(w)%3,pasang=(n,x,dw,ry,kd)=>hiasan.push(letak(n,sg*x,w+dw,ry,null,kd));let langkah=7;
    if(k===1){const s=PEKAN.sisi[sg];
      if(s.kedai===0){s.kedai=2+(R()*2|0);const d=ambilPetak(PEKAN,'petak',sg,baki(w));langkah=.5;if(d){pasang(d[0],d[2],d[1]/2,hadap);langkah=d[1]}}
      else{s.kedai=(s.kedai===undefined?(sg<0?1:2):s.kedai)-1;pasang('kedai'+(R()*6|0),7.5,3.5,hadap,pilihKedai(sg));if(R()<.28)pasang('gerai',6,1.5,hadap)}}
    else if(k===2){const mula=w-dalamZon(w),lrt=mula+ZON/2;
      if(w<lrt+3&&w+1>lrt-3)langkah=3.2; // ruang landasan LRT
      else{const s=KL.sisi[sg];s.giliran=(s.giliran===undefined?(sg<0?0:1):s.giliran)+1;const jenis=s.giliran%2?'rendah':'tinggi',d=ambilPetak(KL,jenis,sg,(w<lrt?lrt-3:mula+ZON)-w);
        if(d){langkah=d[1];pasang(d[0],d[2],langkah/2,hadap);if(jenis==='rendah')pasang('latar'+(R()*4|0),21+R()*6,langkah*(.25+R()*.5),hadap);
          if(r<.2&&jenis==='tinggi')pasang('hentian',6,langkah/2,hadap);else if(r<.75)pasang(r<.5?'rendang':'palma',6.1,langkah,R()*6)}
        else{langkah=4;pasang('rendang',8.5,2,R()*6)}}}
    else{const air=keSungai(w);
      if(air!==null&&air<6.6)langkah=air+6.6;
      else{const muat=Math.min(baki(w),air!==null?air-6.5:1/0),d=ambilPetak(KAMPUNG,'petak',sg,muat);
        if(d){pasang(d[0],d[2],d[1]/2,d[3]===undefined?hadap:d[3]);langkah=d[1]+2.2;
          if(muat>langkah){pasang(r<.65?'kelapa':'pisang',6.9+R(),d[1]+1.1,R()*6);if(r<.4)pasang('kelapa',13+R()*5,d[1]+1.1,R()*6)}
          if(r>.6)pasang('bukit',38+R()*8,d[1]/2,hadap)}
        else{langkah=Math.min(4,Math.max(muat,.5));if(langkah>2)pasang('kelapa',7.5,langkah/2,R()*6)}}}
    G.side[i]+=langkah}});
  while(G.tiang<hujung){const a=keSungai(G.tiang);if(zonPada(G.tiang)%6&&!(a!==null&&abs(a)<6.5)){G.sisi=-(G.sisi||1);hiasan.push(letak('lampu',G.sisi*5.4,G.tiang,G.sisi>0?PI:0))}G.tiang+=28}
  while(G.hujung<hujung){const m=Dunia.jalan(zonPada(G.hujung+3)%3);adegan.add(m);jalanan.push({m,w:G.hujung});G.hujung+=60}
  if(G.mode!=='menu'){const u=G.W+DEPAN+18,z=zonPada(u),mula=G.zmula+z*ZON;
    if(z%3===0)for(const s of SUNGAI){const w=mula+s;if(w<=u&&w>G.W&&w>G.sungaiAkhir){G.sungaiAkhir=w;hiasan.push(letak('sungai',0,w,0))}}
    if(z%3===2){const w=mula+ZON/2;if(G.lrt!==w&&w>G.W&&w<u){G.lrt=w;hiasan.push(letak('lrt',0,w,0))}}
    while(G.gerbang<hujung){hiasan.push(letak('gerbang'+Math.round((G.gerbang-G.zmula)/ZON)%3,0,G.gerbang));G.gerbang+=ZON}}
  const had=G.mode==='menu'||G.swing<1?125:14;
  for(let i=hiasan.length-1;i>=0;i--){const o=hiasan[i];if(o.w<G.W-had-(o.nama==='lrt'||o.nama==='kembar'?10:4)){Dunia.pulang(o.m);hiasan.splice(i,1);continue}
    o.m.position.z=G.W-o.w;
    const x=o.nama==='lrt'?clamp((G.W-o.w+48)*1.5,-52,52):o.nama==='sungai'?clamp((G.W-o.w+70)*.09,0,8):null;if(x!==null)for(const g of o.m.userData.gerak)g.o.position.x=x}
  for(let i=jalanan.length-1;i>=0;i--){const o=jalanan[i];if(o.w+60<G.W-had-20){Dunia.pulang(o.m);jalanan.splice(i,1)}else o.m.position.z=G.W-o.w}}
function kosongkan(){for(const o of[...objs,...hiasan,...jalanan])Dunia.pulang(o.m);objs=[];hiasan=[];jalanan=[];Object.assign(G,{W:0,start:0,hujung:-180,side:[-120,-116],zmula:0,gerbang:ZON,kuasa:null,tiang:-120,lrt:null,sungaiAkhir:-1})}

/* ---------- Aliran ---------- */
const show=(id,v)=>$(id).hidden=!v;
let papar=0,terbuka=null,balik=null;
const punya=id=>save.own.includes(id);
function ui(){const m=G.mode;
  show('menu',m==='menu'&&!terbuka);show('hud',m==='play'||m==='pause'||m==='dying');show('over',m==='over'&&!G.bukaPeti&&!terbuka);show('sp',m==='over'&&!!G.bukaPeti);show('paus',m==='pause'&&!terbuka);
  show('ikon',m==='menu'&&!terbuka);show('pause',m==='play');for(const k of['kedai','papan','cap','tetapan'])show(k,terbuka===k);kuasaUI();muzik()}
function kad(){const w=WATAK[papar],o=punya(w.id),cukup=save.bank>=w.p;$('cname').textContent=w.n;$('cinfo').textContent=o?T(w.d):T('%s / %s syiling',nom(save.bank),nom(w.p));$('bank').textContent=nom(save.bank);$('rekod').textContent=nom(save.best)+' m';
  $('play').textContent=o?T('Lari!'):cukup?T('Buka ')+nom(w.p):T('Tak cukup');$('play').classList.toggle('tak',!o&&!cukup)}
function buka(k){balik=balik||document.activeElement;terbuka=k;if(k==='papan')muatPapan();if(k==='kedai')kedai();if(k==='cap')capUI();if(k==='tetapan')tetapanUI();ui();const b=$(k).querySelector('.tutup');b&&b.focus()}
function tutup(){terbuka=null;ui();if(G.mode==='menu')kad();balik&&balik.isConnected&&balik.focus();balik=null}
function kedai(){$('duit').textContent=nom(save.bank);const L=$('klist');L.textContent='';
  for(const id in KUASA){const k=KUASA[id],n=save.stok[id],li=document.createElement('li'),b=document.createElement('button');li.innerHTML='<em></em><div><b></b><span></span></div>';li.children[0].textContent=k.ikon;li.querySelector('b').textContent=T(k.n)+(n?'  x'+n:'');li.querySelector('span').textContent=T(k.d);
    b.className='beli';b.textContent=k.p;b.setAttribute('aria-label',T('Beli %s, %s syiling',T(k.n),k.p));b.disabled=save.bank<k.p||n>=HAD_SIMPAN;b.onclick=()=>{if(save.bank<k.p)return;save.bank-=k.p;save.stok[id]++;store();sfx.coin();kedai();const q=$('klist').querySelectorAll('.beli')[Object.keys(KUASA).indexOf(id)];q&&q.focus()};li.append(b);L.append(li)}}
function capUI(){const L=$('clist');L.textContent='';for(const c of CAP){const n=Math.min(c.s,save[c.m]),li=document.createElement('li'),ada=save.cap.includes(c.k);li.innerHTML='<em></em><div><b></b><span></span><div class="ukur"><u></u></div></div>';li.className=ada?'ada':'';li.children[0].textContent=c.i;li.querySelector('b').textContent=T(c.n);li.querySelector('span').textContent=T(c.d);li.querySelector('u').style.width=100*n/c.s+'%';
    const s=document.createElement('i');s.textContent=ada?'✓':floor(100*n/c.s)+'%';li.append(s);L.append(li)}}
const TAHAP={rendah:['sederhana','Rendah'],sederhana:['tinggi','Sederhana'],tinggi:['rendah','Tinggi']};
function tetapanUI(){const s=save.set;for(const k of['muzik','kesan']){$('s-'+k).textContent=s[k]?'On':'Off';$('s-'+k).setAttribute('aria-pressed',s[k])}$('s-grafik').textContent=T(TAHAP[s.grafik][1]);$('s-bahasa').textContent=kod()==='en'?'English':'Melayu'}
function tukarTetapan(k){const s=save.set;if(k==='bahasa')s.bahasa=kod()==='en'?'ms':'en';else if(k==='grafik'){s.grafik=TAHAP[s.grafik][0];grafik()}else s[k]=!s[k];store();audioOn();if(master)master.gain.value=s.kesan?.5:0;bahasa();kad();tetapanUI();sfx.coin()}
function grafik(){const g=save.set.grafik,d=devicePixelRatio||1;turun=0;ren.setPixelRatio(g==='rendah'?Math.min(d,1):g==='tinggi'?Math.min(d,2):Math.min(d,1.6));const m=Dunia.mentari;m.castShadow=g!=='rendah';const s=g==='tinggi'?2048:1024;if(m.shadow.mapSize.x!==s){m.shadow.mapSize.set(s,s);if(m.shadow.map){m.shadow.map.dispose();m.shadow.map=null}}Dunia.kolamM.visible=g!=='rendah';resize()}
function kuasaUI(){const L=$('guna').children;Object.keys(KUASA).forEach((id,i)=>{const n=save.stok[id],b=L[i];b.hidden=G.mode!=='play'||!n;b.lastChild.textContent=n;b.disabled=!!G.kuasa||G.guna>=HAD_GUNA})}
function guna(id){if(G.mode!=='play'||G.kuasa||G.guna>=HAD_GUNA||!save.stok[id])return;save.stok[id]--;G.guna++;store();ambilKuasa(id)}
function keMenu(){if(G.mode==='over'&&save.peti>0&&!G.bukaPeti)return mulaPeti();kosongkan();G.bukaPeti=false;Object.assign(G,{mode:'menu',lane:0,x:0,y:0,vy:0,ground:true,slide:0,inv:0,danger:0,goose:2.5,swing:0,speed:9,bx:-.16,zon:0});papar=WATAK.findIndex(w=>w.id===save.sel);setHero(save.sel);Dunia.cerah(0,1);hias();kad();ui()}
function mulaLari(dariMenu){
  audioOn();if(!dariMenu)kosongkan();
  const lompat=UJI?+(new URLSearchParams(location.search).get('zon')||0):0,asal=floor(G.W/60)*60;
  Object.assign(G,{mode:'play',zmula:asal-lompat*ZON,gerbang:asal+ZON,zon:lompat,start:G.W,speed:13,coins:0,chain:0,lane:0,prev:0,x:0,y:0,vy:0,ground:true,slide:0,buf:0,inv:0,danger:4,kuasa:null,kuasaT:0,path:0,mile:0,peti:0,guna:0,goose:2.6,swing:dariMenu?0:1,bx:0,lastP:'',nextRow:G.W+38,nextPow:G.W+110,nextPeti:G.W+120+R()*120,sungaiAkhir:-1,lrt:null,bukaPeti:false});
  // hiasan menu yang jauh dibuang supaya sungai dan kawasan sebenar dapat tempat; kamera masih menghadap belakang masa ini
  for(let i=hiasan.length-1;i>=0;i--)if(hiasan[i].w>G.W+(lompat?-200:45)){Dunia.pulang(hiasan[i].m);hiasan.splice(i,1)}
  G.side=lompat?[G.W-20,G.W-16]:G.side.map(s=>Math.min(s,G.W+56));G.tiang=Math.min(G.tiang,asal);if(lompat){for(const o of jalanan)Dunia.pulang(o.m);jalanan=[];G.hujung=asal-60}
  sfx.honk(3);toast(T('Lari!'));Dunia.cerah(lompat%6,dariMenu&&!lompat?0:1);ui();
  G.tok=tok;if(!tok)call('board').then(()=>{if(!G.tok)G.tok=tok}).catch(()=>{})}
let toastT;function toast(s){$('toast').textContent=s;$('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),1300)}
const AYAT=['Angsa 1, kau 0.','Selipar pun tinggal sebelah.','Jiran kata dia memang manja sebenarnya.','Lain kali jangan kacau reban orang.'],AYAT_AI=['Angsa ni memang tak ikut protokol.','Mesyuarat ditangguhkan sekejap.','Angsa 1, AI 0. Cuba lagi.'];
function mati(){
  G.mode='dying';G.overT=0;G.shake=.5;G.kuasa=null;sfx.hit();sfx.honk(4);
  const d=floor(G.W-G.start),baru=d>save.best,ai=save.sel==='pmx';save.best=Math.max(save.best,d);save.bank+=G.coins;save.jumlah+=d;save.peti+=G.peti;if(!G.guna)save.tulen=Math.max(save.tulen,d);
  const cap=CAP.filter(c=>!save.cap.includes(c.k)&&save[c.m]>=c.s);for(const c of cap)save.cap.push(c.k);store();
  $('otitle').textContent=T(baru?'Rekod baru!':ai?'Angsa menang!':'Kena sondol!');$('oline').textContent=cap.length?'🏅 '+cap.map(c=>T(c.n)).join(', ')+'!':T(pilih(ai?AYAT_AI:AYAT));
  $('odist').textContent=nom(d);$('ocoin').textContent='+'+nom(G.coins);$('obank').textContent=nom(save.bank);$('obest').textContent=nom(save.best)+' m';
  $('again').textContent=save.peti?T('Buka tin (%s)',save.peti):T('Lari lagi');show('home',!save.peti);lbEnd(d);ui()}
function campak(o){o.moto=null;o.t='fly';o.v=[o.lane*2+(R()-.5)*10,8+R()*4,G.speed*1.5];percik(o.x,.8,8,'#fff6df')}
function tersadung(o){G.shake=.35;if(o)campak(o);if(G.danger>0&&G.W-G.start>40)return mati();sfx.hit();sfx.honk(2);G.danger=6;G.inv=1.1;toast(T('Angsa makin dekat!'))}
function ambilKuasa(k){const d=KUASA[k];G.kuasa=k;G.kuasaT=G.kuasaMaks=d.masa;$('pname').textContent=T(d.bar);sfx.pow();toast(T(d.sorak));kuasaUI();
  if(k==='wau'){G.slide=0;let l=G.lane;for(let i=0;i<46;i++){if(i%9===8)l=clamp(l+(R()<.5?-1:1),-1,1);const s=24+i*2.4;if(s<G.speed*6)syiling(l,G.W+s,5.35)}}}
function buat(a){if(G.mode!=='play'||(a==='D'&&G.kuasa==='wau'))return;
  if(a==='L'||a==='R'){const n=clamp(G.lane+(a==='L'?-1:1),-1,1);if(n!==G.lane){G.prev=G.lane;G.lane=n;AC&&hiss(AC.currentTime,.08,.12,1500)}}
  else if(a==='U')G.buf=.14;else{if(!G.ground)G.vy=-24;G.slide=.62;sfx.slide()}}

/* ---------- Percikan ---------- */
const BIT=70,bits=[];const _m=new THREE.Matrix4,_c=new THREE.Color;
function percik(x,y,n,c='#ffd83a'){if(calm)return;for(let i=0;i<n&&bits.length<BIT;i++)bits.push({p:[x,y,0],v:[(R()-.5)*6,R()*6,(R()-.5)*6],l:.5,c})}
function lukisBit(dt,v){for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.l-=dt;b.v[1]-=14*dt;b.p[0]+=b.v[0]*dt;b.p[1]+=b.v[1]*dt;b.p[2]+=(b.v[2]+v)*dt;if(b.l<=0)bits.splice(i,1)}
  bits.forEach((b,i)=>{const s=b.l*.26;_m.makeScale(s,s,s).setPosition(...b.p);bit.setMatrixAt(i,_m);bit.setColorAt(i,_c.set(b.c))});bit.count=bits.length;bit.instanceMatrix.needsUpdate=true;if(bit.instanceColor)bit.instanceColor.needsUpdate=true}

/* ---------- Satu langkah simulasi ---------- */
function langkah(dt){
  G.t+=dt;const play=G.mode==='play';let v=0;
  if(play){G.speed=laju(G.W-G.start)*(G.kuasa==='teh'?1.3:1);v=G.speed}else if(G.mode==='menu')v=9;
  G.W+=v*dt;G.v=v;
  if(play){baris();const run=G.W-G.start;
    if(floor(run/500)>G.mile){G.mile++;toast(nom(G.mile*500)+' m!')}
    const zi=zonPada(G.W);if(zi!==G.zon){G.zon=zi;toast(T(NAMA_ZON[zi%6]))}
    if(G.kuasa&&(G.kuasaT-=dt)<=0){G.inv=G.kuasa==='wau'?1.6:G.kuasa==='teh'?.8:G.kuasa==='kasut'&&!G.ground?1.2:G.inv;G.kuasa=null;kuasaUI()}
    G.inv=Math.max(0,G.inv-dt);G.danger=Math.max(0,G.danger-dt);G.slide=Math.max(0,G.slide-dt);G.buf-=dt;
    const k=dt*(13+G.speed*.22);G.x+=clamp(G.lane*LORONG-G.x,-k,k);
    if(G.kuasa==='wau'){G.y+=(4.5-G.y)*Math.min(1,dt*5);G.vy=0;G.ground=false}
    else if(G.ground&&G.buf>0){G.vy=G.kuasa==='kasut'?20:12.2;G.ground=false;G.buf=0;G.slide=0;sfx.jump();if(G.kuasa==='kasut')percik(G.x,.2,10)}
    if(!G.ground&&G.kuasa!=='wau'){G.vy-=37*dt;G.y+=G.vy*dt;if(G.y<=0){G.y=0;G.vy=0;G.ground=true;percik(G.x,.1,4,'#f4e3c2')}}}
  const top=G.y+(G.slide>0?.68:1.6);
  for(let i=objs.length-1;i>=0;i--){const o=objs[i],p=o.m.position;let z=G.W-o.w,buang=z>14;
    if(o.moto&&z>-70){if(play&&z>-50){o.w-=o.moto*dt;z=G.W-o.w}gerakHalangan(o)}else p.z=z;
    const kutip=play&&G.mode==='play'&&G.kuasa!=='wau'&&abs(z)<.9&&abs(o.x-G.x)<1&&G.y<2;
    if(o.t==='fly'){o.v[1]-=25*dt;o.x+=o.v[0]*dt;o.y+=o.v[1]*dt;o.w+=o.v[2]*dt;p.set(o.x,o.y,G.W-o.w);o.m.rotation.x+=dt*7;o.m.rotation.z+=dt*5;buang=o.y<-5}
    else if(o.t==='pow'){if(kutip){ambilKuasa(o.kuasa);percik(o.x,1,14);buang=true}p.y=1+sin(G.t*4)*.12;o.m.rotation.y=G.t*2.5}
    else if(o.t==='peti'){if(kutip){G.peti++;sfx.pow();toast(T('Dapat tin biskut!'));percik(o.x,1,14);buang=true}p.y=1+sin(G.t*4)*.1;o.m.rotation.set(.7,sin(G.t*2)*.5,0)}
    else if(o.t==='coin'){
      if(play&&G.kuasa==='magnet'&&z>-13&&z<3){const k=Math.min(1,dt*11);o.x+=(G.x-o.x)*k;o.y+=(G.y+.9-o.y)*k;o.w+=(G.W-o.w)*k;z=G.W-o.w;p.set(o.x,o.y,z)}
      if(play&&abs(z)<.75&&abs(o.x-G.x)<.85&&abs(o.y-G.y-.85)<1.05){G.coins++;G.chain=G.t-(G.lastC||0)<.5?G.chain+1:0;G.lastC=G.t;sfx.coin();percik(o.x,o.y,2);buang=true}
      o.m.rotation.y=G.t*4+o.w*.3}
    else if(play&&G.mode==='play'&&abs(z)<o.hl+.32&&abs(o.x-G.x)<o.hw+.22&&G.y<o.y1&&top>o.y0){
      if(G.kuasa==='teh'){campak(o);G.shake=.2;sfx.hit()} // kebal: langgar saja
      else if(G.inv<=0){if(o.t==='full'){if(z+o.hl>.9+v*dt&&abs(G.x-G.lane*LORONG)>.05){G.lane=G.prev;tersadung()}else mati()}else tersadung(o)}
      else if(o.t!=='full')campak(o);else G.inv=Math.max(G.inv,.1)}
    if(o.m.userData.sinar)o.m.userData.sinar.quaternion.copy(o.m.quaternion).invert();
    if(buang){Dunia.pulang(o.m);objs.splice(i,1)}}
  if(G.mode==='dying'){G.overT+=dt;if(G.overT>1.5){G.mode='over';ui()}}else if(G.mode==='over')G.overT+=dt}

/* ---------- Lukisan setiap bingkai ---------- */
function putar(o,x,y=0,z=0){o.rotation.set(x,y,z)}
const _a=new THREE.Vector3,_b=new THREE.Vector3;
function lukis(dt){
  hias();lukisBit(dt,G.v);Dunia.cerah(zonPada(G.W)%6,Math.min(1,dt*1.1));
  const h=hero.sendi,t=G.t*(9+G.v*.28),s=sin(t),kalah=G.mode==='dying'||G.mode==='over';let bx=-.16,by=0,y=G.y;
  putar(h.tanganL,0);putar(h.tanganR,0);
  if(kalah){bx=-Math.min(1.45,G.overT*6);by=.18;y=Math.max(0,G.y*(1-G.overT*3));putar(h.tanganL,2.7);putar(h.tanganR,2.7);putar(h.kakiL,.2+sin(G.t*12)*.3);putar(h.kakiR,.2-sin(G.t*12)*.3)}
  else if(G.kuasa==='wau'){bx=-.5;putar(h.tanganL,2.9,0,-.25);putar(h.tanganR,2.9,0,.25);putar(h.kakiL,-.5+s*.15);putar(h.kakiR,-.5-s*.15)}
  else if(G.slide>0&&G.ground){bx=1.2;by=.12;putar(h.kakiL,.35);putar(h.kakiR,.1);putar(h.tanganL,-.8);putar(h.tanganR,1.9)}
  else if(!G.ground){putar(h.kakiL,1.1);putar(h.kakiR,-.7);putar(h.tanganL,2.4);putar(h.tanganR,2.4)}
  else{putar(h.tanganL,s*1.15+.2,0,-.25);putar(h.tanganR,-s*1.15+.2,0,.25);putar(h.kakiL,-s*1.05);putar(h.kakiR,s*1.05);by=abs(cos(t))*.1}
  if(G.mode==='menu'&&hero.nama==='pmx')putar(h.tanganR,2.75,0,.35+sin(G.t*9)*.28);
  G.bx+=(bx-G.bx)*Math.min(1,dt*18);h.badan.position.y=by;putar(h.badan,G.bx);putar(h.kepala,0,0,s*.06);
  hero.position.set(G.x,y,0);hero.rotation.y=clamp((G.x-G.lane*LORONG)*.3,-.5,.5);hero.visible=!(G.inv>0&&G.mode==='play'&&sin(G.t*40)>.3);
  for(const k of kasut)k.visible=G.kuasa==='kasut';
  wauT.visible=G.kuasa==='wau';for(const q of tali)q.visible=wauT.visible;
  if(wauT.visible){wauT.position.set(G.x,y+3.6,-2.2);putar(wauT,-1.05,0,sin(G.t*3)*.12);wauT.updateMatrix();
    tali.forEach((q,i)=>{const sg=i?1:-1;_a.set(G.x+sg*.35,y+1.55,-.7);_b.set(sg*.5,0,0).applyMatrix4(wauT.matrix);q.position.copy(_a).lerp(_b,.5);q.scale.set(1,1,_a.distanceTo(_b));q.lookAt(_b)})}
  aura.visible=G.kuasa==='teh'||G.kuasa==='magnet';if(aura.visible){aura.position.set(G.x,y+.95,0);aura.material.color.set(G.kuasa==='teh'?'#ffd24a':'#ff6a6a');aura.scale.setScalar(1+sin(G.t*10)*.04)}
  const gt=kalah?1.15:G.mode==='menu'?2.5:G.kuasa==='wau'||G.kuasa==='teh'?8:G.danger>0?2.15:8;G.goose+=(gt-G.goose)*Math.min(1,dt*(kalah?5:1.8));
  const sisi=G.mode==='menu'?.75:kalah?0:G.x>1?-1.25:1.25;G.gx+=(G.x+sisi-G.gx)*Math.min(1,dt*6);const gs=sin(G.t*17),q=angsa.sendi;
  angsa.visible=G.goose<7||G.mode==='menu';angsa.position.set(G.gx,abs(gs)*.14,G.goose);angsa.rotation.z=gs*.09;putar(q.sayapL,0,0,-.5+gs*.75);putar(q.sayapR,0,0,.5-gs*.75);putar(q.kakiL,gs);putar(q.kakiR,-gs);putar(q.leher,kalah?-.75+sin(G.t*16)*.45:-.35+sin(G.t*8)*.12);
  /* kamera */
  const port=cam.aspect<.9;G.swing=G.mode==='menu'?0:Math.min(1,G.swing+dt*(calm?9:1.15));
  const e=G.swing*G.swing*(3-2*G.swing),a=(1-e)*(PI-.42),rad=(port?5.4:4.9)*(1-e)+(port?7.2:6.3)*e,lx=G.x*.62*e;
  G.camY+=(G.y*(G.kuasa==='wau'?.75:G.kuasa==='kasut'?.65:.18)-G.camY)*Math.min(1,dt*5);G.shake=Math.max(0,G.shake-dt);const g=calm?0:G.shake*.35;
  cam.position.set(lx+sin(a)*rad+(R()-.5)*g,1.75*(1-e)+(port?4.5:3.9)*e+G.camY+(R()-.5)*g,cos(a)*rad);
  cam.lookAt(lx+(port?0:-.9*(1-e)),(port?1.2:1.55)*(1-e)+1.35*e+G.camY,(1-e)-e*5.5);
  const deras=G.mode==='play'&&!calm?clamp((G.v-14)/22,0,1)*11:0;G.fov+=(deras-G.fov)*Math.min(1,dt*3);const f=(port?66:56)+G.fov;if(abs(f-cam.fov)>.02){cam.fov=f;cam.updateProjectionMatrix()}
  Dunia.lentur.value=e;Dunia.mentari.position.z=-16+28*e;Dunia.mentari.target.position.z=12-24*e;Dunia.langit.position.copy(cam.position);
  const L=Dunia.latar;L.position.set(cam.position.x*.9,e<.5?-2:-13,e<.5?190:-190);L.rotation.y=e<.5?PI:0;
  if(G.mode==='play'){const d=floor(G.W-G.start);if(d!==G.d){G.d=d;$('dist').textContent=nom(d)}if($('coins').textContent!=G.coins)$('coins').textContent=G.coins;show('hpeti',G.peti>0);$('npeti').textContent=G.peti}
  show('pow',!!G.kuasa);if(G.kuasa)$('pbar').style.transform='scaleX('+clamp(G.kuasaT/G.kuasaMaks,0,1)+')'}

/* ---------- Buka tin selepas kalah ---------- */
function spModel(n){if(spM)Dunia.pulang(spM);spM=Dunia.ambil(n==='peti'?'petiBesar':n);Dunia.malam(spM,true);if(spM.userData.sinar)spM.userData.sinar.visible=false;spA.add(spM);spNama=n;spT=0;const b=new THREE.Box3().setFromObject(spM);G.spB=b.getSize(_a).length()}
function spUI(){const n=save.peti;$('sp1').textContent=T(n===0?'Menu':spNama==='peti'?'Buka':'Buka lagi (%s)',n);$('sp2').textContent=T('Buka semua (%s)',n);show('sp2',n>1);$('sp1').disabled=$('sp2').disabled=!!G.goncang}
function mulaPeti(){G.bukaPeti=true;spModel('peti');$('spmsg').textContent=T('Biskut ke jarum jahit?');spUI();ui();$('sp1').focus()}
function tekanPeti(semua){if(G.goncang)return;if(!save.peti)return keMenu();if(spNama!=='peti')spModel('peti');$('spmsg').textContent='';G.goncang=true;spUI();sfx.slide();
  setTimeout(()=>{G.goncang=false;const j={};for(let i=semua?save.peti:1;i>0;i--){let n=R()*100,x=PETI[0];for(const q of PETI){x=q;if((n-=q[2])<0)break}if(x[0]!=='bank'&&save.stok[x[0]]>=HAD_SIMPAN)x=PETI[1];save.peti--;j[x[0]]=(j[x[0]]||0)+x[1];if(x[0]==='bank')save.bank+=x[1];else save.stok[x[0]]++}
    store();let tunjuk='syiling';const L=[];if(j.bank)L.push('+'+nom(j.bank)+T(' syiling'));for(const k of['magnet','teh','kasut','wau'])if(j[k]){tunjuk=k;L.push('+'+j[k]+' '+T(KUASA[k].n))}
    spModel(tunjuk);$('spmsg').textContent=L.join(', ');sfx.pow();spUI();$('sp1').focus()},750)}
function lukisPeti(dt){spT+=dt;const t=spT,g=G.goncang?sin(t*55)*.13:0,b=G.spB;spM.position.y=sin(t*2.5)*b*.02;if(spNama==='peti')spM.rotation.set(.5,sin(t*1.2)*.3,g);else spM.rotation.set(0,t*2,g);
  const k=Math.min(1,t/.35),z=b*(spNama==='peti'?1.55:2)/Math.max(.05,1+2.7*(k-1)**3+1.7*(k-1)**2)*(cam.aspect<.9?1.35:1);spC.aspect=cam.aspect;spC.updateProjectionMatrix();spC.position.set(0,z*.38,z);spC.lookAt(0,-b*.12,0);ren.render(spA,spC)}

/* ---------- Kawalan ---------- */
function resize(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function jeda(v){if(v&&G.mode==='play'){G.mode='pause';ui();$('resume').focus()}else if(!v&&G.mode==='pause'){G.mode='play';ui()}}
function pilihWatak(d){papar=(papar+d+WATAK.length)%WATAK.length;const id=WATAK[papar].id;setHero(id);if(punya(id)){save.sel=id;store()}kad()}
function mula(){const w=WATAK[papar];if(!punya(w.id)){if(save.bank<w.p)return buka('kedai');save.bank-=w.p;save.own.push(w.id);save.sel=w.id;store();audioOn();sfx.pow();toast(w.n+T(' dibuka!'));kad();return}save.sel=w.id;store();mulaLari(true)}
function lagi(){if(G.mode!=='over'||G.overT<1.7||G.bukaPeti)return;save.peti?mulaPeti():mulaLari(false)}
function kawalan(){
  $('play').onclick=mula;$('prev').onclick=()=>pilihWatak(-1);$('next').onclick=()=>pilihWatak(1);$('again').onclick=lagi;$('home').onclick=$('quit').onclick=keMenu;$('resume').onclick=()=>jeda(false);$('pause').onclick=()=>jeda(true);$('sp1').onclick=()=>tekanPeti(false);$('sp2').onclick=()=>tekanPeti(true);
  for(const b of document.querySelectorAll('[data-buka]'))b.onclick=()=>{audioOn();buka(b.dataset.buka)};for(const b of document.querySelectorAll('.tutup'))b.onclick=tutup;
  for(const k of['muzik','kesan','grafik','bahasa'])$('s-'+k).onclick=()=>tukarTetapan(k);
  for(const id in KUASA){const b=document.createElement('button');b.innerHTML='<em></em><span></span>';b.firstChild.textContent=KUASA[id].ikon;b.dataset.a=KUASA[id].n;b.onclick=()=>{guna(id);b.blur()};$('guna').append(b)}
  lbControls();
  const K={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',Space:'U',ArrowDown:'D',KeyS:'D'};
  addEventListener('keydown',e=>{if(!sentuh){sentuh=true;audioOn()}
    if(terbuka){if(e.code==='Escape')tutup();return}
    if(e.repeat||e.target.tagName==='INPUT')return;const f=document.activeElement,btn=f&&f.tagName==='BUTTON'&&f.offsetParent,ok=(e.code==='Enter'||e.code==='Space')&&!btn;
    if(e.code==='Escape'||e.code==='KeyP')return jeda(G.mode==='play');
    if(G.mode==='menu'){if(e.code==='ArrowLeft')pilihWatak(-1);else if(e.code==='ArrowRight')pilihWatak(1);else if(ok){e.preventDefault();mula()}return}
    if(G.mode==='over'){if(ok&&!G.bukaPeti){e.preventDefault();lagi()}return}
    if(G.mode==='play'){if(K[e.code]){e.preventDefault();buat(K[e.code])}else if(/^Digit[1-4]$/.test(e.code))guna(Object.keys(KUASA)[+e.code[5]-1])}});
  let s=null;addEventListener('pointerdown',e=>{sentuh=true;audioOn();if(!e.target.closest('button'))s=[e.clientX,e.clientY]});
  addEventListener('pointermove',e=>{if(!s)return;const dx=e.clientX-s[0],dy=e.clientY-s[1];if(Math.max(abs(dx),abs(dy))<26)return;buat(abs(dx)>abs(dy)?(dx<0?'L':'R'):(dy<0?'U':'D'));s=null});
  for(const x of['pointerup','pointercancel'])addEventListener(x,()=>s=null);
  // Safari iPhone hanya benarkan bunyi selepas jari diangkat
  addEventListener('touchend',()=>audioOn(),{passive:true});
  addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{if(document.hidden){jeda(true);AC&&AC.suspend();muzik()}else if(sentuh)audioOn()})}

let akhir=0,lambat=.016,turun=0;
function bingkai(now){requestAnimationFrame(bingkai);const raw=(now-akhir)/1000;akhir=now;const dt=clamp(raw,0,.05);
  if(G.bukaPeti)return lukisPeti(dt);
  if(G.mode!=='pause'){const n=dt>.025?2:1;for(let i=0;i<n;i++)langkah(dt/n);lukis(dt)}
  if(raw<.2&&G.mode!=='pause'){lambat=lambat*.98+raw*.02;if(G.t>5&&lambat>.026&&turun<3&&!document.hidden){turun++;lambat=.016;if(turun===1)ren.setPixelRatio(Math.min(devicePixelRatio||1,1));else if(turun===2)Dunia.mentari.castShadow=false;else ren.setPixelRatio(.75);resize()}} // telefon perlahan: ringankan sendiri
  ren.render(adegan,cam)}
async function boot(){
  bahasa();
  if(!window.THREE){$('load').textContent=T('Enjin 3D tak dapat dimuatkan. Semak internet, kemudian muat semula.');return}
  let d;try{[d]=await Promise.all([fetch('model.json').then(r=>{if(!r.ok)throw 0;return r.json()}),Promise.race([document.fonts.load('40px "Bowlby One"').catch(()=>{}),new Promise(r=>setTimeout(r,2500))])])}catch(e){$('load').textContent=T('Model tak dapat dimuatkan. Semak internet, kemudian muat semula.');return}
  try{
    ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
    adegan=new THREE.Scene;cam=new THREE.PerspectiveCamera(56,1,.1,600);Dunia.mula(adegan,d);
    angsa=Dunia.rangka('angsa');adegan.add(angsa);wauT=Dunia.ambil('wau');wauT.scale.setScalar(1.1);adegan.add(wauT);
    for(const i of[0,1]){const k=Dunia.ambil('kasutPakai');k.position.y=-.6;k.scale.setScalar(1.15);kasut.push(k);const q=new THREE.Mesh(new THREE.BoxGeometry(.024,.024,1),new THREE.MeshBasicMaterial({color:'#fff6df'}));q.frustumCulled=false;tali.push(q);adegan.add(q)}
    aura=new THREE.Mesh(new THREE.SphereGeometry(1.25,20,14),new THREE.MeshBasicMaterial({transparent:true,opacity:.28,depthWrite:false}));adegan.add(aura);
    bit=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#fff'}),BIT);bit.frustumCulled=false;bit.setColorAt(0,_c);adegan.add(bit);
    spA=new THREE.Scene;spA.background=new THREE.Color('#f6a93b');spA.add(new THREE.HemisphereLight('#fffbe8','#d99a5a',.95));const l=new THREE.DirectionalLight('#fff',.45);l.position.set(-3,5,6);spA.add(l);spC=new THREE.PerspectiveCamera(45,1,.05,100);
  }catch(e){console.error(e);$('load').textContent=T('Pelayar ini tak dapat jalankan grafik 3D (WebGL). Cuba pelayar lain.');return}
  kawalan();bahasa();grafik();show('load',false);keMenu();if(UJI)window.uji={G,save,langkah,lukis,buat,mulaLari,mati,get ren(){return ren},get objs(){return objs},get hiasan(){return hiasan},lukisan:()=>ren.render(adegan,cam),ambilKuasa,ui};
  requestAnimationFrame(t=>{akhir=t;bingkai(t)})}
boot();
}
