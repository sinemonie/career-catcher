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
  const links=CONTACT_LINKS.filter(l=>l&&l.label&&/^(https?:|mailto:)/i.test(l.url||""));
  if(links.length) h+='<h3 class="end-region">Get in touch</h3><div class="end-links">'+links.map(l=>{ const q=esc(l.label).replace(/"/g,"&quot;");
    return '<a class="native" target="_blank" rel="noopener" data-contact="'+q+'" href="'+esc(l.url).replace(/"/g,"&quot;")+'">'+esc(l.label)+"</a>"; }).join("")+"</div>";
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
