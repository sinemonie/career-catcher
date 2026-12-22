"use strict";
/* ============================================================
   FADE + PARTICLES
   ============================================================ */
function startFade(cb){ fade.dir=1; fade.cb=cb; clearDirs(); }
function updateFade(dt){
  if(fade.dir===1){ fade.a+=dt/.18; if(fade.a>=1){ fade.a=1; fade.dir=-1; const cb=fade.cb; fade.cb=null; if(cb) cb(); } }
  else if(fade.dir===-1){ fade.a-=dt/.18; if(fade.a<=0){ fade.a=0; fade.dir=0; const f=fade.after; fade.after=null; if(f) f(); } }
}
function burst(x,y,color,n){ for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, s=40+Math.random()*80;
  particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-30,life:.6+Math.random()*.4,t:0,color}); } }
function updateParticles(dt){
  particles=particles.filter(p=>{ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=110*dt; return p.t<p.life; });
  floaters=floaters.filter(f=>{ f.t+=dt; f.y-=24*dt; return f.t<.8; });
}
function drawParticles(){
  particles.forEach(p=>{ ctx.globalAlpha=Math.max(0,1-p.t/p.life); ctx.fillStyle=p.color; ctx.fillRect(Math.round(p.x)-2,Math.round(p.y)-2,4,4); });
  ctx.globalAlpha=1;
  drawFloaters();
  ctx.globalAlpha=1;
}

/* ============================================================
   RENDER: shared pieces
   ============================================================ */
function drawTS(key,cx,bottom,w,flip){ const d=TS_DIMS[key], h=w*d[1]/d[0], img=TSI[key];
  if(isReady(img)){ const x=Math.round(cx-w/2), y=Math.round(bottom-h); ctx.imageSmoothingEnabled=w*RES<d[0];   // only shrunk art is smoothed
    if(flip){ ctx.save(); ctx.translate(x+Math.round(w),y); ctx.scale(-1,1); ctx.drawImage(img,0,0,Math.round(w),Math.round(h)); ctx.restore(); }
    else ctx.drawImage(img,x,y,Math.round(w),Math.round(h)); ctx.imageSmoothingEnabled=false; }
  return h; }
/* asset-pack art at its native pixels (half size on the 416px grid) */
function drawHQ(z,cx,bottom){ const key=z.key+"HQ", d=TS_DIMS[key]; return drawTS(key,cx,bottom,d[0]/RES); }
function drawUnit(key,cx,feetY,o){ const u=UNITS[key], img=UNIT_IMG[key], s=(o&&o.scale)||1/RES; if(!isReady(img)) return;
  const f=u.n>1&&!calmMotion()?Math.floor((clock+cx*.013)*8)%u.n:0;
  ctx.save(); ctx.translate(Math.round(cx),Math.round(feetY)); if(o&&o.flip) ctx.scale(-1,1);
  ctx.drawImage(img,f*u.w,0,u.w,u.h,-u.ax*s,-u.ay*s,u.w*s,u.h*s); ctx.restore(); }
function drawTSH(key,cx,bottom,h,flip){ const d=TS_DIMS[key]; return drawTS(key,cx,bottom,h*d[0]/d[1],flip); }
function drawHero(cx,feetY){
  const dispW=TILE*2.9, dispH=dispW*64/48;
  ctx.fillStyle="rgba(0,0,0,.25)"; ctx.fillRect(Math.round(cx-8),Math.round(feetY-2),16,4);
  const img=P.moving?HERO["walk_"+P.facing]:HERO["idle_"+P.facing];
  const frame=P.moving?Math.floor(walkClock*10)%8:0;
  if(isReady(img)) ctx.drawImage(img,frame*48,0,48,64,Math.round(cx-dispW/2),Math.round(feetY-dispH*.68),Math.round(dispW),Math.round(dispH));
}
function heroEntity(ents){ const rp=renderPos(); const feet=rp.y*TILE+29; ents.push({k:feet,d:()=>drawHero((rp.x+.5)*TILE,feet)}); }
function drawLabel(text,cx,y,locked){
  ctx.font="8px "+FONT; ctx.textAlign="left";
  const tw=Math.ceil(ctx.measureText(text).width), w=tw+10+(locked?12:0), x=Math.round(clamp(cx-w/2,cam.x+4,cam.x+VIEW_W-w-4));
  ctx.fillStyle="rgba(20,24,36,.88)"; ctx.fillRect(x,Math.round(y),w,14);
  if(locked) blit(SPR.lock,x+4,Math.round(y)+3,1);
  ctx.fillStyle=locked?"#aab3c2":"#ffffff"; ctx.fillText(text,x+5+(locked?12:0),Math.round(y)+11);
}

