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
ctx.imageSmoothingEnabled=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

function loadImgs(m){ const o={}; for(const k in m){ const i=new Image(); i.src=m[k]; o[k]=i; } return o; }
const HERO=loadImgs(HERO_SRC), TSI=loadImgs(TS_SRC);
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
SPR.bookshelf=sprite(16,32,r=>{
  r(0,0,16,32,C.out); r(1,1,14,30,C.wood); r(1,1,14,1,C.woodL);
  const books=[C.red,C.teal,C.gold,C.greenD,C.screen,C.redL,C.tealD,C.goldD];
  [3,12,21].forEach((sy,si)=>{ r(2,sy,12,8,C.woodD); let x=2, bi=si*3;
    while(x<14){ const w=Math.min(1+(bi%2),14-x), h=5+((bi*7)%3), col=books[bi%books.length];
      r(x,sy+8-h,w,h,col); r(x,sy+8-h,w,1,mix(col,"#ffffff",.35)); x+=w+(bi%4===0?1:0); bi++; }
    r(1,sy+8,14,1,C.woodL); });
  r(1,30,14,1,C.woodD);
});
SPR.cabinet=sprite(16,32,r=>{ r(1,4,14,28,C.out); r(2,5,12,26,C.grey); r(2,5,12,1,"#dfe4ea");
  [7,15,23].forEach(y=>{ r(3,y,10,6,C.greyL); r(3,y+6,10,1,C.greyD); r(6,y+2,4,1,C.greyD); }); });
SPR.window=sprite(16,16,r=>{ r(1,2,14,12,C.out); r(2,3,12,10,C.woodL); r(3,4,10,8,C.screenL); r(3,4,10,2,"#ffffff");
  r(7,4,2,8,C.woodL); r(3,7,10,1,C.woodL); r(1,13,14,2,C.out); r(2,13,12,1,C.wood); });
SPR.clock=sprite(16,16,(r,disc)=>{ disc(8,7.5,6,C.out); disc(8,7.5,5,C.white); r(8,4,1,4,C.out); r(8,7,3,1,C.out); r(8,7,1,1,C.red); });
SPR.tv=sprite(16,16,r=>{ r(1,2,14,11,C.out); r(2,3,12,9,C.screen); r(2,3,12,3,C.screenL); r(3,4,3,1,"#ffffff"); r(6,13,4,2,C.greyD); });
SPR.cubicle=sprite(16,24,r=>{ r(0,0,16,12,C.out); r(1,1,14,10,"#8f9fb0"); r(1,1,14,1,"#b7c4d1");
  r(4,3,8,6,C.out); r(5,4,6,4,C.screen); r(5,4,6,1,C.screenL); r(7,9,2,2,C.greyD);
  r(0,11,16,6,C.out); r(1,12,14,4,C.woodL); r(1,12,14,1,C.woodLL);
  r(1,16,14,6,C.wood); r(0,16,1,7,C.out); r(15,16,1,7,C.out); r(0,22,16,2,C.out); r(3,18,4,1,C.woodD); });
SPR.sdesk=sprite(16,16,r=>{ r(1,3,14,6,C.out); r(2,4,12,4,C.woodL); r(2,4,12,1,C.woodLL); r(4,5,5,2,C.white);
  r(2,9,2,6,C.out); r(12,9,2,6,C.out); r(2,9,12,1,C.woodD); });
SPR.lectern=sprite(16,24,r=>{ r(2,4,12,5,C.out); r(3,5,10,3,C.woodL); r(5,5,4,2,C.white); r(5,9,6,13,C.out); r(6,9,4,12,C.wood);
  r(3,21,10,3,C.out); r(4,21,8,2,C.woodD); });
SPR.sofa=sprite(32,20,r=>{ r(0,2,32,17,C.out); r(1,3,30,7,C.teal); r(1,3,30,1,C.tealL); r(1,10,30,6,C.tealD); r(1,10,30,1,C.teal);
  r(1,3,3,13,C.tealD); r(28,3,3,13,C.tealD); r(15,10,1,6,C.out); r(2,16,2,3,C.out); r(28,16,2,3,C.out); });
SPR.rack=sprite(16,28,r=>{ r(1,0,14,27,C.out); r(2,1,12,25,"#2c3240");
  for(let y=3;y<24;y+=4){ r(3,y,10,3,"#3d4556"); r(4,y+1,1,1,"#6fe38a"); r(6,y+1,1,1,C.screen); } r(1,27,14,1,C.out); });
