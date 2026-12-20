const {P,PAL,wn}=require('./lib.js');
const T=16;
function tile(fn,pal,w=0.25){const b=new P.Buf(T,T);b.field(fn,pal,w);return b;}
// --- tanah & air
const grass=[0,1,2,3].map(v=>{
  const b=tile((x,y)=>0.46+(wn(x,y,10+v)-0.5)*0.9,PAL.grass,0.22);
  const r=P.rng(40+v);
  for(let i=0;i<5;i++){const x=(r()*14+1)|0,y=(r()*13+2)|0;b.pset(x,y,PAL.grass[3]);b.pset(x,y-1,PAL.grass[4]);}
  if(v>=2){const fc=v===2?[PAL.coral[2],PAL.coral[3]]:[PAL.yellow[1],PAL.cream[3]];for(let k=0;k<3;k++){const x=2+(r()*11|0),y=3+(r()*9|0);b.pset(x,y,fc[0]);b.pset(x+1,y,fc[1]);b.pset(x,y+1,PAL.grass[1]);}}
  return b;});
const sand=[0,1,2].map(v=>{const b=tile((x,y)=>0.55+(wn(x,y,20+v)-0.5)*0.8+0.07*Math.sin((x+y*0.6)*0.9),PAL.sand,0.2);if(v==2){b.pset(5,9,PAL.coral[2]);b.pset(6,9,PAL.cream[3]);b.pset(6,10,PAL.coral[1]);}return b;});
const water=[0,1,2,3].map(f=>tile((x,y)=>{const ph=f/4*Math.PI*2;const s=Math.sin((x/16)*Math.PI*2*1+(y/16)*Math.PI*2*2+ph)*0.5+Math.sin((x/16)*Math.PI*2*2-(y/16)*Math.PI*2*1-ph*1)*0.3;return 0.5+s*0.22+(wn(x,y,31)-0.5)*0.15;},PAL.water,0.22));
const path=tile((x,y)=>0.5+(wn(x,y,50)-0.5)*0.8,PAL.dirt,0.2);{const r=P.rng(5);for(let i=0;i<3;i++){const x=r()*13|0,y=r()*13|0;path.pset(x,y,PAL.dirt[4]);path.pset(x+1,y,PAL.dirt[3]);path.pset(x,y+1,PAL.dirt[1]);}}
const dock=(()=>{const b=new P.Buf(T,T);for(let p=0;p<4;p++){const y0=p*4;for(let y=0;y<4;y++)for(let x=0;x<T;x++){const v=y===0?0.18:y===3?0.35:0.55+(P.fbm(x*0.3,p*3,2,7)-0.5)*0.5;b.pset(x,y0+y,PAL.wood[P.ditherIndex(v,5,x,y0+y,0.2)]);}b.pset(1,y0+1,PAL.cream[2]);b.pset(14,y0+1,PAL.cream[2]);}return b;})();
const soil=(wet)=>{const pal=wet?PAL.soil.slice(0,4):PAL.soil.slice(1,5);return tile((x,y)=>{const f=Math.sin(y/16*Math.PI*2*4);return 0.45+f*0.28+(wn(x,y,60)-0.5)*0.3;},pal,0.25);};
// --- pohon
function mkTree(seed){const b=new P.Buf(44,52);P.tree(b,{x:22,base:50,h:30,rx:13,ry:12,trunk:2.4,clumps:46,clumpR:[4,7],cols:PAL.leaf,bark:PAL.wood,seed,leaf:0.45});return P.trim(b);}
function mkPalm(seed){const b=new P.Buf(48,56),r=P.rng(seed);
  let px=22,py=54;const pts=[[px,py]];for(let i=1;i<=7;i++){px+=Math.sin(i*0.35)*1.3+0.5;py-=5.6;pts.push([px,py]);}
  for(let i=0;i<7;i++)P.limb(b,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],2.2-i*0.12,2.0-i*0.12,PAL.wood);
  const [hx,hy]=pts[7];
  [-3.05,-2.55,-2.0,-1.25,-0.55,-0.05,0.4,-3.3].forEach((a,i)=>{let x=hx,y=hy;const len=15+r()*3;for(let s=0;s<6;s++){const nx=x+Math.cos(a)*len/6,ny=y+Math.sin(a)*len/6+s*s*0.14;P.limb(b,x,y,nx,ny,1.9-s*0.22,1.7-s*0.26,PAL.leaf);x=nx;y=ny;}});
  b.blob(hx,hy+2,2.2,PAL.wood[1]);b.blob(hx+3,hy+2,2,PAL.wood[2]);return P.trim(b);}
