const fs=require('fs');const {P,PAL,hr}=require('./lib.js');
const A=require('./assets.js'),HV=require('./houses.js'),CH=require('./chars.js'),CS=require('./cutscene.js');
const OUT='/home/claude/KampungSagara/www/assets/';fs.mkdirSync(OUT+'sprites',{recursive:true});
const save=(buf,name)=>P.save(buf,OUT+'sprites/'+name+'.png');
const M={houses:{}};
// ---- tile
A.grass.forEach((b,i)=>save(b,'grass'+i));A.sand.forEach((b,i)=>save(b,'sand'+i));A.water.forEach((b,i)=>save(b,'water'+i));
save(A.path,'path');save(A.dock,'dock');save(A.soilD,'soil');save(A.soilW,'soilWet');
{const b=new P.Buf(16,16);b.sprite(A.grass[0],0,0);[[1,1],[13,1],[1,13],[13,13]].forEach(([x,y])=>{b.rect(x,y,x+2,y+2,PAL.dirt[3]);b.pset(x,y,PAL.dirt[4]);});for(let i=2;i<14;i+=3){b.pset(i,1,PAL.dirt[2]);b.pset(i,14,PAL.dirt[2]);b.pset(1,i,PAL.dirt[2]);b.pset(14,i,PAL.dirt[2]);}save(b,'plotEmpty');}
// ---- tanaman jagung
const L=PAL.leaf,Y=hr(4,48,.75,[.4,.8],20);
{const b0=new P.Buf(16,16);b0.rect(7,9,9,14,L[2]);b0.rect(7,9,8,14,L[3]);b0.line(7,10,4,8,L[4],1);b0.line(8,11,11,8,L[4],1);b0.pset(4,8,L[5]);b0.pset(11,8,L[5]);save(b0,'plant0');
 const b1=new P.Buf(16,16);b1.rect(7,4,9,15,L[2]);b1.rect(7,4,8,15,L[3]);b1.line(7,12,2,8,L[3],1);b1.line(8,10,13,6,L[4],1);b1.line(7,8,3,4,L[4],1);b1.line(8,13,13,11,L[3],1);b1.pset(2,8,L[5]);b1.pset(13,6,L[5]);save(b1,'plant1');
 const b2=new P.Buf(16,16);b2.rect(7,2,9,15,L[2]);b2.rect(7,2,8,15,L[3]);b2.line(7,13,2,9,L[3],1);b2.line(8,11,13,7,L[4],1);b2.line(7,9,3,5,L[4],1);b2.line(8,14,13,12,L[3],1);
 P.solid(b2,[P.ell(8,6,3,4.2)],L.slice(1,5),{});P.solid(b2,[P.ell(8,7,2.2,3.4)],Y,{});for(let i=0;i<4;i++){b2.pset(7,4+i*2,Y[3]);b2.pset(9,5+i*2,Y[0]);}save(b2,'plant2');}
// ---- pagar
{const h=new P.Buf(16,16),v=new P.Buf(16,16),W=PAL.wood;
 h.rect(0,6,16,9,W[2]);h.rect(0,6,16,7,W[3]);h.rect(0,8,16,9,W[1]);h.rect(0,11,16,14,W[2]);h.rect(0,11,16,12,W[3]);h.rect(0,13,16,14,W[1]);
 h.rect(6,3,10,15,W[2]);h.rect(6,3,8,15,W[3]);h.rect(9,3,10,15,W[1]);h.rect(6,3,10,4,W[4]);
 v.rect(6,0,10,16,W[2]);v.rect(6,0,7,16,W[3]);v.rect(9,0,10,16,W[1]);
 [2,11].forEach(y=>{v.rect(3,y,13,y+3,W[2]);v.rect(3,y,13,y+1,W[3]);v.rect(3,y+2,13,y+3,W[1]);});
 save(h,'fenceH');save(v,'fenceV');}
