/* Model 3D, bahan dan cahaya. model.json dieksport terus daripada versi Roblox:
   m[nama] = senarai bahagian [bentuk, lebar, tinggi, dalam, warna, tanda, x, y, z, (qx, qy, qz, qw), (tambahan)]
   bentuk: 0 kotak, 1 bola, 2 silinder (paksi X), 3 baji, 4 baji penjuru. tanda: 1 lampu, 4 lut sinar, 8 awning, 16 jalur awning, 32 papan kedai. */
'use strict';
const Dunia=(()=>{
const T3=THREE, KACA='#b4d6e6', BAWAH=.0006, KIRI=.0016, RATA=5;
let D, mat, syilingM, awanM, lampuM, kacaM, lutM, papanM, silauT, kolamM, atlas;
const lentur={value:1};
// Jalan melengkung ke kiri dan ke bawah. Kiraan game kekal pada jalan lurus; cuma lukisan yang dianjakkan.
function bent(m){
  m.onBeforeCompile=s=>{s.uniforms.uL=lentur;
    s.vertexShader='uniform float uL;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 mvPosition=modelMatrix*vec4(transformed,1.);
float eL=max(0.,-mvPosition.z-${RATA}.)*uL;mvPosition.x-=${KIRI}*eL*eL;mvPosition.y-=${BAWAH}*eL*eL;
mvPosition=viewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)};
  return m}

/* ---------- Bentuk asas ---------- */
const asas={};
function rata(tri){ // pastikan setiap muka menghadap ke luar
  const V=q=>new T3.Vector3(...q),t=new T3.Vector3();tri.forEach(q=>q.forEach(v=>t.add(V(v))));t.divideScalar(tri.length*3);
  tri=tri.map(([a,b,c])=>{const n=V(b).sub(V(a)).cross(V(c).sub(V(a)));return n.dot(V(a).sub(t))<0?[a,c,b]:[a,b,c]});
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(tri.flat(2),3));g.computeVertexNormals();return g}
function bentuk(p){
  const [b,x,y,z]=p,besar=Math.max(x,y,z);
  if(b===0)return asas.kotak=asas.kotak||new T3.BoxGeometry(1,1,1);
  if(b===1){const n=besar<.22?0:besar<.9?1:besar<4?2:3,s=[[6,4],[9,7],[13,9],[22,14]][n];return asas['bola'+n]=asas['bola'+n]||new T3.SphereGeometry(.5,s[0],s[1])}
  if(b===2){const d=Math.max(y,z),n=d<.16?7:d<.6?12:d<3?18:26;return asas['sil'+n]=asas['sil'+n]||new T3.CylinderGeometry(.5,.5,1,n).rotateZ(-Math.PI/2)}
  const v=(i,j,k)=>[i/2,j/2,k/2];
  if(b===3)return asas.baji=asas.baji||(()=>{const a=v(-1,-1,-1),c=v(1,-1,-1),d=v(1,-1,1),e=v(-1,-1,1),f=v(-1,1,1),g=v(1,1,1);
    return rata([[a,c,d],[a,d,e],[e,d,g],[e,g,f],[c,a,f],[c,f,g],[a,e,f],[c,g,d]])})();
  return asas.penjuru=asas.penjuru||(()=>{const a=v(-1,-1,-1),c=v(1,-1,-1),d=v(1,-1,1),e=v(-1,-1,1),t=v(1,1,-1);
    return rata([[a,c,d],[a,d,e],[c,a,t],[d,c,t],[e,d,t],[a,e,t]])})()}
class Cantum{ // kumpul banyak bahagian jadi satu geometri, supaya setiap model cuma satu lukisan
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.k=0}
  tambah(g,M,warna){
    const P=g.attributes.position,N=g.attributes.normal,NM=new T3.Matrix3().getNormalMatrix(M),v=new T3.Vector3(),w=new T3.Color(warna);
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(NM).normalize();this.n.push(v.x,v.y,v.z);this.c.push(w.r,w.g,w.b)}
    if(g.index)for(const q of g.index.array)this.i.push(q+this.k);else for(let q=0;q<P.count;q++)this.i.push(q+this.k);
    this.k+=P.count}
  siap(){if(!this.k)return null;const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T3.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T3.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return g}}
