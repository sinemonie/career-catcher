"use strict";
/* ============================================================
   OFFICE CHARACTERS
   Who stands where and what they say lives in data.js (zone.npcs). Sprites are 16x24, front-facing.
   ============================================================ */
const NPC_LOOKS={
  colleague:{ skin:"#e8b58a", hair:"#5a3a26", top:"#8FD35C", topD:"#4C8C4A", legs:"#4c5563" },
  trainee:{ skin:"#a9683f", hair:"#2b2028", top:"#F2744B", topD:"#B8472A", legs:"#2f5f66", longHair:true },
  engineer:{ skin:"#f0c9a0", hair:"#c98f2a", top:"#4C8DFF", topD:"#2A56C6", legs:"#4c5563" },
  avatar:{ skin:"#d99a72", hair:"#3a2540", top:"#E86FC5", topD:"#A83E8C", legs:"#1d2330", longHair:true }
};
/* frame: 0 rest, 1 breathing out (upper body 1px lower), 2 eyes shut, 3 mouth open */
function npcSprite(look,frame){ const L=NPC_LOOKS[look], o=C.out, dy=frame===1?1:0;
  return sprite(16,24,r=>{
    r(4,18,8,6,o); r(5,18,2,5,L.legs); r(9,18,2,5,L.legs);                                     /* legs */
    r(2,11+dy,12,7,o); r(3,10+dy,10,1,o); r(3,12+dy,2,4,L.topD); r(11,12+dy,2,4,L.topD);       /* arms */
    r(5,11+dy,6,7-dy,L.top); r(5,17,6,1,L.topD); r(3,16+dy,2,1,L.skin); r(11,16+dy,2,1,L.skin);
    r(4,0+dy,8,1,o); r(3,1+dy,10,10,o);                                                        /* head */
    if(L.longHair){ r(2,3+dy,12,9,o); r(3,3+dy,10,8,L.hair); }
    r(4,1+dy,8,9,L.skin); r(4,1+dy,8,3,L.hair); r(4,4+dy,1,2,L.hair); r(11,4+dy,1,2,L.hair);
    r(5,1+dy,4,1,mix(L.hair,"#ffffff",.25));
    if(frame===2){ r(5,7+dy,2,1,mix(L.skin,"#000000",.35)); r(9,7+dy,2,1,mix(L.skin,"#000000",.35)); }
    else { r(6,6+dy,1,2,o); r(9,6+dy,1,2,o); }
    if(frame===3) r(7,8+dy,2,1,o);
    if(look==="colleague"){ r(7,11+dy,2,1,C.white); r(7,12+dy,2,4,C.red);                      /* tie, spreadsheet */
      r(9,13+dy,6,6,o); r(10,14+dy,4,4,C.white); r(10,15+dy,4,1,L.top); r(11,14+dy,1,4,L.topD); }
    else if(look==="trainee"){ r(5,11+dy,6,1,L.topD); r(1,13+dy,6,5,o); r(2,14+dy,4,3,C.cream); r(3,15+dy,2,1,C.greyD); }  /* notebook */
    else if(look==="engineer"){ r(4,5+dy,8,1,o); r(7,6+dy,2,1,o); [4,9].forEach(x=>{ r(x,6+dy,3,2,C.white); r(x,8+dy,3,1,o); if(frame!==2) r(x+1,6+dy,1,2,o); });   /* glasses, hoodie */
      r(7,11+dy,2,2,C.white); r(6,14+dy,4,2,L.topD); }
    else { r(7,11+dy,2,3,C.white); r(5,11+dy,2,1,L.topD); r(9,11+dy,2,1,L.topD); r(12,5+dy,2,3,C.greyL); r(11,8+dy,1,1,C.greyD); }  /* jacket, headset */
  });
}
zones.forEach(z=>(z.npcs||[]).forEach(n=>{ n.talks=0; n.frames=[0,1,2,3].map(f=>npcSprite(n.look,f));
  if(z.room[n.y][n.x]!==".") console.warn("npc not on free floor",z.key,n.name); }));
const npcStill=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)");

function npcAt(z,x,y){ return (z&&z.npcs||[]).find(n=>n.x===x&&n.y===y)||null; }
function interactNPC(n){ const text=n.lines[n.talks++%n.lines.length]; say([{title:n.name,text}]); track("npc_talked",{office:room.name}); }
function npcFrame(n){
  if(npcStill&&npcStill.matches) return 0;
  const t=clock+n.x;
  if(t%4.1<.14) return 2;
  if(n.look==="avatar"&&t%5>3.4&&(t*6|0)%2) return 3;   /* rehearsing */
  return t%2.4<1.2?0:1;
}
function drawNPCs(z,ents){
  (z.npcs||[]).forEach(n=>{ const px=n.x*TILE, b=(n.y+1)*TILE-3; ents.push({k:b,d:()=>{
    ctx.fillStyle="rgba(0,0,0,.22)"; ctx.fillRect(px+7,b-3,18,5); blitB(n.frames[npcFrame(n)],px,b); }}); });
}
