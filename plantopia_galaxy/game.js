"use strict";
const W=20,H=10,PLANETS=["Plantopia","Marsoria","Crystalia","The Black Planet"],TRIBES=[["Blue","Skybloom","#55baff"],["Purple","Moonleaf","#bb8aff"],["Yellow","Sunpetal","#ffdb50"],["Pink","Rosewing","#ff8dc7"]],RED="#e25354",KEY="plantopia-galactic-v1";
const LANG=[
 ["German","Guten Tag",[["Guten Tag","Hello",["Goodbye","Please","Thank you"]],["Danke","Thank you",["Hello","Goodbye","Water"]],["Wasser","Water",["Fire","Tree","Bread"]],["Buch","Book",["House","Bird","Dog"]]]],
 ["French","Bonjour",[["Bonjour","Hello",["Goodbye","Good night","Thank you"]],["Merci","Thank you",["Please","Goodbye","Water"]],["Chat","Cat",["Dog","Bird","Fish"]],["Maison","House",["Book","Tree","Car"]]]],
 ["Spanish","Hola",[["Hola","Hello",["Goodbye","Thank you","Please"]],["Gracias","Thank you",["Good night","Hello","Water"]],["Agua","Water",["Milk","Bread","Juice"]],["Perro","Dog",["Cat","Fish","Bird"]]]],
 ["English","Hello",[["Hello","Hello",["Goodbye","Please","Thank you"]],["Forest","A place with many trees",["A large ocean","A snowy mountain","A city"]],["Courage","Being brave",["Being sleepy","Being hungry","Being angry"]],["Friend","Someone you like and trust",["A kind of tree","A kind of plane","A kind of food"]]]]
];
const RED_CAPITAL=4,RED_CITY_COUNTS=[2,3,4,7];
const DIFFICULTY=[{hp:4,war:1,plane:2,spawn:4,extra:1,cap:7,grace:5,moves:2},{hp:5,war:1,plane:2,spawn:3,extra:2,cap:10,grace:3,moves:4},{hp:6,war:1,plane:2,spawn:3,extra:2,cap:12,grace:2,moves:5},{hp:12,war:3,plane:4,spawn:1,extra:5,cap:22,grace:0,moves:22}];
const PALETTES=[["#deedf5","#91b961","#459653","#ce9b57","#e5bd79","#388db1"],["#edc3b1","#c67350","#976346","#b85738","#edaa6d","#745d83"],["#e7e0ff","#9da2db","#7a72b4","#bd83cb","#e0b6eb","#5364a9"],["#9ba4bc","#555e72","#39495c","#776477","#a18c89","#252f4c"]],BIOMES=["Snow","Grassland","Jungle","Autumn","Desert","Water"],SPECIAL=["Warriors +1 HP","Warriors cost 1 wood","Trees give 6 wood","Trees regrow in 1 turn","Cities earn +2 wood","Airplanes only"];
let saved;try{saved=JSON.parse(localStorage.getItem(KEY))}catch{}let unlock=saved?.unlock||0,tribe=saved?.tribe||0,g=saved?.game||null,screen="menu",sel=170,mode="",notice="",storeOK=true;
unlock=Math.max(0,Math.min(3,unlock|0));if(g&&g.p>unlock)g=null;
let selectedPlanet=g?.p??unlock;if(selectedPlanet<0||selectedPlanet>unlock)selectedPlanet=unlock;
const app=document.getElementById("app"), xy=i=>[i%W,Math.floor(i/W)],dist=(a,b)=>Math.abs(a%W-b%W)+Math.abs(Math.floor(a/W)-Math.floor(b/W)),land=i=>g.tiles[i].b!==5,unit=i=>g.units.find(u=>u.i===i),city=i=>g.tiles[i].city,player=u=>u&&u.side===0,range=u=>u.type==="war"?1:u.type==="plane"&&u.up?5:3,clr=s=>s===1?RED:TRIBES[s>=2?s-2:tribe][2];
const faction=s=>s>=2?TRIBES[s-2][0]+" "+LANG[s-2][0]+" Tribes":s===1?"Red Empire":"Your tribe";
const relation=s=>g?.diplomacy?.[s]?.status||"neutral", hostile=s=>s===1||s>=2&&relation(s)==="enemy";
function addDiplomacy(){
 if(!g)return;
 if(g.diplomacy){for(const d of Object.values(g.diplomacy)){if(d.index===undefined){d.index=0;d.correct=0;d.closed=d.status!=="neutral";if(d.status==="neutral")d.status="enemy";}}return;}
 g.diplomacy={};
 let available=[149,126,111,102,64,118,147,75,85].filter(i=>city(i)?.owner===-1&&!unit(i));
 for(let k=0;k<4;k++){if(k===tribe)continue;let side=k+2, i=available.shift();g.diplomacy[side]={status:"enemy",index:0,correct:0,closed:false};
 if(i===undefined)continue;
 let c=city(i);c.owner=side;c.lv=2;c.airport=1;c.capital=k;
 g.units.push(newUnit(i,"war",side));
 let j=g.tiles.findIndex((t,j)=>land(j)&&!t.city&&!unit(j)&&dist(i,j)===1);
 if(j>=0)g.units.push(newUnit(j,"plane",side));
 }
 if(city(170))city(170).capital=tribe;
}
let talking=null,confirmWar=false;
function talk(side){if(!g||!g.diplomacy?.[side])return;talking=side;confirmWar=false;render()}
function answer(side,chosen){let d=g.diplomacy[side];if(!d||d.status!=="enemy"||d.closed)return;let q=LANG[side-2][2][d.index];if(chosen===q[1])d.correct++;d.index++;if(d.index===4){d.closed=true;d.status=d.correct===4?"ally":"enemy";msg(faction(side)+(d.status==="ally"?" are now at peace with you!":" remain enemies for the rest of this game."));talking=null;}else msg(chosen===q[1]?"Correct!":"The correct answer was "+q[1]+".");save();render()}
function breakPeace(side){let d=g.diplomacy[side];if(d?.status!=="ally")return;d.status="enemy";d.closed=true;confirmWar=false;talking=null;msg("You are now at war with "+faction(side)+".");save();render()}
function diplomacyPanel(){return '<div class="diplomacy"><h3>Tribes</h3>'+Object.keys(g.diplomacy).map(n=>{let k=Number(n)-2,l=LANG[k],status=relation(+n);return '<button style="border-color:'+clr(+n)+'" onclick="talk('+n+')"><b style="color:'+clr(+n)+'">'+faction(+n)+'</b><small>'+l[1]+' · '+(status==="ally"?"Peace":"At war")+'</small></button>'}).join('')+'</div>'}
function challenge(){if(talking===null)return "";let s=talking,k=s-2,d=g.diplomacy[s],l=LANG[k],q=l[2][Math.min(3,d.index)],opts=[q[1],...q[2]];for(let j=0;j<(d.index+1)%4;j++)opts.push(opts.shift());let body=d.status==="ally"?(confirmWar?'<p>Break peace permanently?</p><button class="end" onclick="breakPeace('+s+')">Declare war</button><button onclick="confirmWar=false;render()">Cancel</button>':'<p>You are at peace with this tribe.</p><button class="end" onclick="confirmWar=true;render()">Break peace</button>'):d.closed?'<p>This tribe is at war with you for the rest of the game.</p>':'<p>Question '+(d.index+1)+' of 4 · '+d.correct+' correct</p><p>What does <b>'+q[0]+'</b> mean?</p>'+opts.map(v=>'<button onclick="answer('+s+',this.textContent)">'+v+'</button>').join('');return '<div class="diplomacy"><h3 style="color:'+clr(s)+'">'+faction(s)+'</h3><p>'+l[1]+'!</p>'+body+'<button onclick="talking=null;confirmWar=false;render()">Close</button></div>'}
function save(){try{localStorage.setItem(KEY,JSON.stringify({unlock,tribe,game:g}));storeOK=true}catch{storeOK=false}}
function msg(s){g.log=s;notice=s}
function terrain(i){let [x,y]=xy(i);return y<3?0:y>=7?2:x===10&&y!==5?5:x<7?3:x>12?4:1}
function newUnit(i,type,side=0,up=false){return {i,type,side,up,used:false,h:side===1?DIFFICULTY[g.p].hp:side>=2?3:3+(type==="war"&&tribe===1?1:0)+(type==="war"&&g.tiles[i].b===0?1:0),cargo:[]}}
function start(p,creative){selectedPlanet=p;g={p,creative,turn:1,wood:creative?99999:10,tiles:Array.from({length:200},(_,i)=>({b:terrain(i),tree:terrain(i)!==5&&(i*17%31)<15,regrow:0,city:null})),units:[],vx:8,vy:6,log:"All tribes are at war. Complete language challenges to make peace.",won:false};let place=(i,owner,lv=1,airport=0)=>{g.tiles[i].city={owner,lv,airport};g.tiles[i].tree=false};place(170,0);g.tiles[170].city.capital=tribe;[149,126,111,102,64,118,147,75,85].forEach(i=>{if(!land(i))g.tiles[i].b=1;place(i,-1)});[RED_CAPITAL,15,27,38,10,43,53,51].slice(0,RED_CITY_COUNTS[p]).forEach(i=>place(i,1,p+1,p>=2?1:0));g.tiles[168].tree=g.tiles[189].tree=true;g.units=[newUnit(169,"war"),newUnit(190,"plane"),newUnit(5,"war",1),newUnit(35,"plane",1,p>=2),newUnit(28,"war",1),newUnit(39,"war",1),...[[8,"war"],[46,"plane"],[11,"war"],[44,"plane"],[54,"war"],[52,"plane"],[22,"war"],[57,"plane"]].slice(0,[0,2,3,8][p]).map(([i,t])=>newUnit(i,t,1,p>=2))];sel=170;mode="";talking=null;screen="game";addDiplomacy();save();render()}
function focus(i){let[x,y]=xy(i);g.vx=Math.max(0,Math.min(16,x-1));g.vy=Math.max(0,Math.min(6,y-1));sel=i}
function pay(n){if(g.creative)return true;if(g.wood<n){msg("Not enough wood.");return false}g.wood-=n;return true}
function harvest(i){let t=g.tiles[i];if(t.tree){let n=t.b===2?6:3;g.wood+=n;t.tree=false;t.regrow=t.b===3?1:3;return n}return 0}
function capture(u){let c=city(u.i);if(u.type==="war"&&c&&c.owner!==0&&(c.owner===-1||hostile(c.owner))){c.owner=0;g.wood+=3;msg("Village captured! +3 wood.");checkWin()}}
function checkWin(){if(!g.tiles.some(t=>t.city?.owner===1)){g.won=true;if(!g.creative&&g.p>=unlock)unlock=Math.max(unlock,Math.min(3,g.p+1));msg("Planet conquered!");save()}}
function canMove(u,i){return !u.used&&!unit(i)&&!(city(i)?.owner>=2&&!hostile(city(i).owner))&&dist(u.i,i)<=range(u)&&dist(u.i,i)>0&&(u.type!=="war"||land(i))}
function hit(a,b){b.h-=a.type==="war"?1:2;if(b.h<=0){g.units=g.units.filter(x=>x!==b);return true}return false}
function clickTile(i){if(g.won||g.lost)return;let a=unit(sel),b=unit(i),other=b?.side>=2?b.side:city(i)?.owner;if(other>=2&&mode===""&&(!hostile(other)||!player(a)||a.used||dist(a.i,i)>range(a)||(!b&&!canMove(a,i)))){sel=i;talk(other);return}if(mode==="load"&&player(a)&&a.type==="passenger"){if(player(b)&&b.type==="war"&&!b.used&&dist(a.i,i)===1&&!a.used&&a.cargo.length<2){a.cargo.push({...b});g.units=g.units.filter(x=>x!==b);msg("Warrior boarded.");mode="";}else msg("Choose a ready warrior next to the plane.");}
else if(mode==="unload"&&player(a)&&a.type==="passenger"){if(!b&&land(i)&&dist(a.i,i)===1&&a.cargo.length){let u=a.cargo.shift();u.i=i;u.used=true;g.units.push(u);let n=harvest(i);msg(n?"Warrior landed and collected "+n+" wood.":"Warrior landed.");capture(u);mode="";}else msg("Choose an empty land tile next to the plane.");}
else if(player(a)&&i!==sel&&!a.used&&b&&hostile(b.side)&&a.type!=="passenger"&&dist(a.i,i)<=range(a)){let dead=hit(a,b);a.used=true;msg(dead?"Enemy unit defeated!":"Enemy damaged.");mode="";}
else if(player(a)&&i!==sel&&canMove(a,i)){a.i=i;a.used=true;sel=i;let n=a.type==="war"?harvest(i):0;msg(n?"Collected "+n+" wood.":"Unit moved.");if(a.type==="plane"&&city(i)?.owner===0&&city(i).airport===2){a.up=true;msg("Fighter upgraded to 5 spaces!")}capture(a);mode="";}
else{sel=i;mode="";}save();render()}
function act(a){let c=city(sel),u=unit(sel),t=g.tiles[sel];if(a==="house"&&c?.owner===0&&c.lv<5&&pay([0,5,10,15,15][c.lv])){c.lv++;msg(c.lv===4?"Small City built!":c.lv===5?"Grand City built!":"House upgraded.")}
if(a==="airport"&&c?.owner===0&&c.lv>=2&&!c.airport&&pay(9)){c.airport=1;msg("Airport built.")}
if(a==="intl"&&c?.owner===0&&c.lv===5&&c.airport===1&&pay(20)){c.airport=2;msg("International airport built!")}
if(a==="wood"&&player(u)&&u.type==="war"&&!u.used&&t.tree){u.used=true;msg("Collected "+harvest(sel)+" wood.")}
if(["war","plane","passenger"].includes(a)&&c?.owner===0&&!u&&(a==="war"||a==="plane"&&c.airport||a==="passenger"&&c.airport===2)){let cost=a==="war"?(t.b===1?1:2):a==="plane"?(tribe===3?3:5):(tribe===3?6:8);if(pay(cost)){g.units.push(newUnit(sel,a,0,a==="plane"&&(c.lv>=4||c.airport===2)));msg(a==="passenger"?"Passenger plane ready.":a==="war"?"Warrior ready.":"Fighter ready.")}}
if(a==="load"||a==="unload"){mode=mode===a?"":a;msg(mode==="load"?"Tap an adjacent warrior to board.":mode==="unload"?"Tap empty adjacent land to unload.":"Cancelled.")}
save();render()}
function endTurn(){if(g.won||g.lost)return;g.turn++;mode="";let income=0;for(let t of g.tiles){if(t.regrow&&!--t.regrow&&!t.city)t.tree=true;if(t.city?.owner===0)income+=(t.city.lv===5?10:2+t.city.lv)+(tribe===2?1:0)+(t.b===4?2:0)}g.wood+=income;let attack=0,moved=0,d=DIFFICULTY[g.p];
for(let e of g.units.filter(u=>u.side===1)){
 if(!g.units.includes(e))continue;
 let targets=g.units.filter(u=>u.side===0||u.side>=2&&relation(u.side)==="ally");
 let nearby=targets.filter(u=>dist(e.i,u.i)<=range(e)).sort((a,b)=>a.h-b.h||dist(e.i,a.i)-dist(e.i,b.i))[0];
 if(nearby){nearby.h-=e.type==="war"?d.war:d.plane;if(nearby.h<=0)g.units=g.units.filter(x=>x!==nearby);attack++;continue}
 if(g.turn<=d.grace||moved>=d.moves)continue;
 let goals=g.tiles.map((t,i)=>t.city&&(t.city.owner===0||t.city.owner>=2&&relation(t.city.owner)==="ally")?i:-1).filter(i=>i>=0);
 let goal=[...targets.map(u=>u.i),...goals].sort((a,b)=>dist(e.i,a)-dist(e.i,b))[0];
 if(goal===undefined)continue;
 let opts=g.tiles.map((t,i)=>i).filter(i=>!unit(i)&&dist(e.i,i)>0&&dist(e.i,i)<=range(e)&&(e.type!=="war"||land(i))&&(!city(i)||city(i).owner<=1||relation(city(i).owner)==="ally")).sort((a,b)=>dist(a,goal)-dist(b,goal));
 if(opts.length&&dist(opts[0],goal)<dist(e.i,goal)){e.i=opts[0];moved++;let c=city(e.i);if(e.type==="war"&&c&&c.owner!==1)c.owner=1}
}
if(g.turn>d.grace&&g.turn%d.spawn===0){let count=g.units.filter(u=>u.side===1).length;let empty=g.tiles.map((t,i)=>t.city?.owner===1&&!unit(i)?i:-1).filter(i=>i>=0);for(let i of empty.slice(0,Math.max(0,Math.min(d.extra,d.cap-count))))g.units.push(newUnit(i,city(i).airport&&g.turn%2===0?"plane":"war",1,g.p>=2))}
let rivals=0;
for(let e of g.units.filter(u=>u.side>=2&&relation(u.side)!=="neutral")){
 if(!g.units.includes(e))continue;
 let ally=relation(e.side)==="ally";
 let targets=g.units.filter(u=>ally?u.side===1:u.side===0).sort((a,b)=>dist(e.i,a.i)-dist(e.i,b.i));
 let target=targets[0];
 if(target&&dist(e.i,target.i)<=range(e)){hit(e,target);if(!ally)rivals++;continue}
 let goals=g.tiles.map((t,i)=>!ally&&t.city?.owner===0?i:-1).filter(i=>i>=0).sort((a,b)=>dist(e.i,a)-dist(e.i,b));
 let goal=target?.i??goals[0];
 if(goal===undefined)continue;
 let opts=g.tiles.map((t,i)=>i).filter(i=>!unit(i)&&dist(e.i,i)>0&&dist(e.i,i)<=range(e)&&(e.type!=="war"||land(i))&&(!city(i)||city(i).owner===-1||city(i).owner===e.side||!ally&&city(i).owner===0)).sort((a,b)=>dist(a,goal)-dist(b,goal));
 if(opts.length&&dist(opts[0],goal)<dist(e.i,goal)){e.i=opts[0];let c=city(e.i);if(!ally&&e.type==="war"&&c&&c.owner===0)c.owner=e.side;}
}
if(g.turn%4===0)for(let s of Object.keys(g.diplomacy).map(Number)){if(relation(s)==="neutral"||g.units.filter(u=>u.side===s).length>=3)continue;let i=g.tiles.findIndex((t,i)=>t.city?.owner===s&&!unit(i));if(i>=0)g.units.push(newUnit(i,g.turn%8===0&&city(i).airport?"plane":"war",s))}
for(let u of g.units){u.used=false;let c=city(u.i);if(player(u)&&c?.owner===0&&(u.type==="war"||c.airport))u.h=Math.min(u.h+1,3+(u.type==="war"&&tribe===1?1:0)+(u.type==="war"&&g.tiles[u.i].b===0?1:0))}
msg("Turn "+g.turn+": +"+income+" wood."+(attack?" Red empire attacked "+attack+" time(s).":"")+(rivals?" Rival tribes attacked "+rivals+" time(s).":""));checkWin();if(!g.tiles.some(t=>t.city?.owner===0)){g.lost=true;msg("Your empire has fallen.");}save();render()}
const svg=(inside)=>'<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">'+inside+'</svg>';
function warrior(color,x=50,y=54){const ink="#22362c",skin="#e8ae83",skinShade="#c9835a",hair="#4c2e20",leather="#6d4429",steel="#d9e6ea";return `<g transform="translate(${x},${y}) scale(1.28)">
<ellipse cy="21" rx="20" ry="5" fill="#172e2340"/>
<path d="M17 -27L17 18" stroke="#7a5230" stroke-width="3.4" stroke-linecap="round"/>
<path d="M17 -39L11 -26H23Z" fill="${steel}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M17 -34V-27" stroke="#ffffff" stroke-opacity=".65" stroke-width="1.4"/>
<path d="M-11 8L-13 20H-5L-2 8Z" fill="#51453b" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M11 8L13 20H5L2 8Z" fill="#51453b" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M-14 20H-4V23H-15Z" fill="#3d281a" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M4 20H14V23H3Z" fill="#3d281a" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M-14 -8Q0 -13 14 -8L12 10Q0 14 -12 10Z" fill="${color}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
<path d="M3 -10Q10 -8 14 -8L12 10Q7 12 3 12Z" fill="#00000022"/>
<path d="M-10 -9Q-6 2 -4 10" fill="none" stroke="#ffffff38" stroke-width="3" stroke-linecap="round"/>
<path d="M-12 9Q0 13 12 9L11 13Q0 16 -11 13Z" fill="${color}" stroke="${ink}" stroke-width="1.4"/>
<path d="M-12 10H12" stroke="${leather}" stroke-width="4"/>
<rect x="-3" y="8" width="6" height="5" rx="1" fill="#e8bd55" stroke="${ink}" stroke-width="1.1"/>
<path d="M0 -4L5 2L0 8L-5 2Z" fill="#fff2c8" stroke="${ink}" stroke-width="1.2"/>
<path d="M-13 -6L-9 3M13 -6L9 3" stroke="${leather}" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="-14" cy="-7" rx="6" ry="4.5" fill="${color}" stroke="${ink}" stroke-width="1.5" transform="rotate(-24 -14 -7)"/>
<ellipse cx="14" cy="-7" rx="6" ry="4.5" fill="${color}" stroke="${ink}" stroke-width="1.5" transform="rotate(24 14 -7)"/>
<path d="M13 -4Q18 1 17 7" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
<path d="M-13 -4Q-18 1 -19 7" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
<circle cx="17" cy="8" r="3.4" fill="${skin}" stroke="${ink}" stroke-width="1.2"/>
<circle cx="-19" cy="8" r="3.4" fill="${skin}" stroke="${ink}" stroke-width="1.2"/>
<path d="M-27 -3Q-18 -7 -10 -3L-11 12Q-18 19 -25 12Z" fill="${color}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
<path d="M-24 -1Q-18 -4 -13 -1L-14 10Q-18 14 -22 10Z" fill="none" stroke="#fff3c9" stroke-width="1.5"/>
<path d="M-18.5 1Q-15 7 -18.5 11Q-22 7 -18.5 1Z" fill="#fff3c9" stroke="${ink}" stroke-width="1"/>
<rect x="-4" y="-16" width="8" height="7" rx="2" fill="${skinShade}" stroke="${ink}" stroke-width="1.2"/>
<circle cx="-11" cy="-19" r="3" fill="${skin}" stroke="${ink}" stroke-width="1.1"/>
<circle cx="11" cy="-19" r="3" fill="${skin}" stroke="${ink}" stroke-width="1.1"/>
<ellipse cx="0" cy="-20" rx="11" ry="12" fill="${skin}" stroke="${ink}" stroke-width="1.6"/>
<ellipse cx="-5" cy="-22" rx="4" ry="6" fill="#ffffff30" transform="rotate(-18 -5 -22)"/>
<path d="M-11 -23Q0 -35 11 -23Q7 -28 0 -26Q-7 -28 -11 -23Z" fill="${hair}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M-11 -24Q0 -29 11 -24L10 -20Q0 -24 -10 -20Z" fill="${color}" stroke="${ink}" stroke-width="1.2"/>
<path d="M4 -29Q11 -38 17 -36Q12 -29 7 -27Z" fill="${color}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M-7 -16L-3 -17M3 -17L7 -16" stroke="${hair}" stroke-width="1.7" stroke-linecap="round"/>
<ellipse cx="-4" cy="-19" rx="1.7" ry="2.2" fill="#1c1713"/><ellipse cx="4" cy="-19" rx="1.7" ry="2.2" fill="#1c1713"/>
<circle cx="-3.4" cy="-20" r=".6" fill="#fff"/><circle cx="4.6" cy="-20" r=".6" fill="#fff"/>
<path d="M0 -18L1 -14Q0 -13 -1.2 -14" fill="none" stroke="#9b5f3d" stroke-width="1.3" stroke-linecap="round"/>
<path d="M-3.5 -10.5Q0 -8.5 3.5 -10.5" fill="none" stroke="#8a4f34" stroke-width="1.5" stroke-linecap="round"/>
<ellipse cx="-7" cy="-14" rx="2.4" ry="1.5" fill="#e07a5f" opacity=".35"/><ellipse cx="7" cy="-14" rx="2.4" ry="1.5" fill="#e07a5f" opacity=".35"/>
</g>`}
function blackGuardArt(x=50,y=54){return `<g transform="translate(${x},${y})"><ellipse cy="26" rx="21" ry="6" fill="#17202d66"/><path d="M-13 9L-16 23L-5 23L0 13L5 23H16L13 9Z" fill="#bac6d3" stroke="#1c2431" stroke-width="2"/><path d="M-16 -1L-23 7L-19 16L-12 12L-9 1M16 -1L23 7L19 16L12 12L9 1" fill="#d9e2e9" stroke="#1c2431" stroke-width="2"/><path d="M-12 -2L-8 -7H8L12 -2L10 13L0 17L-10 13Z" fill="#e3edf3" stroke="#1c2431" stroke-width="2"/><path d="M-8 0H8L5 7H-5Z" fill="#c22f46"/><path d="M-15 -12L-12 -23L0 -28L12 -23L15 -12L10 -3H-10Z" fill="#eef3f6" stroke="#1c2431" stroke-width="2"/><path d="M-14 -15L-9 -19H9L14 -15L8 -10H-8Z" fill="#243747"/><path d="M-8 -15H8" stroke="#67f0e4" stroke-width="2.4"/><path d="M-4 -27L0 -28L4 -27L3 -21H-3Z" fill="#e25354"/><path d="M7 9L25 -3L29 2L11 15Z" fill="#344052" stroke="#141d2a" stroke-width="2"/></g>`}
function treeArt(b){if(b===4)return '<path d="M46 72V29Q46 21 53 21Q60 21 60 29V40H66V33Q72 27 77 33V50Q77 57 60 57V72Z" fill="#397b4b" stroke="#285f42" stroke-width="2"/>';if(b===2)return '<g transform="translate(50 48) scale(1.18) translate(-50 -48)"><path d="M48 76L53 28" stroke="#85582e" stroke-width="6"/><path d="M53 29Q15 11 18 43Q35 28 53 29Q20 43 37 59Q43 43 53 29Q80 5 90 33Q69 23 53 29Q88 34 82 49Q70 35 53 29" fill="#185e39"/></g>';if(b===3)return '<path d="M50 49V78" stroke="#784d2a" stroke-width="8"/><circle cx="50" cy="35" r="22" fill="#b66531"/><circle cx="37" cy="41" r="15" fill="#e5a743"/><circle cx="60" cy="39" r="15" fill="#d77932"/>';let pine=x=>`<g transform="translate(${x} 10) scale(0.85)"><path d="M0 51V78" stroke="#7c5439" stroke-width="7"/><path d="M0 12L-21 47H-11L-28 65H28L11 47H21Z" fill="#28714a" stroke="#225a40" stroke-width="2"/></g>`;return (b===1?pine(34)+pine(66):pine(50))+(b===0?'<path d="M50 12L36 35L50 30L64 35Z" fill="#f7ffff"/>':'')}
function cityArt(c,i){
 const accent=c.owner===-1?"#9aa58e":clr(c.owner),ink="#21362c",wall="#f4e7c8",wall2="#ead9b8",trim="#fff7df",win="#173b3a",lit="#ffd879",door="#6b4630";
 const winPair=(x,y,w=5,h=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${win}"/><rect x="${x+1}" y="${y+1}" width="${w-2}" height="2" fill="${lit}" opacity=".9"/>`;
 const house=(x,base,w,h,chimney=false)=>{
  const top=base-h,roofY=top-10;
  return `${chimney?`<rect x="${x+w*.24}" y="${roofY-6}" width="6" height="13" rx="1" fill="#9b6b52" stroke="${ink}" stroke-width="1.4"/>`:""}
  <path d="M${x-w/2-4} ${top+2}L${x} ${roofY}L${x+w/2+4} ${top+2}Z" fill="${accent}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
  <rect x="${x-w/2}" y="${top}" width="${w}" height="${h}" rx="2" fill="${wall}" stroke="${ink}" stroke-width="1.7"/>
  <rect x="${x-w/2}" y="${top}" width="7" height="${h}" fill="${wall2}" opacity=".8"/>
  ${winPair(x-w/2+5,top+8)}${w>24?winPair(x+w/2-11,top+8):""}
  <path d="M${x-5} ${base}V${base-11}Q${x} ${base-15} ${x+5} ${base-11}V${base}Z" fill="${door}" stroke="${ink}" stroke-width="1.3"/>
  <circle cx="${x+2.5}" cy="${base-5}" r="1" fill="#ffd879"/>
  <path d="M${x-w/2+2} ${base-1}H${x+w/2-2}" stroke="${ink}" stroke-width="1.2" opacity=".45"/>`};
 const tower=(x,base,w,h,kind=0)=>{
  const top=base-h;
  let cap="";
  if(kind===1)cap=`<path d="M${x-w/2-4} ${top+2}L${x} ${top-14}L${x+w/2+4} ${top+2}Z" fill="${accent}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>`;
  else if(kind===2)cap=`<path d="M${x-w/2-2} ${top+2}Q${x} ${top-17} ${x+w/2+2} ${top+2}Z" fill="${accent}" stroke="${ink}" stroke-width="1.8"/><circle cx="${x}" cy="${top-15}" r="3" fill="${lit}" stroke="${ink}"/>`;
  else cap=`<rect x="${x-w/2-3}" y="${top-5}" width="${w+6}" height="7" rx="2" fill="${accent}" stroke="${ink}" stroke-width="1.6"/>`;
  let wins="";for(let y=top+10;y<base-12;y+=11)for(let wx=x-w/2+5;wx<x+w/2-7;wx+=10)wins+=winPair(wx,y,5,6);
  return `<rect x="${x-w/2}" y="${top}" width="${w}" height="${h}" rx="2" fill="${wall}" stroke="${ink}" stroke-width="1.7"/><rect x="${x-w/2}" y="${top}" width="6" height="${h}" fill="${wall2}" opacity=".75"/>${cap}${wins}<rect x="${x-4}" y="${base-10}" width="8" height="10" rx="2" fill="${door}" stroke="${ink}" stroke-width="1.2"/>`};
 const bush=(x,y)=>`<circle cx="${x}" cy="${y}" r="5" fill="#2e7d4f" stroke="${ink}" stroke-width="1.2"/><circle cx="${x+6}" cy="${y+1}" r="4" fill="#3c9a61" stroke="${ink}"/>`;
 let a=`<ellipse cx="50" cy="72" rx="39" ry="9" fill="#143b281f"/><path d="M14 74Q50 68 86 74L82 79H18Z" fill="#d9c69b" opacity=".55"/>`;
 if(c.lv<4){
   const layouts={1:[[50,29,29]],2:[[34,25,25],[66,31,28]],3:[[27,25,23],[50,32,27],[73,25,23]]}[c.lv];
   a+=layouts.map((h,j)=>house(h[0],72,h[1],h[2],j===Math.floor(layouts.length/2))).join("")+bush(13,69)+bush(87,69);
 }else if(c.lv===4){
   a+=tower(28,72,19,32,1)+tower(50,72,23,42,2)+tower(72,72,19,29,0)+bush(13,69)+bush(88,69);
 }else{
   a+=tower(24,72,17,32,1)+tower(40,72,18,42,0)+tower(58,72,22,50,2)+tower(76,72,18,38,1)+tower(89,72,12,26,0)+bush(11,69);
 }
 if(c.airport)a+=`<rect x="8" y="78" width="84" height="${c.airport===2?16:11}" rx="3" fill="#52646d" stroke="${ink}" stroke-width="1.4"/><path d="M15 83H85" stroke="#fff3ad" stroke-width="2" stroke-dasharray="8 5"/>${c.airport===2?'<path d="M15 89H85" stroke="#fff3ad" stroke-width="2" stroke-dasharray="8 5"/><rect x="77" y="58" width="7" height="20" fill="#e8e2c8" stroke="#263d31" stroke-width="1.5"/><rect x="72" y="53" width="17" height="9" rx="2" fill="#587b96" stroke="#263d31" stroke-width="1.5"/><path d="M74 57H87" stroke="#cfeeff" stroke-width="2"/>':""}`;
 if(c.capital!==undefined||c.owner===1&&i===RED_CAPITAL){
   const fx=c.lv>=4?58:50,fy=c.lv>=5?22:c.lv===4?30:42;
   a+=`<path d="M${fx} ${fy}V${Math.max(3,fy-18)}" stroke="${ink}" stroke-width="2"/><path d="M${fx} ${Math.max(3,fy-18)}h15v9h-15Z" fill="${c.owner===1&&i===RED_CAPITAL?RED:TRIBES[c.capital][2]}" stroke="${ink}" stroke-width="1.2"/>`;
 }
 return a;
}
function planeArt(u){let c=clr(u.side),pass=u.type==="passenger";return `<g transform="translate(50 52) rotate(0)"><ellipse cx="3" cy="12" rx="30" ry="9" fill="#20362940"/><path d="M0 -37 Q${pass?10:6} -36 ${pass?10:6} -22L${pass?10:6} -9L31 8L31 15L7 7L5 23L15 31L15 35L0 30L-15 35L-15 31L-5 23L-7 7L-31 15L-31 8L-6 -9L-6 -22Q-6 -36 0 -37Z" fill="${c}" stroke="#283b3d" stroke-width="2"/><ellipse cy="-22" rx="4" ry="6" fill="#d9f1ff"/>${pass?'<path d="M-3 -12V13" stroke="#e6faff" stroke-width="4" stroke-dasharray="3 4"/>':""}</g>`+(u.up?'<rect x="72" y="8" rx="4" width="24" height="15" fill="#e8b843"/><text x="84" y="19" font-size="10" font-weight="bold" text-anchor="middle" fill="#312b14">+2</text>':"")}
function tileArt(i){let t=g.tiles[i],u=unit(i);return svg((t.b===5?'<path d="M0 35Q23 25 48 35T100 35M0 65Q23 55 48 65T100 65" fill="none" stroke="#d8eef5" stroke-opacity=".85" stroke-width="6"/>':'<path d="M7 81L26 86M77 17L91 21" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>')+(t.city?cityArt(t.city,i):t.tree?treeArt(t.b):"")+(u?(u.type==="war"?(g.p===3&&u.side===1?blackGuardArt(50,t.city?68:54):warrior(clr(u.side),50,t.city?68:54)):planeArt(u)):""))}
function bunnyHead(color){return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="36" cy="24" rx="10" ry="24" fill="${color}" stroke="#17392e" stroke-width="3" transform="rotate(-18 36 24)"/><ellipse cx="64" cy="24" rx="10" ry="24" fill="${color}" stroke="#17392e" stroke-width="3" transform="rotate(18 64 24)"/><ellipse cx="50" cy="62" rx="30" ry="32" fill="${color}" stroke="#17392e" stroke-width="3"/><circle cx="40" cy="60" r="3.5" fill="#17392e"/><circle cx="60" cy="60" r="3.5" fill="#17392e"/><path d="M45 73Q50 77 55 73" fill="none" stroke="#17392e" stroke-width="2.4" stroke-linecap="round"/></svg>`}
function instructionsHTML(){return `<section class="instructions" aria-labelledby="instructions-title"><h2 id="instructions-title">Instructions</h2><ol><li><b>Goal:</b> Capture every red city to conquer the planet and unlock the next one.</li><li><b>Start:</b> Choose an unlocked planet and tribe, then press Battle. Creative mode gives unlimited wood for practice.</li><li><b>Move:</b> Tap one of your units, then a highlighted tile. Warriors move and attack 1 land tile. Fighters fly 3 tiles over land or water.</li><li><b>Capture:</b> Move a warrior onto a neutral or enemy city to capture it. Planes cannot capture cities.</li><li><b>Wood:</b> Move a warrior onto a tree to harvest it, and earn more wood from your cities every turn. Spend wood on houses, warriors, airports and planes.</li><li><b>Build:</b> Add houses to grow a village into a Small City and Grand City. Airports unlock planes. An international airport unlocks passenger planes that carry 2 warriors.</li><li><b>Diplomacy:</b> Rival tribes start at war. Open a tribe in the Tribes panel and answer all 4 language questions correctly to make peace.</li><li><b>Turns:</b> Press End turn when you are finished. Use the minimap, arrows or center button to move around the map and find your units.</li></ol><p>Your progress is saved automatically in this browser.</p></section>`}
function menu(){
 const orbColors=["#76b958","#de8252","#a99fe0","#5b6270"],planetColors=["#a9c94e","#e07b4f","#93a7e8","#8b98a8"];
 const status=i=>i<=unlock?"Unlocked":"Locked";
 app.innerHTML=`
 <div class="mbrand"><div class="brand">PLANTOPIA</div><div class="sub">GALACTIC EMPIRE</div></div>
 <section class="band" aria-label="Planets"><div class="orbs">${PLANETS.map((p,i)=>`<button class="orb ${i===selectedPlanet?"sel":""}" style="background:${orbColors[i]}" ${i>unlock?"disabled":""} onclick="selectPlanet(${i})" aria-pressed="${i===selectedPlanet}" aria-label="${p}: ${status(i)}">${i>unlock?'<span>Locked</span>':""}</button>`).join("")}</div></section>
 <div class="plist">${PLANETS.map((p,i)=>`<button class="prow" ${i>unlock?"disabled":""} onclick="selectPlanet(${i})" aria-label="Select ${p}"><span style="color:${planetColors[i]}">${p}</span><span class="pstat">${status(i)}</span></button>`).join("")}</div>
 <p class="mission">Mission: ${PLANETS[selectedPlanet]}</p>
 <div class="mode-row"><button onclick="${g&&g.p===selectedPlanet&&!g.won&&!g.lost?"resume()":"launch(false)"}">Battle ▾</button><button onclick="launch(true)">Creative</button></div>
 <h2 class="tribehead">Choose your tribe</h2>
 <div class="tribes">${TRIBES.map((t,i)=>`<button class="tribe ${tribe===i?"active":""}" style="--c:${t[2]}" onclick="choose(${i})" aria-pressed="${tribe===i}"><span class="ticon">${bunnyHead(t[2])}</span><b style="color:${t[2]}">${t[0]} ${t[1]}</b><small>${LANG[i][0]} Tribes</small><small>${LANG[i][1]}</small><small>Faster planes</small></button>`).join("")}</div>${instructionsHTML()}`;
}
function choose(i){if(g&&i!==tribe)g=null;tribe=i;save();menu()}
function selectPlanet(i){if(Number.isInteger(i)&&i>=0&&i<=unlock){selectedPlanet=i;menu()}}
function launch(creative){if(selectedPlanet>unlock)return;start(selectedPlanet,creative)}
function resume(){if(g.p===2)for(let u of g.units)if(u.side===1)u.h=Math.min(u.h,DIFFICULTY[2].hp);addDiplomacy();talking=null;screen="game";sel=g.units.find(player)?.i??g.tiles.findIndex(t=>t.city?.owner===0);if(sel<0)sel=170;mode="";render()}
function pan(dx,dy){g.vx=Math.max(0,Math.min(16,g.vx+dx));g.vy=Math.max(0,Math.min(6,g.vy+dy));save();render()}
function locate(i){focus(i);save();render()}
function home(){let i=g.tiles.findIndex(t=>t.city?.owner===0);if(i>=0)locate(i)}
function nextUnit(){let units=g.units.filter(player);let next=units.find(u=>!u.used&&u.i!==sel)||units[0];if(next)locate(next.i)}
function endGame(){g=null;screen="menu";save();render()}
function goMenu(){screen="menu";save();render()}
function nextPlanet(){if(g.creative||g.p===3||g.p+1>unlock){goMenu();return}start(g.p+1,false)}
function button(a,label,sub,disabled=false){return `<button onclick="act('${a}')" ${disabled?"disabled":""} aria-label="${label}, ${sub}">${label} · ${sub}</button>`}
function render(){
 if(screen==="menu"||!g){menu();return}
 let c=city(sel),u=unit(sel),t=g.tiles[sel],tiles=[],own=g.tiles.filter(t=>t.city?.owner===0).length,red=g.tiles.filter(t=>t.city?.owner===1).length,redUnits=g.units.filter(u=>u.side===1).length;
 for(let y=g.vy;y<g.vy+4;y++)for(let x=g.vx;x<g.vx+4;x++)tiles.push(y*W+x);
 let acts="";
 if(c?.owner===0){
  if(c.lv<5)acts+=button("house",c.lv===3?"Build Small City":c.lv===4?"Build Grand City":"Add house",[0,5,10,15,15][c.lv]+" wood");
  acts+=button("war","Warrior",(t.b===1?1:2)+" wood",!!u);
  if(!c.airport)acts+=button("airport","Airport","9 wood",c.lv<2);
  if(c.lv===5&&c.airport===1)acts+=button("intl","International airport","20 wood");
  acts+=button("plane","Plane",(tribe===3?3:5)+" wood",!!u||!c.airport);
  if(c.airport===2)acts+=button("passenger","Passenger plane",(tribe===3?6:8)+" wood",!!u);
 }
 if(player(u)&&u.type==="war"&&t.tree)acts+=button("wood","Harvest tree","+"+(t.b===2?6:3)+" wood",u.used);
 if(player(u)&&u.type==="passenger"){acts+=button("load",mode==="load"?"Cancel boarding":"Board warrior",u.cargo.length+"/2 passengers",u.used||u.cargo.length===2);acts+=button("unload",mode==="unload"?"Cancel unloading":"Unload warrior","Adjacent land",!u.cargo.length)}
 let cityName=c?(c.lv===5?"Grand City":c.lv===4?"Small City":"Village"):"",prod=c?(c.lv===5?10:2+c.lv)+(tribe===2?1:0)+(t.b===4?2:0):0,isCap=!!c&&(c.capital!==undefined||(c.owner===1&&sel===RED_CAPITAL));
 let infoTitle,infoSub;
 if(c){let prefix=c.owner===0?"":c.owner===-1?"Neutral ":c.owner===1?"Red ":faction(c.owner)+" ";infoTitle=prefix+cityName+(c.lv<4?` · ${c.lv} houses`:` · Level ${c.lv}`);infoSub=`Produces ${prod} wood per turn.`+(c.airport?(c.airport===2?" International airport.":" Airport."):"");}
 else if(u){let nm=u.type==="war"?(g.p===3&&u.side===1?"Red Blackguard":"Warrior"):u.type==="passenger"?"Passenger plane":u.up?"Upgraded fighter":"Fighter plane";infoTitle=`<span style="color:${clr(u.side)}">${nm}</span>`;infoSub=`${u.h} HP · ${range(u)} spaces · ${u.used?"Moved":"Ready"}${u.type==="passenger"?" · "+u.cargo.length+"/2 passengers":""}`;}
 else if(t.tree){infoTitle="Tree";infoSub="Ready to harvest.";}
 else if(t.regrow){infoTitle="Empty tile";infoSub="Tree regrows in "+t.regrow+" turns.";}
 else{infoTitle=BIOMES[t.b];infoSub=t.b===5?"Planes only.":SPECIAL[t.b]+".";}
 let hint2=BIOMES[t.b].toLowerCase()+" · "+(isCap?"Capital":c?cityName:u?(u.type==="war"?"Warrior":u.type==="passenger"?"Passenger plane":"Fighter plane"):t.tree?"Tree":t.b===5?"Water":SPECIAL[t.b]);
 let win=g.won?`<div class="victory"><h2>${g.p===3?"Galaxy conquered!":"Planet conquered!"}</h2><p>${g.creative?"Creative victory":g.p===3?"All planets completed.":PLANETS[g.p+1]+" unlocked!"}</p><button class="primary" onclick="nextPlanet()">${g.creative||g.p===3?"Return to planets":"Continue to "+PLANETS[g.p+1]}</button></div>`:g.lost?'<div class="victory"><h2>Game over</h2><button onclick="endGame()">Return to planets</button></div>':"";
 app.innerHTML=`
 <div class="redline">Red cities: ${red} - Red units: ${redUnits}</div>
 ${win}
 <div class="stats"><div class="statbox"><span>Turn</span><b class="turn">${g.turn}</b></div><div class="statbox"><span>Wood</span><b class="woodval">${g.creative?"∞":g.wood}</b></div><div class="statbox"><span>Cities</span><b class="cityval" style="background:${clr(0)}">${own}</b></div></div>
 <div class="toolbar">
  <div class="minimap" aria-label="Mini map">${g.tiles.map((t,i)=>`<button class="mini ${tiles.includes(i)?"view":""}" onclick="locate(${i})" aria-label="Go to tile ${i+1}" style="background:${t.city?t.city.owner===-1?"#fff2c7":clr(t.city.owner):PALETTES[g.p][t.b]}"></button>`).join("")}</div>
  <div class="dpad" aria-label="Move map"><span></span><button onclick="pan(0,-1)" aria-label="Move map up">▲</button><span></span><button onclick="pan(-1,0)" aria-label="Move map left">◀</button><button class="mid" onclick="nextUnit()" aria-label="Find next unit">◎</button><button onclick="pan(1,0)" aria-label="Move map right">▶</button><span></span><button onclick="pan(0,1)" aria-label="Move map down">▼</button><span></span></div>
 </div>
 <div class="map">${tiles.map(i=>{let q=unit(i),tt=g.tiles[i],reach=player(u)&&(mode==="load"?player(q)&&q.type==="war"&&dist(u.i,i)===1:mode==="unload"?!q&&land(i)&&dist(u.i,i)===1:canMove(u,i)),atk=player(u)&&!u.used&&q&&hostile(q.side)&&u.type!=="passenger"&&dist(u.i,i)<=range(u);return `<button aria-label="${BIOMES[tt.b]} tile ${i+1}${q?", "+q.type:""}" onclick="clickTile(${i})" class="tile ${i===sel?"sel":reach&&q&&hostile(q.side)?"attack":reach?"reach":""}" style="background:${PALETTES[g.p][tt.b]}">${tileArt(i)}${tt.city?`<span class="lvb">${tt.city.lv}</span>`:""}${q?'<span class="hpbar"></span>':""}</button>`}).join("")}</div>
 <div class="hintbox"><div class="hintmain">Build your kingdom and conquer the Red Empire.</div><div class="hints">${hint2}</div></div>
 <h3 class="infotitle">${infoTitle}</h3><p class="infosub">${infoSub}</p>
 <div class="actions">${acts||'<span class="hint">Select one of your units or cities to take an action.</span>'}</div>
 ${talking===null?diplomacyPanel():challenge()}
 <div class="log" role="status">${g.log}</div>
 <button class="primary endturn" onclick="endTurn()" ${g.won||g.lost?"disabled":""}>End turn</button>
 <div class="subrow"><button onclick="goMenu()">Save &amp; menu</button><button class="end" onclick="endGame()">End game</button></div>
 <p class="hint">${storeOK?"Progress saved automatically.":"Browser storage unavailable. Progress only lasts while open."}</p>
 ${instructionsHTML()}`;
}
if(g){addDiplomacy();save()}render();

// Share the game
const shareButton=document.getElementById("share-game"),shareStatus=document.getElementById("share-status"),shareLink=document.getElementById("share-link");
shareButton.addEventListener("click", async()=>{
 const url=location.protocol==="file:"?"https://plantopia-galactic-empire.nice-chub-7390.chatgpt.site":location.origin+location.pathname;
 if(navigator.share){try{await navigator.share({title:"Plantopia",text:"Play Plantopia: Galactic Empire",url});shareStatus.textContent="Game shared.";return}catch(err){if(err.name==="AbortError")return;}}
 if(navigator.clipboard){try{await navigator.clipboard.writeText(url);shareStatus.textContent="Game link copied.";return}catch{}}
 shareLink.value=url;shareLink.hidden=false;shareLink.focus();shareLink.select();shareStatus.textContent="Copy this game link to share it.";
});