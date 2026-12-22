"use strict";
/* ============================================================
   MUSIC
   One looping track per part of the game, loaded the first time it is needed and only while music is on.
   Files in music/ carry a little extra of the loop at each end, so playback can jump from loop+len back to
   loop without a click or gap. start: where to begin, loop: where to jump back to, len: loop length, in seconds.
   ============================================================ */
const TRACKS={
  journey:{ file:"long-journey", start:.5, loop:.75, len:45.70088 },
  bridge:{ file:"traveling-the-sky", start:0.5, loop:0.75, len:70.07431 },
  london:{ file:"lively-city", start:.5, loop:.75, len:64.61608 },
  office:{ file:"wood-forest-town", start:.5, loop:.75, len:118.85268 },
  catch:{ file:"battle-theme-1", start:0, loop:1.8884, len:59.17857 },
  rush:{ file:"dwarven-mine", start:.5, loop:.75, len:50.76923 },
  ending:{ file:"royal-castle", start:.5, loop:.75, len:64.28571 }
};
const MUSIC_VOL=.35, MUSIC_DUCK=.5, MUSIC_FADE=.7, MUSIC_KEEP=3;   // DUCK: level while someone talks. KEEP: decoded tracks held in memory
const music={ now:null, src:null, gain:null, bus:null, ducked:false, bufs:new Map(), loading:new Set(), failed:new Set() };

/* which track belongs to what is on screen */
function sceneTrack(){
  if(modal.cur===endingModal) return "ending";
  if(modal.cur&&modal.cur.music) return modal.cur.music;
  if(rush.phase!=="idle") return "rush";
  if(!state.started) return "journey";
  if(mode==="room") return "office";
  /* the crossing only takes a couple of seconds, so its track starts on one beach and ends past the other */
  if(P.x>=WATER_X0-2&&P.x<=WATER_X1+2) return "bridge";
  return P.x<WATER_X0?"journey":"london";
}
async function loadTrack(name){
  if(music.loading.has(name)||music.failed.has(name)) return;
  music.loading.add(name);
  try{
    const file=TRACKS[name].file, inline=window.MUSIC_DATA&&window.MUSIC_DATA[file]; let data;
    if(inline) data=Uint8Array.from(atob(inline),c=>c.charCodeAt(0)).buffer;
    else { const r=await fetch("music/"+file+".mp3"); if(!r.ok) throw new Error(r.status); data=await r.arrayBuffer(); }
    const buf=await new Promise((ok,no)=>{ const p=audio.ctx.decodeAudioData(data,ok,no); if(p&&p.catch) p.catch(no); });
    music.bufs.set(name,buf);
  }catch(e){ music.failed.add(name); console.warn("music unavailable:",name,e); }   // opened from disk, or offline: play on without it
  music.loading.delete(name);
}
function stopMusic(fade){
  if(music.src){ const t=audio.ctx.currentTime, g=music.gain.gain, src=music.src;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(0,t+fade); src.stop(t+fade+.05); }
  music.now=music.src=music.gain=null;
}
function playTrack(name){
  const a=audio.ctx, k=TRACKS[name], buf=music.bufs.get(name), t=a.currentTime;
  if(!music.bus){ music.bus=a.createGain(); music.bus.gain.value=1; music.bus.connect(a.destination); }
  stopMusic(MUSIC_FADE);
  const src=a.createBufferSource(), g=a.createGain(); src.buffer=buf; src.loop=true; src.loopStart=k.loop; src.loopEnd=k.loop+k.len;
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(MUSIC_VOL,t+(name==="catch"?.05:MUSIC_FADE));
  src.connect(g); g.connect(music.bus); src.start(t,k.start);
  music.now=name; music.src=src; music.gain=g;
  music.bufs.delete(name); music.bufs.set(name,buf);   // most recent last
  for(const old of music.bufs.keys()){ if(music.bufs.size<=MUSIC_KEEP) break; music.bufs.delete(old); }
}
/* called every frame: follow the scene, and dip under dialogue */
function updateMusic(){
  if(!audio.ctx||audio.ctx.state!=="running") return;
  if(audio.mode!=="all"){ if(music.src) stopMusic(.15); return; }
  const want=sceneTrack();
  if(want!==music.now){ if(music.bufs.has(want)) playTrack(want); else if(music.failed.has(want)){ if(music.src) stopMusic(MUSIC_FADE); } else loadTrack(want); }
  if(mode==="world"&&state.started&&P.x>=11&&P.x<=44&&!music.bufs.has("bridge")) loadTrack("bridge");   // ready before the short crossing
  if(music.bus&&dlg.open!==music.ducked){ music.ducked=dlg.open; music.bus.gain.setTargetAtTime(dlg.open?MUSIC_DUCK:1,audio.ctx.currentTime,.12); }
}
/* silence when the tab or phone is put away */
document.addEventListener("visibilitychange",()=>{ const a=audio.ctx; if(!a) return;
  try{ const p=document.hidden?a.suspend():audio.on&&a.resume(); if(p&&p.catch) p.catch(()=>{}); }catch(e){} });