const GUARD_LOOK=["guard_green","guard_red","guard_blue","guard_pink"];
const labelY=z=>Math.max(20,z._top-16);   // leaves room for the objective arrow under the top edge

/* ============================================================
   RENDER: overworld
   ============================================================ */
function drawGround(x,y){
  const px=x*TILE, py=y*TILE, t=groundType(x,y);
  if(t==="water"||t==="pier"){
    if(isReady(TSI.water)) ctx.drawImage(TSI.water,px,py,TILE,TILE); else { ctx.fillStyle="#4ea8a6"; ctx.fillRect(px,py,TILE,TILE); }
    const ph=Math.floor(clock*2), h=(x*73+y*37+ph*11)%7;
    if(h<3){ ctx.fillStyle="rgba(255,255,255,.35)"; ctx.fillRect(px+6+h*6,py+8+h*6,6,2); }
    ctx.fillStyle="rgba(235,252,250,.75)";
    if(x===WATER_X0) ctx.fillRect(px,py+((y+ph)%2)*2,3,TILE);
    if(x===WATER_X1) ctx.fillRect(px+TILE-3,py+((y+ph+1)%2)*2,3,TILE);
    if(t==="pier") blit(SPR.pier,px,py);
    return;
  }
  if(t==="sand"){ blit(SPR.sand,px,py); }
  else if(isReady(TSI.grass)) ctx.drawImage(TSI.grass,px,py,TILE,TILE);
  else { ctx.fillStyle="#9dc25a"; ctx.fillRect(px,py,TILE,TILE); }
  if(t==="path"){ blit(SPR.path,px,py); ctx.fillStyle="#b8955a";
    if(groundType(x,y-1)!=="path") ctx.fillRect(px,py,TILE,2);
    if(groundType(x,y+1)!=="path") ctx.fillRect(px,py+TILE-2,TILE,2); }
}
function renderWorld(){
  const rp=renderPos();
  cam.x=Math.round(clamp((rp.x+.5)*TILE-VIEW_W/2,0,WORLD_COLS*TILE-VIEW_W));
  ctx.save(); ctx.translate(-cam.x,0);
  const c0=Math.max(0,Math.floor(cam.x/TILE)-1), c1=Math.min(WORLD_COLS-1,Math.ceil((cam.x+VIEW_W)/TILE)+1);
  for(let y=0;y<ROWS;y++) for(let x=c0;x<=c1;x++) drawGround(x,y);
  const ents=[];
  props.forEach(p=>{ if(p.x<c0-1||p.x>c1+1) return; const cx=(p.x+.5)*TILE, b=(p.y+1)*TILE;
    if(p.kind==="tree1"||p.kind==="tree2") ents.push({k:b,d:()=>drawTSH(p.kind,cx,b+2,TILE*1.9)});
    else if(p.kind==="bush") ents.push({k:b,d:()=>drawTS("bush",cx,b-2,TILE*1.05)});
    else ents.push({k:b,d:()=>drawTS(p.kind,cx,b-4,p.kind==="rock2"?TILE*1.05:TILE*.8)}); });
  SIGNS.forEach(s=>{ if(s.x<c0-1||s.x>c1+1) return; const b=(s.y+1)*TILE; ents.push({k:b,d:()=>blitB(SPR.sign,s.x*TILE,b-2)}); });
  zones.forEach(z=>{ const cx=(z.worldX+.5)*TILE, b=4*TILE-2; ents.push({k:b,d:()=>{
    z._top=b-drawHQ(z,cx,b); }}); });
  GATES.forEach(g=>{ const p=guardPos(g), b=(p.y+1)*TILE; ents.push({k:b-1,d:()=>{
    drawUnit(GUARD_LOOK[g.zone],(p.x+.5)*TILE,b,{flip:true});
    if(!zones[g.zone].claimed) blit(SPR.lock,(p.x+.5)*TILE-7,b-TILE*1.5-14+Math.round(Math.sin(clock*3)*1.5),2); }}); });
  { const b=(MINER.y+1)*TILE; ents.push({k:b-1,d:()=>drawUnit("miner",(MINER.x+.5)*TILE,b,{flip:true})}); }
  rush.nuggets.forEach(n=>{ const b=(n.y+1)*TILE; ents.push({k:b-2,d:()=>{
    const bob=Math.round(Math.sin(clock*5+n.x)*2), w=n.v>1?TILE*.95:TILE*.62;
    ctx.fillStyle="rgba(0,0,0,.2)"; ctx.fillRect((n.x+.5)*TILE-8,b-6,16,3);
    drawTS("gold",(n.x+.5)*TILE,b-5+bob,w);
    if(((clock*4+n.x)|0)%4===0){ ctx.fillStyle="#ffffff"; ctx.fillRect((n.x+.5)*TILE+6,b-TILE*.8+bob,2,2); } }}); });
  heroEntity(ents);
  ents.sort((a,b)=>a.k-b.k).forEach(e=>e.d());
  if(state.started) zones.forEach((z,i)=>{ if(z._top===undefined) return; const cx=(z.worldX+.5)*TILE; if(cx<cam.x||cx>cam.x+VIEW_W) return; drawLabel(z.name,cx,labelY(z),!zoneUnlocked(i)); });
  const tgt=currentTarget();
  if(tgt){ const bob=Math.round(Math.sin(clock*5)*3); blit(SPR.arrow,tgt.x-9,Math.max(4,tgt.y-14)+bob,2); }
  drawParticles();
  ctx.restore();
}
function currentTarget(){
  if(!state.started||rush.phase!=="idle") return null;
  const i=zones.findIndex(z=>!z.claimed);
  if(i===-1) return {x:(MINER.x+.5)*TILE,y:(MINER.y+1)*TILE-TILE*1.3-4};
  const z=zones[i]; if(z._top===undefined) return null;
  return {x:(z.worldX+.5)*TILE,y:labelY(z)-2};
}

