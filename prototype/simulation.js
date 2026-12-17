// Robots qui jouent une partie entière sans interface. Lancer : node prototype/simulation.js
// run(1) = pistes bien agencées, run(0) = pistes au hasard.
const fs=require('fs');const s=fs.readFileSync(require('path').join(__dirname,'index.html'),'utf8');
const eng=s.split('/*ENGINE*/')[1].split('/*END*/')[0];
new Function(eng+`
function run(skill,log){const S=fresh();let lastBuy=0,n=0,marks=[],redo=0;const M=t=>marks.push((S.t/60).toFixed(1)+' '+t);
 const pat=()=>{const n=S.tracks.length,c=cap(S);S.tracks=skill?canon(n,c):Array.from({length:n},(_,i)=>{const t=Array(16).fill(null);for(let j=0;j<c;j++)t[(i*3+Math.floor(j*16/c)+(Math.random()*3|0))%16]=['D','F','J','D','F','K'][Math.random()*(n>2?6:5)|0];return t});S.flags.looped=1};
 let hands=0,ag=0;
 while(S.t<5400&&S.gave.length<7){tick(S,.05);n++;
  if(!S.gave.includes('pads')&&S.act===1&&(S.tracks.length<2)&&n%10===0&&S.heat<75){press(S,S.pieces>=4?'J':S.brut>=2?'F':'D')}
  if(S.tracks.length&&S.tracks.some(t=>!t.some(Boolean)||t.filter(Boolean).length<cap(S))&&S.t>redo&&!S.gave.includes('rec')){redo=S.t+25;pat()}
  if(n%40===0&&!S.lock){
   if(!S.tracks.length){if(buy(S,'rec')){S.flags.K=1;M('rec')}}
   else{const want=S.act===1&&S.tracks.length>=3&&S.cr>CFG.delegCost?['deleg']:S.act===2&&S.agents.length>=3&&S.cr>CFG.giveCost?['renon']:Object.keys(UP).filter(k=>avail(S,k)&&!UP[k].pj).sort((a,b)=>cost(S,a)-cost(S,b));
    if(!S.gave.includes('shop')||want[0]==='renon'){const k=want[0];const save=S.act===1?CFG.delegCost:S.act===2?CFG.giveCost:giveCost(S);if(k&&S.cr>=cost(S,k)&&(UP[k].pj||cost(S,k)<save*.35)&&buy(S,k)&&['piste','deleg','agent','renon'].includes(k))M(k+' r='+fmt(S.rate))}
    if(S.act===3&&S.cr>=giveCost(S)){const o=['col','num','heat','pads','rec','shop','rep'].filter(k=>!S.gave.includes(k));if(giveUp(S,o[0]))M('-'+o[0]+' r='+fmt(S.rate))}}
   if(S.act>1&&!S.gave.includes('rep')){if(S.t-ag>60&&S.att>=2&&bpNow(S)>S.bp*1.15){spread(S);ag=S.t}else if(S.att>=2){const i=S.agents.map(g=>g.e).reduce((m,e,i,a)=>e<a[m]?i:m,0);if(S.agents[i]&&S.agents[i].e<.8)fix(S,i)}}
  }
  ev=[]}
 console.log((skill?'ACCORDS':'HASARD')+' fin '+(S.t/60).toFixed(1)+' min, surchauffes '+S.jams+' gave '+S.gave.length+' act '+S.act+' rate '+fmt(S.rate)+' ups '+JSON.stringify(S.ups));console.log('  '+marks.join(' | '))}
const fmt=x=>x>1e4?(x/1e3).toFixed(0)+'k':x.toFixed(1);
run(1);run(1);run(0);run(0);
for(const a of[2,3]){const S=jump(a);console.log('jump',a,fmt(S.rate),'bp',fmt(S.bp),S.agents.length,'heat',S.heat.toFixed(0),'jams',S.jams)}
`)();
