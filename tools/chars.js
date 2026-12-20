const {P,PAL}=require('./lib.js');
const hrp=(h,s,l,sh)=>P.hueRamp(4,{hue:h,sat:s,light:l,shift:sh});
function flipX(b){const n=new P.Buf(b.w,b.h);for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const c=b.get(b.w-1-x,y);if(c>>>24)n.pset(x,y,c);}return n;}
function frame(o,dir,fr){ // dir 0 bawah,1 atas,2 kiri,3 kanan
  if(dir===3)return flipX(frame(o,2,fr));
  const b=new P.Buf(16,22);
  const sk=hrp(o.skinHue??24,.5,[.5,.84],18),sh=hrp(o.shirtHue,.5,[.25,.62],25),pa=hrp(o.pantsHue,.35,[.16,.45],20),ha=hrp(o.hairHue,.2,[o.hairL??.08,o.hairL2??.3],15);
  const hatP=hrp(46,.55,[.4,.78],20),skP=o.skirt?hrp(o.skirtHue,.35,[.2,.5],20):null;
  const side=dir===2, back=dir===1;
  const lift=[[0,0],[1,0],[0,1]][fr], arm=[0,1,-1][fr];
  if(!side){
    P.solid(b,[P.cap(6,16,6,20-lift[0],1.6)],pa,{});P.solid(b,[P.cap(10,16,10,20-lift[1],1.6)],pa,{});
    b.rect(4,20-lift[0],8,22-lift[0],PAL.wood[0]);b.rect(8,20-lift[1],12,22-lift[1],PAL.wood[0]);
  }else{
    const d=[0,1.6,-1.6][fr];
    P.solid(b,[P.cap(7-d*0.6,16,7-d,20-(fr===2?1:0),1.6)],pa,{});P.solid(b,[P.cap(9+d*0.6,16,9+d,20-(fr===1?1:0),1.6)],pa,{});
    b.rect(5-d*0.8,20,9-d*0.8,22,PAL.wood[0]);b.rect(8+d*0.8,20,12+d*0.8,22,PAL.wood[0]);
  }
  if(skP)P.solid(b,[P.ell(8,16,side?4:5,3.4)],skP,{});
  P.solid(b,[P.cap(8,10.5,8,15,side?3:3.6,side?2.8:3.2)],sh,{});
  if(!side){P.solid(b,[P.cap(4,10+arm*0.6,4,14+arm*0.6,1.2)],sh,{});P.solid(b,[P.cap(12,10-arm*0.6,12,14-arm*0.6,1.2)],sh,{});b.pset(4,14+Math.round(arm*0.6),sk[2]);b.pset(12,14-Math.round(arm*0.6),sk[2]);}
  else{const ax=8+arm*1.6;P.solid(b,[P.cap(ax,10,ax,14,1.2)],sh,{});b.pset(Math.round(ax),14,sk[2]);}
  const hx=side?7.4:8;
  P.solid(b,[P.ell(hx,5.5,side?3.7:4.2,4.2)],sk,{});
  if(back){P.solid(b,[P.ell(8,4.6,4.6,4.4)],ha,{});}
  else if(side){P.solid(b,[P.ell(8.6,3.1,4.6,2.8)],ha,{});b.rect(8,3,12,7,ha[1]);b.pset(5,6,PAL.wood[0]);b.pset(4,7,sk[0]);}
  else{P.solid(b,[P.ell(8,2.6,4.6,2.2)],ha,{});b.rect(4,3,5,6,ha[1]);b.rect(11,3,12,6,ha[1]);b.pset(6,6,PAL.wood[0]);b.pset(10,6,PAL.wood[0]);b.rect(7,8,10,9,sk[1]);}
  if(o.hat){P.solid(b,[P.ell(8,2,7,2.4)],hatP,{});P.solid(b,[P.ell(8,0.4,3,2.2)],hatP,{});}
  if(o.beard&&!back)b.rect(side?5:6,8,side?8:10,9,PAL.cream[3]);
  if(o.bun)P.solid(b,[P.ell(side?10:8,0.8,2,1.8)],ha,{});
  return P.selout(b,PAL.wood[2],PAL.wood[0]);
}
const defs={
 player:{shirtHue:176,pantsHue:224,hairHue:20},
 joko:{shirtHue:215,pantsHue:35,hairHue:0,hairL:.5,hairL2:.88,hat:true,beard:true,skinHue:22},
 sari:{shirtHue:345,pantsHue:28,hairHue:15,bun:true,skirt:true,skirtHue:28,f:true},
 rina:{shirtHue:275,pantsHue:225,hairHue:8,bun:true,skirt:true,skirtHue:255,f:true},
 dani:{shirtHue:32,pantsHue:212,hairHue:22,beard:false,skinHue:22},
 lila:{shirtHue:52,pantsHue:150,hairHue:345,hairL:.18,hairL2:.45,f:true},
 rafi:{shirtHue:130,pantsHue:205,hairHue:28,skinHue:26},
 wira:{shirtHue:100,pantsHue:30,hairHue:0,hairL:.55,hairL2:.9,beard:true,hat:true,skinHue:22},
 budi:{shirtHue:200,pantsHue:30,hairHue:15,skinHue:22},
 ayu:{shirtHue:170,pantsHue:220,hairHue:10,f:true,skinHue:26},
 tono:{shirtHue:90,pantsHue:35,hairHue:20,hat:true,skinHue:22},
 nina:{shirtHue:0,pantsHue:230,hairHue:12,f:true,skinHue:26},
 hasan:{shirtHue:150,pantsHue:40,hairHue:0,hairL:.4,hairL2:.8,peci:true,beard:true,skinHue:24},
 mira:{shirtHue:300,pantsHue:210,hairHue:28,hairL:.2,hairL2:.5,f:true,skinHue:26},
 gani:{shirtHue:20,pantsHue:210,hairHue:5,skinHue:20},
 yuli:{shirtHue:28,pantsHue:350,hairHue:10,bun:true,skirt:true,skirtHue:350,f:true},
 pakrt:{shirtHue:120,pantsHue:30,hairHue:0,hairL:.5,hairL2:.85,glasses:true,skinHue:24}
};
const set=n=>[0,1,2,3].map(d=>[0,1,2].map(f=>frame(defs[n],d,f)));
module.exports={frame,defs,set,players:()=>Object.fromEntries(Object.keys(defs).map(n=>[n,set(n)]))};
if(require.main===module){
  const items=[];for(const n of ['player','joko','sari']){const s=set(n);for(let d=0;d<4;d++)for(let f=0;f<3;f++)items.push({buf:s[d][f],label:f===0?n.slice(0,3).toUpperCase()+d:'',scale:4});}
  P.save(P.sheet(items,{cols:12,gap:4}),'/mnt/user-data/outputs/preview/karakter.png');console.log(set('player')[0][0].w,set('player')[0][0].h);
}