const tree=P.selout(mkTree(3),PAL.leaf[3],PAL.leaf[0]);
const palm=P.selout(mkPalm(2),PAL.leaf[3],PAL.leaf[0]);
// --- rumah
function mkHouse(){const W=96,H=80,b=new P.Buf(W,H);
  const roofTop=0,roofBot=36;
  const inRoof=(x,y)=>{const inset=22*(36-y)/36;return y>=0&&y<36&&x>=inset&&x<W-inset;};
  // dinding papan kayu
  P.surface(b,{height:(x,y)=>(y%5===0?-1.2:0)+(P.fbm(x*0.5,y*0.08,2,3)-0.5)*0.8+((x+ ((y/5|0)%2)*17)%34===0?-0.8:0),cols:PAL.wood,mask:(x,y)=>x>=6&&x<90&&y>=34&&y<76,relief:2.2,gain:1.05});
  // fondasi batu
  P.surface(b,{height:P.rockHeight({sx:10,sy:5,seed:4,crack:0.14,tilt:1}),cols:PAL.stone,mask:(x,y)=>x>=5&&x<91&&y>=72&&y<80,relief:3,gain:1.05});
  // atap genteng
  P.surface(b,{height:(x,y)=>{const row=Math.floor(y/6),f=(y%6)/6,off=(row%2)*4,u=((x+off)%8)/8;return -f*1.3+Math.sin(u*Math.PI)*0.7+(P.fbm(x*0.2,y*0.2,2,8)-0.5)*0.4;},cols:PAL.roof,mask:inRoof,relief:2.4,gain:1.12});
  b.rect(22,0,74,1,PAL.roof[4]);b.rect(6,36,90,39,PAL.wood[0]);
  // pintu
  b.rect(33,56,47,76,PAL.wood[0]);b.rect(34,57,46,76,PAL.wood[2]);b.rect(34,57,46,58,PAL.wood[3]);b.rect(39,57,41,76,PAL.wood[1]);b.pset(44,67,PAL.yellow[2]);b.rect(32,76,48,78,PAL.stone[3]);
  // jendela
  [11,67].forEach(x=>{b.rect(x,45,x+18,61,PAL.wood[0]);b.rect(x+1,46,x+17,60,PAL.wood[1]);P.surface(b,{height:()=>0,cols:PAL.water.slice(1).reverse(),mask:(xx,yy)=>xx>=x+2&&xx<x+16&&yy>=47&&yy<59,gain:0.95});for(let y=47;y<59;y++)for(let xx=x+2;xx<x+16;xx++){const v=1-(y-47)/12*0.7-(xx-x-2)/14*0.15;b.pset(xx,y,PAL.water[P.ditherIndex(P.clamp(0.35+v*0.55),5,xx,y,0.2)]);}b.rect(x+8,46,x+10,60,PAL.wood[0]);b.rect(x+2,52,x+16,53,PAL.wood[0]);b.rect(x+3,48,x+6,49,PAL.cream[3]);b.rect(x-1,61,x+19,64,PAL.wood[1]);for(let i=0;i<6;i++)b.rect(x+i*3,59,x+i*3+2,61,i%2?PAL.coral[2]:PAL.yellow[1]);});
  return P.selout(b,PAL.roof[3],PAL.wood[0]);}
