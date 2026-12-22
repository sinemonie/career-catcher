"use strict";
/* ============================================================
   GOLD RUSH
   Trophies double as powers: Growthink = combo multiplier, cPrime = extra seconds,
   Algolia = nuggets in the 8 tiles around you jump into your pocket.
   ============================================================ */
const cdEl=$("countdown");
const RUSH_EXTRA=3, COMBO_CAP=3, COMBO_WINDOW=1.2, RUSH_BEAT=1.2;
const BIG_EVERY=2.5;            // a big nugget appears 1s in, then on this beat: same number every run
rush.combo=1; rush.comboT=0; rush.bigs=0; rush.beat=0;

const hasPower=key=>zones.some(z=>z.key===key&&z.claimed);
const rushDuration=()=>RUSH_SECONDS+(hasPower("cprime")?RUSH_EXTRA:0);

let minerMet=false;
function minerIntro(){
  const lines=[{title:"Miner",text:"Gold's popping up all over the fields! Grab as many nuggets as you can in "+rushDuration()+" seconds."}];
  if(!minerMet){
    const powers=[];
    if(hasPower("growthink")) powers.push(["Compound interest","Your Growthink trophy. Quick grabs in a row pay up to triple."]);
    if(hasPower("cprime")) powers.push(["Sprint extension","Your cPrime trophy. "+RUSH_EXTRA+" more seconds on the clock."]);
    if(hasPower("algolia")) powers.push(["Instant search","Your Algolia trophy. Gold right beside you comes to you."]);
    if(powers.length) lines.push({title:"Miner",text:"Those trophies of yours are good luck out here."});
    powers.forEach(([title,text])=>lines.push({title,text}));
    minerMet=true;
  }
  lines.push({title:"Miner",text:"Big nuggets are worth 3. Your best on this device: "+rush.best+". Ready? Go!"});
  return lines;
}

function startRush(){
  Object.assign(rush,{phase:"countdown",t:3,score:0,nuggets:[],combo:1,comboT:0,bigs:0,beat:0});
  clearDirs(); sfx("count"); track("gold_rush_started",{best:rush.best});
}
/* Pick the best of all free tiles on screen: a few steps from the player and apart from other gold.
   A little randomness keeps the layout fresh without making one run luckier than the next. */
function spawnNugget(big){
  const cx=clamp((P.x+.5)*TILE-VIEW_W/2,0,WORLD_COLS*TILE-VIEW_W);
  const x0=Math.max(FIELD_X0+1,Math.ceil(cx/TILE)), x1=Math.min(FIELD_X1,Math.floor((cx+VIEW_W)/TILE)-1);
  const ideal=big?5:4; let best=null, bestCost=Infinity;
  for(let x=x0;x<=x1;x++) for(let y=1;y<=6;y++){
    const d=Math.abs(x-P.x)+Math.abs(y-P.y);
    if(d<3||worldBlocked(x,y)) continue;
    let gap=9; rush.nuggets.forEach(n=>{ gap=Math.min(gap,Math.abs(x-n.x)+Math.abs(y-n.y)); });
    if(!gap) continue;
    const cost=Math.abs(d-ideal)+Math.max(0,3-gap)*3+Math.random()*.9;
    if(cost<bestCost){ bestCost=cost; best={x,y}; }
  }
  if(!best) return false;
  rush.nuggets.push({x:best.x,y:best.y,v:big?3:1,born:clock}); return true;
}
function collectNugget(){
  const reach=hasPower("algolia")?1:0;
  const near=n=>Math.abs(n.x-P.x)+Math.abs(n.y-P.y);
  const hits=rush.nuggets.filter(n=>Math.abs(n.x-P.x)<=reach&&Math.abs(n.y-P.y)<=reach).sort((a,b)=>near(a)-near(b));
  hits.forEach(n=>{
    rush.nuggets.splice(rush.nuggets.indexOf(n),1);
    if(hasPower("growthink")){ rush.combo=rush.comboT>0?Math.min(COMBO_CAP,rush.combo+1):1; rush.comboT=COMBO_WINDOW; }
    const pts=n.v*rush.combo, x=(n.x+.5)*TILE, y=(n.y+.5)*TILE; rush.score+=pts;
    burst(x,y,C.gold,n.v>1?18:10); sfx(n.v>1?"bigcoin":"coin");
    floaters.push({x,y:Math.max(26,n.y*TILE+8),text:"+"+pts,t:-.3,big:n.v>1});
  });
}
/* Score pop-ups: gold on a full ink outline, solid for most of their life so the points can be read. */
function drawFloaters(){
  ctx.textAlign="center";
  floaters.forEach(f=>{
    ctx.globalAlpha=clamp((.8-f.t)/.3,0,1); ctx.font=(f.big?24:16)+"px "+FONT;
    const x=Math.round(f.x), y=Math.round(f.y);
    ctx.fillStyle=C.out; for(let i=-2;i<=2;i+=2) for(let j=-2;j<=2;j+=2) if(i||j) ctx.fillText(f.text,x+i,y+j);
    ctx.fillStyle=C.gold; ctx.fillText(f.text,x,y);
  });
  ctx.globalAlpha=1; ctx.textAlign="left";
}
function updateRush(dt){
  if(rush.phase==="countdown"){
    const before=Math.ceil(rush.t); rush.t-=dt;
    if(rush.t<=0){ rush.phase="play"; rush.t=rushDuration(); sfx("go"); }
    else if(Math.ceil(rush.t)<before) sfx("count");
  }
  else if(rush.phase==="play"){
    rush.t-=dt;
    if(rush.comboT>0){ rush.comboT-=dt; if(rush.comboT<=0){ rush.comboT=0; rush.combo=1; } }
    if(rush.t<=0){ rush.t=0; endRush(); return; }
    const small=()=>rush.nuggets.filter(n=>n.v===1).length;
    while(small()<RUSH_NUGGETS-1&&spawnNugget(false)){}
    const bigAt=1+rush.bigs*BIG_EVERY;
    if(rushDuration()-rush.t>=bigAt&&bigAt<=rushDuration()-1.5&&spawnNugget(true)) rush.bigs++;
  }
  else if(rush.phase==="done"&&rush.beat>0){ rush.beat-=dt; if(rush.beat<=0) showRushResult(); }
}
/* time's up: freeze for a beat so a button still being mashed can't skip the result */
function endRush(){
  rush.phase="done"; rush.beat=RUSH_BEAT; rush.combo=1; rush.comboT=0; clearDirs(); sfx("timeup");
  rush.newBest=rush.score>rush.best; if(rush.newBest){ rush.best=rush.score; saveBest(rush.best); }
  track("gold_rush_finished",{score:rush.score,best:rush.best,new_best:rush.newBest}); submitScoreToLeaderboard(rush.score); updateHUD();
}
function showRushResult(){
  rush.nuggets=[];
  say([{title:"Time!",text:"You grabbed "+rush.score+" gold."+(rush.newBest?" That's a new best!":" Your best is "+rush.best+".")},
       {title:"Miner",text:"Talk to me again whenever you want another go."}],()=>{ rush.phase="idle"; updateHUD(); });
}
