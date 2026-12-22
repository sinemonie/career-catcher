"use strict";
/* ============================================================
   SOUND EFFECTS
   Small synthesised blips, off until the player turns them on.
   Each sound is a list of notes: [start s, frequency Hz, length s, wave, slide-to Hz, volume].
   Wave "noise" is a burst of static, for footfalls and doors.
   ============================================================ */
const SFX={
  talk:[[0,520,.022,"square",0,.35]],
  select:[[0,660,.04,"square"],[.04,880,.06,"square"]],
  back:[[0,520,.04,"square"],[.04,350,.07,"square"]],
  gem:[[0,784,.06,"square"],[.06,988,.06,"square"],[.12,1319,.16,"square"]],
  trophy:[[0,523,.1,"square"],[.1,659,.1,"square"],[.2,784,.1,"square"],[.3,1047,.3,"square"],[.3,523,.3,"triangle",0,1.4]],
  gate:[[0,196,.09,"triangle",0,1.4],[.1,262,.09,"triangle",0,1.4],[.2,392,.18,"triangle",0,1.4]],
  door:[[0,0,.06,"noise",0,.6],[.05,220,.12,"triangle",140,1.4]],
  count:[[0,440,.1,"square"]],
  go:[[0,880,.28,"square"]],
  coin:[[0,988,.05,"square"],[.05,1319,.12,"square"]],
  bigcoin:[[0,988,.05,"square"],[.05,1319,.05,"square"],[.1,1760,.2,"square"]],
  timeup:[[0,587,.12,"square"],[.13,494,.12,"square"],[.26,392,.28,"square"]],
  good:[[0,740,.05,"square"],[.05,1109,.08,"square"]],
  bad:[[0,185,.14,"square",120]],
  catchwin:[[0,659,.07,"square"],[.07,784,.07,"square"],[.14,988,.07,"square"],[.21,1319,.22,"square"]],
  catchmiss:[[0,392,.1,"square",330],[.11,294,.2,"square",220]],
  star:[[0,1047,.05,"square"],[.05,1319,.05,"square"],[.1,1568,.05,"square"],[.15,2093,.2,"square"]]
};
const SFX_NAMES=Object.keys(SFX), SOUND_KEY="careerCatchers.sound";
/* mode: "off", "all" (effects and music) or "fx" (effects only). on: any sound at all */
const SOUND_MODES=["off","all","fx"], SOUND_LABEL={ off:"SOUND OFF", all:"SOUND ON", fx:"FX ONLY" };
const audio={ mode:"off", on:false, ctx:null, out:null, noise:null, lastTalk:-1 };
try{ const m=window.localStorage.getItem(SOUND_KEY); audio.mode=m==="on"?"all":SOUND_MODES.includes(m)?m:"off"; audio.on=audio.mode!=="off"; }catch(e){}

/* browsers only allow audio after a gesture, so the context is made (or woken) inside one */
function wakeAudio(){
  if(!audio.on) return;
  try{
    if(!audio.ctx){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      const a=audio.ctx=new AC(); audio.out=a.createGain(); audio.out.gain.value=.07; audio.out.connect(a.destination);
      audio.noise=a.createBuffer(1,Math.floor(a.sampleRate*.2),a.sampleRate); const d=audio.noise.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
    if(audio.ctx.state!=="running"){ const p=audio.ctx.resume(); if(p&&p.catch) p.catch(()=>{}); }
  }catch(e){}
}
["pointerdown","touchend","click","keydown"].forEach(t=>window.addEventListener(t,wakeAudio,{capture:true,passive:true}));

function sfx(name){
  const a=audio.ctx, notes=SFX[name]; if(!audio.on||!a||!notes) return;
  try{ const now=a.currentTime;
    if(name==="talk"){ if(now-audio.lastTalk<.05) return; audio.lastTalk=now; }
    notes.forEach(([at,freq,len,wave,slide,vol])=>{ const t=now+at, g=a.createGain(); let src;
      if(wave==="noise"){ src=a.createBufferSource(); src.buffer=audio.noise; }
      else { src=a.createOscillator(); src.type=wave; src.frequency.setValueAtTime(freq,t); if(slide) src.frequency.linearRampToValueAtTime(slide,t+len); }
      g.gain.setValueAtTime(vol||1,t); g.gain.setValueAtTime(vol||1,t+len*.5); g.gain.linearRampToValueAtTime(.0001,t+len);
      src.connect(g); g.connect(audio.out); src.start(t); src.stop(t+len+.01); });
  }catch(e){}
}

const soundBtn=document.createElement("button");
soundBtn.id="soundBtn"; soundBtn.type="button"; soundBtn.className="native"; soundBtn.title="Sound (M)";
function paintSoundBtn(){ soundBtn.textContent=SOUND_LABEL[audio.mode]; soundBtn.dataset.on=String(audio.on); }
function toggleSound(){
  audio.mode=SOUND_MODES[(SOUND_MODES.indexOf(audio.mode)+1)%SOUND_MODES.length]; audio.on=audio.mode!=="off";
  try{ window.localStorage.setItem(SOUND_KEY,audio.mode); }catch(e){}
  paintSoundBtn(); wakeAudio(); sfx("select"); track("sound_toggled",{on:audio.on,mode:audio.mode});
}
/* after a click or tap, let go of focus so Space and Enter go back to playing the game */
soundBtn.addEventListener("click",e=>{ toggleSound(); if(e.detail) soundBtn.blur(); });
window.addEventListener("keydown",e=>{ if(e.code==="KeyM"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey) toggleSound(); });
paintSoundBtn(); document.querySelector(".console-topbar").appendChild(soundBtn);
