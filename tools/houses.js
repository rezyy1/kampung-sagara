const {P,PAL,hr}=require('./lib.js');
const mp=(pal,c,u)=>pal.map(x=>P.col(P.mix(P.unpack(x),c,u)));
const fb=(x,y,s)=>P.fbm(x,y,2,s);
// ---------- dinding
const WALL={
 plank:(o)=>(x,y)=>(y%5===0?-1.2:0)+(fb(x*0.5,y*0.08,3)-0.5)*0.8+((x+((y/5|0)%2)*17)%34===0?-0.8:0),
 brick:()=>(x,y)=>{const r=(y/4)|0,off=(r%2)*6;const mx=((x+off)%12===0),my=(y%4===0);return (mx||my?-1.3:0)+(fb(x*0.4,y*0.4,5)-0.5)*0.9;},
 plaster:()=>(x,y)=>(fb(x*0.15,y*0.15,7)-0.5)*1.1+(y%18===0?-0.3:0),
 teak:()=>(x,y)=>(x%6===0?-1.2:0)+(fb(x*0.1,y*0.35,2)-0.5)*0.9
};
function walls(b,x0,y0,x1,y1,type,pal,seedO){P.surface(b,{height:WALL[type](seedO),cols:pal,mask:(x,y)=>x>=x0&&x<x1&&y>=y0&&y<y1,relief:2.2,gain:1.05});}
function stoneBase(b,x0,y0,x1,y1,seed=4){P.surface(b,{height:P.rockHeight({sx:10,sy:5,seed,crack:0.14,tilt:1}),cols:PAL.stone,mask:(x,y)=>x>=x0&&x<x1&&y>=y0&&y<y1,relief:3,gain:1.05});}
// ---------- atap
function roof(b,W,top,bot,inset,pal,type,extra={}){
  const mask=(x,y)=>{if(y<top||y>=bot)return false;const ins=inset*(bot-y)/(bot-top);return x>=ins&&x<W-ins;};
  const hf={
    tile:(x,y)=>{const row=Math.floor((y-top)/6),f=((y-top)%6)/6,off=(row%2)*4,u=((x+off)%8)/8;return -f*1.3+Math.sin(u*Math.PI)*0.7+(fb(x*0.2,y*0.2,8)-0.5)*0.4;},
    shingle:(x,y)=>{const row=Math.floor((y-top)/5),f=((y-top)%5)/5,off=(row%2)*3,u=((x+off)%6)/6;return -f*1.1-(u<0.12?0.9:0)+(fb(x*0.3,y*0.3,3)-0.5)*0.5;},
    thatch:(x,y)=>Math.sin(x*1.15+fb(x*0.1,y*0.3,5)*3)*0.5-((y-top)%7)/7*0.9+(fb(x*0.6,y*0.15,6)-0.5)*0.7
  }[type];
  P.surface(b,{height:hf,cols:pal,mask,relief:2.4,gain:1.12});
  b.rect(Math.round(inset),top,Math.round(W-inset),top+1,pal[4]);
  b.rect(0,bot-1,W,bot,pal[0]);
  for(let x=0;x<W;x++){b.pset(x,bot,P.col(P.mix(P.unpack(pal[0]),[0,0,0],0.2)));}
}
function door(b,x,y,w,h,pal,knob=true){b.rect(x-1,y-1,x+w+1,y+h,pal[0]);b.rect(x,y,x+w,y+h,pal[2]);b.rect(x,y,x+w,y+1,pal[3]);b.rect(x+Math.floor(w/2)-1,y,x+Math.floor(w/2)+1,y+h,pal[1]);if(knob)b.pset(x+w-3,y+Math.floor(h/2)+1,PAL.yellow[2]);}
function win(b,x,y,w,h,frame,shut){b.rect(x,y,x+w,y+h,frame[0]);b.rect(x+1,y+1,x+w-1,y+h-1,frame[1]);
  for(let yy=y+2;yy<y+h-2;yy++)for(let xx=x+2;xx<x+w-2;xx++){const v=1-(yy-y-2)/(h-4)*0.7-(xx-x-2)/(w-4)*0.15;b.pset(xx,yy,PAL.water[P.ditherIndex(P.clamp(0.35+v*0.55),5,xx,yy,0.2)]);}
  b.rect(x+Math.floor(w/2)-1,y+1,x+Math.floor(w/2)+1,y+h-1,frame[0]);b.rect(x+2,y+Math.floor(h/2),x+w-2,y+Math.floor(h/2)+1,frame[0]);b.rect(x+3,y+3,x+6,y+4,PAL.cream[3]);
  if(shut){b.rect(x-4,y,x,y+h,shut[1]);b.rect(x+w,y,x+w+4,y+h,shut[1]);for(let i=y+2;i<y+h;i+=3){b.rect(x-4,i,x,i+1,shut[0]);b.rect(x+w,i,x+w+4,i+1,shut[0]);}}}
