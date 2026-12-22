"use strict";
/* ============================================================
   UI: status strip, console size, Career-dex, start
   ============================================================ */
/* status strip above the canvas: badges, objective, total; the timer and score during a Gold Rush */
const stripEl=$("strip"), hudEl=$("hud"), objEl=$("objective"), totalEl=$("total"), cdBox=$("countdown");
const setText=(el,t)=>{ if(el.textContent!==t) el.textContent=t; };
document.documentElement.style.setProperty("--star","url("+SPR.star.toDataURL()+")");
function objectiveText(){
  if(!state.started) return "Press START";
  const i=zones.findIndex(z=>!z.claimed);
  if(i===-1) return rush.best>0?"Gold Rush best "+rush.best:"Talk to the miner";
  const z=zones[i], f=found(z), n=z.gems.length;
  if(f<n) return "Explore "+z.name+" "+f+"/"+n;
  return z.ongoing?"Check "+z.name+" table":"Claim "+z.name+" trophy";
}
let stripRush=false; const PIP_ICON={};
function updateUI(){
  const inRush=rush.phase!=="idle";
  if(inRush!==stripRush){ stripRush=inRush; stripEl.classList.toggle("rush",inRush); hudEl.className=""; updateHUD(); }
  if(inRush){
    const t=rush.phase==="countdown"?rushDuration():Math.max(0,rush.t);
    setText(hudEl,"TIME "+t.toFixed(1)); hudEl.classList.toggle("low",t<3);
    setText(objEl,"GOLD "+rush.score); setText(totalEl,rush.combo>1?"x"+rush.combo:"");
  } else setText(objEl,objectiveText());
  let cd="";
  if(rush.phase==="countdown") cd=String(Math.ceil(rush.t)); else if(rush.phase==="play"&&rush.t>rushDuration()-.6) cd="GO!";
  setText(cdBox,cd); cdBox.classList.toggle("hidden",!cd);
}
function updateHUD(){
  if(stripRush) return;
  hudEl.innerHTML=zones.map((z,i)=>{ const unlocked=zoneUnlocked(i), f=found(z), n=z.gems.length, star=z.gems.some(g=>g.star);
    const label=(unlocked?z.name:"Locked office")+(unlocked?": "+(z.claimed?(z.ongoing?"in progress, all memories found":"trophy claimed"):f+" of "+n+" memories")+(star?", star earned":""):"");
    return '<span class="pip'+(z.claimed?" trophy":unlocked?"":" locked")+(star?" star":"")+'" role="img" title="'+esc(label)+'" aria-label="'+esc(label)
      +'" style="'+(unlocked?"--pc:"+z.accent+";--fill:"+Math.round(f/n*100)+"%;--icon:url("+(PIP_ICON[z.key]=PIP_ICON[z.key]||badgeIcon(z.key,z.accent))+")":"")+'"><i></i></span>'; }).join("");
  const total=zones.reduce((s,z)=>s+z.gems.length,0), got=zones.reduce((s,z)=>s+found(z),0);
  setText(totalEl,got+"/"+total); totalEl.title=got+" of "+total+" memories found";
}

/* The canvas takes the largest size that fits the window, snapped to half steps of its native
   width in device pixels: the art is drawn on a 2px grid, so half steps keep its pixels even. */
function fitConsole(){
  const root=document.documentElement, wrap=$("wrap"), cw=$("canvas-wrap"), con=$("console");
  const landscape=window.innerHeight<=500, vw=root.clientWidth, bez=cw.parentElement;
  root.style.setProperty("--cw","208px");
  wrap.style.minHeight="0";
  const cs=getComputedStyle(wrap), padX=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight);
  const edge=con.clientWidth===wrap.clientWidth-padX&&!landscape;
  const chromeW=edge?0:landscape?con.offsetWidth-208:bez.offsetWidth-208+con.offsetWidth-con.clientWidth+2*parseFloat(getComputedStyle(con).paddingLeft);
  const chromeH=landscape?bez.offsetHeight-cw.offsetHeight+con.offsetHeight-con.clientHeight+2*parseFloat(getComputedStyle(con).paddingTop):wrap.offsetHeight-cw.offsetHeight;
  wrap.style.minHeight="";
  const max=Math.max(208,Math.min(832,vw-padX-chromeW,(window.innerHeight-chromeH)*416/288));
  const step=208/(window.devicePixelRatio||1), snap=Math.floor(max/step+.001)*step;
  let w=snap>=max*.88?snap:Math.floor(max/2)*2;
  if(window.matchMedia("(min-width:560px) and (min-height:501px)").matches){   // upright console: it grows with the screen, so measure
    const fits=n=>{ root.style.setProperty("--cw",n+"px"); wrap.style.minHeight="0"; return wrap.offsetHeight<=window.innerHeight&&con.offsetWidth<=vw-padX; };
    let big=832; while(big>208&&!fits(big)) big-=4;
    const even=Math.floor(big/step+.001)*step; w=even>=big*.96?even:big; wrap.style.minHeight="";
  }
  const ratio=w*(window.devicePixelRatio||1)/canvas.width;
  root.style.setProperty("--cw",w+"px"); canvas.classList.toggle("crisp",ratio>=1&&Math.abs(ratio-Math.round(ratio))<.01);
}
fitConsole();
window.addEventListener("resize",fitConsole);
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fitConsole);
$("console").addEventListener("contextmenu",e=>{ if(e.target.closest(".console-controls")) e.preventDefault(); });

