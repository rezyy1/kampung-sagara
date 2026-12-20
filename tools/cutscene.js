const {P,PAL}=require('./lib.js');
const A=require('./assets.js');
const W=192,H=108;
const mixc=(a,b,u)=>P.mix(a,b,u);
function bars(b,caption){b.rect(0,0,W,9,[10,10,16]);b.rect(0,H-13,W,H,[10,10,16]);if(caption){const w=caption.length*4-1;P.text(b,Math.round((W-w)/2),H-9,caption,[240,225,200],1);}}
function tint(b,rgb,a,y0=0,y1=H){for(let y=y0;y<y1;y++)for(let x=0;x<W;x++){const c=b.get(x,y);if(c>>>24)b.pset(x,y,P.col(P.mix(P.unpack(c),rgb,a)));}}
function boat(b,x,y,s,phase){ // s = ukuran (tinggi tiang)
  const bob=Math.round(Math.sin(phase)*1);y+=bob;
  const hw=Math.round(s*0.55);
  b.poly([[x-hw,y],[x+hw,y],[x+hw-3,y+Math.round(s*.18)],[x-hw+3,y+Math.round(s*.18)]],[58,38,40]);
  b.rect(x-hw,y,x+hw,y+1,[120,80,70]);
  b.rect(x-1,y-s,x,y,[70,48,44]);
  b.poly([[x+1,y-s+1],[x+1,y-2],[x+Math.round(s*.55),y-2]],[250,232,205]);
  b.poly([[x+1,y-Math.round(s*.5)],[x+1,y-2],[x+Math.round(s*.55),y-2]],[232,190,165]);
  b.poly([[x-1,y-s+3],[x-1,y-2],[x-Math.round(s*.4),y-2]],[240,215,190]);
  b.rect(x+Math.round(hw*.4),y-4,x+Math.round(hw*.4)+2,y,[40,60,90]);b.rect(x+Math.round(hw*.4),y-6,x+Math.round(hw*.4)+2,y-4,[225,170,130]);
}
function birds(b,t,T,n=4){for(let i=0;i<n;i++){const x=((i*53+ t/T*W*1)%(W+20))-10,y=18+i*7+Math.round(Math.sin(t/T*Math.PI*2*2+i)*1.4);const f=Math.round(t/T*Math.PI*2*4+i)%2===0;const c=[60,50,70];b.pset(x,y,c);b.pset(x+1,y+(f?-1:1),c);b.pset(x-1,y+(f?-1:1),c);b.pset(x+2,y+(f?-2:1),c);b.pset(x-2,y+(f?-2:1),c);}}
function scene1(t=0,T=24){const b=new P.Buf(W,H);
  P.sky(b,{cols:[[255,208,152],[247,176,150],[205,145,168],[135,128,178],[80,96,152]],y0:0,y1:62});
  const sx=122,sy=60;
  b.blob(sx,sy,26,[255,200,150],.35,.8);b.blob(sx,sy,15,[255,222,170],.6,.6);b.blob(sx,sy,8,[255,240,200],1);b.blob(sx,sy,5.5,[255,250,226],1);
  P.clouds(b,{base:34,h:17,cols:[[146,108,146],[196,146,162],[238,186,168],[255,226,196]],seed:5,t,T,drift:0.7,amount:1,haze:0.1,hazeCol:[240,190,170],sun:[0.7,0.5]});
  P.clouds(b,{base:20,h:10,cols:[[150,115,160],[205,160,175],[245,205,185]],seed:11,t,T,drift:0.4,amount:0.9});
  for(let x=0;x<W;x++){const h=Math.max(0,Math.round((P.fbm(x*0.03,2,3,4)-0.42)*26*Math.max(0,1-Math.abs(x-30)/60)));for(let k=0;k<h;k++)b.pset(x,61-k,k>h-2?[118,112,160]:[96,96,146]);}
  P.reflect(b,{y0:62,y1:H,t,T,cols:[[214,160,160],[126,118,168],[62,80,132],[34,52,100]],keep:0.6,falloff:0.009,squash:1.0});
  for(let y=63;y<H;y++)for(let x=sx-20;x<sx+20;x++){const half=3+(y-62)*0.28;if(Math.abs(x-sx)>half)continue;const n=P.loopNoise(x*0.35,y*0.8,t,T,0.5,2,9);if(n>0.66)b.pset(x,y,n>0.74?[255,236,190]:[236,190,160]);}
  boat(b,62,84,22,t/T*Math.PI*2);
  birds(b,t,T);return b;}
function scene2(t=0,T=24){const b=new P.Buf(W,H);
  P.sky(b,{cols:[[255,236,200],[252,214,176],[218,206,206],[160,186,218],[110,160,214]],y0:0,y1:70});
  b.blob(150,20,10,[255,240,200],.5,.7);b.blob(150,20,5,[255,250,225],1);
  P.clouds(b,{base:30,h:14,cols:[[168,150,190],[214,190,205],[248,226,210],[255,244,226]],seed:7,t,T,drift:.5,amount:.9});
  const hill=(base,amp,fr,seed,c)=>{for(let x=0;x<W;x++){const h=Math.round(amp*P.fbm(x*fr,seed,3,seed));for(let k=0;k<=h+6;k++)b.pset(x,base-h+k,c);}};
  hill(70,22,0.02,3,[126,150,190]);hill(70,15,0.03,8,[96,128,150]);hill(72,9,0.05,13,[70,112,100]);
  // laut
  for(let y=72;y<H;y++)for(let x=0;x<W;x++){const v=0.5-(y-72)/50*0.35+(P.loopNoise(x*0.06,y*0.5,t,T,0.3,3,3)-0.5)*0.5;b.pset(x,y,PAL.water[P.ditherIndex(P.clamp(v+0.1),5,x,y,0.25)]);}
  // pantai & kampung
  b.poly([[96,72],[W,72],[W,96],[120,88]],PAL.sand[3]);b.poly([[100,72],[W,72],[W,80],[130,76]],PAL.grass[2]);
  const hs=P.resize(A.house,34,28,{mode:true});b.sprite(hs,128,48);b.sprite(P.resize(A.warung,30,20,{mode:true}),160,54);
  b.sprite(A.palm,92,36);b.sprite(A.palm,170,28);b.sprite(A.tree,104,46);
  boat(b,52,88,26,t/T*Math.PI*2+1);birds(b,t,T,3);return b;}
