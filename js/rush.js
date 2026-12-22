"use strict";
/* ============================================================
   GOLD RUSH
   ============================================================ */
const cdEl=$("countdown"), rushHud=$("rush-hud"), rushTime=$("rush-time"), rushScore=$("rush-score");
function startRush(){ rush.phase="countdown"; rush.t=3; rush.score=0; rush.nuggets=[]; clearDirs(); track("gold_rush_started",{best:rush.best}); }
function spawnNugget(){
  const vl=Math.ceil(cam.x/TILE), vr=Math.floor((cam.x+VIEW_W)/TILE)-1;
  const x0=Math.max(FIELD_X0+1,vl), x1=Math.min(FIELD_X1,vr); if(x1<x0) return;
  for(let tries=0;tries<50;tries++){
    const x=x0+Math.floor(Math.random()*(x1-x0+1)), y=1+Math.floor(Math.random()*6);
    if(worldBlocked(x,y)||(x===P.x&&y===P.y)||rush.nuggets.some(n=>n.x===x&&n.y===y)) continue;
    if(Math.abs(x-P.x)+Math.abs(y-P.y)<2) continue;
    rush.nuggets.push({x,y,v:Math.random()<.15?3:1,born:clock}); return;
  }
}
function collectNugget(){ const i=rush.nuggets.findIndex(n=>n.x===P.x&&n.y===P.y); if(i<0) return;
  const n=rush.nuggets.splice(i,1)[0]; rush.score+=n.v;
  burst((n.x+.5)*TILE,(n.y+.5)*TILE,C.gold,n.v>1?18:10); floaters.push({x:(n.x+.5)*TILE,y:n.y*TILE,text:"+"+n.v,t:0}); }
function updateRush(dt){
  if(rush.phase==="countdown"){ rush.t-=dt; if(rush.t<=0){ rush.phase="play"; rush.t=RUSH_SECONDS; } }
  else if(rush.phase==="play"){ rush.t-=dt; while(rush.nuggets.length<RUSH_NUGGETS){ const b=rush.nuggets.length; spawnNugget(); if(rush.nuggets.length===b) break; }
    if(rush.t<=0){ rush.t=0; endRush(); } }
}
function endRush(){
  rush.phase="done"; rush.nuggets=[]; clearDirs();
  const newBest=rush.score>rush.best; if(newBest){ rush.best=rush.score; saveBest(rush.best); }
  track("gold_rush_finished",{score:rush.score,best:rush.best,new_best:newBest}); submitScoreToLeaderboard(rush.score); updateHUD();
  say([{title:"Time!",text:"You grabbed "+rush.score+" gold."+(newBest?" That's a new best!":" Your best is "+rush.best+".")},
       {title:"Miner",text:"Talk to me again whenever you want another go."}],()=>{ rush.phase="idle"; updateHUD(); });
}

