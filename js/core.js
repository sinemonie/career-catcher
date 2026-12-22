"use strict";
/* ============================================================
   STATE
   ============================================================ */
const state={ started:false };
let mode="world", room=null, clock=0, walkClock=0, bumpLock=false;
const flags={ firstRoom:false, london:false, fieldIntro:false };
const P={ x:3, y:ROAD_Y, fx:3, fy:ROAD_Y, t:1, moving:false, facing:"right" };
const cam={ x:0 };
const DV={ up:[0,-1], down:[0,1], left:[-1,0], right:[1,0] };
let particles=[], floaters=[];
const rush={ phase:"idle", t:0, score:0, nuggets:[], best:loadBest() };
/* The one thing currently holding the controls instead of the hero (title menu, Career-dex, a catch,
   the ending). Shape: { press(btn), release(dir)?, update(dt)?, render()? }
   btn is up/down/left/right/a/b/start/select. render() replaces the canvas scene when present. */
const modal={ cur:null };
function openModal(m){ modal.cur=m; clearDirs(); }
function closeModal(){ modal.cur=null; clearDirs(); }
const fade={ a:0, dir:0, cb:null, after:null };

/* ============================================================
   DIALOGUE (Pokémon-style box, typewriter text)
   ============================================================ */
const dlgEl=$("dialog"), dlgTitle=$("dialog-title"), dlgText=$("dialog-text"), dlgNext=$("dialog-next");
const dlg={ open:false, queue:[], cur:null, shown:0, onDone:null, lastShown:-1 };
function say(msgs,onDone){
  dlg.queue=msgs.map(m=>typeof m==="string"?{text:m}:m); dlg.onDone=onDone||null; dlg.open=true;
  dlgEl.classList.remove("hidden"); clearDirs(); nextMsg();
}
function nextMsg(){ if(!dlg.queue.length){ closeDlg(); return; } dlg.cur=dlg.queue.shift(); dlg.shown=0; dlg.lastShown=-1; 
  const t=dlg.cur.title||""; dlgTitle.textContent=t.replace(" \u2605",""); dlgTitle.classList.toggle("star",t.includes("\u2605"));
  renderDlg(); }
function renderDlg(){ const n=Math.floor(dlg.shown); if(n===dlg.lastShown) return; dlg.lastShown=n; if(n%3===1) sfx("talk");
  dlgText.textContent=dlg.cur.text.slice(0,n); dlgNext.style.visibility=n>=dlg.cur.text.length?"visible":"hidden"; }
function advance(){ if(!dlg.open) return; if(dlg.shown<dlg.cur.text.length){ dlg.shown=dlg.cur.text.length; renderDlg(); return; } sfx("select"); nextMsg(); }
function closeDlg(){ dlg.open=false; dlgEl.classList.add("hidden"); const cb=dlg.onDone; dlg.onDone=null; if(cb) cb(); }
function updateDialog(dt){ if(dlg.open&&dlg.cur&&dlg.shown<dlg.cur.text.length){ dlg.shown=Math.min(dlg.cur.text.length,dlg.shown+dt*TYPE_SPEED); renderDlg(); } }
dlgEl.addEventListener("click",advance);

/* ============================================================
   INPUT
   ============================================================ */
