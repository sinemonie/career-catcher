"use strict";
/* ============================================================
   PROGRESS ON THIS DEVICE
   One JSON blob in localStorage. Everything read back is treated as untrusted:
   anything odd is dropped, and the hero is only put somewhere he can walk home from.
   ============================================================ */
const SAVE_KEY="careerCatchers.save", SAVE_VERSION=1;
function readSave(){
  try{ const s=JSON.parse(window.localStorage.getItem(SAVE_KEY));
    return s&&typeof s==="object"&&s.v===SAVE_VERSION&&s.zones&&typeof s.zones==="object"?s:null; }catch(e){ return null; }
}
function hasSave(){ return !!readSave(); }
function clearSave(){ try{ window.localStorage.removeItem(SAVE_KEY); }catch(e){} }
function saveGame(){
  if(!state.started) return;
  const s={ v:SAVE_VERSION, zones:{}, flags:Object.assign({},flags), pos:mode==="room"&&room?{x:room.worldX,y:ROAD_Y}:{x:P.x,y:P.y} };
  zones.forEach(z=>{ s.zones[z.key]={ got:z.gems.map(g=>g.got?1:0), star:z.gems.map(g=>g.star?1:0), claimed:z.claimed, visited:z.visited }; });
  try{ window.localStorage.setItem(SAVE_KEY,JSON.stringify(s)); }catch(e){}
}
/* can the hero walk from the start of the road to x,y with the gates as they are now? */
function worldReachable(tx,ty){
  const seen=new Set(["3,"+ROAD_Y]), q=[[3,ROAD_Y]];
  while(q.length){ const [x,y]=q.shift(); if(x===tx&&y===ty) return true;
    for(const d in DV){ const nx=x+DV[d][0], ny=y+DV[d][1], k=nx+","+ny; if(!seen.has(k)&&!worldBlocked(nx,ny)){ seen.add(k); q.push([nx,ny]); } } }
  return false;
}
function loadGame(){
  const s=readSave(); if(!s) return false;
  let open=true;
  zones.forEach(z=>{ const d=s.zones[z.key]||{}, got=Array.isArray(d.got)?d.got:[], star=Array.isArray(d.star)?d.star:[];
    z.gems.forEach((g,i)=>{ g.got=open&&!!got[i]; g.star=g.got&&!!star[i]; });
    z.visited=open&&!!d.visited; z.claimed=open&&!!d.claimed&&z.gems.every(g=>g.got); open=z.claimed; });
  Object.keys(flags).forEach(k=>{ flags[k]=!!(s.flags&&s.flags[k]===true); });
  let x=s.pos&&s.pos.x, y=s.pos&&s.pos.y;
  if(doorAt(x,y)) y=ROAD_Y;
  if(!Number.isInteger(x)||!Number.isInteger(y)||!worldReachable(x,y)){
    const z=zones.find(z=>!z.claimed)||zones[zones.length-1]; x=z.worldX; y=ROAD_Y; }
  mode="world"; room=null; particles=[]; floaters=[];
  Object.assign(P,{x,y,fx:x,fy:y,t:1,moving:false,facing:"down"});
  updateHUD(); return true;
}
window.addEventListener("pagehide",saveGame);
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden") saveGame(); });
