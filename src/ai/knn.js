'use strict';
// KNN distance anomaly detection (not supervised classification).
const K=5, MIN_REFERENCE=20, QUANTILE=.95, SCALE=60;
function valid(p){return p&&Number.isFinite(p.arrival)&&p.arrival>=0&&p.arrival<1440&&Number.isFinite(p.duration)&&p.duration>=0&&p.duration<=1440;}
function distance(a,b){if(!valid(a)||!valid(b))throw Error('Fitur KNN tidak valid');return Math.hypot((a.arrival-b.arrival)/SCALE,(a.duration-b.duration)/SCALE);}
function score(p,reference,omit=-1){const d=reference.filter((_,i)=>i!==omit).map(q=>distance(p,q)).sort((a,b)=>a-b);if(d.length<K)throw Error('Referensi kurang');return d.slice(0,K).reduce((s,x)=>s+x,0)/K;}
function analyze(reference,targets){if(!reference.every(valid)||!targets.every(valid))throw Error('Fitur tidak valid');if(reference.length<MIN_REFERENCE)return {threshold:null,points:targets.map(p=>({...p,score:null,result:'insufficient'}))};const loo=reference.map((p,i)=>score(p,reference,i)).sort((a,b)=>a-b);const threshold=loo[Math.ceil(QUANTILE*loo.length)-1];return {threshold,points:targets.map(p=>{const s=score(p,reference);return {...p,score:s,result:s>threshold+1e-12?'unusual':'reference'};})};}
module.exports={K,MIN_REFERENCE,QUANTILE,SCALE,distance,score,analyze};
