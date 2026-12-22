"use strict";
/* ============================================================
   TITLE MENU
   Lives in #intro-overlay. The D-pad moves a .selected marker; Tab focus and the marker follow each other.
   ============================================================ */
const introEl=$("intro-overlay"), startBtn=$("startBtn");
const menuEl=introEl.querySelector(".title-menu")||document.createElement("div");
const menu={ items:[], sel:0, back:null };
/* a held Enter must not press the next button that appears */
const noRepeat=e=>{ if(e.repeat&&(e.code==="Enter"||e.code==="Space")) e.preventDefault(); };

function selectItem(i){ menu.sel=i; menu.items.forEach((it,j)=>it.el.classList.toggle("selected",j===i)); }
/* items: [{label, run, el?}] */
function showMenu(items,opt){
  opt=opt||{}; const hadFocus=menuEl.contains(document.activeElement);
  menuEl.textContent=""; menu.items=items; menu.back=opt.back||null;
  introEl.classList.toggle("confirming",!!opt.note);
  if(opt.note){ const p=document.createElement("p"); p.className="menu-note"; p.textContent=opt.note; menuEl.appendChild(p); }
  items.forEach((it,i)=>{ const b=it.el=it.el||document.createElement("button");
    b.type="button"; b.className="menu-btn native"; b.textContent=it.label;
    b.onclick=()=>{ selectItem(i); it.run(); }; b.onfocus=()=>selectItem(i); menuEl.appendChild(b); });
  selectItem(0); if(hadFocus) items[0].el.focus({preventScroll:true});
}
const titleModal={ press(b){
  if(b==="up"||b==="down"){ const n=menu.items.length; selectItem((menu.sel+(b==="up"?n-1:1))%n);
    const el=menu.items[menu.sel].el; if(menuEl.contains(document.activeElement)) el.focus({preventScroll:true}); el.scrollIntoView({block:"nearest"}); sfx("select"); }
  else if(b==="a"||b==="start") menu.items[menu.sel].run();
  else if(b==="b"&&menu.back) menu.back();
} };
function rootMenu(){
  const saved=hasSave(), summary={ label:"CAREER SUMMARY", run(){ sfx("select"); openEnding("title"); } };
  showMenu(saved?[{ label:"CONTINUE", run:continueGame },{ label:"NEW GAME", el:startBtn, run:confirmNew },summary]
                :[{ label:"START", el:startBtn, run:newGame },summary]);
}
function newGame(){ clearSave(); sfx("select"); startBtn.blur(); startGame(); }
function confirmNew(){
  sfx("select"); const back=()=>{ sfx("back"); rootMenu(); };
  showMenu([{ label:"KEEP MY SAVE", run:back },{ label:"START OVER", run:newGame }],{ note:"Start over? This clears your saved memories and trophies.", back });
}
function continueGame(){
  if(state.started) return;
  if(!loadGame()){ rootMenu(); return; }
  sfx("select"); state.started=true; closeModal(); if(document.activeElement) document.activeElement.blur();
  introEl.classList.add("hidden"); $("led").classList.remove("off");
  track("game_continued",{ memories:zones.reduce((s,z)=>s+found(z),0) });
  say([{text:"Welcome back. Everything is where you left it."}]);
}
function openTitle(){
  if(!menuEl.parentNode){ menuEl.className="title-menu"; introEl.appendChild(menuEl); }
  menuEl.addEventListener("keydown",noRepeat);
  rootMenu(); openModal(titleModal);
}

/* ============================================================
   CAREER SUMMARY
   The whole career on one scrollable page. All wording comes from data.js.
   ============================================================ */
const STAR_ROWS=["....#....","...#o#...","...#o#...","####o####","#ooooooo#",".#ooooo#.",".#ooooo#.","#oo###oo#","###...###"];
const starSprite=on=>sprite(9,9,r=>STAR_ROWS.forEach((row,y)=>[...row].forEach((c,x)=>{ if(c!==".") r(x,y,1,1,c==="#"?C.out:on?C.gold:"#d5dae2"); })));
const ending={ el:null, scroll:null, more:null, from:null, prev:null };
const roleSteps=z=>z.role.replace(/\s*\(today\)\s*$/i,"").split("→").map(s=>s.trim());