// ---- pohon & kelapa
M.tree={n:3,ax:0,ay:0};M.palm={n:2,ax:0,ay:0};
for(let i=0;i<3;i++){const b=new P.Buf(44,52);P.tree(b,{x:22,base:50,h:30,rx:13,ry:12,trunk:2.4,clumps:46,clumpR:[4,7],cols:PAL.leaf,bark:PAL.wood,seed:3+i*5,leaf:0.45});const s=P.selout(b,PAL.leaf[3],PAL.leaf[0]);save(s,'tree'+i);M.tree.ax=Math.round(s.w/2);M.tree.ay=s.h-2;M.tree.w=s.w;M.tree.h=s.h;}
{const mk=(seed)=>{const b=new P.Buf(48,56),r=P.rng(seed);let px=22,py=54;const pts=[[px,py]];for(let i=1;i<=7;i++){px+=Math.sin(i*0.35)*1.3+0.5;py-=5.6;pts.push([px,py]);}for(let i=0;i<7;i++)P.limb(b,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],2.2-i*0.12,2.0-i*0.12,PAL.wood);const [hx,hy]=pts[7];[-3.05,-2.55,-2.0,-1.25,-0.55,-0.05,0.4,-3.3].forEach(a=>{let x=hx,y=hy;const len=15+r()*3;for(let s=0;s<6;s++){const nx=x+Math.cos(a)*len/6,ny=y+Math.sin(a)*len/6+s*s*0.14;P.limb(b,x,y,nx,ny,1.9-s*0.22,1.7-s*0.26,PAL.leaf);x=nx;y=ny;}});b.blob(hx,hy+2,2.2,PAL.wood[1]);b.blob(hx+3,hy+2,2,PAL.wood[2]);return P.selout(b,PAL.leaf[3],PAL.leaf[0]);};
 for(let i=0;i<2;i++){const s=mk(2+i*3);save(s,'palm'+i);M.palm.ax=23;M.palm.ay=s.h-2;M.palm.w=s.w;M.palm.h=s.h;}}
// ---- rumah & warung
for(const n of Object.keys(HV)){const r=HV[n]();save(r.buf,'house_'+n);M.houses[n]={w:r.buf.w,h:r.buf.h,doorTile:r.doorTile,glow:r.glow};}
save(A.warung,'warung');M.houses.warung={w:A.warung.w,h:A.warung.h,doorTile:2,glow:[[32,46,16,18]]};
// ---- karakter (lembar 3 kolom x 4 baris)
const pl=CH.players();for(const n of Object.keys(pl)){const s=new P.Buf(18*3,24*4);for(let d=0;d<4;d++)for(let f=0;f<3;f++)s.sprite(pl[n][d][f],f*18,d*24);save(s,'chars_'+n);}
M.char={w:18,h:24};
// ---- barang temuan (forage) 16x16
{const R=hr(4,6,.65,[.3,.62],20),CR=PAL.cream;
 const j=new P.Buf(16,16);j.rect(7,9,10,14,CR[2]);j.rect(7,9,8,14,CR[3]);j.rect(9,9,10,14,CR[1]);P.solid(j,[P.ell(8.5,8,5.2,3.6)],R,{});[[6,7],[9,6],[11,8],[8,9]].forEach(([x,y])=>j.rect(x,y,x+2,y+1,CR[3]));save(P.selout(j,PAL.wood[0],PAL.wood[0]),'f_jamur');
 const f=new P.Buf(16,16);f.rect(8,8,9,15,PAL.leaf[2]);f.line(8,12,5,10,PAL.leaf[3],1);f.line(9,13,12,11,PAL.leaf[3],1);[[8,4],[5,6],[11,6],[6,9],[10,9]].forEach(([x,y])=>f.blob(x,y,2.2,PAL.coral[2],1));f.blob(8,7,1.6,PAL.yellow[2],1);save(f,'f_bunga');
 const k=new P.Buf(16,16),SH=hr(4,20,.45,[.55,.92],20);P.solid(k,[P.ell(8,10,5.4,4.2)],SH,{});for(let i=-3;i<=3;i++)k.line(8,13,8+i*1.6,7,PAL.coral[1],1);k.rect(6,13,11,15,SH[1]);save(P.selout(k,PAL.coral[0],PAL.wood[0]),'f_kerang');}
