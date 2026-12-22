"use strict";
/* Title menu and career summary. */
function openTitle(){ openModal({ press(b){ if(b==="a"||b==="start") startGame(); } }); $("startBtn").addEventListener("click",()=>startGame()); }
function openEnding(from){}