/* Career-dex */
const journalEl=$("journal-overlay"), journalList=$("journal-list"), dexClose=$("journalClose"), dexSummary=$("journalSummary");
let dexSel=dexClose;
function selectDex(b){ dexSel=b; [dexClose,dexSummary].forEach(x=>x.classList.toggle("selected",x===b)); }
function openJournal(){
  let html="";
  zones.forEach((z,i)=>{ const unlocked=zoneUnlocked(i), f=found(z), n=z.gems.length;
    const status=z.claimed?(z.ongoing?"In progress":"Trophy"):(unlocked?f+"/"+n:"Locked");
    html+='<div class="dex-entry"><div class="dex-row"><span class="dex-dot" style="background:'+(unlocked?z.accent:"#9aa3b2")+'"></span><span>'+esc(unlocked?z.name:"???")+'</span><span class="dex-status">'+status+"</span></div>";
    if(unlocked){ html+='<div class="dex-role">'+esc(z.role).replace(/\s*→\s*/g,' <i class="tri right" aria-label="then"></i> ')+"</div><ul>";
      z.gems.forEach(g=>{ html+=g.got?"<li"+(g.star?' class="star"':"")+">"+esc(g.fact)+"</li>":'<li class="locked">??? Still hidden in the office</li>'; }); html+="</ul>"; }
    else html+='<div class="dex-role">Explore the previous office to open the road here.</div>';
    html+="</div>"; });
  if(explorationDone()) html+='<div class="dex-foot">Gold Rush best on this device: '+rush.best+"</div>";
  journalList.innerHTML=html; dexSummary.classList.toggle("hidden",!explorationDone()); selectDex(dexClose);
  journalEl.classList.remove("hidden"); journalList.scrollTop=0; sfx("select");
  openModal({ press(b){
      if(b==="up"||b==="down") journalList.scrollTop+=(b==="up"?-24:24);
      else if(b==="left"||b==="right"){ if(explorationDone()){ selectDex(dexSel===dexClose?dexSummary:dexClose); sfx("select"); } }
      else if(b==="a"&&dexSel===dexSummary) openSummary();
      else closeJournal(); },
    update(dt){ const d=curDir(); if(d==="up"||d==="down") journalList.scrollTop+=(d==="up"?-1:1)*220*dt; } });
  track("careerdex_opened");
}
function closeJournal(){ journalEl.classList.add("hidden"); closeModal(); sfx("back"); }
function openSummary(){ closeJournal(); openEnding("dex"); }
dexClose.addEventListener("click",closeJournal);
dexSummary.addEventListener("click",openSummary);
[dexClose,dexSummary].forEach(b=>b.addEventListener("focus",()=>selectDex(b)));
function startGame(){
  if(state.started) return; state.started=true; closeModal();
  $("intro-overlay").classList.add("hidden"); $("led").classList.remove("off");
  track("game_started");
  say([{title:"West Coast, California",text:"Somewhere between a snowboard company's business plan and an AI video unicorn, a whole career happened. This is that journey."},
       {text:"Step into each office and collect every glowing memory. Each one reveals a piece of what happened there."},
       {text:"Find them all and claim the trophy. Only then will the guard down the road let you through to the next chapter."},
       {text:"D-pad moves, A talks, B goes back, START opens your Career-dex. Growthink is first, just up the road."}]);
}