function flowerbox(b,x,w,y){b.rect(x,y,x+w,y+3,PAL.wood[1]);for(let i=0;i<Math.floor(w/3);i++)b.rect(x+1+i*3,y-1,x+3+i*3,y+1,[PAL.coral[2],PAL.yellow[1],PAL.cream[3]][i%3]);}
function chimney(b,x,y,w,h){const pal=hr(5,15,.45,[.2,.55],25);P.surface(b,{height:(xx,yy)=>((yy/4|0)%2?((xx+4)%8===0?-1.2:0):(xx%8===0?-1.2:0))+(yy%4===0?-1:0),cols:pal,mask:(xx,yy)=>xx>=x&&xx<x+w&&yy>=y&&yy<y+h,relief:2,gain:1.05});b.rect(x-1,y,x+w+1,y+2,PAL.stone[3]);}
const fin=(b,c1,c2)=>P.selout(b,c1,c2);
// ---------- varian
const V={};
V.kayu=()=>{const b=new P.Buf(96,80);
  walls(b,6,34,90,76,'plank',PAL.wood);stoneBase(b,5,72,91,80);roof(b,96,0,36,22,PAL.roof,'tile');b.rect(6,36,90,39,PAL.wood[0]);
  door(b,34,57,12,19,PAL.wood);b.rect(32,76,48,78,PAL.stone[3]);
  [11,67].forEach(x=>{win(b,x,45,18,16,[PAL.wood[0],PAL.wood[1]]);flowerbox(b,x-1,20,61);});
  return {buf:fin(b,PAL.roof[3],PAL.wood[0]),doorTile:2,glow:[[13,47,14,12],[69,47,14,12]]};};
const BLUE=hr(5,208,.5,[.25,.62],30),CREAM=hr(5,45,.3,[.6,.92],15),TEAL=hr(5,175,.4,[.22,.58],25);
V.biru=()=>{const b=new P.Buf(96,80);
  chimney(b,66,0,10,20);walls(b,6,40,90,74,'plaster',CREAM);stoneBase(b,5,74,91,80,9);roof(b,96,8,42,20,BLUE,'shingle');b.rect(6,42,90,45,CREAM[1]);
  door(b,33,58,14,18,TEAL);b.rect(30,50,50,54,BLUE[2]);b.rect(30,54,50,55,BLUE[0]);b.rect(32,76,48,78,PAL.stone[3]);
  [10,70].forEach(x=>{win(b,x,50,16,14,[CREAM[4],CREAM[3]],[BLUE[1],BLUE[3]]);flowerbox(b,x-1,18,65);});
  return {buf:fin(b,BLUE[0],PAL.wood[0]),doorTile:2,glow:[[12,52,12,10],[72,52,12,10]]};};
V.panggung=()=>{const b=new P.Buf(96,96),thatch=hr(5,44,.55,[.28,.66],25),dk=hr(5,24,.42,[.14,.5],30);
  [10,34,58,82].forEach(x=>{for(let y=78;y<96;y++){b.rect(x,y,x+4,y+1,dk[y%4===0?0:2]);b.pset(x+1,y,dk[3]);}b.rect(x-1,94,x+5,96,PAL.stone[2]);});
  walls(b,8,42,88,76,'plank',dk);b.rect(4,76,92,82,PAL.wood[2]);b.rect(4,76,92,78,PAL.wood[3]);b.rect(4,81,92,82,PAL.wood[0]);
  roof(b,96,2,44,18,thatch,'thatch');
  for(let i=0;i<4;i++){const y=82+i*4;b.rect(36-i,y,52+i,y+3,PAL.wood[2]);b.rect(36-i,y,52+i,y+1,PAL.wood[3]);}
  door(b,38,58,12,18,dk);
  [14,66].forEach(x=>win(b,x,52,14,14,[dk[0],dk[1]],[PAL.wood[1],PAL.wood[3]]));
  b.blob(76,72,4,PAL.yellow[1],1);b.rect(72,72,80,76,PAL.wood[1]);
  return {buf:fin(b,thatch[0],dk[0]),doorTile:2,glow:[[16,54,10,10],[68,54,10,10]]};};
