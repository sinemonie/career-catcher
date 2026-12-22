"use strict";
/* ============================================================
   CATCHES: one short themed minigame per office.
   done(clean) always ends in the memory being revealed; playing cleanly only adds a star.
   Flow: intro -> play -> hold (see the final board) -> result -> closeModal() -> done(clean)
   ============================================================ */
const CATCH_LOCK=.5, CATCH_IDLE=30, CATCH_HOLD=.9, CATCH_RESULT=5;
const calmMotion=()=>!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/* ---- drawing helpers ---- */
function cText(s,x,y,size,col,align){ ctx.font=size+"px "+FONT; ctx.textAlign=align||"left"; ctx.textBaseline="top"; ctx.fillStyle=col||C.out;
  if("letterSpacing" in ctx) ctx.letterSpacing="0.01px"; /* stops the font joining "fi" into one squashed letter */
  ctx.fillText(s,Math.round(x),Math.round(y)); ctx.textAlign="left"; ctx.textBaseline="alphabetic"; if("letterSpacing" in ctx) ctx.letterSpacing="0px"; }
function cBox(x,y,w,h,fill,edge){ x=Math.round(x); y=Math.round(y);
  ctx.fillStyle=C.out; ctx.fillRect(x+2,y,w-4,h); ctx.fillRect(x,y+2,w,h-4);
  ctx.fillStyle=fill||C.white; ctx.fillRect(x+3,y+3,w-6,h-6);
  if(edge){ ctx.fillStyle=edge; ctx.fillRect(x+5,y+5,w-10,2); ctx.fillRect(x+5,y+h-7,w-10,2); ctx.fillRect(x+5,y+5,2,h-10); ctx.fillRect(x+w-7,y+5,2,h-10); } }
const CSPR={
  heart:sprite(8,7,r=>{ ["01100110","11111111","11111111","11111111","01111110","00111100","00011000"].forEach((l,y)=>[...l].forEach((c,x)=>{ if(c==="1") r(x,y,1,1,C.redL); })); r(2,2,1,1,"#ffffff"); }),
  heartOff:sprite(8,7,r=>{ ["01100110","10011001","10000001","10000001","01000010","00100100","00011000"].forEach((l,y)=>[...l].forEach((c,x)=>{ if(c==="1") r(x,y,1,1,C.grey); })); }),
  star:sprite(17,16,r=>{ ["........#........",".......#o#.......",".......#o#.......","......#ooo#......","......#ooo#......","#######ooo#######","#ooooooooooooooo#",".#ooooooooooooo#.","..#ooooooooooo#..","...#ooooooooo#...","...#ooooooooo#...","..#ooooooooooo#..","..#ooooo#ooooo#..",".#oooo##.##oooo#.",".#oo##.....##oo#.",".###.........###."]
    .forEach((l,y)=>[...l].forEach((c,x)=>{ if(c==="#") r(x,y,1,1,C.out); else if(c==="o") r(x,y,1,1,y>10?C.goldD:C.gold); })); r(8,3,1,3,C.goldL); r(3,6,5,1,C.goldL); }),
  todo:sprite(12,12,r=>{ r(1,1,10,10,C.out); r(3,3,6,6,C.white); }),
  doing:sprite(12,12,r=>{ r(1,1,10,2,C.out); r(1,9,10,2,C.out); r(2,3,8,1,C.out); r(3,4,6,1,C.out); r(5,5,2,2,C.out); r(3,7,2,1,C.out); r(7,7,2,1,C.out); r(2,8,8,1,C.out); }),
  done:sprite(12,12,r=>{ [[1,6],[2,7],[3,8],[4,9],[5,8],[6,7],[7,6],[8,5],[9,4],[10,3]].forEach(([x,y])=>r(x-1,y-2,2,3,C.out)); })
};
/* chunky arrow drawn on a 9x9 grid, any direction */
const CARROW={}; ["up","down","left","right"].forEach(d=>{ CARROW[d]=(fg,line)=>{ const k=d+fg+line; return CARROW[k]||(CARROW[k]=sprite(11,11,r=>{
  const cells=[]; for(let i=0;i<5;i++) for(let j=-i;j<=i;j++) cells.push([i,j]); for(let i=5;i<9;i++) for(let j=-1;j<=1;j++) cells.push([i,j]);
  const at=(i,j)=>d==="up"?[4+j,i]:d==="down"?[4+j,8-i]:d==="left"?[i,4+j]:[8-i,4+j];
  if(line) cells.forEach(([i,j])=>{ const [x,y]=at(i,j); r(x,y,3,3,line); });
  cells.forEach(([i,j])=>{ const [x,y]=at(i,j); r(x+1,y+1,1,1,fg); }); })); }; });