/* ============================================================
   RENDER: interiors (Pokémon Red/Green layout)
   ============================================================ */
/* side and front walls seen from above, so the floor doesn't just stop at the void */
function drawRoomShell(z){
  const w=THEMES[z.key].wain, top=mix(w,"#ffffff",.3), L=TILE, R=12*TILE, B=8*TILE, T=10;
  const wall=(x,y,ww,hh)=>{ ctx.fillStyle=C.out; ctx.fillRect(x,y,ww,hh); ctx.fillStyle=w; ctx.fillRect(x+2,y+2,ww-4,hh-4); ctx.fillStyle=top; ctx.fillRect(x+2,y+2,ww-4,2); };
  wall(L-T,0,T,B+T); wall(R,0,T,B+T); wall(L-T,B,5*TILE+T,T); wall(7*TILE,B,5*TILE+T,T);
  ctx.fillStyle=w; ctx.fillRect(L-T+2,B-2,T-4,6); ctx.fillRect(R+2,B-2,T-4,6);
}
const GOLD_GEM=gemSprite(C.gold);
function sparkle(x,y,r){ ctx.fillStyle="#ffffff"; ctx.fillRect(x-1,y-r,2,r*2); ctx.fillRect(x-r,y-1,r*2,2); }
function renderRoom(){
  const z=room, M=z.room;
  ctx.fillStyle=C.voidc; ctx.fillRect(0,0,VIEW_W,VIEW_H);
  for(let y=0;y<9;y++) for(let x=0;x<13;x++){ const ch=M[y][x]; if(ch===" ") continue; const px=x*TILE, py=y*TILE;
    if(y===0) blit(z.spr.wallTop,px,py); else if(y===1) blit(z.spr.wallLow,px,py); else if(ch==="M") blit(SPR.mat,px,py); else blit(z.spr.floor,px,py); }
  drawRoomShell(z);
  ctx.fillStyle="rgba(0,0,0,.12)"; ctx.fillRect(TILE,2*TILE,11*TILE,5);
  const row0=M[0];
  for(let x=1;x<12;x++){ const ch=row0[x], px=x*TILE;
    if(ch==="B") blit(SPR.bookshelf,px,0); else if(ch==="F") blit(SPR.cabinet,px,0);
    else if(ch==="N") blit(SPR.window,px,0); else if(ch==="C") blit(SPR.clock,px,0);
    else if(ch==="V") blit(SPR.tv,px,0); else if(ch==="Z") blit(z.spr.plaque,px,0);
    else if(ch==="H") blit(whiteboard(row0[x-1]!=="H",row0[x+1]!=="H",x),px,0);
    else if(ch==="G") blit(greenscreen(row0[x-1]!=="G",row0[x+1]!=="G"),px,0); }
  const ents=[];
  for(let y=2;y<8;y++) for(let x=1;x<12;x++){ const ch=M[y][x], px=x*TILE, b=(y+1)*TILE;
    if(ch==="D") ents.push({k:b,d:()=>blitB(SPR.cubicle,px,b)});
    else if(ch==="d") ents.push({k:b,d:()=>blitB(SPR.sdesk,px,b)});
    else if(ch==="L") ents.push({k:b,d:()=>blitB(SPR.lectern,px,b)});
    else if(ch==="e") ents.push({k:b,d:()=>blitB(bench(M[y][x-1]!=="e",M[y][x+1]!=="e"),px,b)});
    else if(ch==="S"&&M[y][x-1]!=="S") ents.push({k:b,d:()=>blitB(SPR.sofa,px,b)});
    else if(ch==="R") ents.push({k:b,d:()=>blitB(SPR.rack,px,b)});
    else if(ch==="K") ents.push({k:b,d:()=>blitB(SPR.camera,px,b)});
    else if(ch==="Y") ents.push({k:b,d:()=>blitB(z.spr.beanbag,px,b)});
    else if(ch==="o") ents.push({k:b,d:()=>blitB(SPR.round,px,b)});
    else if(ch==="P") ents.push({k:b,d:()=>blitB(SPR.plant,px,b)});
    else if(ch==="T"&&M[y][x-1]!=="T") ents.push({k:b,d:()=>drawTrophyTable(z,px,b)}); }
  drawNPCs(z,ents);
  z.gems.forEach(g=>{ if(g.got) return; const b=(g.y+1)*TILE; ents.push({k:b-1,d:()=>{
    const bob=Math.round(Math.sin(clock*3+g.x)*2);
    ctx.fillStyle="rgba(0,0,0,.18)"; ctx.fillRect(g.x*TILE+10,b-7,12,3);
    if(g.catch){ /* the one that needs catching: gold, with a steady run of sparkles */
      const x=g.x*TILE, y=g.y*TILE-4+bob, n=(clock*5|0)%4, at=[[26,6],[5,22],[4,5],[27,24]];
      blit(GOLD_GEM,x,y); ctx.fillStyle=C.gold; at.forEach(([a,c],i)=>{ if(i!==n) ctx.fillRect(x+a-1,y+c-1,2,2); });
      sparkle(x+at[n][0],y+at[n][1],5); return; }
    blit(z.spr.gem,g.x*TILE,g.y*TILE-4+bob);
    if(((clock*2+g.x*.7)|0)%3===0){ ctx.fillStyle="#ffffff"; ctx.fillRect(g.x*TILE+24,g.y*TILE+2+bob,2,6); ctx.fillRect(g.x*TILE+22,g.y*TILE+4+bob,6,2); } }}); });
  heroEntity(ents);
  ents.sort((a,b)=>a.k-b.k).forEach(e=>e.d());
  drawParticles();
}
function drawTrophyTable(z,px,b){
  blitB(z.spr.table,px,b);
  const cx=px+48, top=b-40;
  const ready=found(z)===z.gems.length;
  if(ready&&!z.ongoing){ const bob=z.claimed?0:Math.round(Math.sin(clock*4)*2);
    if(!z.claimed){ ctx.globalAlpha=.35+.25*Math.sin(clock*6); ctx.fillStyle=C.goldL; ctx.fillRect(cx-22,top-34+bob,44,36); ctx.globalAlpha=1; }
    blitB(z.spr.trophy,cx-16,top+14+bob); }
  else blitB(SPR.stand,cx-16,top+14);
}