const C=require('./chars.js').players(),HV=require('./houses.js');
const homeH=HV.kayu().buf;
function dayBack(b,t,T,seed){
  P.sky(b,{cols:[[255,236,200],[252,214,176],[218,206,206],[160,186,218],[110,160,214]],y0:0,y1:72});
  b.blob(150,22,10,[255,240,200],.5,.7);b.blob(150,22,5,[255,250,225],1);
  P.clouds(b,{base:30,h:14,cols:[[168,150,190],[214,190,205],[248,226,210],[255,244,226]],seed,t,T,drift:.5,amount:.9});
  const hill=(base,amp,fr,sd,c)=>{for(let x=0;x<W;x++){const h=Math.round(amp*P.fbm(x*fr,sd,3,sd));for(let k=0;k<=h+6;k++)b.pset(x,base-h+k,c);}};
  hill(72,22,0.02,3,[126,150,190]);hill(72,15,0.03,8,[96,128,150]);hill(74,9,0.05,13,[70,112,100]);
  for(let y=74;y<H;y++)for(let x=0;x<W;x++){const v=0.5-(y-74)/50*0.35+(P.loopNoise(x*0.06,y*0.5,t,T,0.3,3,3)-0.5)*0.5;b.pset(x,y,PAL.water[P.ditherIndex(P.clamp(v+0.1),5,x,y,0.25)]);}
}
function scene3(f=0,N=8){const b=new P.Buf(W,H);dayBack(b,f,N,9);
  boat(b,164,92,30,f/N*Math.PI*2);
  for(let x=0;x<128;x+=16){b.sprite(A.dock,x,70);b.rect(x,86,x+16,92,PAL.wood[1]);b.rect(x,86,x+16,87,PAL.wood[2]);b.rect(x,91,x+16,92,PAL.wood[0]);}
  for(const px of [10,42,74,106]){for(let y=92;y<106;y++)b.rect(px,y,px+4,y+1,PAL.wood[y%3?0:1]);b.rect(px-1,103+Math.round(Math.sin(f/N*Math.PI*2+px)),px+5,104+Math.round(Math.sin(f/N*Math.PI*2+px)),[170,215,240]);}
  b.sprite(C.player[3][f%3===0?0:0],60,62);b.sprite(C.joko[2][0],96,62);
  return b;}
function scene4(){const b=new P.Buf(W,H);
  P.sky(b,{cols:[[255,232,190],[250,208,170],[206,200,208],[150,182,218],[112,160,214]],y0:0,y1:60});
  const gb=new P.Buf(W,H);for(let y=0;y<7;y++)for(let x=0;x<12;x++)gb.sprite(A.grass[(x*3+y*5)%4],x*16,y*16);
  for(let y=56;y<H;y++)for(let x=0;x<W;x++)b.pset(x,y,gb.get(x,y));
  for(let x=0;x<W;x+=22)b.sprite(A.tree,x-6+((x*7)%9),24+((x*3)%5));
  for(let y=84;y<H;y++)for(let x=80;x<112;x++){b.pset(x,y,A.path.get(x%16,y%16));}
  b.sprite(homeH,47,-2);b.sprite(C.player[1][0],91,64);
  tint(b,[255,200,140],0.1);return b;}
module.exports={scene1,scene2,scene3,scene4,bars,boat};
if(require.main===module){
  const sc=[[scene1(0),'FAJAR DI LAUT SAGARA'],[scene2(0),'KAMPUNG ITU MULAI TERLIHAT'],[scene3(0),'PAK JOKO MENYAMBUT DI DERMAGA'],[scene4(),'RUMAH BARU MENUNGGUMU']].map(([b,c])=>{bars(b,c);return b;});
  P.save(P.sheet(sc.map((b,i)=>({buf:b,label:'ADEGAN '+(i+1),scale:3})),{cols:2,gap:8}),'/mnt/user-data/outputs/preview/cutscene_preview.png');
  const T=24,fr=[];for(let i=0;i<T;i++){const b=scene1(i,T);bars(b,'FAJAR DI LAUT SAGARA');fr.push(b);}
  require('fs').writeFileSync('/mnt/user-data/outputs/preview/cutscene_preview.gif',P.gif(fr,{delay:130,scale:3}));
  P.save(P.sheet([{buf:fr[0],label:'F0',scale:2},{buf:fr[6],label:'F6',scale:2},{buf:fr[12],label:'F12',scale:2},{buf:fr[18],label:'F18',scale:2},{buf:fr[23],label:'F23',scale:2},{buf:fr[0],label:'F0',scale:2}],{cols:3,gap:6}),'/home/claude/preview/frames_check.png');
  console.log('done');
}
