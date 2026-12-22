"use strict";
/* ============================================================
   MAIN LOOP
   ============================================================ */
function update(dt){
  clock+=dt;
  updateFade(dt); updateDialog(dt); updateRush(dt);
  if(modal.cur&&modal.cur.update&&!dlg.open) modal.cur.update(dt);
  if(state.started) updatePlayer(dt);
  updateParticles(dt); updateUI(); updateMusic();
}
function render(){
  ctx.clearRect(0,0,VIEW_W,VIEW_H);
  if(modal.cur&&modal.cur.render) modal.cur.render(); else if(mode==="room"&&room) renderRoom(); else renderWorld();
  if(fade.a>0){ ctx.fillStyle="rgba(0,0,0,"+fade.a.toFixed(3)+")"; ctx.fillRect(0,0,VIEW_W,VIEW_H); }
}
let last=performance.now();
function frame(now){ const dt=Math.min(.05,Math.max(0,(now-last)/1000)); last=now; update(dt); render(); requestAnimationFrame(frame); }
updateHUD(); openTitle();
requestAnimationFrame(frame);