const extra=p=>typeof p[p.length-1]==='object'?p[p.length-1]:null;
function matriks(p,geser){const q=p.length>=13?new T3.Quaternion(+p[9],+p[10],+p[11],+p[12]):new T3.Quaternion();
  return new T3.Matrix4().compose(new T3.Vector3(p[6],p[7],p[8]).add(geser||new T3.Vector3()),q,new T3.Vector3(p[1],p[2],p[3]))}

/* ---------- Papan tanda: semua teks dalam satu gambar besar ---------- */
const PAPAN=[ // nama, latar, teks, gambar, awning, jalur, kumpulan warna
  ['MR.D.I.N','#ffc41a','#fe0000','mr-din-v2','#ffc41a','#ffffff','kuning'],['Meowbank','#ffc60b','#0b0b0b','meowbank','#ffc60b','#ffffff','kuning'],
  ['EKOR-SUP','#cb2229','#ffffff','ekor-sup','#cb2229','#ffffff','merah'],['POPULASI','#c61230','#ffffff','populasi','#c61230','#ffffff','merah'],
  ['ZUL CROFFLE','#f6f6f6','#10217f','zul-croffle','#10217f','#ffffff','biru'],['MYDAD','#0557a8','#fff200','mydad','#0557a8','#ffffff','biru'],
  ['cukadigigit','#001871','#ffffff','cukadigigit','#ffdc00','#1565d8','biru'],['asia','#e6007e','#ffffff','asia','#e6007e','#ffffff','pink']];
const petak={};let ax=0,ay=0,ah=0;const SAIZ=2048;
function petakTeks(kunci,teks,w,h,bg,fg){
  if(petak[kunci])return petak[kunci];
  const baris=teks.split('\n'),H=Math.min(256,Math.round(baris.length>1?150:92)),W=Math.min(620,Math.round(H*w/h));
  if(ax+W+4>SAIZ){ax=0;ay+=ah+4;ah=0}
  const x=atlas.x,X=ax,Y=ay;ax+=W+4;ah=Math.max(ah,H);
  x.fillStyle=bg;x.fillRect(X-2,Y-2,W+4,H+4);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';
  let f=H/baris.length*.8;const besar=s=>{x.font=`${s}px "Bowlby One",Impact,sans-serif`;return Math.max(...baris.map(b=>x.measureText(b).width))};
  f*=Math.min(1,W*.9/besar(f));besar(f);baris.forEach((b,i)=>x.fillText(b,X+W/2,Y+H*(.5+(i-(baris.length-1)/2)*.42)+f*.04));
  return petak[kunci]=[X/SAIZ,1-(Y+H)/SAIZ,(X+W)/SAIZ,1-Y/SAIZ,X,Y,W,H]}
function siapAtlas(){
  const c=document.createElement('canvas');c.width=c.height=SAIZ;atlas={x:c.getContext('2d')};
  atlas.t=new T3.CanvasTexture(c);atlas.t.anisotropy=4;
  PAPAN.forEach((d,i)=>{const r=petakTeks('kedai'+i,d[0],5.4,1.05,d[1],d[2]),g=new Image();g.onload=()=>{atlas.x.drawImage(g,r[4],r[5],r[6],r[7]);atlas.t.needsUpdate=true};g.src='papan/'+d[3]+'.png'})}
function muka(senarai){ // satu geometri untuk semua papan pada satu model
  const p=[],u=[],ix=[];senarai.forEach(([M,r],k)=>{const v=new T3.Vector3();
    for(const [a,b] of[[0,0],[1,0],[1,1],[0,1]]){v.set(a-.5,b-.5,.5).applyMatrix4(M);const n=new T3.Vector3(0,0,1).transformDirection(M);v.addScaledVector(n,.012);p.push(v.x,v.y,v.z);u.push(a?r[2]:r[0],b?r[3]:r[1])}
    ix.push(k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3)});
  const g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(p,3));g.setAttribute('uv',new T3.Float32BufferAttribute(u,2));g.setIndex(ix);return g}