function buildEnding(){
  const el=ending.el=document.createElement("div"); el.id="ending-overlay"; el.className="hidden";
  el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-labelledby","end-title");
  el.innerHTML='<div class="end-head"><h2 id="end-title">CAREER SUMMARY</h2><button type="button" class="native end-close" aria-label="Close the career summary"><b>B</b> BACK</button></div>'
    +'<div class="end-scroll" tabindex="0"></div><div class="end-more" aria-hidden="true"></div>';
  ending.scroll=el.querySelector(".end-scroll"); ending.more=el.querySelector(".end-more"); ending.more.appendChild(SPR.arrow);
  el.addEventListener("keydown",noRepeat);
  el.addEventListener("click",e=>{ if(e.target.closest(".end-close")) return closeEnding();
    const a=e.target.closest("a[data-contact]"); if(a) track("contact_clicked",{label:a.dataset.contact}); });
  ending.scroll.addEventListener("scroll",markMore,{passive:true}); window.addEventListener("resize",markMore);
  $("canvas-wrap").appendChild(el);
}
const endingLeft=()=>{ const s=ending.scroll; return s.scrollHeight-s.clientHeight-s.scrollTop; };
function markMore(){ ending.more.classList.toggle("hidden",endingLeft()<12); }

/* the links from data.js as HTML, or "" when there are none */
function contactLinks(cls,prefix){
  return CONTACT_LINKS.filter(l=>l&&l.label&&/^(https?:|mailto:)/i.test(l.url||"")).map(l=>{ const q=esc(l.label).replace(/"/g,"&quot;");
    return '<a class="'+cls+'" target="_blank" rel="noopener" data-contact="'+q+'" href="'+esc(l.url).replace(/"/g,"&quot;")+'">'+esc(prefix&&/^http/i.test(l.url)?prefix+l.label:l.label)+"</a>"; }).join("");
}
function endingHTML(from){
  const now=zones.find(z=>z.ongoing); let h="";
  if(now) h+='<p class="end-now"><span class="end-tag">TODAY</span>'+esc(roleSteps(now).pop())+", "+esc(now.name)+"</p>";
  if(from!=="title"){
    const chances=zones.reduce((s,z)=>s+z.gems.filter(g=>g.catch).length,0), stars=zones.reduce((s,z)=>s+z.gems.filter(g=>g.star).length,0);
    h+='<dl class="end-stats"><div><dt>Stars</dt><dd class="end-stars" aria-label="'+stars+" of "+chances+'" data-stars="'+stars+'" data-of="'+chances+'"></dd></div>'
      +"<div><dt>Gold Rush best</dt><dd>"+(rush.best||"not yet")+"</dd></div></dl>"; }
  let region=null; h+='<div class="end-line">';
  zones.forEach((z,i)=>{
    if(z.region!==region){ region=z.region; h+='<h3 class="end-region">'+esc(region)+"</h3>"; }
    const steps=roleSteps(z);
    h+='<section class="end-office" style="--acc:'+z.accent+'"><span class="end-icon" data-zone="'+i+'"></span>'
      +"<h4>"+esc(z.name)+(z.ongoing?' <span class="end-tag">TODAY</span>':"")+"</h4>"
      +'<p class="end-role">'+steps.map((s,k)=>k?'<span class="end-step"><i aria-hidden="true"></i><span class="end-sr">then </span>'+esc(s)+"</span>":"<span>"+esc(s)+"</span>").join("")+"</p>"
      +"<ul>"+z.facts.map(f=>"<li>"+esc(f)+"</li>").join("")+"</ul></section>"; });
  h+="</div>";
  const links=contactLinks("native");
  if(links) h+='<h3 class="end-region">Get in touch</h3><div class="end-links">'+links+"</div>";
  return h+'<button type="button" class="menu-btn selected native end-close end-done">'+(from==="title"?"BACK TO TITLE":"BACK TO THE GAME")+"</button>";
}
function openEnding(from){
  if(!ending.el) buildEnding();
  if(modal.cur!==endingModal) ending.prev=modal.cur;
  ending.from=from; ending.scroll.innerHTML=endingHTML(from);
  ending.scroll.querySelectorAll(".end-icon").forEach(s=>s.appendChild(sprite(16,16,(r,disc,g)=>g.drawImage(zones[+s.dataset.zone].spr.plaque,0,0))));
  const st=ending.scroll.querySelector(".end-stars"); if(st) for(let i=0;i<+st.dataset.of;i++) st.appendChild(starSprite(i<+st.dataset.stars));
  ending.el.classList.remove("hidden"); ending.scroll.scrollTop=0; markMore();
  ending.scroll.focus({preventScroll:true}); openModal(endingModal); track("summary_opened",{from});
}
/* A reads on and only closes at the very end, so tapping through the last dialogue can't skip the page */
const endingModal={
  press(b){ const s=ending.scroll;
    if(b==="up"||b==="down") s.scrollTop+=b==="up"?-24:24;
    else if(b==="a"){ if(endingLeft()<12) closeEnding(); else s.scrollTop+=s.clientHeight*.8; }
    else if(b==="b"||b==="start") closeEnding(); },
  update(dt){ const d=curDir(); if(d==="up"||d==="down") ending.scroll.scrollTop+=(d==="up"?-1:1)*Math.max(2,Math.round(240*dt)); }
};
function closeEnding(){
  if(modal.cur!==endingModal) return;
  const from=ending.from, prev=ending.prev; ending.prev=null;
  if(document.activeElement) document.activeElement.blur();
  ending.el.classList.add("hidden"); closeModal(); sfx("back");
  if(from==="title") openModal(titleModal);
  else if(from==="dex"){ if(prev&&!$("journal-overlay").classList.contains("hidden")) openModal(prev); }
  else say([{text:"One more thing: the Gold Fields are open, east of Synthesia. The miner is waiting."}]);
}

/* ============================================================
   GAME COMPLETE
   Pops up when a Gold Rush ends: the score, a way to get in touch, then back to the world or another go.
   ============================================================ */
const FINISH_LOCK=.8;             // ignore buttons at first, so the last frantic presses of the rush can't pick anything
const finish={ el:null, items:[], sel:0, t:0 };
function buildFinish(){
  const el=finish.el=document.createElement("div"); el.id="finish-overlay"; el.className="overlay hidden";
  el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-labelledby","fin-title");
  el.addEventListener("keydown",noRepeat);
  el.addEventListener("click",e=>{ const b=e.target.closest(".menu-btn"); if(!b) return;
    if(finish.t<FINISH_LOCK){ e.preventDefault(); return; }
    selectFinish(finish.items.indexOf(b));
    if(b.dataset.contact) track("contact_clicked",{label:b.dataset.contact,from:"game_complete"});
    else closeFinish(b.dataset.do==="again"); });
  el.addEventListener("focusin",e=>{ const i=finish.items.indexOf(e.target); if(i>=0) selectFinish(i); });
  $("canvas-wrap").appendChild(el);
}
function selectFinish(i){ finish.sel=i; finish.items.forEach((b,j)=>b.classList.toggle("selected",j===i)); }
function openFinish(){
  if(!finish.el) buildFinish();
  const links=contactLinks("menu-btn native fin-link","Connect on "), n=zones.reduce((s,z)=>s+found(z),0);
  finish.el.innerHTML='<div class="pk-box fin-box" tabindex="-1"><h2 id="fin-title">GAME COMPLETE!</h2>'
    +'<p class="fin-score"><b>'+rush.score+" gold</b> "+(rush.newBest?"New best!":"Your best: "+rush.best)+"</p>"
    +"<p class=\"fin-note\">"+zones.length+" offices, "+n+" memories, one career so far. Thanks for playing!</p>"
    +'<div class="fin-links">'+links+'</div><div class="fin-actions"><button type="button" class="menu-btn native" data-do="explore">KEEP EXPLORING</button>'
    +'<button type="button" class="menu-btn native" data-do="again">PLAY AGAIN</button></div></div>';
  finish.items=[...finish.el.querySelectorAll(".menu-btn")]; selectFinish(0); finish.t=0;
  finish.el.classList.remove("hidden"); openModal(finishModal); finish.el.firstChild.focus({preventScroll:true}); sfx("trophy");
  track("game_complete_shown",{score:rush.score});
}
const finishModal={ music:"ending",
  press(b){ if(finish.t<FINISH_LOCK) return; const n=finish.items.length, cur=finish.items[finish.sel];
    if(b==="up"||b==="left"||b==="down"||b==="right"){ selectFinish((finish.sel+(b==="up"||b==="left"?n-1:1))%n); sfx("select");
      if(finish.el.contains(document.activeElement)&&document.activeElement!==finish.el.firstChild) finish.items[finish.sel].focus({preventScroll:true}); }
    else if(b==="b") closeFinish(false);
    else if(b==="a"||b==="start"){ sfx("select"); cur.click(); } },
  update(dt){ finish.t+=dt; }
};
function closeFinish(again){
  if(modal.cur!==finishModal) return;
  if(document.activeElement) document.activeElement.blur();
  finish.el.classList.add("hidden"); closeModal();
  if(again){ startRush(); return; }
  sfx("back"); say([{text:"The whole map is yours. Revisit any office, open your Career-dex with START, or see the miner for another go."}]);
}