function cArrow(d,cx,cy,scale,fg,line){ const s=CARROW[d](fg,line||""); blit(s,cx-s.width*scale/2,cy-s.height*scale/2,scale); }
function cButton(b,cx,cy){ /* A button, or a d-pad with the arms that matter lit */
  if(b==="A"){ cBox(cx-13,cy-13,26,26,C.red); cText("A",cx-7,cy-7,16,"#ffffff"); return; }
  ctx.fillStyle=C.out; ctx.fillRect(cx-6,cy-16,12,32); ctx.fillRect(cx-16,cy-6,32,12);
  const arm={u:[cx-4,cy-14],d:[cx-4,cy+6],l:[cx-14,cy-4],r:[cx+6,cy-4]};
  for(const k in arm){ ctx.fillStyle=b.includes(k)?C.gold:C.greyD; ctx.fillRect(arm[k][0],arm[k][1],8,8); } }
const shuffled=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ============================================================
   SHARED FRAME
   Each game: { title, goal, keys:[[button,label]..], tip, time, hearts?, press(b), update(dt), draw(), paused?() }
   A game calls g.finish(clean) when it ends, g.slip() for a mistake (one is forgiven).
   ============================================================ */
function startCatch(z,gem,done){
  const make=CATCH_GAMES[z.key];
  if(!make){ done(false); return; }
  const g={ z, hearts:2, phase:"intro", t:0, clean:false };
  Object.assign(g,make(g)); g.left=g.time; g.repeat=0;
  const set=p=>{ g.phase=p; g.t=0; };
  let ended=false;
  const end=skipped=>{ if(ended) return; ended=true;
    track("catch_finished",{office:z.name,clean:g.clean,skipped:!!skipped}); closeModal(); done(g.clean); };
  g.finish=clean=>{ if(g.phase!=="play") return; g.clean=!!clean; set("hold"); };
  g.slip=()=>{ sfx("bad"); g.hearts--; g.shake=calmMotion()?0:.25; if(g.hearts<=0) g.finish(false); };
  const start=()=>{ sfx("select"); set("play"); };
  openModal({
    press(b){
      if(b==="start") b="a";
      if(g.phase==="intro"){ if(g.t<CATCH_LOCK) return; if(b==="a") start(); else if(b==="b"){ sfx("back"); end(true); } }
      else if(g.phase==="play"){ if(b==="b"){ if(g.t<CATCH_LOCK) return; sfx("back"); end(true); } else if(b!=="select"&&(b!=="a"||g.t>=.35)){ g.repeat=.32; g.press(b); } }
      else if(g.phase==="result"){ if(g.t>=CATCH_LOCK+.2&&(b==="a"||b==="b")) end(false); }
    },
    update(dt){
      g.t+=dt; if(g.shake>0) g.shake-=dt;
      if(g.phase==="intro"){ if(g.t>=CATCH_IDLE) start(); }        // nobody there: play itself out
      else if(g.phase==="play"){
        const d=curDir(); if(g.hold&&d){ g.repeat-=dt; if(g.repeat<=0){ g.repeat=.13; g.press(d); } }
        if(!(g.paused&&g.paused())){ g.left-=dt; if(g.left<=0){ g.left=0; g.finish(false); return; } }
        g.update(dt);
      }
      else if(g.phase==="hold"){ if(g.t>=CATCH_HOLD){ set("result"); sfx(g.clean?"catchwin":"catchmiss"); } }
      else if(g.t>=CATCH_RESULT) end(false);
    },
    render(){ drawCatch(g); }
  });
}
function drawCatch(g){
  const th=THEMES[g.z.key], z=g.z;
  ctx.fillStyle=th.a; ctx.fillRect(0,0,VIEW_W,VIEW_H);
  for(let y=1;y<ROWS;y++) for(let x=0;x<VIEW_COLS;x++) blit(z.spr.floor,x*TILE,y*TILE);
  ctx.save(); if(g.shake>0) ctx.translate(Math.floor(g.shake*30)%2?3:-3,0); g.draw(); ctx.restore();
  /* header: title, tries, time as a number and as a bar */
  ctx.fillStyle=C.out; ctx.fillRect(0,0,VIEW_W,40);
  cText(g.title,10,9,16,z.accent);
  if(g.status) g.status(); else for(let i=0;i<2;i++) blit(i<g.hearts?CSPR.heart:CSPR.heartOff,VIEW_W-104+i*22,10);
  const low=g.left<=4, waiting=g.paused&&g.paused();
  cText(String(Math.ceil(g.left)),VIEW_W-10,9,16,low?C.redL:C.white,"right");
  ctx.fillStyle=C.greyD; ctx.fillRect(4,31,VIEW_W-8,6);
  ctx.fillStyle=waiting?C.grey:low?C.redL:C.gold; ctx.fillRect(4,31,Math.round((VIEW_W-8)*g.left/g.time),6);
  if(g.phase==="intro") drawCatchIntro(g); else if(g.phase==="result") drawCatchResult(g);
}
function cDim(){ ctx.fillStyle="rgba(13,14,20,.72)"; ctx.fillRect(0,0,VIEW_W,VIEW_H); }
const cBlink=t=>calmMotion()||(t*1.3)%1<.7;
function drawCatchIntro(g){
  cDim(); const x=16, w=VIEW_W-32, y=24, h=240; cBox(x,y,w,h,C.white,"#9aa6b8");
  ctx.fillStyle=g.z.accent; ctx.fillRect(x+10,y+10,w-20,42); blit(g.z.spr.plaque,x+15,y+15);
  cText(g.title,x+58,y+24,16);
  cText(g.goal,VIEW_W/2,y+68,12,C.out,"center");
  const n=g.keys.length, cw=(w-40)/n;
  g.keys.forEach(([b,l],i)=>{ const cx=x+20+cw*(i+.5); cButton(b,cx,y+110); cText(l,cx,y+134,12,C.out,"center"); });
  cText(g.tip,VIEW_W/2,y+166,12,C.greyD,"center");
  ctx.fillStyle="#c9d0dc"; ctx.fillRect(x+18,y+190,w-36,2);
  if(g.t<CATCH_LOCK||cBlink(g.t-CATCH_LOCK)) cText("A: START",x+28,y+204,16,g.t<CATCH_LOCK?C.grey:C.out);
  cText("B: SKIP",x+w-28,y+206,12,C.greyD,"right");
}
function drawCatchResult(g){
  cDim(); const x=40, w=VIEW_W-80, y=54, h=180; cBox(x,y,w,h,C.white,"#9aa6b8");
  const bob=calmMotion()?0:Math.round(Math.sin(g.t*5)*2);
  if(g.clean) blit(CSPR.star,VIEW_W/2-34,y+18+bob,4); else blit(g.z.spr.gem,VIEW_W/2-32,y+18,4);
  cText(g.clean?"Clean catch!":"Close enough",VIEW_W/2,y+92,16,C.out,"center");
  cText(g.clean?"Memory + a star":"You keep the memory",VIEW_W/2,y+118,12,C.greyD,"center");
  if(g.t>=CATCH_LOCK+.2&&cBlink(g.t-CATCH_LOCK-.2)) cText("A: OK",VIEW_W/2,y+146,16,C.out,"center");
}

