"use strict";
/* ============================================================
   CAREER CONTENT
   Room maps are 13x9. Row 0 = back wall (decor letters), row 1 = lower wall,
   rows 2-7 = floor, row 8 = exit mat. '*' marks a memory gem.
   Wall: B bookshelf, F filing cabinet, N window, C clock, V screen, H whiteboard,
         G green screen, Z company plaque, W plain wall.
   Floor: D cubicle desk, d desk, L lectern, e shared bench, S sofa (2 wide),
          R server rack, K camera, Y beanbag, o round table, P plant, T trophy table.
   ============================================================ */
/* Contact links shown at the end of the career summary. Leave empty to hide the section.
   Format:  { label:"LinkedIn", url:"https://..." },  { label:"Email", url:"mailto:..." }  */
const CONTACT_LINKS=[
  { label:"LinkedIn", url:"https://www.linkedin.com/in/simonechengchen/" }
];
/* npcs: who stands in the office. x,y must be a '.' floor tile that blocks nothing; look picks the sprite in npcs.js. */
const zones=[
 { key:"growthink", catchGem:2, name:"Growthink", accent:"#8FD35C", accentDark:"#4C8C4A", building:"cottage", bw:2.0, worldX:5,
   role:"Business Analyst → Engagement Manager",
   region:"West Coast",
   npcs:[{ x:11, y:2, name:"Colleague", look:"colleague", lines:[
     "Restaurants, snowboards, lingerie. These shelves have seen things.",
     "I asked how lunch was. I got a VLOOKUP."] }],
   intro:"You step into GROWTHINK: cubicle maze, spreadsheet jungle, birthplace of some extremely specific business plans.",
   claimFlavor:"A little bar-chart trophy clicks into place. Growthink: collected.",
   facts:[
    "Started as a Business Analyst, grew into an Engagement Manager.",
    "Wrote business plans for a dizzying mix of industries: restaurants, a snowboard company, even a Latin American lingerie brand.",
    "Learned to speak fluent spreadsheet here. VLOOKUP and financial modeling became second nature.",
    "Built BI dashboards that pulled scattered data sources into one clear picture for clients."],
   room:[
    " BBCWNZNWFBB ",
    " =========== ",
    " ...*...*... ",
    " .DD.....DD. ",
    " ....TTT.... ",
    " .DD.....DD. ",
    " .*.......*. ",
    " P.........P ",
    "      M      "] },
 { key:"cprime", catchGem:2, name:"cPrime", accent:"#F2744B", accentDark:"#B8472A", building:"castle", bw:3.0, worldX:14,
   role:"Engagement Manager → Solutions Architect",
   region:"West Coast",
   npcs:[{ x:5, y:2, name:"Trainee", look:"trainee", lines:[
     "I'm here for the Jira training. I've already raised a ticket about my chair.",
     "The migration went fine. My notes on the migration are in Confluence. Somewhere."] }],
   intro:"You step into CPRIME: part office, part training room, forever smelling faintly of whiteboard markers.",
   claimFlavor:"A tidy tile-grid trophy stamps itself onto the table. cPrime: collected.",
   facts:[
    "Started out managing Jira Server migrations, a first real hands-on brush with Postgres.",
    "The role got more technical over time: led trainings while project-managing deployments.",
    "Moved into Product Management, mocking up and helping launch Jira plugins.",
    "Worked with vendor teams across India, Latin America, and Ukraine to bring it all together.",
    "Became a Solutions Architect specializing in service & asset management, still teaching Jira & Confluence along the way."],
   room:[
    " BNZHHHHHWNB ",
    " =========== ",
    " .*...L...*. ",
    " .dd.ddd.dd. ",
    " .....*..... ",
    " .dd.TTT.dd. ",
    " ..*.....*.. ",
    " P.........P ",
    "      M      "] },
 { key:"algolia", catchGem:2, name:"Algolia", accent:"#4C8DFF", accentDark:"#2A56C6", building:"tower", bw:1.8, worldX:40,
   role:"Sr Customer Success Manager → Sr CS Operations Manager",
   region:"London",
   npcs:[{ x:9, y:5, name:"Engineer", look:"engineer", lines:[
     "The traffic spike calculator says to stay calm. So I'm standing near the servers, calmly.",
     "My setup got scored on health and maturity. The setup did better than I would."] }],
   intro:"You step into ALGOLIA: open-plan, glass-walled, and somehow always mid-search.",
   claimFlavor:"A search-ring trophy settles onto the table. Algolia: collected.",
   facts:[
    "Built templates that gave clients (and the team) real visibility into their implementations.",
    "Designed a scoring framework to measure how healthy and mature a client's setup really was.",
    "Created a calculator to help clients plan for their biggest traffic spikes.",
    "Led the Gainsight rollout across the whole CS org, start to finish.",
    "Helped drive the CPQ rollout and Clari adoption, plus the data behind a compensation model change."],
   room:[
    " NNNWVZVWNNN ",
    " =========== ",
    " *.........* ",
    " .eeee*eeee. ",
    " ........... ",
    " SS.*TTT*.RR ",
    " ........... ",
    " P.........P ",
    "      M      "] },
 { key:"synthesia", catchGem:2, name:"Synthesia", accent:"#E86FC5", accentDark:"#A83E8C", building:"mine", bw:2.6, worldX:48, ongoing:true,
   role:"Revenue Operations Manager → Sr Revenue Operations Manager (today)",
   region:"London",
   npcs:[{ x:6, y:2, name:"AI avatar", look:"avatar", lines:[
     "Four segments, not two. Four segments, not two. Sorry, just rehearsing.",
     "I never blink on camera. Off camera I'm practising."] }],
   intro:"You step into SYNTHESIA: the newest, brightest office yet. Somewhere here, an AI avatar is rehearsing its lines.",
   claimFlavor:"There's no trophy on the table yet. This chapter hasn't been written, because this is where the story is right now. The adventure is ongoing.",
   facts:[
    "Rolled out ChurnZero, then led the search for (and deployment of) its replacement: Planhat.",
    "Proposed splitting CS into 4 segments instead of 2, and modeled out exactly how that would work.",
    "Built usage dashboards and a scoring model that quietly power account prioritization.",
    "Built dbt models linking Salesforce, Planhat, Snowflake, Notion, and Intercom into one commercial picture.",
    "Built a global headcount model and a full case-management system for Solutions Consulting."],
   room:[
    " NZGGGGGGGWN ",
    " =========== ",
    " *..K...K..* ",
    " ........... ",
    " YY.oTTTo.YY ",
    " .....*..... ",
    " ..*.....*.. ",
    " P.........P ",
    "      M      "] }
];
zones.forEach(z=>{
  z.claimed=false; z.visited=false; z.gems=[];
  let fi=0;
  z.room.forEach((row,y)=>{ if(row.length!==13) console.warn("room row length",z.key,y,row.length);
    for(let x=0;x<row.length;x++) if(row[x]==="*") z.gems.push({x,y,fact:z.facts[fi++],got:false,star:false,catch:false}); });
  z.gems[z.catchGem].catch=true;
  if(z.gems.length!==z.facts.length) console.warn("gem/fact mismatch",z.key);
  const t=THEMES[z.key];
  z.spr={ floor:floorTile(t), wallTop:wallTop(t), wallLow:wallLow(t), gem:gemSprite(z.accent), trophy:trophySprite(z),
          plaque:plaqueSprite(z), table:tableSprite(z), beanbag:beanbagSprite(z.accent) };
});
const found=z=>z.gems.filter(g=>g.got).length;
const zoneUnlocked=i=>i===0||zones[i-1].claimed;
const explorationDone=()=>zones.every(z=>z.claimed);