const dirStack=[];
function pressDir(d){ if(modal.cur&&!dlg.open) modal.cur.press(d); if(!dirStack.includes(d)) dirStack.push(d); }
function releaseDir(d){ if(modal.cur&&modal.cur.release) modal.cur.release(d); const i=dirStack.indexOf(d); if(i>=0) dirStack.splice(i,1); if(!dirStack.length) bumpLock=false; }
function clearDirs(){ dirStack.length=0; bumpLock=false; }
const curDir=()=>dirStack[dirStack.length-1]||null;
const KEYDIR={ ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right" };
window.addEventListener("keydown",e=>{
  /* links and buttons marked .native keep their normal keyboard behaviour */
  if((e.code==="Enter"||e.code==="Space")&&e.target.closest&&e.target.closest(".native")) return;
  if(KEYDIR[e.code]){ e.preventDefault(); if(!e.repeat) pressDir(KEYDIR[e.code]); return; }
  if(e.repeat) return;
  if(e.code==="Space"||e.code==="KeyZ"||e.code==="KeyJ"){ e.preventDefault(); pressA(); }
  else if(e.code==="KeyX"||e.code==="KeyK"||e.code==="Escape"||e.code==="Backspace"){ e.preventDefault(); pressB(); }
  else if(e.code==="Enter"){ e.preventDefault(); pressStart(); }
  else if(e.code==="ShiftLeft"||e.code==="ShiftRight"){ pressSelect(); }
});
window.addEventListener("keyup",e=>{ if(KEYDIR[e.code]) releaseDir(KEYDIR[e.code]); });
function bindHold(el,dir){
  const on=e=>{ e.preventDefault(); pressDir(dir); }, off=e=>{ e.preventDefault(); releaseDir(dir); };
  el.addEventListener("touchstart",on,{passive:false}); el.addEventListener("touchend",off,{passive:false});
  el.addEventListener("touchcancel",off,{passive:false}); el.addEventListener("mousedown",on);
  el.addEventListener("mouseup",off); el.addEventListener("mouseleave",off);
}
["up","down","left","right"].forEach(d=>bindHold(document.querySelector("#dpad ."+d),d));
$("btnA").addEventListener("click",()=>pressA());
$("btnB").addEventListener("click",()=>pressB());
$("btnStart").addEventListener("click",()=>pressStart());
$("btnSelect").addEventListener("click",()=>pressSelect());

function canControl(){ return state.started&&!dlg.open&&!modal.cur&&fade.dir===0&&rush.phase!=="countdown"&&rush.phase!=="done"; }
/* every button goes: dialogue first, then whichever modal is open, then the hero */
function pressA(){ if(dlg.open) return advance(); if(modal.cur) return modal.cur.press("a");
  if(canControl()&&!P.moving){ const [dx,dy]=DV[P.facing]; interactAt(P.x+dx,P.y+dy); } }
function pressB(){ if(dlg.open) return advance(); if(modal.cur) return modal.cur.press("b"); }
function pressStart(){ if(dlg.open) return; if(modal.cur) return modal.cur.press("start");
  if(!state.started||fade.dir!==0||rush.phase!=="idle") return; openJournal(); }
function pressSelect(){ if(dlg.open) return; if(modal.cur) return modal.cur.press("select");
  if(!state.started||rush.phase!=="idle") return;
  say([{title:"How to play",text:"Move with the D-pad or arrow keys. A (Z or Space) talks and confirms. B (X or Esc) goes back."},
       {title:"How to play",text:"Find every memory in an office, claim its trophy, and the guard down the road lets you through. The golden memory in each office is a quick challenge with a star to win. START (Enter) opens your Career-dex."}]); }

/* ============================================================
   MOVEMENT + INTERACTION
   ============================================================ */
function roomChar(x,y){ const row=room&&room.room[y]; return row?(row[x]||" "):" "; }
function roomWalkable(x,y){ const c=roomChar(x,y); return (c==="."||c==="*"||c==="M")&&!npcAt(room,x,y); }
function tryStep(dir){
  P.facing=dir; const nx=P.x+DV[dir][0], ny=P.y+DV[dir][1];
  const fenced=rush.phase==="play"&&nx<FIELD_X0;   // no wandering off mid Gold Rush
  const free=!fenced&&(mode==="world"?!worldBlocked(nx,ny):roomWalkable(nx,ny));
  if(!free){ if(!bumpLock&&interactAt(nx,ny)) bumpLock=true; return false; }
  P.fx=P.x; P.fy=P.y; P.x=nx; P.y=ny; P.t=0; P.moving=true; return true;
}
function renderPos(){ const t=P.moving?P.t:1; return { x:P.fx+(P.x-P.fx)*t, y:P.fy+(P.y-P.fy)*t }; }
function updatePlayer(dt){
  if(P.moving){ walkClock+=dt; P.t+=dt/STEP_TIME;
    if(P.t>=1){ const extra=P.t-1; P.t=1; P.moving=false; P.fx=P.x; P.fy=P.y; onArrive();
      if(canControl()){ const d=curDir(); if(d&&tryStep(d)) P.t=Math.min(extra,.9); } }
    return; }
  if(canControl()){ const d=curDir(); if(d) tryStep(d); }
}
function interactAt(x,y){
  if(rush.phase==="play") return false;
  if(mode==="room"){ const n=npcAt(room,x,y); if(n){ interactNPC(n); return true; } if(roomChar(x,y)==="T"){ interactTable(room); return true; } return false; }
  for(const g of GATES){ const p=guardPos(g); if(p.x===x&&p.y===y){ interactGuard(g); return true; } }
  if(x===MINER.x&&y===MINER.y){ interactMiner(); return true; }
  const s=signAt(x,y); if(s){ say(s.msgs()); return true; }
  return false;
}
function onArrive(){
  if(mode==="world"){
    const z=doorAt(P.x,P.y); if(z){ enterBuilding(z); return; }
    if(rush.phase==="play") collectNugget();
    if(P.x>=35&&!flags.london){ flags.london=true; say([{title:"London, UK",text:"Across the pond! Chapters three and four of the career happened here."}]); }
    if(P.x>=FIELD_X0&&!flags.fieldIntro){ flags.fieldIntro=true; say([{title:"Gold Fields",text:"Gold keeps popping up out here. Talk to the miner to start a Gold Rush."}]); }
    return;
  }
  if(roomChar(P.x,P.y)==="M"){ exitBuilding(); return; }
  const g=room.gems.find(g=>!g.got&&g.x===P.x&&g.y===P.y);
  if(!g) return;
  if(g.catch) startCatch(room,g,clean=>{ g.star=g.star||clean; collectMemory(g); });
  else collectMemory(g);
}
function collectMemory(g){
  g.got=true; const f=found(room), n=room.gems.length;
  burst((g.x+.5)*TILE,(g.y+.4)*TILE,g.star?C.gold:room.accent,g.star?26:16); sfx(g.star?"star":"gem");
  const msgs=[{title:"Memory "+f+" of "+n+(g.star?" \u2605":""),text:g.fact}];
  if(f===n) msgs.push({text:room.ongoing?"That's every memory in this office. Something is waiting at the table.":"That's every memory in this office! A trophy has appeared on the table."});
  track("memory_found",{office:room.name,found:f,total:n}); updateHUD(); saveGame(); say(msgs);
}
function enterBuilding(z){
  startFade(()=>{ mode="room"; room=z; Object.assign(P,{x:6,y:7,fx:6,fy:7,t:1,moving:false,facing:"up"}); particles=[]; floaters=[];
    fade.after=()=>{ if(z.visited) return; z.visited=true;
      const msgs=[{title:z.name,text:z.intro}];
      if(!flags.firstRoom){ flags.firstRoom=true; msgs.push({text:"Walk over the glowing memories to collect them. The red mat by the door takes you back outside."}); }
      msgs.push({text:"Memories in this office: "+found(z)+" of "+z.gems.length+"."}); say(msgs); };
  });
  sfx("door"); track("office_entered",{office:z.name});
}
function exitBuilding(){ const z=room;
  startFade(()=>{ mode="world"; room=null; Object.assign(P,{x:z.worldX,y:ROAD_Y,fx:z.worldX,fy:ROAD_Y,t:1,moving:false,facing:"down"}); particles=[]; floaters=[]; }); }
function interactTable(z){
  const f=found(z), n=z.gems.length;
  if(f<n){ say([{text:"The trophy stand is empty. Find "+(n-f)+" more memor"+(n-f===1?"y":"ies")+" in this office first."}]); return; }
  if(z.claimed){ say([{text:z.ongoing?"The stand is still empty. The adventure is ongoing.":"The "+z.name+" trophy gleams on the table."}]); return; }
  z.claimed=true; updateHUD(); saveGame(); sfx("trophy");
  burst(6.5*TILE,4*TILE,C.gold,26);
  const gi=zones.indexOf(z), msgs=[];
  msgs.push({title:z.ongoing?"To be continued":z.name+" trophy",text:z.claimFlavor});
  if(gi<zones.length-1){ msgs.push({text:"The guard east of "+z.name+" has stepped aside. The road to "+GATES[gi].next+" is open!"}); }
  else { msgs.push({title:"Exploration complete",text:"Every office explored. The Gold Fields east of Synthesia have opened up. Talk to the miner there to play Gold Rush."});
         msgs.push({text:"Press START any time to look back through your Career-dex."}); track("exploration_complete"); }
  track(z.ongoing?"chapter_ongoing_viewed":"trophy_claimed",{office:z.name}); track("gate_opened",{gate:gi,next:GATES[gi].next});
  say(msgs,()=>{ sfx("gate"); if(explorationDone()) openEnding("finish"); });
}
function interactGuard(g){
  const z=zones[g.zone];
  if(z.claimed){ say([{title:"Guard",text:g.zone===3?"The Gold Fields are open. Go and try the Gold Rush!":"The road's open. Good luck at "+g.next+"!"}]); return; }
  const f=found(z), n=z.gems.length;
  const tail=f<n?(z.name+" memories found: "+f+" of "+n+". Keep searching the office.")
                :(z.ongoing?"You've found every memory. Check the table inside "+z.name+".":"You've found every memory. Claim the trophy inside "+z.name+"!");
  say([{title:"Guard",text:"Halt! The road to "+g.next+" opens once you've explored all of "+z.name+"."},{title:"Guard",text:tail}]);
  track("gate_blocked",{gate:g.zone,found:f,total:n});
}
function interactMiner(){
  if(rush.phase!=="idle") return;
  say(minerIntro(),startRush);
}