/* ---------- Bina model ---------- */
function geometri(parts,kedai,geser){
  const utama=new Cantum,lampu=new Cantum,lut=new Cantum,tanda=[],gerak={};
  for(const p of parts){
    const e=extra(p)||{},f=p[5];let c=D.w[p[4]];
    if(kedai!==undefined){const d=PAPAN[kedai];if(f&8)c=d[4];else if(f&16)c=d[5];else if(f&32)c=d[1]}
    if(e.s){const k=e.s+'|'+e.k,q=gerak[k]=gerak[k]||{jenis:e.s,paksi:e.k,c:new Cantum};q.c.tambah(bentuk(p),matriks(p,new T3.Vector3(-e.k[0],-e.k[1],-e.k[2])),c);continue}
    const M=matriks(p,geser);(f&4?lut:f&1?lampu:utama).tambah(bentuk(p),M,c);
    if(e.t!==undefined)tanda.push([M,kedai!==undefined&&f&32?petak['kedai'+kedai]:petakTeks(e.t+c,e.t,p[1],p[2],c,D.w[e.c])])}
  if(tanda.length)atlas.t.needsUpdate=true;
  return{utama:utama.siap(),lampu:lampu.siap(),lut:lut.siap(),tanda:tanda.length?muka(tanda):null,gerak:Object.values(gerak).map(q=>({jenis:q.jenis,paksi:q.paksi,g:q.c.siap()}))}}
const TIADA_BAYANG=/^(bukit|latar|jalan|syiling)/;
function jejaring(g,m,bayang){const o=new T3.Mesh(g,m);o.frustumCulled=false;o.castShadow=bayang;o.receiveShadow=true;return o}
function pasang(G,bayang=true,bahan=mat){
  const o=new T3.Group;o.userData={gerak:[]};
  if(G.utama)o.add(jejaring(G.utama,bahan,bayang));
  if(G.lampu)o.add(o.userData.lampu=jejaring(G.lampu,lampuM,false));
  if(G.tanda){const t=jejaring(G.tanda,papanM,false);t.receiveShadow=false;o.add(t)}
  if(G.lut){const t=jejaring(G.lut,lutM,false);t.renderOrder=2;o.add(t)}
  for(const q of G.gerak){const t=jejaring(q.g,mat,bayang);t.position.set(...q.paksi);o.add(t);o.userData.gerak.push({jenis:q.jenis,o:t,x0:q.paksi[0]})}
  return o}
const simpan={},kolam={};
function ambil(nama,kedai){ // model diguna semula; pulang() menyimpannya
  const kunci=kedai===undefined?nama:nama+':'+kedai,k=kolam[kunci]=kolam[kunci]||[];
  let o=k.pop();
  if(!o){const G=simpan[kunci]=simpan[kunci]||geometri(D.m[nama],kedai);o=pasang(G,!TIADA_BAYANG.test(nama),nama==='syiling'?syilingM:mat);o.userData.kunci=kunci;
    if(nama==='lampu'){const p=new T3.Mesh(asas.cakera=asas.cakera||new T3.PlaneGeometry(9,9).rotateX(-Math.PI/2),kolamM);p.position.set(1.6,.05,0);p.frustumCulled=false;p.renderOrder=1;o.add(p);o.userData.cahaya=p}}
  o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1);return o}
function pulang(o){o.parent&&o.parent.remove(o);kolam[o.userData.kunci].push(o)}
function malam(o,v){const u=o.userData;if(u.lampu)u.lampu.material=v?lampuM:kacaM;if(u.cahaya)u.cahaya.visible=v} // tingkap menyala waktu malam, cermin biasa waktu pagi
function jalan(k){const nama='jalan'+k,kunci=nama+'x';let o=(kolam[kunci]=kolam[kunci]||[]).pop();
  if(!o){if(!simpan[kunci]){const c=new Cantum;for(let i=0;i<10;i++)for(const p of D.m[nama])c.tambah(bentuk(p),matriks(p,new T3.Vector3(0,0,-6*i)),D.w[p[4]]);simpan[kunci]={utama:c.siap(),gerak:[]}}
    o=pasang(simpan[kunci],false);o.userData.kunci=kunci}
  return o}
