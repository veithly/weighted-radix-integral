'use strict';
const assert = require('node:assert/strict');
const {topWeighted}=require('./weighted-quantile.cjs');
const M=Number.MAX_SAFE_INTEGER;
let nTests=0;
function sortCheck(gs,n,d){
 const rows=[];
 for(const g of gs)for(let i=0;i<g.scores.length;i++){
   const m=BigInt(g.weights[i])*BigInt(g.multiplier??1);
   if(m)rows.push([g.scores[i],m]);
 }
 rows.sort(([a],[b])=>a===b?0:a>b?-1:1);
 let remain=n, z=0n,t=null, total=0n;
 for(const [score,m] of rows){
   total+=m;
   const take=remain>=m*d?m*d:remain;
   if(take){t=score;z+=take*BigInt(score);remain-=take;}
 }
 assert.equal(remain,0n);
 const strict=t===null?0n:rows.filter(r=>r[0]>t).reduce((a,r)=>a+r[1],0n);
 const tie=t===null?0n:rows.filter(r=>r[0]===t).reduce((a,r)=>a+r[1],0n);
 assert.deepEqual(topWeighted(gs,n,d),{threshold:t,integralNumerator:z,denominator:d,totalWeight:total,strictWeight:strict,thresholdWeight:tie});
 nTests++;
}
for(let t=0;t<8;t++){
 const g=[{scores:[2,0,2,1],weights:[t,1,2,3]},
          {scores:[1,0,2,2],weights:[2,1,2,0], multiplier:BigInt(t%4)}];
 const total=g.reduce((a,b)=>a+b.weights.reduce((s,x)=>s+BigInt(x),0n)*BigInt(b.multiplier??1),0n);
 for(let d=1n;d<=5n;d++)for(let n=0n;n<=d*total;n++)sortCheck(g,n,d);
}
const edgeScores=[0,1,15,16,17,2**48-1,2**48,2**52-1,2**52,2**52+1,M-16,M-15,M-1,M];
for(const s of edgeScores){
 const g=[{scores:new Float64Array([0,s,M]),weights:new Float64Array([M-3,1,2]),multiplier:2n**233n},
          {scores:[s,s,1],weights:[7,13,19],multiplier:2n**100n+3137n},
          {scores:[M],weights:[M],multiplier:0n}];
 const d=3n**113n+7n, t=BigInt(M)*g[0].multiplier+39n*g[1].multiplier;
 for(const n of [0n,1n,d,2n*d*g[0].multiplier,2n*d*g[0].multiplier+1n,t*d-1n,t*d])sortCheck(g,n,d);
}
sortCheck([],0n,173n);
sortCheck([{scores:[M,0],weights:[0,0]}],0n,1n);
sortCheck([{scores:[M],weights:[M],multiplier:0}],0n,1n);
for (const bad of [undefined,()=>[],{[Symbol.iterator]:function*(){}}]) assert.throws(()=>topWeighted(bad,0n),TypeError);
assert.throws(()=>topWeighted([],1n),RangeError);
assert.throws(()=>topWeighted([],0n,0n),RangeError);
assert.throws(()=>topWeighted([],0n,-1n),TypeError);
assert.throws(()=>topWeighted([],-1n,1n),TypeError);
assert.throws(()=>topWeighted([],2**53,1n),TypeError);
assert.throws(()=>topWeighted([{scores:[1],weights:[2**53]}],0n),TypeError);
assert.throws(()=>topWeighted([{scores:[2**53],weights:[1]}],0n),TypeError);
assert.throws(()=>topWeighted([{scores:[1,2],weights:[M,1]}],0n),RangeError);
assert.throws(()=>topWeighted([{scores:[1,2],weights:[1]}],0n),TypeError);
assert.throws(()=>topWeighted([{scores:[NaN],weights:[1]}],0n),TypeError);
console.log(nTests+' independent quota/edge sorting-oracle comparisons and explicit contract tests passed');
