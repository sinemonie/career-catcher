"use strict";
/* ============================================================
   CONFIG
   ============================================================ */
const TILE=32, VIEW_COLS=13, ROWS=9, VIEW_W=TILE*VIEW_COLS, VIEW_H=TILE*ROWS;
const STEP_TIME=0.14;          // seconds per tile step
const TYPE_SPEED=75;           // dialogue characters per second
const RUSH_SECONDS=10, RUSH_NUGGETS=6, BEST_KEY="careerCatchers.goldRushBest";
const FONT="'Press Start 2P', ui-monospace, monospace";
const $=id=>document.getElementById(id);
const canvas=$("canvas"), ctx=canvas.getContext("2d");
/* The canvas is twice the game's 416x288 grid, so asset-pack art drawn at half size stays pixel for pixel. */
const RES=2; canvas.width=VIEW_W*RES; canvas.height=VIEW_H*RES; ctx.scale(RES,RES);
ctx.imageSmoothingEnabled=false; ctx.imageSmoothingQuality="high";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

function loadImgs(m){ const o={}; for(const k in m){ const i=new Image(); i.src=m[k]; o[k]=i; } return o; }
const HERO=loadImgs(HERO_SRC), TSI=loadImgs(TS_SRC);
const UNIT_IMG=loadImgs(Object.fromEntries(Object.entries(UNITS).map(([k,u])=>[k,u.src])));
const isReady=i=>!!(i&&i.complete&&i.naturalWidth>0);

function track(ev,props){ try{ if(window.posthog&&typeof window.posthog.capture==="function") window.posthog.capture(ev,props||{}); }catch(e){} }
function loadBest(){ try{ return parseInt(window.localStorage.getItem(BEST_KEY),10)||0; }catch(e){ return 0; } }
function saveBest(v){ try{ window.localStorage.setItem(BEST_KEY,String(v)); }catch(e){} }
/* Hook for a future global leaderboard. GitHub Pages is static, so a shared board
   needs a small backend (e.g. a Supabase table or a serverless function) -- call it
   from here. Until then every finished run is also sent to PostHog as
   "gold_rush_finished" with the score attached. */
function submitScoreToLeaderboard(score){ /* intentionally empty for now */ }

/* ============================================================
   PALETTE + PIXEL SPRITE BUILDER
   Interior art is drawn on a 16px grid and scaled 2x, with one
   outline colour and a palette pulled from the Tiny Swords art
   (teal stone, warm wood, thatch cream, gold).
   ============================================================ */
const C={ out:"#1d2330", voidc:"#0d0e14", woodD:"#6b4226", wood:"#9a6233", woodL:"#c98a4b", woodLL:"#e2b27a",
  tealD:"#2f5f66", teal:"#4f9a9b", tealL:"#8fd0c8", cream:"#f2e6c8", creamD:"#d9c7a0",
  greyD:"#4c5563", grey:"#8d97a3", greyL:"#c7ced6", white:"#fbfbf7",
  green:"#5c9e4a", greenD:"#3a7334", greenL:"#93c96b", screen:"#5aa6d6", screenL:"#bfe6f7",
  red:"#b9433a", redL:"#dd7a6c", gold:"#ffcf4a", goldD:"#c98f2a", goldL:"#fff0a8" };
function hex2rgb(h){ h=h.replace("#",""); return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)); }
function mix(a,b,t){ const A=hex2rgb(a),B=hex2rgb(b); return "#"+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,"0")).join(""); }
function sprite(w,h,paint){
  const c=document.createElement("canvas"); c.width=w; c.height=h;
  const g=c.getContext("2d");
  const r=(x,y,ww,hh,col)=>{ g.fillStyle=col; g.fillRect(x,y,ww,hh); };
  const disc=(cx,cy,rad,col)=>{ for(let y=Math.floor(cy-rad);y<=Math.ceil(cy+rad);y++) for(let x=Math.floor(cx-rad);x<=Math.ceil(cx+rad);x++){ const dx=x+.5-cx, dy=y+.5-cy; if(dx*dx+dy*dy<=rad*rad) r(x,y,1,1,col); } };
  paint(r,disc,g); return c;
}
function blit(s,x,y,scale){ scale=scale||2; ctx.drawImage(s,Math.round(x),Math.round(y),s.width*scale,s.height*scale); }
function blitB(s,x,bottom,scale){ scale=scale||2; blit(s,x,bottom-s.height*scale,scale); }