SPR.camera=sprite(16,24,r=>{ r(3,2,10,7,C.out); r(4,3,8,5,C.greyD); r(10,4,4,3,C.out); r(11,5,2,1,C.screen); r(5,4,2,1,C.red);
  r(7,9,2,10,C.out); r(3,17,2,6,C.out); r(11,17,2,6,C.out); r(7,19,2,4,C.out); });
SPR.round=sprite(16,16,(r,disc)=>{ disc(8,7,6.5,C.out); disc(8,7,5.5,C.woodL); disc(7,6,2,C.woodLL); r(7,12,2,3,C.out); r(5,14,6,1,C.out); });
SPR.plant=sprite(16,22,(r,disc)=>{ disc(8,6,5.5,C.out); disc(5,9,4.5,C.out); disc(11,9,4.5,C.out);
  disc(8,6,4.5,C.green); disc(5,9,3.5,C.greenD); disc(11,9,3.5,C.green); disc(7,5,1.5,C.greenL);
  r(4,13,8,8,C.out); r(5,14,6,6,C.red); r(5,14,6,1,C.redL); });
SPR.mat=sprite(16,16,r=>{ r(1,2,14,11,C.out); r(2,3,12,9,C.red); for(let x=3;x<13;x+=3) r(x,4,1,7,C.redL); });
SPR.stand=sprite(16,10,r=>{ r(4,3,8,5,C.out); r(5,4,6,3,C.greyL); r(5,4,6,1,"#ffffff"); });
/* overworld pieces that the Tiny Swords pack doesn't include */
SPR.path=sprite(16,16,r=>{ r(0,0,16,16,"#d9b979");
  [[2,3],[9,2],[13,6],[5,9],[11,11],[3,13],[7,6],[14,14]].forEach(([x,y],i)=>r(x,y,i%2?2:1,1,i%3?"#c49d5e":"#ecd7a6")); });
SPR.sand=sprite(16,16,r=>{ r(0,0,16,16,"#ecd49a"); [[3,4],[10,2],[12,9],[5,12],[8,7]].forEach(([x,y],i)=>r(x,y,1,1,i%2?"#d8bb7c":"#f7e7bd")); });
SPR.pier=sprite(16,16,r=>{ r(0,1,16,14,C.out);
  for(let x=0;x<16;x+=4){ r(x,2,3,12,(x/4)%2?C.woodL:"#d69a58"); r(x,2,3,1,C.woodLL); }
  r(0,14,16,1,C.woodD); r(1,0,2,3,C.woodD); r(9,0,2,3,C.woodD); r(1,13,2,3,C.woodD); r(9,13,2,3,C.woodD); });
SPR.sign=sprite(16,16,r=>{ r(1,1,14,9,C.out); r(2,2,12,7,C.woodL); r(2,2,12,1,C.woodLL); r(4,4,8,1,C.woodD); r(4,6,6,1,C.woodD);
  r(7,10,2,5,C.out); r(7,10,2,4,C.wood); });
SPR.arrow=sprite(9,6,r=>{ r(0,0,9,1,C.out); for(let i=1;i<5;i++){ r(i-1,i,1,1,C.out); r(i,i,9-2*i,1,C.gold); r(9-i,i,1,1,C.out); } r(4,5,1,1,C.out); });
SPR.lock=sprite(7,8,r=>{ r(1,0,5,1,C.out); r(0,1,1,3,C.out); r(6,1,1,3,C.out); r(0,3,7,5,C.out); r(1,4,5,3,C.gold); r(3,5,1,1,C.out); });

SPR.star=sprite(11,11,r=>{ const o=[[5,0,1],[4,1,3],[4,2,3],[0,3,11],[0,4,11],[1,5,9],[2,6,7],[1,7,9],[1,8,9],[1,9,4],[6,9,4],[1,10,2],[8,10,2]];
  o.forEach(([x,y,w])=>r(x,y,w,1,C.out)); r(5,1,1,3,C.gold); r(1,4,9,1,C.gold); r(3,5,5,1,C.gold); r(3,6,5,1,C.gold); r(3,7,5,1,C.gold); r(2,8,3,1,C.gold); r(6,8,3,1,C.gold); r(2,9,1,1,C.gold); r(8,9,1,1,C.gold); });