const BRICK=hr(5,12,.5,[.22,.6],25),SLATE=hr(5,172,.3,[.2,.55],25);
V.bata=()=>{const b=new P.Buf(112,80);
  chimney(b,14,2,10,22);walls(b,6,38,106,74,'brick',BRICK);stoneBase(b,5,74,107,80,3);roof(b,112,6,42,24,SLATE,'tile');b.rect(6,42,106,45,BRICK[0]);
  door(b,48,56,16,20,PAL.wood);b.rect(44,50,68,53,SLATE[2]);b.rect(46,76,66,78,PAL.stone[3]);
  [12,34,78,92].forEach((x,i)=>{if(i===1||i===2){return;}win(b,x,48,16,16,[PAL.cream[3],PAL.cream[2]],[SLATE[1],SLATE[3]]);flowerbox(b,x-1,18,65);});
  [30,76].forEach(x=>{b.rect(x,56,x+6,57,PAL.cream[2]);b.rect(x+2,57,x+4,63,PAL.yellow[1]);b.rect(x+2,57,x+4,58,PAL.yellow[2]);});
  return {buf:fin(b,SLATE[0],BRICK[0]),doorTile:3,glow:[[14,50,12,12],[94,50,12,12],[32,57,4,6],[78,57,4,6]]};};
const TEAK=hr(5,22,.5,[.16,.5],30),ROOF2=hr(5,18,.45,[.2,.54],30);
V.joglo=()=>{const b=new P.Buf(112,96);
  roof(b,112,2,30,34,ROOF2,'tile');b.rect(50,0,62,4,ROOF2[4]);b.rect(53,-0,59,2,PAL.yellow[2]);
  b.rect(34,30,78,34,TEAK[0]);
  walls(b,12,44,100,88,'teak',TEAK);stoneBase(b,8,88,104,96,6);
  roof(b,112,26,50,10,PAL.roof,'tile');
  b.rect(10,50,102,54,TEAK[0]);
  [10,98].forEach(x=>{for(let y=54;y<92;y++)b.rect(x,y,x+4,y+1,TEAK[(x+y)%3?2:1]);b.rect(x-1,54,x+5,56,TEAK[4]);b.rect(x-1,88,x+5,90,PAL.stone[3]);});
  door(b,48,62,16,26,TEAK);b.rect(44,56,68,62,TEAK[3]);for(let x=44;x<68;x+=4){b.rect(x,58,x+2,60,TEAK[1]);}
  [[22,16],[76,16]].forEach(([x])=>{b.rect(x,62,x+16,80,TEAK[0]);b.rect(x+1,63,x+15,79,PAL.water[2]);for(let i=0;i<5;i++){b.rect(x+1,63+i*4,x+15,64+i*4,TEAK[1]);b.rect(x+1+i*3,63,x+2+i*3,79,TEAK[1]);}});
  return {buf:fin(b,ROOF2[0],TEAK[0]),doorTile:3,glow:[[24,64,12,14],[78,64,12,14]]};};
