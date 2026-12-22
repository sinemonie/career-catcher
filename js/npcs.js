"use strict";
/* ============================================================
   OFFICE CHARACTERS
   Who stands where and what they say lives in data.js (zone.npcs). look is a key of UNITS in assets.js.
   ============================================================ */
zones.forEach(z=>(z.npcs||[]).forEach(n=>{ n.talks=0;
  if(!UNITS[n.look]||z.room[n.y][n.x]!==".") console.warn("npc misplaced",z.key,n.name); }));

function npcAt(z,x,y){ return (z&&z.npcs||[]).find(n=>n.x===x&&n.y===y)||null; }
function interactNPC(n){ const text=n.lines[n.talks++%n.lines.length]; say([{title:n.name,text}]); track("npc_talked",{office:room.name}); }
function drawNPCs(z,ents){
  (z.npcs||[]).forEach(n=>{ const b=(n.y+1)*TILE; ents.push({k:b-3,d:()=>drawUnit(n.look,(n.x+.5)*TILE,b-1,{flip:n.x>6})}); });
}