/* Synthesia: a bright modern studio, on the same 16px-per-tile grid as the interiors */
SPR.studio=sprite(44,44,(r,disc)=>{ const pk="#E86FC5", pkD="#A83E8C", wall="#fdf4fa", wallD="#e6cfe0", glass=C.screenL, gl="#8fd0ee";
  r(7,2,1,7,C.out); r(5,3,5,1,C.out); r(6,5,3,1,C.out);                                   /* aerial */
  r(12,0,20,13,C.out); r(13,1,18,11,pk); r(13,1,18,1,"#f7a9de"); r(13,11,18,1,pkD);         /* sign */
  for(let i=0;i<7;i++){ const w=(i<=3?i+1:7-i)*2; r(18,3+i,w,1,C.white); }
  r(1,9,11,4,C.out); r(32,9,11,4,C.out); r(0,12,44,32,C.out);                              /* roof line */
  r(1,13,42,3,pk); r(1,13,42,1,"#f7a9de"); r(1,15,42,1,pkD); r(1,16,42,1,C.out);
  r(1,17,42,24,wall); r(1,17,42,1,wallD); r(1,38,42,3,wallD);
  [[3,19,11],[17,19,10],[30,19,11]].forEach(([x,y,w])=>{ r(x,y,w,8,C.out); r(x+1,y+1,w-2,6,glass); r(x+1,y+4,w-2,3,gl); r(x+2,y+1,2,3,"#ffffff"); r(x+(w>>1),y+1,1,6,C.out); });
  [[3,30,11],[30,30,11]].forEach(([x,y,w])=>{ r(x,y,w,9,C.out); r(x+1,y+1,w-2,7,glass); r(x+1,y+5,w-2,3,gl); r(x+2,y+1,2,4,"#ffffff"); });
  r(15,28,14,2,C.out); r(16,28,12,1,pk);                                                  /* awning */
  r(16,30,12,13,C.out); r(17,31,10,12,"#3b4660"); r(17,31,10,2,C.goldL); r(18,34,3,9,gl); r(23,34,3,9,gl); r(21,31,2,12,C.out); r(20,37,1,2,C.gold); r(23,37,1,2,C.gold);
  r(1,41,15,2,"#8d97a3"); r(28,41,15,2,"#8d97a3"); r(17,43,10,1,C.out); });

/* per-company interior themes */
const THEMES={
  growthink:{ floor:"checker", a:"#d9ecc4", b:"#b7dc9a", paper:"#eef6e4", stripe:"#dcecd0", wain:"#4C8C4A" },
  cprime:   { floor:"planks",  a:"#fbe6d6", b:"#f1cbb2", paper:"#fdf3ea", stripe:"#fae3d3", wain:"#D9603A" },
  algolia:  { floor:"tiles",   a:"#d3e2fb", b:"#b0caf5", paper:"#eaf2ff", stripe:"#d8e6fd", wain:"#3A74E0" },
  synthesia:{ floor:"dots",    a:"#fbe6f4", b:"#efc0e0", paper:"#fef2fa", stripe:"#f9dff0", wain:"#D257AE" }
};
function floorTile(t){ return sprite(16,16,r=>{
  if(t.floor==="checker"){ r(0,0,16,16,t.a); r(0,0,8,8,t.b); r(8,8,8,8,t.b); }
  else if(t.floor==="planks"){ r(0,0,16,16,t.a); [3,7,11,15].forEach(y=>r(0,y,16,1,t.b)); r(5,0,1,3,t.b); r(12,4,1,3,t.b); r(3,8,1,3,t.b); r(10,12,1,3,t.b); }
  else if(t.floor==="tiles"){ r(0,0,16,16,t.a); r(0,15,16,1,t.b); r(15,0,1,16,t.b); r(0,0,15,1,mix(t.a,"#ffffff",.5)); }
  else { r(0,0,16,16,t.a); [[3,3],[11,3],[3,11],[11,11]].forEach(([x,y])=>r(x,y,1,1,t.b)); r(7,7,2,2,t.b); }
}); }
function wallTop(t){ return sprite(16,16,r=>{ r(0,0,16,16,t.paper); for(let x=0;x<16;x+=4) r(x,0,1,16,t.stripe); r(0,0,16,2,C.out); r(0,2,16,1,mix(t.paper,"#000000",.12)); }); }
function wallLow(t){ return sprite(16,16,r=>{ r(0,0,16,16,t.paper); for(let x=0;x<16;x+=4) r(x,0,1,6,t.stripe);
  r(0,6,16,1,C.out); r(0,7,16,6,t.wain); r(0,7,16,1,mix(t.wain,"#ffffff",.3));
  r(2,9,5,3,mix(t.wain,"#000000",.15)); r(9,9,5,3,mix(t.wain,"#000000",.15));
  r(0,13,16,1,C.out); r(0,14,16,2,mix(t.wain,"#000000",.35)); }); }