// --- warung
function mkWarung(){const W=96,H=64,b=new P.Buf(W,H);
  P.surface(b,{height:(x,y)=>(y%4===0?-1.1:0)+(P.fbm(x*0.5,y*0.08,2,9)-0.5)*0.7,cols:PAL.wood.map((c,i)=>P.col(P.mix(P.unpack(c),[235,200,150],0.25))),mask:(x,y)=>x>=4&&x<92&&y>=12&&y<64,relief:2,gain:1.05});
  b.rect(32,46,48,64,PAL.wood[0]);b.rect(34,50,46,52,PAL.wood[1]);b.rect(34,57,46,59,PAL.wood[1]);
  for(const [x0,x1] of [[4,32],[48,92]]){b.rect(x0,47,x1,64,PAL.wood[1]);b.rect(x0,44,x1,47,PAL.wood[3]);b.rect(x0,47,x1,48,PAL.wood[0]);}
  b.blob(11,41,3.2,PAL.coral[2],1);b.blob(16,41,3.2,PAL.coral[1],1);b.rect(22,38,31,44,PAL.yellow[1]);b.rect(22,38,31,40,PAL.yellow[2]);b.rect(56,40,68,44,PAL.water[3]);b.rect(57,41,61,42,PAL.cream[3]);b.blob(78,41,3.5,PAL.yellow[2],1);
  for(let i=0;i<12;i++){const c=i%2?PAL.cream:PAL.coral;for(let y=14;y<27;y++){const v=0.55+0.2*Math.sin(y*0.5)-(y>22?0.1:0);b.rect(i*8,y,i*8+8,y+1,c[P.ditherIndex(v,c.length,i*8,y,0.2)]);}b.rect(i*8+2,27,i*8+6,28,c[1]);}
  b.rect(2,28,4,46,PAL.wood[1]);b.rect(92,28,94,46,PAL.wood[1]);
  b.rect(22,0,74,14,PAL.wood[0]);b.rect(23,1,73,13,PAL.cream[2]);b.rect(23,1,73,2,PAL.cream[3]);P.text(b,26,2,'WARUNG',PAL.roof[1],2);
  return P.selout(b,PAL.wood[3],PAL.wood[0]);}
// --- karakter kecil (16x22), dari bentuk solid
function mkChar(o){const b=new P.Buf(16,22);
  const sk=P.hueRamp(4,{hue:o.skinHue??24,sat:.5,light:[.5,.84],shift:18});
  const sh=P.hueRamp(4,{hue:o.shirtHue,sat:.5,light:[.25,.62],shift:25});
  const pa=P.hueRamp(4,{hue:o.pantsHue,sat:.35,light:[.16,.45],shift:20});
  const ha=P.hueRamp(4,{hue:o.hairHue,sat:.2,light:[o.hairL??.08,o.hairL2??.3],shift:15});
  P.solid(b,[P.cap(6,16,6,20,1.6)],pa,{});P.solid(b,[P.cap(10,16,10,20,1.6)],pa,{});
  b.rect(4,20,8,22,PAL.wood[0]);b.rect(8,20,12,22,PAL.wood[0]);
  if(o.skirt){P.solid(b,[P.ell(8,16,5,3.4)],P.hueRamp(4,{hue:o.skirtHue,sat:.35,light:[.2,.5],shift:20}),{});}
  P.solid(b,[P.cap(8,10.5,8,15,3.6,3.2)],sh,{});
  P.solid(b,[P.cap(4,10,4,14,1.2)],sh,{});P.solid(b,[P.cap(12,10,12,14,1.2)],sh,{});b.pset(4,14,sk[2]);b.pset(12,14,sk[2]);
  P.solid(b,[P.ell(8,5.5,4.2,4.2)],sk,{});
  P.solid(b,[P.ell(8,2.6,4.6,2.2)],ha,{});b.rect(4,3,5,6,ha[1]);b.rect(11,3,12,6,ha[1]);
  b.pset(6,6,PAL.wood[0]);b.pset(10,6,PAL.wood[0]);b.rect(7,8,10,9,sk[1]);
  if(o.hat){P.solid(b,[P.ell(8,2,7,2.4)],P.hueRamp(4,{hue:46,sat:.55,light:[.4,.78],shift:20}),{});P.solid(b,[P.ell(8,0.4,3,2.2)],P.hueRamp(4,{hue:46,sat:.55,light:[.4,.78],shift:20}),{});}
  if(o.beard)b.rect(6,8,10,9,PAL.cream[3]);
  if(o.bun)P.solid(b,[P.ell(8,0.8,2,1.8)],ha,{});
  return P.selout(b,PAL.wood[2],PAL.wood[0]);}
