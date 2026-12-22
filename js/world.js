"use strict";
/* ============================================================
   OVERWORLD LAYOUT
   ============================================================ */
const WORLD_COLS=67, ROAD_Y=4, ROAD_END=56, WATER_X0=21, WATER_X1=34, FIELD_X0=53, FIELD_X1=65;
const SAND_X=new Set([19,20,35,36]);
const isWaterX=x=>x>=WATER_X0&&x<=WATER_X1;
/* each gate sits east of a zone; its guard steps aside once that zone is fully explored */
const GATES=[ {zone:0,x:10,next:"cPrime"}, {zone:1,x:18,next:"the pier to London"}, {zone:2,x:44,next:"Synthesia"}, {zone:3,x:52,next:"the Gold Fields"} ];
GATES.forEach(g=>{ g.home={x:g.x,y:ROAD_Y}; g.aside={x:g.x+1,y:ROAD_Y+1}; });
const guardPos=g=>zones[g.zone].claimed?g.aside:g.home;
const MINER={x:55,y:3};

const props=[]; const propAt={};
function addProp(x,y,kind){ const p={x,y,kind,block:true}; props.push(p); propAt[x+","+y]=p; }
for(let x=0;x<WORLD_COLS;x++){ if(isWaterX(x)) continue; addProp(x,0,(x%3===1)?"tree2":"tree1"); addProp(x,8,(x%4===2)?"tree2":"tree1"); }
for(let y=1;y<=7;y++){ addProp(0,y,y%2?"tree1":"tree2"); addProp(WORLD_COLS-1,y,y%2?"tree2":"tree1"); }
GATES.forEach(g=>{ [1,2,3,6,7].forEach(y=>addProp(g.x,y,y%2?"tree1":"tree2")); addProp(g.x,5,"bush"); });
[[3,2],[7,2],[12,2],[16,2],[38,3],[42,2],[45,2],[51,2]].forEach(([x,y])=>addProp(x,y,"bush"));
[[58,2,"rock2"],[61,5,"rock1"],[63,2,"rock2"],[64,6,"rock1"]].forEach(([x,y,k])=>addProp(x,y,k));

const SIGNS=[
  {x:2,y:5,msgs:()=>[{title:"West Coast, California",text:"Chapters one and two of the career happened out here. Explore every office to open the road east."}]},
  {x:37,y:5,msgs:()=>[{title:"London, UK",text:"Chapters three and four. Same rule: explore every office to keep going."}]},
  {x:54,y:5,msgs:()=>[{title:"Gold Fields",text:"Home of the Gold Rush. Best score on this device: "+rush.best+"."}]}
];
[[0,6],[1,15],[2,41],[3,49]].forEach(([zi,x])=>SIGNS.push({x,y:5,msgs:()=>{ const z=zones[zi], n=z.gems.length;
  const status=z.claimed?(z.ongoing?"Chapter in progress.":"Trophy claimed."):("Memories found: "+found(z)+" of "+n+".");
  return [{title:z.name,text:z.role+". "+status}]; }}));
const signAt=(x,y)=>SIGNS.find(s=>s.x===x&&s.y===y);

const footprint=new Set();
zones.forEach(z=>{ const r=z.key==="synthesia"?2:1; for(let x=z.worldX-r;x<=z.worldX+r;x++) for(let y=1;y<=3;y++) if(!(x===z.worldX&&y===3)) footprint.add(x+","+y); });
const doorAt=(x,y)=>y===3?zones.find(z=>z.worldX===x):undefined;

function worldBlocked(x,y){
  if(x<0||x>=WORLD_COLS||y<1||y>6) return true;
  if(isWaterX(x)&&y!==ROAD_Y) return true;
  const k=x+","+y;
  if(propAt[k]||footprint.has(k)||signAt(x,y)) return true;
  if(x===MINER.x&&y===MINER.y) return true;
  for(const g of GATES){ const p=guardPos(g); if(p.x===x&&p.y===y) return true; }
  return false;
}
function groundType(x,y){
  if(isWaterX(x)) return y===ROAD_Y?"pier":"water";
  if(y===ROAD_Y&&x<=ROAD_END) return "path";
  if(doorAt(x,y)) return "path";
  if(SAND_X.has(x)) return "sand";
  return "grass";
}