function gemSprite(acc){ const L=mix(acc,"#ffffff",.45), D=mix(acc,"#000000",.25);
  return sprite(16,16,r=>{ const rows=[3,4,5,6,6,5,4,3,2,1];
    rows.forEach((h,i)=>r(8-h-1,3+i,2*h+2,1,C.out)); r(5,2,6,1,C.out); r(7,13,2,1,C.out);
    rows.forEach((h,i)=>{ const y=3+i; if(i<4) r(8-h,y,2*h,1,L); else { r(8-h,y,h,1,acc); r(8,y,h,1,D); } });
    r(6,4,2,1,"#ffffff"); r(5,5,1,1,"#ffffff"); }); }
function trophySprite(z){ return sprite(16,24,(r,disc)=>{ disc(8,8,7.5,C.out); disc(8,8,6.5,z.accentDark); disc(8,8,5.5,z.accent);
  paintIcon(r,disc,z.key,8,8,C.white,z.accent);
  r(6,15,4,3,C.out); r(7,15,2,3,C.goldD); r(3,18,10,5,C.out); r(4,19,8,3,C.gold); r(4,19,8,1,C.goldL); }); }
function plaqueSprite(z){ return sprite(16,16,(r,disc)=>{ r(2,2,12,12,C.out); r(3,3,10,10,z.accent); r(3,12,10,1,z.accentDark); paintIcon(r,disc,z.key,8,8,C.white,z.accent); }); }
function tableSprite(z){ return sprite(48,20,r=>{ r(1,2,46,12,C.out); r(2,3,44,10,z.accent); r(2,3,44,2,mix(z.accent,"#ffffff",.3));
  r(2,11,44,2,z.accentDark); for(let x=5;x<44;x+=6) r(x,13,3,2,z.accentDark);
  r(4,14,3,6,C.out); r(41,14,3,6,C.out); r(5,14,1,5,C.woodD); r(42,14,1,5,C.woodD); }); }
function beanbagSprite(acc){ return sprite(16,16,(r,disc)=>{ disc(8,10,6.5,C.out); disc(8,10,5.5,acc); disc(6,8,2.5,mix(acc,"#ffffff",.35)); }); }
/* the company icon on its own, for the badges in the status strip */
function badgeIcon(key,bg){ return sprite(10,10,(r,disc)=>paintIcon(r,disc,key,5,5,C.white,bg)).toDataURL(); }
const tileCache={};
function whiteboard(l,rt,idx){ const k="wb"+l+rt+(idx%3); return tileCache[k]||(tileCache[k]=sprite(16,16,r=>{
  r(0,2,16,11,C.out); r(0,3,16,9,C.white); if(l) r(1,2,1,11,C.out); if(rt) r(14,2,1,11,C.out);
  r(3+(idx%3),5,7,1,C.screen); r(4,8,4+(idx%3),1,C.red); r(0,13,16,2,C.greyD); })); }
function greenscreen(l,rt){ const k="gs"+l+rt; return tileCache[k]||(tileCache[k]=sprite(16,32,r=>{
  r(0,0,16,2,C.greyD); r(0,2,16,28,"#43b85c"); for(let x=2;x<16;x+=5) r(x,2,1,28,"#3aa352");
  if(l) r(0,0,1,30,C.out); if(rt) r(15,0,1,30,C.out); r(0,30,16,2,"#2f8a44"); })); }
function bench(l,rt){ const k="be"+l+rt; return tileCache[k]||(tileCache[k]=sprite(16,16,r=>{
  r(0,3,16,8,C.out); r(0,4,16,6,C.cream); r(0,4,16,1,C.white); r(0,9,16,1,C.creamD);
  if(l) r(0,3,1,8,C.out); if(rt) r(15,3,1,8,C.out); r(0,11,16,1,C.out);
  if(l) r(2,11,2,4,C.out); if(rt) r(12,11,2,4,C.out); r(5,5,5,3,C.greyD); r(6,5,3,2,C.screen); })); }

