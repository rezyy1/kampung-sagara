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
// ---- perahu
{const b=new P.Buf(40,40);CS.boat(b,20,34,26,0);save(b,'boat');M.boat={ox:12,oy:28};}
// ---- cutscene (strip frame horizontal)
const strip=(n,fn,name)=>{const s=new P.Buf(192*n,108);for(let i=0;i<n;i++)s.sprite(fn(i,n),i*192,0);save(s,name);};
strip(24,(i,n)=>CS.scene1(i,n),'scene1');strip(12,(i,n)=>CS.scene2(i,n),'scene2');strip(8,(i,n)=>CS.scene3(i,n),'scene3');strip(1,()=>CS.scene4(),'scene4');
fs.writeFileSync(OUT+'manifest.js','window.SPR_MANIFEST='+JSON.stringify(M)+';\n');
console.log(JSON.stringify({tree:M.tree,palm:M.palm,houses:Object.fromEntries(Object.entries(M.houses).map(([k,v])=>[k,v.w+'x'+v.h]))}));