const SAGE=hr(5,128,.22,[.3,.7],20),MOSS=hr(5,96,.4,[.18,.5],30);
V.hijau=()=>{const b=new P.Buf(80,80);
  chimney(b,54,2,8,16);walls(b,6,36,74,74,'plank',SAGE);stoneBase(b,5,74,75,80,11);roof(b,80,6,40,18,MOSS,'tile');b.rect(6,40,74,43,SAGE[0]);
  door(b,32,56,14,18,PAL.wood);b.rect(28,50,50,53,MOSS[2]);
  win(b,10,48,14,14,[PAL.cream[3],PAL.cream[2]],[MOSS[1],MOSS[3]]);win(b,56,48,14,14,[PAL.cream[3],PAL.cream[2]],[MOSS[1],MOSS[3]]);
  b.rect(8,66,16,74,PAL.wood[1]);b.rect(9,67,15,68,PAL.wood[3]);b.blob(12,64,3.5,PAL.coral[2],1);b.pset(12,63,PAL.yellow[2]);
  for(let i=0;i<14;i++){b.pset(72-(i%2),38+i*2,PAL.leaf[2]);b.pset(71-(i%3),39+i*2,PAL.leaf[3]);}
  return {buf:fin(b,MOSS[0],SAGE[0]),doorTile:2,glow:[[12,50,10,10],[58,50,10,10]]};};
const SANDW=hr(5,24,.35,[.55,.9],20),CORAL=hr(5,355,.5,[.28,.62],28);
V.pantai=()=>{const b=new P.Buf(96,80);
  walls(b,6,36,90,74,'plaster',SANDW);stoneBase(b,5,74,91,80,13);roof(b,96,2,40,20,CORAL,'tile');b.rect(6,40,90,43,SANDW[1]);
  door(b,22,56,14,18,TEAL);win(b,50,48,16,14,[TEAL[0],TEAL[1]],[TEAL[2],TEAL[3]]);
  // jaring
  for(let i=0;i<7;i++)for(let j=0;j<6;j++){const x=70+i*3,y=48+j*4;b.pset(x,y,PAL.cream[2]);b.pset(x+1,y+1,PAL.cream[2]);b.pset(x+2,y+2,PAL.cream[1]);b.pset(x+2,y,PAL.cream[1]);b.pset(x,y+2,PAL.cream[1]);}
  b.rect(68,46,92,47,PAL.wood[2]);
  b.blob(10,66,4,[236,70,60],1);b.rect(7,65,14,67,[250,244,232]);
  for(let y=50;y<74;y++)b.pset(86-(y-50)/8|0,y,PAL.wood[3]);
  return {buf:fin(b,CORAL[0],SANDW[0]),doorTile:1,glow:[[52,50,12,10]]};};
V.balai=()=>{const b=new P.Buf(128,96);
  roof(b,128,6,46,34,PAL.roof,'tile');b.rect(36,2,92,8,PAL.roof[4]);
  b.rect(8,46,120,50,PAL.wood[0]);b.rect(8,50,120,52,PAL.wood[2]);
  b.rect(10,52,118,88,[40,28,30]);for(let x=12;x<116;x+=3)b.pset(x,60+(x%7),[60,42,40]);
  for(const x of [10,36,62,88,114]){for(let y=52;y<88;y++)b.rect(x,y,x+5,y+1,PAL.wood[(y+x)%3?2:1]);b.rect(x-1,52,x+6,54,PAL.wood[4]);b.rect(x-1,86,x+6,88,PAL.stone[3]);}
  b.rect(6,88,122,96,PAL.stone[2]);stoneBase(b,6,88,122,96,17);
  for(let i=0;i<3;i++)b.rect(50-i*2,88-0,78+i*2,89,PAL.stone[3]);
  b.rect(48,68,80,84,PAL.wood[1]);P.text(b,51,70,'BALAI',PAL.cream[3],1);b.rect(48,68,80,69,PAL.wood[3]);
  b.rect(18,0,19,46,PAL.wood[3]);b.poly([[19,1],[34,4],[19,10]],[220,60,50]);b.poly([[19,6],[34,6],[19,10]],[250,244,232]);
  return {buf:fin(b,PAL.roof[3],PAL.wood[0]),doorTile:4,glow:[[50,70,28,12]]};};
module.exports=V;
if(require.main===module){
  const names=Object.keys(V),items=names.map(n=>({buf:V[n]().buf,label:n.toUpperCase(),scale:3}));
  P.save(P.sheet(items,{cols:4,gap:8}),'/mnt/user-data/outputs/preview/rumah_rumah.png');
  console.log(names.map(n=>n+':'+V[n]().buf.w+'x'+V[n]().buf.h).join(' '));
}