// ---- sprite ikan (32x16)
const FISHCOL={teri:[200,.4],bandeng:[190,.3],tongkol:[215,.5],kakap:[5,.65],kerapu:[25,.6],tuna:[210,.55],marlin:[225,.65],pari:[275,.5],mujair:[85,.45],lele:[30,.25],gabus:[48,.7],koi:[12,.8]};
M.fish=Object.keys(FISHCOL).concat(['sepatu']);
for(const [id,[h,sa]] of Object.entries(FISHCOL)){
  const f=new P.Buf(32,16),rp=P.hueRamp(5,{hue:h,sat:sa,light:[.2,.82],shift:25}),belly=P.hueRamp(3,{hue:h,sat:sa*.4,light:[.7,.95],shift:10});
  if(id==='pari'){P.solid(f,[P.ell(15,8,13,5.5)],rp,{});f.line(27,8,31,8,rp[1],1);f.pset(11,7,[20,20,30]);f.pset(19,7,[20,20,30]);}
  else{const L=id==='marlin'?13:id==='tuna'||id==='tongkol'?11.5:10.5,H2=id==='lele'||id==='marlin'?4:5.4;
   P.solid(f,[P.ell(14,8,L,H2)],rp,{});P.solid(f,[P.ell(14,10.5,L-2,2)],belly,{});
   f.poly([[24,8],[31,2],[31,14]],rp[2]);f.poly([[8,3],[16,0],[20,4]],rp[1]);if(id==='marlin')f.line(0,8,5,8,rp[3],1);
   f.pset(7,7,[255,255,255]);f.pset(7,7,[255,255,255]);f.pset(6,7,[15,15,25]);
   if(id==='kakap'||id==='koi'||id==='gabus'){for(let i=0;i<4;i++)f.rect(11+i*3,5,12+i*3,7,id==='koi'?[255,245,230]:rp[4]);}
   if(id==='tuna'||id==='tongkol'){for(let i=0;i<6;i++)f.rect(10+i*2,4,11+i*2,5,rp[0]);}}
  save(P.selout(f,P.col([30,30,45]),P.col([20,20,30])),'fish_'+id);
}
{const f=new P.Buf(32,16);P.solid(f,[P.cap(10,7,16,7,3.4)],PAL.wood,{});P.solid(f,[P.cap(16,7,23,12,3.4)],PAL.wood,{});f.rect(8,10,24,13,PAL.wood[0]);for(let i=0;i<3;i++)f.rect(12+i*3,7,13+i*3,8,PAL.cream[3]);save(P.selout(f,P.col([30,30,45]),P.col([20,20,30])),'fish_sepatu');}
// ---- potret NPC
{M.npcs=Object.keys(CH.defs).filter(n=>n!=='player');}
// ---- perahu
{const b=new P.Buf(40,40);CS.boat(b,20,34,26,0);save(b,'boat');M.boat={ox:12,oy:28};}
// ---- cutscene (strip frame horizontal)
const strip=(n,fn,name)=>{const s=new P.Buf(192*n,108);for(let i=0;i<n;i++)s.sprite(fn(i,n),i*192,0);save(s,name);};
strip(24,(i,n)=>CS.scene1(i,n),'scene1');strip(12,(i,n)=>CS.scene2(i,n),'scene2');strip(8,(i,n)=>CS.scene3(i,n),'scene3');strip(1,()=>CS.scene4(),'scene4');
fs.writeFileSync(OUT+'manifest.js','window.SPR_MANIFEST='+JSON.stringify(M)+';\n');
console.log(JSON.stringify({tree:M.tree,palm:M.palm,houses:Object.fromEntries(Object.entries(M.houses).map(([k,v])=>[k,v.w+'x'+v.h]))}));