const chars=[mkChar({shirtHue:176,pantsHue:224,hairHue:20}),mkChar({shirtHue:215,pantsHue:35,hairHue:0,hairL:.5,hairL2:.88,hat:true,beard:true,skinHue:22}),mkChar({shirtHue:345,pantsHue:28,hairHue:15,bun:true,skirt:true,skirtHue:28})];
const out={grass,sand,water,path,dock,soil,tree,palm,house:mkHouse(),warung:mkWarung(),chars,soilD:soil(false),soilW:soil(true)};
module.exports=out;
if(require.main===module){
 const items=[
  ...grass.map((b,i)=>({buf:b,label:'RUMPUT '+i,scale:6})),
  ...sand.map((b,i)=>({buf:b,label:'PASIR '+i,scale:6})),
  ...water.slice(0,2).map((b,i)=>({buf:b,label:'AIR '+i,scale:6})),
  {buf:path,label:'JALAN',scale:6},{buf:dock,label:'DERMAGA',scale:6},{buf:out.soilD,label:'TANAH',scale:6},{buf:out.soilW,label:'BASAH',scale:6}];
 P.save(P.sheet(items,{cols:7,gap:8}),'/mnt/user-data/outputs/preview/tiles.png');
 P.save(P.sheet([{buf:tree,label:'POHON',scale:4},{buf:palm,label:'KELAPA',scale:4},{buf:out.house,label:'RUMAH',scale:3},{buf:out.warung,label:'WARUNG',scale:3},...chars.map((c,i)=>({buf:c,label:['PEMAIN','PAK JOKO','BU SARI'][i],scale:8}))],{cols:4,gap:8}),'/mnt/user-data/outputs/preview/objects.png');
 // tampilan 1x
 const g=new P.Buf(160,60);for(let y=0;y<4;y++)for(let x=0;x<10;x++)g.sprite(grass[(x+y*3)%4],x*16,y*16);
 console.log('ok');
}
if(require.main===module){
 // pemeriksaan 1x: potongan desa kecil
 const A=module.exports,g=new P.Buf(176,96);
 for(let y=0;y<6;y++)for(let x=0;x<11;x++)g.sprite(x<8?A.grass[(x*3+y*5)%4]:x<9?A.sand[(y)%3]:A.water[(y)%2],x*16,y*16);
 for(let x=0;x<8;x++)g.sprite(A.path,x*16,64);g.sprite(A.dock,144,64);g.sprite(A.dock,160,64);
 g.sprite(A.house,8,-6);g.sprite(A.tree,100,30);g.sprite(A.palm,134,24);g.sprite(A.chars[0],60,70);g.sprite(A.chars[1],110,66);g.sprite(A.chars[2],84,70);
 P.save(P.sheet([{buf:g,label:'1X',scale:1},{buf:g,label:'3X',scale:3}],{cols:1,gap:8}),'/mnt/user-data/outputs/preview/scene_check.png');
 const A2=A;P.save(P.sheet([{buf:A2.tree,label:'POHON',scale:4},{buf:A2.warung,label:'WARUNG',scale:3},...A2.chars.map((c,i)=>({buf:c,label:['PEMAIN','PAK JOKO','BU SARI'][i],scale:8}))],{cols:5,gap:8}),'/mnt/user-data/outputs/preview/objects.png');
}