const CATCH_GAMES={
/* ---- Growthink: find the row that matches the lookup key ---- */
growthink(g){
  const FRUIT=[["PLUM","PEAR"],["LIME","LIMA"],["FIGS","PEAS"],["KALE","KIWI"],["CORN","COCO"]];
  const sets=shuffled(FRUIT).slice(0,3); let round=0, cur=0, rows=[], target=0, wait=0, mark={};
  const deal=()=>{ const [a,b]=sets[round], d=shuffled(["2","3","4","5","6","8","9"]), x=d[0], y=d[1], w=d[2];
    const key=a+"-"+x+y; rows=shuffled([key,a+"-"+y+x,a+"-"+x+w,b+"-"+x+y,b+"-"+y+x,a+"-"+w+y]);
    if(rows[cur]===key){ const j=(cur+3)%6; [rows[cur],rows[j]]=[rows[j],rows[cur]]; }
    target=rows.indexOf(key); mark={}; };
  deal();
  return { title:"VLOOKUP", goal:"Find the row that matches.", keys:[["ud","MOVE"],["A","PICK"]], tip:"3 lookups. 1 slip is fine.", time:20, hold:true,
    paused:()=>wait>0,
    peek:()=>({cur,target,wait}),
    press(b){ if(wait>0) return;
      if(b==="up"||b==="down"){ cur=(cur+(b==="up"?5:1))%6; sfx("talk"); }
      else if(b==="a"&&!mark[cur]){ if(cur===target){ sfx("good"); mark[cur]="ok"; wait=.7; if(round===2) g.finish(true); } else { mark[cur]="bad"; g.slip(); } } },
    update(dt){ if(wait>0){ wait-=dt; if(wait<=0&&round<2){ round++; deal(); } } },
    draw(){
      cBox(12,48,392,36,C.white); ctx.fillStyle=g.z.accent; ctx.fillRect(15,51,86,30); cText("FIND",27,58,16);
      cText(rows[target],116,58,16); cText((round+1)+"/3",392,60,12,C.greyD,"right");
      const x0=12, y0=90, rh=28, num=34, colA=190; cBox(x0,y0,392,rh*6+24,C.white);
      ctx.fillStyle=C.greyL; ctx.fillRect(x0+3,y0+3,386,16); ctx.fillRect(x0+3,y0+3,num-3,rh*6+18);
      cText("A",x0+num+colA/2,y0+6,12,C.greyD,"center"); cText("B",x0+num+colA+84,y0+6,12,C.greyD,"center");
      rows.forEach((v,i)=>{ const y=y0+20+i*rh, m=mark[i];
        if(i===cur){ ctx.fillStyle=mix(g.z.accent,"#ffffff",.55); ctx.fillRect(x0+num,y,389-num,rh); }
        ctx.fillStyle=C.greyL; ctx.fillRect(x0+num,y,389-num,2); ctx.fillRect(x0+num+colA,y0+19,2,rh*6);
        cText(String(i+1),x0+20,y+9,12,C.greyD,"center"); cText(v,x0+num+30,y+7,16);
        if(!m&&i===target&&g.phase==="hold"&&!g.clean) cText("HERE",x0+num+colA+84,y+7,16,C.greenD,"center");
        if(m) cText(m==="ok"?"MATCH":"#N/A",x0+num+colA+84,y+7,16,m==="ok"?C.greenD:C.red,"center"); });
      const y=y0+20+cur*rh; ctx.fillStyle=C.out; ctx.fillRect(x0+num,y,colA+2,3); ctx.fillRect(x0+num,y+rh-1,colA+2,3); ctx.fillRect(x0+num,y,3,rh); ctx.fillRect(x0+num+colA-1,y,3,rh+2);
      cArrow("right",x0+num+16,y+15,2,C.out);
    } };
},
/* ---- cPrime: send each falling ticket to its column ---- */
cprime(g){
  const LANES=[{b:"left",k:"todo",name:"TO DO",col:C.screen},{b:"down",k:"doing",name:"DOING",col:C.gold},{b:"right",k:"done",name:"DONE",col:C.greenL}];
  let seq; do{ seq=shuffled([0,1,2,0,1,2,0,1]); }while(seq.some((v,i)=>i>1&&v===seq[i-1]&&v===seq[i-2]));
  const fall=[2.3,2.1,2,1.9,1.8,1.7,1.6,1.5];
  let i=0, p=0, fly=null, gap=.4, count=[0,0,0], flash=null;
  const TOP=48, FLOOR=176, land=ok=>{ if(ok){ sfx("good"); count[seq[i]]++; } else g.slip(); };
  const next=()=>{ i++; p=0; fly=null; gap=.15; if(i>=seq.length) g.finish(true); };
  return { title:"TICKET SORT", goal:"Send tickets where they fit.", keys:[["l","TO DO"],["d","DOING"],["r","DONE"]], tip:"Match icons. 1 slip is fine.", time:20,
    peek:()=>({want:LANES[seq[i]]&&LANES[seq[i]].b,ready:!fly&&gap<=0}),
    press(b){ const l=LANES.findIndex(v=>v.b===b); if(l<0||fly||gap>0||i>=seq.length) return; fly={l,t:0,y:TOP+(FLOOR-TOP)*p}; sfx("select"); },
    update(dt){
      if(flash){ flash.t-=dt; if(flash.t<=0) flash=null; }
      if(gap>0){ gap-=dt; return; }
      if(fly){ fly.t+=dt/.16; if(fly.t>=1){ const ok=fly.l===seq[i]; flash={l:fly.l,ok,t:.45}; land(ok); if(g.phase==="play") next(); } return; }
      p+=dt/fall[i]; if(p>=1){ p=1; flash={l:-1,t:.45}; land(false); if(g.phase==="play") next(); }
    },
    draw(){
      LANES.forEach((l,n)=>{ const x=8+n*135, hit=flash&&flash.l===n;
        cBox(x,212,130,70,hit&&!flash.ok?C.redL:l.col); blit(CSPR[l.k],x+34,217,2); cArrow(l.b,x+85,229,2,C.out);
        cText(l.name,x+65,254,16,C.out,"center");
        for(let c=0;c<count[n];c++){ cBox(x+100-c*4,186-c*8,24,24,C.white); }
        if(hit) cText(flash.ok?"YES":"NO",x+50,190,16,flash.ok?C.greenD:C.red,"center"); });
      cBox(12,50,84,30,C.white); cText(Math.min(i+1,8)+"/8",54,58,16,C.out,"center");
      if(flash&&flash.l<0) cText("MISSED",208,190,16,C.red,"center");
      if(i<seq.length&&gap<=0&&(g.phase==="play"||g.phase==="intro")){ const l=LANES[seq[i]]; let x=208, y=TOP+(FLOOR-TOP)*p-10;
        if(fly){ x+=(73+fly.l*135-208)*fly.t; y=fly.y-10+(196-fly.y)*fly.t; }
        y=Math.max(44,y); cBox(x-36,y,72,60,C.white); ctx.fillStyle=l.col; ctx.fillRect(x-33,y+3,66,44); blit(CSPR[l.k],x-18,y+7,3);
        ctx.fillStyle=C.greyL; ctx.fillRect(x-26,y+50,52,3); }
    } };
},
/* ---- Algolia: hot/cold search over a grid ---- */
algolia(g){
  const W=7,H=5,CW=56,CH=37,X0=12,Y0=98; let cx=3, cy=2, pings=8, last=null, ring=0, won=false;
  const seen={}; let hx,hy; const dist=(x,y)=>Math.max(Math.abs(x-hx),Math.abs(y-hy));
  do{ hx=Math.floor(Math.random()*W); hy=Math.floor(Math.random()*H); }while(dist(cx,cy)<2);
  const HEAT=[{w:"FOUND",c:C.gold},{w:"HOT",c:C.redL},{w:"WARM",c:C.gold},{w:"COOL",c:C.screenL},{w:"COLD",c:C.screen}];
  const heat=d=>HEAT[Math.min(d,4)];
  return { title:"SEARCH", goal:"Ping tiles to find a memory.", keys:[["udlr","MOVE"],["A","PING"]], tip:"HOT means right next to it.", time:20, hold:true,
    status(){ cText("PINGS "+pings,VIEW_W-60,11,12,pings<3?C.redL:C.white,"right"); },
    peek:()=>({cx,cy,seen,pings,W,H}),
    press(b){ if(DV[b]){ cx=clamp(cx+DV[b][0],0,W-1); cy=clamp(cy+DV[b][1],0,H-1); sfx("talk"); return; }
      if(b!=="a") return; const k=cx+","+cy; if(seen[k]!==undefined){ sfx("back"); return; }
      const d=dist(cx,cy); seen[k]=d; last=d; pings--; ring=.35;
      if(d===0){ won=true; sfx("good"); g.finish(true); } else { sfx(d===1?"good":"select"); if(pings<=0) g.finish(false); } },
    update(dt){ if(ring>0) ring-=dt; },
    draw(){
      cBox(12,46,392,44,last===null?C.white:heat(last).c);
      cText(last===null?"Pick a tile":last===0?"FOUND IT!":heat(last).w,208,60,16,C.out,"center");
      cBox(X0-6,Y0-5,W*CW+12,H*CH+9,C.white);
      const over=g.phase==="hold"||g.phase==="result";
      for(let y=0;y<H;y++) for(let x=0;x<W;x++){ const px=X0+x*CW, py=Y0+y*CH, d=seen[x+","+y];
        ctx.fillStyle=d!==undefined?heat(d).c:(x+y)%2?"#e4e8f2":"#d3daea"; ctx.fillRect(px+1,py+1,CW-2,CH-2);
        if(over&&x===hx&&y===hy) blit(g.z.spr.gem,px+12,py+2,2);
        else if(d!==undefined) cText(heat(d).w,px+CW/2,py+13,12,C.out,"center"); }
      if(!over||won){ const px=X0+cx*CW, py=Y0+cy*CH; const edge=(o,t,col)=>{ ctx.fillStyle=col; const X=px-o,Y=py-o,w=CW+o*2,h=CH+o*2; ctx.fillRect(X,Y,w,t); ctx.fillRect(X,Y+h-t,w,t); ctx.fillRect(X,Y,t,h); ctx.fillRect(X+w-t,Y,t,h); };
        edge(4,8,C.out); edge(2,4,C.gold);
        if(seen[cx+","+cy]===undefined) blit(CSPR.lens||(CSPR.lens=sprite(12,12,(r,disc)=>{ disc(5,5,4.6,C.out); disc(5,5,3.2,"#ffffff"); r(8,8,2,2,C.out); r(9,9,3,3,C.out); })),px+16,py+7,2);
        if(ring>0&&!calmMotion()){ const s=Math.round((.35-ring)*60); edge(s+4,3,g.z.accentDark); } }
    } };
},
/* ---- Synthesia: watch the avatar's moves, then repeat them ---- */
synthesia(g){
  const DIRS=["up","down","left","right"], STEP=.62, SHOW=.44; let round=0, seq=[], inp=[], stage="ready", t=0, pose=null, poseT=0, retry=false;
  const deal=()=>{ seq=[]; while(seq.length<3+round){ const d=pick(DIRS); if(d!==seq[seq.length-1]) seq.push(d); } };
  const show=()=>{ stage="ready"; t=0; inp=[]; }; deal();
  const cue=()=>stage==="watch"&&t%STEP<SHOW?seq[Math.floor(t/STEP)]:null;
  let beat=-1;
  return { title:"REHEARSAL", goal:"Watch, then copy the moves.", keys:[["udlr","COPY THE MOVES"]], tip:"3 takes. 1 slip is fine.", time:15,
    paused:()=>stage!=="turn",
    peek:()=>({stage,next:seq[inp.length]}),
    press(b){ if(stage!=="turn"||!DV[b]) return; pose=b; poseT=.3;
      if(b!==seq[inp.length]){ g.slip(); stage="oops"; t=0; return; }
      inp.push(b); sfx("good");
      if(inp.length===seq.length){ stage="nice"; t=0; if(round===2) g.finish(true); } },
    update(dt){ t+=dt; if(poseT>0){ poseT-=dt; if(poseT<=0) pose=null; }
      if(stage==="ready"&&t>=.7){ stage="watch"; t=0; beat=-1; }
      else if(stage==="watch"){ const n=Math.floor(t/STEP); if(n>=seq.length){ stage="turn"; t=0; } else if(n!==beat){ beat=n; sfx("talk"); } }
      else if(stage==="nice"&&t>=.6){ round++; deal(); show(); }
      else if(stage==="oops"&&t>=.9){ retry=true; show(); } },
    draw(){
      const sx=60, sy=46, sw=296, sh=172; ctx.fillStyle=C.out; ctx.fillRect(sx-4,sy-4,sw+8,sh+8);
      ctx.fillStyle="#43b85c"; ctx.fillRect(sx,sy,sw,sh); ctx.fillStyle="#3aa352"; for(let x=sx+14;x<sx+sw;x+=32) ctx.fillRect(x,sy,3,sh);
      ctx.fillStyle="#2f8a44"; ctx.fillRect(sx,sy+sh-16,sw,16);
      const d=stage==="watch"?cue():pose;
      blitB(catchPresenter(d,g.z.accent),148+(d==="left"?-8:d==="right"?8:0),sy+sh-6+(d==="up"?-6:0),5);
      if(d){ cBox(sx+8,sy+10,70,70,stage==="watch"?C.gold:stage==="oops"?C.redL:C.white); cArrow(d,sx+43,sy+45,5,C.out); }
      const label={ready:retry?"AGAIN":"TAKE "+(round+1),watch:"WATCH",turn:"YOU!",nice:"NICE!",oops:"OOPS"}[stage];
      const lw=label.length*16+16; cBox(sx+sw-lw-6,sy+10,lw,32,stage==="turn"?C.gold:C.white); cText(label,sx+sw-lw/2-6,sy+18,16,C.out,"center");
      const n=seq.length, bx=208-n*26; for(let i=0;i<n;i++){ const x=bx+i*52, now=stage==="watch"&&Math.floor(t/STEP)===i||stage==="turn"&&inp.length===i;
        cBox(x+2,228,48,50,i<inp.length?C.greenL:now?C.gold:C.white); if(i<inp.length) cArrow(inp[i],x+26,253,3,C.out); else cText(String(i+1),x+26,246,16,now?C.out:C.grey,"center"); }
    } };
}
};
/* the avatar: a neat presenter whose arms follow the direction */
function catchPresenter(d,acc){ const k="pr"+d; return CSPR[k]||(CSPR[k]=sprite(24,26,(r,disc)=>{
  const skin=NPC_LOOKS.avatar.skin, hair=NPC_LOOKS.avatar.hair, arm=(x,y,w,h)=>{ r(x-1,y-1,w+2,h+2,C.out); r(x,y,w,h,acc); };
  r(6,15,12,11,C.out); r(7,16,10,10,acc); r(10,16,4,5,C.white); r(11,17,2,5,C.out);
  if(d==="up"){ arm(3,6,2,11); arm(19,6,2,11); r(3,4,2,3,skin); r(19,4,2,3,skin); }
  else if(d==="left"){ arm(2,16,6,2); r(0,16,2,2,skin); arm(18,17,2,7); }
  else if(d==="right"){ arm(16,16,6,2); r(22,16,2,2,skin); arm(4,17,2,7); }
  else if(d==="down"){ arm(2,18,3,6); arm(19,18,3,6); r(2,23,3,3,skin); r(19,23,3,3,skin); }
  else { arm(4,17,2,7); arm(18,17,2,7); }
  const y=d==="down"?2:0, ex=d==="left"?-2:d==="right"?2:0, ey=d==="up"?-1:d==="down"?1:0;
  r(4,5+y,16,11,C.out); r(5,5+y,14,10,hair);
  r(7,0+y,10,15,C.out); r(6,1+y,12,13,C.out); r(5,3+y,14,8,C.out); r(7,4+y,10,10,skin); r(6,4+y,12,6,skin);
  r(8,1+y,8,1,hair); r(7,2+y,10,3,hair); r(5,4+y,2,10,hair); r(17,4+y,2,10,hair); r(9,2+y,4,1,mix(hair,"#ffffff",.25));
  r(9+ex,8+y+ey,2,2,C.out); r(13+ex,8+y+ey,2,2,C.out); r(10+ex,12+y,4,1,C.red);
})); }
