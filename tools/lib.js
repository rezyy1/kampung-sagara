const P = require('/home/claude/codixel/codixel-main/core/pixel.js');
const hr = (n,h,s,l,sh)=>P.hueRamp(n,{hue:h,sat:s,light:l,shift:sh??35});
const PAL = {
  grass: hr(5,108,.42,[.22,.6],40), sand: hr(5,42,.38,[.52,.86],25), water: hr(5,204,.45,[.3,.74],35),
  dirt: hr(5,28,.33,[.22,.58],30), wood: hr(5,28,.4,[.2,.6],30), roof: hr(5,10,.5,[.2,.56],30),
  leaf: hr(6,112,.45,[.15,.56],45), stone: hr(5,215,.12,[.25,.7],30), cream: hr(4,45,.35,[.55,.9],20),
  coral: hr(4,350,.5,[.3,.7],25), yellow: hr(3,48,.7,[.45,.75],20), soil: hr(5,22,.38,[.14,.42],25)
};
// noise yang bisa disambung (tileable) pada periode 16
const wn=(x,y,s=0,p=16)=>{const f=(a,b)=>P.fbm(a*0.35,b*0.35,3,s);const u=x%p,v=y%p;return (f(u,v)*(p-u)*(p-v)+f(u-p,v)*u*(p-v)+f(u,v-p)*(p-u)*v+f(u-p,v-p)*u*v)/(p*p);};
module.exports={P,PAL,wn,hr};
