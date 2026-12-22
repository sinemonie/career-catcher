"use strict";
/* ============================================================
   UI: objective, HUD, Career-dex, title
   ============================================================ */
const objEl=$("objective"); let lastObj=null;
function objectiveText(){
  const i=zones.findIndex(z=>!z.claimed);
  if(i===-1) return rush.best>0?"Gold Rush best: "+rush.best+". Talk to the miner to beat it.":"Gold Fields open: talk to the miner to play Gold Rush.";
  const z=zones[i], f=found(z), n=z.gems.length;
  if(f<n) return "Explore "+z.name+": "+f+"/"+n+" memories";
  return z.ongoing?"Check the table inside "+z.name:"Claim the "+z.name+" trophy";
}
function updateUI(){
  const show=state.started&&rush.phase==="idle";
  const txt=show?"\u25B6 "+objectiveText():"";
  if(txt!==lastObj){ lastObj=txt; objEl.textContent=txt; objEl.classList.toggle("hidden",!show); }
  const inRush=rush.phase==="play"||rush.phase==="countdown";
  rushHud.classList.toggle("hidden",!inRush);
  if(inRush){ rushTime.textContent="TIME "+(rush.phase==="play"?rush.t:RUSH_SECONDS).toFixed(1); rushScore.textContent="GOLD "+rush.score; }
  let cd="";
  if(rush.phase==="countdown") cd=String(Math.ceil(rush.t)); else if(rush.phase==="play"&&rush.t>RUSH_SECONDS-.6) cd="GO!";
  if(cdEl.textContent!==cd) cdEl.textContent=cd; cdEl.classList.toggle("hidden",!cd);
}
const hud=$("hud");
function updateHUD(){
  hud.innerHTML="";
  zones.forEach((z,i)=>{ const el=document.createElement("div"); const unlocked=zoneUnlocked(i);
    el.className="slot"+(z.claimed?" caught":"")+(unlocked?"":" locked");
    const status=z.claimed?(z.ongoing?"ongoing":"trophy"):(unlocked?found(z)+"/"+z.gems.length:"locked");
    el.innerHTML='<div class="dot" style="background:'+(unlocked?z.accent:"#555")+'"></div><span>'+esc(unlocked?z.name:"???")+" "+status+"</span>";
    hud.appendChild(el); });
  const p=document.createElement("div"); p.id="progress-text";
  const total=zones.reduce((s,z)=>s+z.gems.length,0), got=zones.reduce((s,z)=>s+found(z),0);
  p.textContent=got+"/"+total+" memories"+(explorationDone()?", Gold Rush best "+rush.best:"");
  hud.appendChild(p);
}
const journalEl=$("journal-overlay"), journalList=$("journal-list");
function openJournal(){
  let html="";
  zones.forEach((z,i)=>{ const unlocked=zoneUnlocked(i), f=found(z), n=z.gems.length;
    const status=z.claimed?(z.ongoing?"In progress":"Trophy"):(unlocked?f+"/"+n:"Locked");
    html+='<div class="dex-entry"><div class="dex-row"><span class="dex-dot" style="background:'+(unlocked?z.accent:"#9aa3b2")+'"></span><span>'+esc(unlocked?z.name:"???")+'</span><span class="dex-status">'+status+"</span></div>";
    if(unlocked){ html+='<div class="dex-role">'+esc(z.role)+"</div><ul>";
      z.gems.forEach(g=>{ html+=g.got?"<li>"+esc(g.fact)+"</li>":'<li class="locked">??? (still hidden in the office)</li>'; }); html+="</ul>"; }
    else html+='<div class="dex-role">Explore the previous office to open the road here.</div>';
    html+="</div>"; });
  if(explorationDone()) html+='<div class="dex-foot">Gold Rush best on this device: '+rush.best+"</div>";
  journalList.innerHTML=html; journalEl.classList.remove("hidden"); journalEl.scrollTop=0;
  openModal({ press(b){ if(b==="up"||b==="down") journalEl.scrollTop+=(b==="up"?-24:24); else if(b!=="left"&&b!=="right") closeJournal(); },
    update(dt){ const d=curDir(); if(d==="up"||d==="down") journalEl.scrollTop+=(d==="up"?-1:1)*220*dt; } }); track("careerdex_opened");
}
function closeJournal(){ journalEl.classList.add("hidden"); closeModal(); }
$("journalClose").addEventListener("click",closeJournal);
function startGame(){
  if(state.started) return; state.started=true; closeModal();
  $("intro-overlay").classList.add("hidden"); $("led").classList.remove("off");
  track("game_started");
  say([{title:"West Coast, California",text:"Somewhere between a snowboard company's business plan and an AI video unicorn, a whole career happened. This is that journey."},
       {text:"Step into each office and collect every glowing memory. Each one reveals a piece of what happened there."},
       {text:"Find them all and claim the trophy. Only then will the guard down the road let you through to the next chapter."},
       {text:"D-pad moves, A talks, B goes back, START opens your Career-dex. Growthink is first, just up the road."}]);
}

