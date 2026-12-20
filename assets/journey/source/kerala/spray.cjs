// Compound tropical branch for the outer canopy. Dimensions in texels.
let seed=1782
function r(){seed=seed*16807%2147483647;return seed/2147483647}
console.log('<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768">')
for(let i=0;i<28;i++){
 const a=i*2.399,rad=Math.sqrt(r()),x=384+Math.cos(a)*255*rad,y=356+Math.sin(a)*239*rad
 console.log(`<path d="M380 752 Q${x*.32+260} 424 ${x} ${y}" stroke="#64513a" stroke-width="5" fill="none"/>`)
 for(let j=0;j<58;j++){
  const angle=r()*Math.PI*2,d=100*Math.sqrt(r()),b=.48+.42*r()+.36*(1-y/710),c=[105+40*r(),145+23*r(),45+31*r()].map(n=>Math.round(n*b))
  console.log(`<path transform="translate(${x+Math.cos(angle)*d} ${y+Math.sin(angle)*d}) rotate(${angle*57.3+75+r()*80}) scale(${.56+r()*.6})" fill="rgb(${c})" d="M0 0 Q-22 -21 0 -59 Q21 -16 0 0"/>`)
 }
}
console.log('</svg>')