/* company badge icons (also used as the trophies) */
function paintIcon(r,disc,key,cx,cy,fg,bg){
  if(key==="growthink"){ r(cx-4,cy+1,2,3,fg); r(cx-1,cy-1,2,5,fg); r(cx+2,cy-3,2,7,fg); }
  else if(key==="cprime"){ r(cx-4,cy-4,4,4,fg); r(cx+1,cy-4,4,4,fg); r(cx-4,cy+1,4,4,fg); r(cx+1,cy+1,4,4,fg); }
  else if(key==="algolia"){ disc(cx-1,cy-1,3.6,fg); disc(cx-1,cy-1,2.1,bg); r(cx+1,cy+1,2,2,fg); r(cx+2,cy+2,2,2,fg); r(cx+3,cy+3,1,1,fg); }
  else { for(let i=0;i<7;i++){ const w=i<=3?i+1:7-i; r(cx-2,cy-3+i,w,1,fg); } }
}

const SPR={};
/* overworld pieces that the Tiny Swords pack doesn't include */
SPR.path=sprite(16,16,r=>{ r(0,0,16,16,"#d9b979");
  [[2,3],[9,2],[13,6],[5,9],[11,11],[3,13],[7,6],[14,14]].forEach(([x,y],i)=>r(x,y,i%2?2:1,1,i%3?"#c49d5e":"#ecd7a6")); });
SPR.sand=sprite(16,16,r=>{ r(0,0,16,16,"#ecd49a"); [[3,4],[10,2],[12,9],[5,12],[8,7]].forEach(([x,y],i)=>r(x,y,1,1,i%2?"#d8bb7c":"#f7e7bd")); });
SPR.pier=sprite(16,16,r=>{ r(0,1,16,14,C.out);
  for(let x=0;x<16;x+=4){ r(x,2,3,12,(x/4)%2?C.woodL:"#d69a58"); r(x,2,3,1,C.woodLL); }
  r(0,14,16,1,C.woodD); r(1,0,2,3,C.woodD); r(9,0,2,3,C.woodD); r(1,13,2,3,C.woodD); r(9,13,2,3,C.woodD); });
SPR.arrow=sprite(9,6,r=>{ r(0,0,9,1,C.out); for(let i=1;i<5;i++){ r(i-1,i,1,1,C.out); r(i,i,9-2*i,1,C.gold); r(9-i,i,1,1,C.out); } r(4,5,1,1,C.out); });
SPR.lock=sprite(7,8,r=>{ r(1,0,5,1,C.out); r(0,1,1,3,C.out); r(6,1,1,3,C.out); r(0,3,7,5,C.out); r(1,4,5,3,C.gold); r(3,5,1,1,C.out); });

SPR.star=sprite(11,11,r=>{ const o=[[5,0,1],[4,1,3],[4,2,3],[0,3,11],[0,4,11],[1,5,9],[2,6,7],[1,7,9],[1,8,9],[1,9,4],[6,9,4],[1,10,2],[8,10,2]];
  o.forEach(([x,y,w])=>r(x,y,w,1,C.out)); r(5,1,1,3,C.gold); r(1,4,9,1,C.gold); r(3,5,5,1,C.gold); r(3,6,5,1,C.gold); r(3,7,5,1,C.gold); r(2,8,3,1,C.gold); r(6,8,3,1,C.gold); r(2,9,1,1,C.gold); r(8,9,1,1,C.gold); });
/* per-company interior themes */
const THEMES={ growthink:{ wain:"#72ab4c" }, cprime:{ wain:"#ec6f4a" }, algolia:{ wain:"#4c8dff" }, synthesia:{ wain:"#dd68b8" } };
function plaqueSprite(z){ return sprite(16,16,(r,disc)=>{ r(2,2,12,12,C.out); r(3,3,10,10,z.accent); r(3,12,10,1,z.accentDark); paintIcon(r,disc,z.key,8,8,C.white,z.accent); }); }
/* the company icon on its own, for the badges in the status strip */
function badgeIcon(key,bg){ return sprite(10,10,(r,disc)=>paintIcon(r,disc,key,5,5,C.white,bg)).toDataURL(); }
