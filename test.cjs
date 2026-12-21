"use strict";
const a = require("node:assert/strict");
const {topWeighted} = require("./weighted-quantile.cjs");
function oracle(groups,n,d){
  const xs=groups.flatMap(g=>g.scores.map((s,j)=>[s,BigInt(g.weights[j])*g.multiplier]));
  xs.sort((a,b)=>a[0]===b[0]?0:a[0]<b[0]?1:-1);
  let m=0n, left=n,z=0n,t=null;
  for(const [s,w] of xs){
    m+=w;const take=left<d*w?left:d*w;
    if(take){t=s;z+=BigInt(s)*take;left-=take;}
  }
  a.equal(left,0n);
  return [t,z,m];
}
let seed=64144517;
const r=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%n;};
const M=Number.MAX_SAFE_INTEGER;
for(let k=0;k<1600;k++){
  const g=Array.from({length:1+r(9)},()=>({
    multiplier:k%3===0?(1n<<BigInt(r(150)))+BigInt(r(37)):BigInt(r(17)),
    scores:Array.from({length:1+r(37)},()=>k%7===0?M-r(100000):k%11===0?2**r(53):r(10000000))
  }));
  for(const b of g)b.weights=b.scores.map(()=>r(1777));
  const m=g.reduce((s,b)=>s+BigInt(b.weights.reduce((a,b)=>a+b,0))*b.multiplier,0n);
  const d=1n+BigInt(r(991)),q=k%17===0?0n:k%23===0?1n:k%29===0?d*m:(d*m*BigInt(r(1001)))/1000n;
  const n=q>d*m?d*m:q,x=topWeighted(g,n,d);
  a.deepEqual([x.threshold,x.integralNumerator,x.totalWeight],oracle(g,n,d));
  if(x.threshold!==null)a(x.strictWeight*d<n&&n<=(x.strictWeight+x.thresholdWeight)*d);
}
const edge=topWeighted([{scores:[0,M],weights:[M-1,1],multiplier:1n<<125n}],1n,1n<<150n);
a.equal(edge.threshold,M);
a.equal(edge.integralNumerator,BigInt(M));
a.throws(()=>topWeighted([{scores:[1,2],weights:[M,1]}],1n),RangeError);
a.throws(()=>topWeighted([{scores:[1],weights:[1]}],2n),RangeError);
a.throws(()=>topWeighted([{scores:[-1],weights:[1]}],1n),TypeError);
console.log("1600 seeded exact sorting-oracle comparisons plus all boundary and input checks passed");