function rangka(id){ // watak bersendi: akar > badan > kepala, tangan, kaki
  const r=D.r[id],o=new T3.Group,badan=new T3.Group,s={badan};o.add(badan);
  for(const k in r){const m=pasang(geometri(r[k].p));if(k!=='badan'){m.position.set(...r[k].b);s[k]=m}badan.add(m)}
  o.sendi=s;return o}
const WARNA={teh:'#ffa53d',magnet:'#ff4d6a',wau:'#4dffb0',kasut:'#ffe83d',peti:'#ffd24a'};
function sinar(o,nama){ // cahaya lembut di belakang item; satah kecil yang sentiasa menghadap kamera
  if(o.userData.sinar)return;const m=bent(new T3.MeshBasicMaterial({map:silauT,color:WARNA[nama],transparent:true,depthWrite:false,blending:T3.AdditiveBlending,opacity:.5,fog:false})),s=new T3.Mesh(asas.satah=asas.satah||new T3.PlaneGeometry(2.1,2.1).translate(0,0,-.5),m);
  s.frustumCulled=false;s.renderOrder=1;o.add(s);o.userData.sinar=s}

/* ---------- Suasana: Kampung, Pekan, KL waktu pagi, kemudian waktu malam ---------- */
const SUASANA=[
 {atas:'#3a9fe0',kaki:'#ffe9c4',hs:'#fff4e0',hb:'#a9b07a',hi:.72,sc:'#ffe6b4',si:.62,bukit:'#8fc7a0',kota:'#79bdb0',tanda:'#ffffff',bintang:0},
 {atas:'#4aa3e8',kaki:'#fff0d6',hs:'#fff5e6',hb:'#b3ada6',hi:.74,sc:'#fff3dc',si:.62,bukit:'#8cc4a8',kota:'#7fb4c4',tanda:'#ffffff',bintang:0},
 {atas:'#3f97ea',kaki:'#e3f0fc',hs:'#f4f8ff',hb:'#a3adb4',hi:.72,sc:'#fff4dc',si:.62,bukit:'#86bcae',kota:'#86aed0',tanda:'#ffffff',bintang:0},
 {atas:'#141b4c',kaki:'#4a5a9e',hs:'#a9b8ee',hb:'#56607e',hi:.86,sc:'#c4d4ff',si:.32,bukit:'#2c4a5e',kota:'#3c5c88',tanda:'#d8dcf0',bintang:1},
 {atas:'#22174a',kaki:'#66509a',hs:'#c2b0ea',hb:'#6b5a80',hi:.86,sc:'#e0ccff',si:.32,bukit:'#3e3470',kota:'#5a4690',tanda:'#e0d8f0',bintang:1},
 {atas:'#1f2464',kaki:'#6f62b8',hs:'#c0bff2',hb:'#6c6890',hi:.9,sc:'#cdd6ff',si:.34,bukit:'#3d3888',kota:'#5452a8',tanda:'#e0e0f4',bintang:1}];
const kini={};let langit,latar,hemi,mentari,kabus,bukitM,kotaM;
function cerah(k,f){const z=SUASANA[k];
  for(const p in z){if(typeof z[p]==='number')kini[p]=kini[p]===undefined?z[p]:kini[p]+(z[p]-kini[p])*f;else{const c=new T3.Color(z[p]);kini[p]?kini[p].lerp(c,f):kini[p]=c}}
  const u=langit.material.uniforms;u.a.value.copy(kini.atas);u.b.value.copy(kini.kaki);u.st.value=kini.bintang;kabus.color.copy(kini.kaki);
  hemi.color.copy(kini.hs);hemi.groundColor.copy(kini.hb);hemi.intensity=kini.hi;mentari.color.copy(kini.sc);mentari.intensity=kini.si;
  bukitM.color.copy(kini.bukit).lerp(kini.kaki,.25);kotaM.color.copy(kini.kota).lerp(kini.kaki,.3);papanM.color.copy(kini.tanda);awanM.color.set('#ffffff').lerp(kini.atas,.1+kini.bintang*.5)}
function mula(adegan,data){
  D=data;kabus=adegan.fog=new T3.Fog(0xffffff,58,146);
  hemi=new T3.HemisphereLight();mentari=new T3.DirectionalLight();mentari.position.set(-14,24,12);mentari.target.position.set(0,0,-12);
  mentari.castShadow=true;mentari.shadow.mapSize.set(1024,1024);Object.assign(mentari.shadow.camera,{left:-19,right:19,top:32,bottom:-24,near:1,far:80});mentari.shadow.bias=-.0012;mentari.shadow.normalBias=.03;
  adegan.add(hemi,mentari,mentari.target);
  siapAtlas();
  mat=bent(new T3.MeshLambertMaterial({vertexColors:true}));lampuM=bent(new T3.MeshBasicMaterial({vertexColors:true}));syilingM=bent(new T3.MeshBasicMaterial({vertexColors:true}));kacaM=bent(new T3.MeshLambertMaterial({color:KACA}));
  lutM=bent(new T3.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.45,depthWrite:false}));papanM=bent(new T3.MeshBasicMaterial({map:atlas.t}));
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff70');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);silauT=new T3.CanvasTexture(c);
  kolamM=bent(new T3.MeshBasicMaterial({map:silauT,color:'#ffcf7a',transparent:true,opacity:.42,depthWrite:false,blending:T3.AdditiveBlending,fog:false}));
  langit=new T3.Mesh(new T3.SphereGeometry(400,24,16),new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,uniforms:{a:{value:new T3.Color},b:{value:new T3.Color},st:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;uniform vec3 a,b;uniform float st;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}void main(){vec3 n=normalize(d);vec3 c=mix(b,a,smoothstep(.0,.5,n.y));float s=dot(vec3(n.xy,abs(n.z)),normalize(vec3(.42,.34,1.)));c=mix(c,vec3(1.,.97,.88),smoothstep(.9982,.9986,s)*.95);c+=vec3(1.,.85,.6)*pow(max(s,0.),60.)*.22*(1.-st*.6);vec2 q=vec2(atan(n.x,n.z)*60.,n.y*70.);float r=h(floor(q));c+=st*step(.975,r)*smoothstep(.16,.0,length(fract(q)-.5))*step(.08,n.y);gl_FragColor=vec4(c,1.);}'}));
  langit.renderOrder=-3;langit.frustumCulled=false;adegan.add(langit);
  bukitM=new T3.MeshBasicMaterial({fog:false});kotaM=new T3.MeshBasicMaterial({fog:false});awanM=new T3.MeshBasicMaterial({fog:false});
  latar=new T3.Group;const b=new Cantum,k=new Cantum,a=new Cantum;
  for(const p of D.m.langit)(D.w[p[4]]==='#79bdb0'?k:b).tambah(bentuk(p),matriks(p),'#fff');
  for(const [X,Y,s] of[[-95,74,1.2],[36,92,1],[112,66,1.4]])for(const [dx,dy,r] of[[0,0,9],[10,-1,7],[-10,-1.5,6.5],[19,-3,4.5],[-18,-3,4]])a.tambah(bentuk([1,9,9,9]),new T3.Matrix4().compose(new T3.Vector3(X+dx*s,Y+dy*s,-20),new T3.Quaternion,new T3.Vector3(r*2.4*s,r*1.2*s,2)),'#fff');
  const L=(q,m,n)=>{const o=new T3.Mesh(q.siap(),m);o.renderOrder=n;o.frustumCulled=false;latar.add(o)};L(k,kotaM,-2);L(b,bukitM,-2);L(a,awanM,-1);adegan.add(latar);cerah(0,1)}
return{mula,ambil,pulang,malam,jalan,rangka,sinar,cerah,lentur,PAPAN,KACA,
  get langit(){return langit},get latar(){return latar},get mentari(){return mentari},get kolamM(){return kolamM},get lutM(){return lutM},WARNA}
})();
