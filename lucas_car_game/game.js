(()=>{
'use strict';
const root=document.getElementById('ultimate-city'),$=id=>root.querySelector('#uc-'+id),canvas=$('canvas'),ctx=canvas.getContext('2d');
const VW=900,VH=535,WORLD=2230,SP=310,START=180,COUNT=7,RW=100,ZOOM=1.18;
const OCEAN_COLS=8, XCOUNT=COUNT*5+OCEAN_COLS, WORLD_W=START+(XCOUNT-1)*SP+190, WORLD_H=WORLD;
const {countries,flag}=window.CityCountries;
// West-to-east land order: Larmania (id 4) sits beside Canada (id 0), then Germany (1), France (2).
const LAND_ORDER=[4,0,1,2];
const borders=[START+(COUNT-.5)*SP,START+(2*COUNT-.5)*SP,START+(3*COUNT-.5)*SP];
const oceanStart=START+(4*COUNT-.5)*SP, oceanEnd=oceanStart+OCEAN_COLS*SP;
const isOceanCol=i=>i>=COUNT*4&&i<COUNT*4+OCEAN_COLS;
const colOffset=id=>id===4?0:id===3?COUNT*4+OCEAN_COLS:(id+1)*COUNT;
const countryAt=x=>x<borders[0]?4:x<borders[1]?0:x<borders[2]?1:x<oceanEnd?2:3;
const countryStart=id=>id===4?0:id===3?oceanEnd:borders[id];
const countryEnd=id=>id===4?borders[0]:id===3?WORLD_W:id===2?oceanStart:borders[id+1];
const borderSigns=[[4,0,borders[0]],[0,1,borders[1]],[1,2,borders[2]]].flatMap(([west,east,x])=>Array.from({length:COUNT},(_,j)=>[
  {x,y:START+j*SP+RW/2+10,country:east,dir:1},
  {x,y:START+j*SP-RW/2-10,country:west,dir:-1}
]).flat()).concat(
  Array.from({length:COUNT},(_,j)=>({x:oceanStart,y:START+j*SP-RW/2-10,country:2,dir:-1})),
  Array.from({length:COUNT},(_,j)=>({x:oceanEnd,y:START+j*SP+RW/2+10,country:3,dir:1}))
);
const road=i=>START+i*SP,TRAIN_Y=road(3)+SP/2,DE_STATION_X=borders[2]-620,FR_STATION_X=borders[2]+620,TRAIN_X1=DE_STATION_X-200,TRAIN_X2=FR_STATION_X+200,PLANE_Y=95,FR_AP_X=borders[2]+620,AU_AP_X=oceanEnd+620,PLANE_X1=FR_AP_X-260,PLANE_X2=AU_AP_X+260,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
const hash=n=>{let x=Math.sin(n*127.1+25.1)*43758.5453;return x-Math.floor(x)};
const CHASE_REWARD=1000,ELIMINATION_REWARD=500;
const models=[{name:'City Sedan',color:'#416c99',max:145,accel:90,price:0},{name:'Sport Coupe',color:'#b84438',max:190,accel:124,price:300},{name:'Luxury GT',color:'#725a97',max:225,accel:151,price:650},{name:'Hawk GT-R',color:'#c9a227',max:265,accel:175,price:1500},{name:'Falcon Hypercar',color:'#1f8a70',max:305,accel:205,price:2000,gun:2,rate:.13,shotSpeed:650,shotLife:1,range:430},{name:'Vortex X',color:'#8a2be2',max:365,accel:250,price:5000,gun:3,rate:.09,shotSpeed:760,shotLife:1.15,range:520}];
const baseLandmarks=[
{name:'Market',c:0,r:1,type:'market',roof:'#c9a877'},
{name:'Grand Hotel',c:4,r:1,type:'hotel',roof:'#aebcc4'},
{name:'Bakery',c:3,r:2,type:'bakery',roof:'#bd8e72'},
{name:'Downtown Offices',c:3,r:3,type:'office',roof:'#839fac'},
{name:'Delivery Depot',c:0,r:4,type:'depot',roof:'#aaa8a0'},
{name:'City Hospital',c:5,r:2,type:'hospital',roof:'#d4d3c8'},
{name:'Central Station',c:5,r:5,type:'station',roof:'#909caa'},
{name:'Marina Shops',c:3,r:5,type:'marina',roof:'#c3b7a1'},
{name:'Riverside Apartments',c:1,r:5,type:'apartments',roof:'#c5aa91'},
{name:'City Garage',c:1,r:4,type:'garage',roof:'#89959c'},
{name:'Post Office',c:2,r:0,type:'post',roof:'#b2b7b0'}
];
const localNames=[
  {},
  {'Market':'Marktplatz','Grand Hotel':'Rhein Hotel','Bakery':'Bäckerei','Downtown Offices':'Stadtbüro','Delivery Depot':'Lieferzentrum','City Hospital':'Krankenhaus','Central Station':'Hauptbahnhof','Marina Shops':'Hafenläden','Riverside Apartments':'Flusswohnungen','City Garage':'Stadtgarage','Post Office':'Postamt'},
  {'Market':'Marché','Grand Hotel':'Grand Hôtel','Bakery':'Boulangerie','Downtown Offices':'Bureaux','Delivery Depot':'Dépôt','City Hospital':'Hôpital','Central Station':'Gare centrale','Marina Shops':'Boutiques du port','Riverside Apartments':'Résidences','City Garage':'Garage','Post Office':'Bureau de poste'},
  {},
  {}
];
const landmarks=countries.flatMap((country,id)=>baseLandmarks.map(l=>{
  const c=l.c+colOffset(id);
  return {...l,key:l.name,name:localNames[id][l.name]||l.name,c,country:id,x:road(c)+SP/2,y:road(l.r)+25};
}));
const named=(n,id=0)=>landmarks.find(p=>p.key===n&&p.country===id);
const jobs=[
{title:'Taxi ride',from:'Grand Hotel',to:'Central Station',pay:160,type:'passenger'},
{title:'Bakery delivery',from:'Bakery',to:'Downtown Offices',pay:90,type:'package'},
{title:'Hospital supplies',from:'Delivery Depot',to:'City Hospital',pay:200,type:'supplies'},
{title:'Grocery delivery',from:'Market',to:'Riverside Apartments',pay:130,type:'groceries'},
{title:'Parcel service',from:'Post Office',to:'Marina Shops',pay:180,type:'parcel'},
{title:'Station shuttle',from:'Central Station',to:'Grand Hotel',pay:150,type:'passenger'}
];
let money=0,completed=0,won=0,selected=0,owned=[true,false,false,false,false,false],mode='ready',active=null,phase=0,stopTime=0,clock=600,elapsed=0;
let px=road(colOffset(0)+2)+122,py=road(4)+25,angle=0,speed=0,cx=0,cy=0,lastTime=0,notice='',noticeT=0,collideT=0;
let stuckT=0,country=0,welcomeT=0;
let keys={left:false,right:false,gas:false,brake:false,stop:false,fire:false,front:false};
let buildings=[],trees=[],traffic=[],particles=[],police=[],disabled=[],shots=[],enemyShots=[],aiPlanes=[],bombs=[],destroyedBuildings=[],airShots=[],hasAirGun=false,airCooldown=0;
const AIR_GUN_SPOT={x:road(colOffset(4)+3),y:road(2)};
// Each country has its own stationed force: 20 police cars + 5 tanks, patrolling its roads.
const countryForces=countries.map((c,id)=>{let arr=[];for(let i=0;i<25;i++){let idx=(i*11+3)%49,col=colOffset(id)+Math.floor(idx/COUNT),row=idx%COUNT,tank=i>=20;arr.push({x:road(col),y:road(row),a:hash(id*50+i)*6.28,hp:tank?3:2,maxHp:tank?3:2,path:[],timer:hash(i*7+id)*2,v:0,military:tank,country:id});}return arr;});
police=countryForces[0];
let spotT=0,spotCooldownT=0,borderChaseT=0,borderChaseCountry=-1,wantedCountries=Array.from({length:countries.length},()=>false);
let respawnTimers=Array.from({length:countries.length},()=>-1);
let cockpit=null,viewMode='cockpit';
let trainX=DE_STATION_X,trainV=0,trainDir=1,aboardTrain=false,barrierMsgT=0;
let planeX=FR_AP_X,planeV=0,planeDir=1,aboardPlane=false,planeAlt=0,planeAltTarget=0,airborne=false;
let packageStage=null,pkgStopT=0;
let chasing=false,wave=0,chaseCooldown=0,fireCooldown=0,frontCooldown=0,volleyTimer=5,playerHits=0,hitGrace=0,flash=0;
const waveSizes=[0,3,5,3],waveNames=['','POLICE SQUAD','POLICE REINFORCEMENTS','MILITARY SQUAD'];
const MAP_SCALE=(/iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))?Math.min(1,4000/WORLD_W):1;
const map=document.createElement('canvas');map.width=Math.ceil(WORLD_W*MAP_SCALE);map.height=Math.ceil(WORLD_H*MAP_SCALE);const m=map.getContext('2d');m.scale(MAP_SCALE,MAP_SCALE);
function rect(g,x,y,w,h,r,fill){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();}
function poly(g,pts,fill){g.fillStyle=fill;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();}
function line(g,x1,y1,x2,y2,color,w=1){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function tree(g,x,y,r){
if(g===m)trees.push({x,y,r});
g.fillStyle='#263d3032';g.beginPath();g.ellipse(x+r*.45,y+r*.48,r*1.1,r*.8,0,0,Math.PI*2);g.fill();g.fillStyle='#37543b';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.fillStyle='#68885b';g.beginPath();g.arc(x-r*.23,y-r*.2,r*.72,0,Math.PI*2);g.fill();g.fillStyle='#8ca36c';g.beginPath();g.arc(x-r*.29,y-r*.26,r*.42,0,Math.PI*2);g.fill();
}
function building(x,y,w,h,roof,height,label){
buildings.push({x,y,w,h,roof,height,label});let sx=height*.35,sy=height*.47;
poly(m,[[x,y],[x+w,y],[x+w+height*.6,y+height*.64],[x+w+height*.6,y+h+height*.64],[x+height*.6,y+h+height*.64],[x,y+h]],'#25323a29');
m.fillStyle='#8c918d';m.fillRect(x,y,w,h);poly(m,[[x,y+h],[x+w,y+h],[x+w-sx,y+h-sy],[x-sx,y+h-sy]],'#858f90');poly(m,[[x+w,y],[x+w,y+h],[x+w-sx,y+h-sy],[x+w-sx,y-sy]],'#6e7a82');
for(let i=8;i<w-5;i+=15)line(m,x+i,y+h-2,x+i-sx,y+h-sy+3,'#b8d3d633',4);
m.fillStyle=roof;m.fillRect(x-sx,y-sy,w,h);m.strokeStyle='#ffffff66';m.lineWidth=3;m.strokeRect(x-sx+1.5,y-sy+1.5,w-3,h-3);m.fillStyle='#26374331';m.fillRect(x-sx+5,y-sy+5,w-10,3);
if(w>50&&h>45){m.fillStyle='#7e898b';m.fillRect(x-sx+w-22,y-sy+8,13,10);m.fillStyle='#b8c3c0';m.fillRect(x-sx+w-22,y-sy+8,13,3);line(m,x-sx+w-20,y-sy+14,x-sx+w-11,y-sy+14,'#5c686d');}
if(label){m.textAlign='center';m.fillStyle='#263741';m.font='bold 10px system-ui';m.fillText(label,x-sx+w/2,y-sy+h/2+3,w-10);}
}
function park(x,y,seed,label){
m.fillStyle='#8da47b';m.fillRect(x,y,190,190);m.fillStyle='#d1c9b1';m.fillRect(x+85,y,17,190);m.fillRect(x,y+85,190,17);
for(let j=0;j<13;j++){let xx=x+12+hash(seed+j*9)*164,yy=y+12+hash(seed+j*7+34)*164;if(Math.abs(xx-(x+94))>19&&Math.abs(yy-(y+94))>19)tree(m,xx,yy,9+hash(j)*6);}
for(let [r,color] of [[26,'#bfc5b7'],[20,'#78b8c5'],[5,'#c9e9de']]){m.fillStyle=color;m.beginPath();m.arc(x+94,y+94,r,0,Math.PI*2);m.fill();}
m.font='bold 11px system-ui';m.fillStyle='#34523b';m.textAlign='center';m.fillText(label,x+95,y+177);
}
function parking(x,y,w,h){m.fillStyle='#747c80';m.fillRect(x,y,w,h);for(let a=7;a<w-7;a+=20){line(m,x+a,y+3,x+a,y+18,'#c3c6c1',1.4);line(m,x+a,y+h-18,x+a,y+h-3,'#c3c6c1',1.4);}}
function buildCity(){
for(let id=0;id<countries.length;id++){m.fillStyle=countries[id].terrain;m.fillRect(countryStart(id),0,countryEnd(id)-countryStart(id),WORLD_H);}
for(let [width,col] of [[RW+16,'#bfc3b5'],[RW,'#555d61']]){
m.fillStyle=col;
for(let i=0;i<XCOUNT;i++){if(isOceanCol(i))continue;m.fillRect(road(i)-width/2,0,width,WORLD_H);}
for(let j=0;j<COUNT;j++)m.fillRect(0,road(j)-width/2,WORLD_W,width);
}
function laneMarks(r,n,vertical){
for(let j=0;j<n-1;j++){
let a=road(j)+RW/2+6,b=road(j+1)-RW/2-6;
for(let t=a;t<b;t+=25){
if(vertical)line(m,r,t,r,Math.min(t+13,b),'#d6c882',1.6);
else line(m,t,r,Math.min(t+13,b),r,'#d6c882',1.6);
}
for(let edge of [-RW/2+3,RW/2-3]){
if(vertical)line(m,r+edge,a,r+edge,b,'#d2d5ce',1.2);
else line(m,a,r+edge,b,r+edge,'#d2d5ce',1.2);
}
}}
for(let i=0;i<XCOUNT;i++)laneMarks(road(i),COUNT,true);
for(let j=0;j<COUNT;j++)laneMarks(road(j),XCOUNT,false);
for(let i=0;i<XCOUNT;i++)for(let j=0;j<COUNT;j++){
let xx=road(i),yy=road(j);
for(let k=0;k<9;k++){let v=-40+k*10;m.fillStyle='#d8dfdadd';m.fillRect(xx+v,yy-45,5,9);m.fillRect(xx+v,yy+36,5,9);m.fillRect(xx-45,yy+v,9,5);m.fillRect(xx+36,yy+v,9,5);}
for(let sx of [-1,1])for(let sy of [-1,1]){m.fillStyle='#404a4c';m.fillRect(xx+sx*55-2,yy+sy*55-2,5,8);m.fillStyle='#d8d4b9';m.fillRect(xx+sx*55-1,yy+sy*55-1,3,3);}
}
// Ocean between France and Australia: painted over any road segments crossing it.
m.fillStyle='#1e6cb4';m.fillRect(oceanStart,0,oceanEnd-oceanStart,WORLD_H);
for(let wy=30;wy<WORLD_H;wy+=95)for(let wx=oceanStart+25;wx<oceanEnd-40;wx+=130){let off=hash(wx*.13+wy)*70;m.strokeStyle='#bfe0f7aa';m.lineWidth=2.4;m.beginPath();m.arc(wx+off,wy,13,Math.PI*1.08,Math.PI*1.92);m.stroke();}
m.fillStyle='#e8d9ae';m.fillRect(oceanStart-7,0,7,WORLD_H);m.fillRect(oceanEnd,0,7,WORLD_H);
for(let i=0;i<XCOUNT-1;i++)for(let j=0;j<COUNT-1;j++){
if(isOceanCol(i))continue;
let x=road(i)+60,y=road(j)+60,seed=i*71+j*17,id=i<COUNT*4?LAND_ORDER[Math.floor(i/COUNT)]:3,local=i-colOffset(id),roofs=countries[id].roofs;
// Open, grassy border areas keep the road continuous between countries.
if(local===COUNT-1){for(let k=0;k<10;k++)tree(m,x+15+hash(seed+k*7)*160,y+15+hash(seed+k*11+1)*160,8+hash(k)*5);continue;}
m.fillStyle='#d4d2c4';m.fillRect(x-4,y-4,198,198);let l=landmarks.find(a=>a.c===i&&a.r===j);
// Keep the DE-FR railway corridor clear of buildings.
if(j===3&&i>=17&&i<=23){m.fillStyle='#a8b394';m.fillRect(x,y,190,190);for(let k=0;k<5;k++){let tx2=x+15+hash(seed+k*13)*160,ty2=y+12+hash(seed+k*7)*40+(k%2?135:0);tree(m,tx2,ty2,8);}continue;}
if((local===2&&j===2)||(local===0&&j===3)||(local===4&&j===4)){park(x,y,seed,id===4?'LARMANIA PARK':id===1?'STADTPARK':id===2?'JARDIN PUBLIC':local===2?'CENTRAL PARK':local===0?'WEST PARK':'RIVERSIDE PARK');continue;}
if(l){m.fillStyle='#a3ad91';m.fillRect(x,y,190,190);parking(x+12,y+139,166,45);building(x+26,y+20,141,110,l.roof,l.type==='office'||l.type==='hotel'?30:14,l.name.toUpperCase());for(let n=0;n<3;n++)tree(m,x+9,y+25+n*43,8);if(l.type==='hospital'){m.fillStyle='#c94c4b';m.fillRect(x+78,y+43,24,7);m.fillRect(x+87,y+34,7,24);}continue;}
m.fillStyle='#a0ad8b';m.fillRect(x,y,190,190);
for(let a=0;a<2;a++)for(let b=0;b<2;b++){let v=seed+a*19+b*31,bx=x+9+a*94,by=y+9+b*94,w=64+hash(v)*12,h=59+hash(v+6)*15;m.fillStyle='#c8c8b9';m.fillRect(bx-3,by-3,84,82);building(bx+5,by+5,w,h,roofs[Math.floor(hash(v+15)*roofs.length)],(local>=2&&local<=4&&j>=1&&j<=3)?18+hash(v)*15:6+hash(v)*9,'');if(hash(v+67)>.4)tree(m,bx+78,by+76,8);}
}
for(let i=0;i<XCOUNT;i++){if(isOceanCol(i))continue;for(let j=0;j<COUNT-1;j++){if(j===3&&road(i)>TRAIN_X1-90&&road(i)<TRAIN_X2+90)continue;let pt=road(j)+SP/2;for(let side of [-1,1])tree(m,road(i)+side*60,pt,8);}}
for(let j=0;j<COUNT;j++)for(let i=0;i<XCOUNT-1;i++){if(isOceanCol(i)||isOceanCol(i+1))continue;let bc=i<COUNT*4?LAND_ORDER[Math.floor(i/COUNT)]:3;if(i-colOffset(bc)===COUNT-1)continue;let pt=road(i)+SP/2;for(let side of [-1,1])tree(m,pt,road(j)+side*60,8);}
{m.save();m.setLineDash([12,11]);for(let bx of [borders[0],borders[1]])line(m,bx,0,bx,WORLD_H,'#e7ead6aa',2);m.restore();
// DE-FR border: solid fence + red/white barriers on every road. No road crossing.
for(let bx of [oceanStart,oceanEnd])for(let j=0;j<COUNT;j++){let ry=road(j);for(let k=0;k<7;k++){m.fillStyle=k%2?'#f2f2ee':'#d83a34';m.fillRect(bx-RW/2+k*(RW/7),ry-RW/2+2,RW/7,RW-4);}m.fillStyle='#20160f';m.font='bold 10px system-ui';m.textAlign='center';m.fillText(bx===oceanStart?'WATER AHEAD':'NO ROAD',bx,ry-RW/2-8);}
for(let bi=2;bi<3;bi++){
  const bx=borders[bi];
  for(let y=0;y<WORLD_H;y+=190){if(bi===1&&y<TRAIN_Y+34&&y+190>TRAIN_Y-34)continue;line(m,bx,y,bx,y+190,'#e8e2cc',3);for(let t=y;t<y+190;t+=24)line(m,bx-3,t,bx+3,t,'#8a8f7d',2);}
  for(let j=0;j<COUNT;j++){let ry=road(j);if(bi===1&&Math.abs(ry-TRAIN_Y)<70)continue;for(let k=0;k<7;k++){m.fillStyle=k%2?'#f2f2ee':'#d83a34';m.fillRect(bx-RW/2+k*(RW/7),ry-RW/2+2,RW/7,RW-4);}m.fillStyle='#20160f';m.font='bold 10px system-ui';m.textAlign='center';m.fillText('ROAD CLOSED',bx,ry-RW/2-8);}
}
// Railway track DE station <-> FR station, crossing the fence through its one gap.
m.fillStyle='#776e60';m.fillRect(TRAIN_X1,TRAIN_Y-15,TRAIN_X2-TRAIN_X1,30);
for(let x=TRAIN_X1;x<TRAIN_X2;x+=22){m.fillStyle='#54402c';m.fillRect(x,TRAIN_Y-11,10,22);}
line(m,TRAIN_X1,TRAIN_Y-6,TRAIN_X2,TRAIN_Y-6,'#c9ced1',2.4);line(m,TRAIN_X1,TRAIN_Y+6,TRAIN_X2,TRAIN_Y+6,'#c9ced1',2.4);
// Stations either side of the border.
for(let [sx,label,sub] of [[DE_STATION_X,'RHEIN BAHNHOF','TRAIN TO FRANCE'],[FR_STATION_X,'GARE BELLEVILLE','TRAIN TO GERMANY']]){
  m.fillStyle='#9aa0a0';m.fillRect(sx-130,TRAIN_Y+22,260,20);
  building(sx-75,TRAIN_Y-118,150,58,'#8e8578',16,label);
  m.fillStyle='#1e2c38';m.font='bold 12px system-ui';m.textAlign='center';m.fillText(sub,sx,TRAIN_Y+74);
  m.fillStyle='#f7f2df';m.font='bold 10px system-ui';m.fillText(label,sx,TRAIN_Y-126);
}
// Runways end at the ocean on both sides - take off before yours runs out.
for(let [rx1,rx2] of [[PLANE_X1,oceanStart],[oceanEnd,PLANE_X2]]){
m.fillStyle='#3f4448';m.fillRect(rx1,PLANE_Y-24,rx2-rx1,48);
for(let x=rx1+18;x<rx2-20;x+=44){m.fillStyle='#f2f2ee';m.fillRect(x,PLANE_Y-2,24,4);}
line(m,rx1,PLANE_Y-24,rx2,PLANE_Y-24,'#e8c33c',2);line(m,rx1,PLANE_Y+24,rx2,PLANE_Y+24,'#e8c33c',2);
}
for(let [sx,label,sub] of [[FR_AP_X,'BELLEVILLE AIRPORT','FLIGHT TO AUSTRALIA'],[AU_AP_X,'SYDNEY AIRPORT (AU)','FLIGHT TO FRANCE']]){
  m.fillStyle='#9aa0a0';m.fillRect(sx-130,PLANE_Y+30,260,16);
  building(sx-75,16,150,40,'#8e8578',12,label);
  m.fillStyle='#1e2c38';m.font='bold 11px system-ui';m.textAlign='center';m.fillText(sub,sx,PLANE_Y+62);
}}
for(const sign of borderSigns){let {x,y,country:id}=sign;rect(m,x-36,y-13,72,26,4,'#22483e');flag(m,id,x-32,y-9,25,17);m.font='bold 9px system-ui';m.textAlign='left';m.fillStyle='#fff';m.fillText(countries[id].name,x-3,y+3,37);}
}
const TRAFFIC_START=-30,TRAFFIC_GAP=145;
const trafficLength=axis=>(axis===0?WORLD_W:WORLD_H)+60;
const wrapTraffic=(p,axis)=>{const len=trafficLength(axis);return TRAFFIC_START+((p-TRAFFIC_START)%len+len)%len;};
const landPos=p=>p>oceanStart&&p<oceanEnd?p-(oceanEnd-oceanStart):p;
const colors=['#d5d8d5','#738c9e','#9a4342','#c3b58b','#4c555c','#586f5e','#bab7c2'];
function tpos(t){return t.axis===0?{x:t.pos,y:road(t.idx)+t.dir*24,a:t.dir===1?0:Math.PI}:{x:road(t.idx)-t.dir*24,y:t.pos,a:t.dir===1?Math.PI/2:-Math.PI/2};}
function trafficCar(axis,idx,dir,pos,max,color){return {axis,idx,dir,pos,color,v:max,max,truck:Math.random()<.12};}
// Spread 42 cars over every lane: at most two per lane, half a city apart.
let laneNumber=0;
const countryCols=[...Array.from({length:COUNT*4},(_,k)=>k),...Array.from({length:COUNT},(_,k)=>k+COUNT*4+OCEAN_COLS)];
for(let axis=0;axis<2;axis++)for(let idx of (axis===0?Array.from({length:COUNT},(_,k)=>k):countryCols))for(let dir of [-1,1]){
let count=(laneNumber%2===0?2:1)*(axis===0?3:1),max=rand(50,65),best=[],bestClear=-1;
for(let attempt=0;attempt<28;attempt++){
let offset=rand(35,(axis===0?WORLD_W:WORLD_H)-35),positions=Array.from({length:count},(_,i)=>{let pp=wrapTraffic(offset+i*trafficLength(axis)/count,axis);return axis===0?landPos(pp):pp;});
let candidate=positions.map((pos,i)=>trafficCar(axis,idx,dir,pos,max,colors[(laneNumber+i)%colors.length]));
let clear=Infinity;
for(let t of candidate){let a=tpos(t);clear=Math.min(clear,dist(a.x,a.y,px,py));for(let q of traffic){let b=tpos(q);clear=Math.min(clear,dist(a.x,a.y,b.x,b.y));}}
if(clear>bestClear){best=candidate;bestClear=clear;}
}
traffic.push(...best);laneNumber++;
}
function carDraw(g,x,y,a,col,truck=false,player=false,braking=false,cop=false,dead=false,policeCountry=0){
g.save();g.translate(x,y);g.rotate(a+Math.PI/2);let w=truck?20:15,h=truck?47:32;
rect(g,-w/2+3,-h/2+4,w,h,4,'#15212b55');
for(let side of [-1,1]){rect(g,side*w/2-2,-h/2+5,4,7,1.5,'#171e25');rect(g,side*w/2-2,h/2-11,4,7,1.5,'#171e25');}
let grad=g.createLinearGradient(-w/2,0,w/2,0);grad.addColorStop(0,'#1c2632');grad.addColorStop(.15,col);grad.addColorStop(.82,col);grad.addColorStop(1,'#424a50');rect(g,-w/2,-h/2,w,h,4,grad);
if(truck){rect(g,-w/2+1,-h/2+3,w-2,10,2,'#718b9a');rect(g,-w/2+1,-h/2+13,w-2,h-17,1,'#b5bbb9');}
else{poly(g,[[-w/2+2,-h/2+8],[w/2-2,-h/2+8],[w/2-3,-h/2+13],[-w/2+3,-h/2+13]],'#395260');rect(g,-w/2+3,-h/2+14,w-6,9,1.5,col);poly(g,[[-w/2+3,h/2-9],[w/2-3,h/2-9],[w/2-2,h/2-5],[-w/2+2,h/2-5]],'#405965');line(g,-w/2+1.5,-h/2+8,-w/2+1.5,h/2-6,'#b5c4cb88',.7);line(g,w/2-1.5,-h/2+8,w/2-1.5,h/2-6,'#151e2488',.7);}
rect(g,-w/2+1,-h/2+1,4,2,1,'#f7f4d5');rect(g,w/2-5,-h/2+1,4,2,1,'#f7f4d5');
if(braking){g.shadowBlur=8;g.shadowColor='#ff2929';}rect(g,-w/2+1,h/2-3,4,2,1,'#f15b52');rect(g,w/2-5,h/2-3,4,2,1,'#f15b52');g.shadowBlur=0;
if(player){g.strokeStyle='#e6f0f6';g.lineWidth=.7;g.strokeRect(-w/2+2,-h/2+2,w-4,h-4);rect(g,-3,h/2-7,6,7,2,'#272d33');rect(g,-1.5,h/2-2,3,8,1,'#5e6972');rect(g,-3,-h/2,6,7,2,'#272d33');rect(g,-1.5,-h/2-6,3,8,1,'#5e6972');}
if(cop){let c=countries[policeCountry];rect(g,-w/2+1,-h/2+4,w-2,3,1,c.stripe);rect(g,-w/2+1,h/2-7,w-2,3,1,c.stripe);flag(g,policeCountry,-4.5,h/2-13,9,5);rect(g,-w/2+1,-3,w-2,7,1,'#293748');if(!dead){let blink=Math.floor(elapsed*8)%2===0;g.shadowBlur=blink?8:2;g.shadowColor='#ff3d46';rect(g,-w/2+1,-3,w/2-1,3,1,blink?'#ff7377':'#902f3b');g.shadowBlur=blink?2:8;g.shadowColor='#2b9aff';rect(g,0,-3,w/2-1,3,1,blink?'#244b99':'#57b9ff');g.shadowBlur=0;}else rect(g,-w/2+2,-3,w-4,3,1,'#737f86');}
g.restore();
}
function armorDraw(p,dead=false){
ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a+Math.PI/2);
rect(ctx,-13,-19,26,42,5,'#23322b66');rect(ctx,-13,-18,6,37,2,'#252d2b');rect(ctx,7,-18,6,37,2,'#252d2b');
rect(ctx,-10,-20,20,40,4,dead?'#6c716a':'#65794d');rect(ctx,-8,-17,16,9,2,'#35453e');rect(ctx,-8,-6,16,17,3,dead?'#777d72':'#859168');rect(ctx,-4,-8,8,14,2,'#354238');rect(ctx,-2,-20,4,14,1,'#46584a');rect(ctx,-10,-18,4,3,1,'#e8e1a0');rect(ctx,6,-18,4,3,1,'#e8e1a0');flag(ctx,p.country??country,-4.5,12,9,5);ctx.restore();
}
function trainDraw(g=ctx){
  const dir=trainDir;
  const seg=(cx,len2,col,roof)=>{let x1=cx-dir*len2/2,x2=cx+dir*len2/2;let lx=Math.min(x1,x2),rx=Math.max(x1,x2);
    rect(g,lx-1,TRAIN_Y-12,len2+2,24,4,'#15212b55');rect(g,lx,TRAIN_Y-11,len2,22,3,col);
    rect(g,lx+4,TRAIN_Y-8,len2-8,3,1,roof);rect(g,lx+4,TRAIN_Y+5,len2-8,3,1,roof);};
  for(let i=0;i<3;i++)seg(trainX-dir*(34+i*56),48,i%2?'#31506e':'#274b66','#d8dde0');
  seg(trainX+dir*40,52,'#9c2f36','#2b3c4c');seg(trainX+dir*74,18,'#7e242c','#22384c');
  let fx=trainX+dir*86;g.fillStyle='#ffe9a8';g.shadowBlur=8;g.shadowColor='#ffdf8a';g.beginPath();g.arc(fx,TRAIN_Y,3.4,0,Math.PI*2);g.fill();g.shadowBlur=0;
  g.strokeStyle='#fff';g.lineWidth=1.4;g.strokeRect(trainX+dir*40-15,TRAIN_Y-12,30,24);flag(g,trainX<borders[2]?1:2,trainX+dir*40-14,TRAIN_Y-11,28,22);
}
const atStation=()=>Math.abs(trainX-DE_STATION_X)<75?'DE':Math.abs(trainX-FR_STATION_X)<75?'FR':null;
function planeDraw(g=ctx){
  const dir=planeDir;
  if(airborne||planeAlt>2){g.fillStyle='#00000030';g.beginPath();g.ellipse(planeX+planeAlt*.35,PLANE_Y+planeAlt*.3,72,20,0,0,Math.PI*2);g.fill();}
  g.save();g.translate(planeX,PLANE_Y);g.scale(dir*(1+planeAlt/350),1+planeAlt/350);
  rect(g,-58,-25,22,50,5,'#15212b44');rect(g,-70,-32,26,64,6,'#b9c2c8');
  rect(g,-16,-11,132,22,10,'#e9edf0');rect(g,-16,-11,132,6,3,'#7fa8c9');rect(g,-16,5,132,6,3,'#7fa8c9');
  rect(g,72,-8,40,16,7,'#22384c');rect(g,104,-7,10,14,5,'#39506a');
  rect(g,-6,-34,20,68,7,'#cfd8de');rect(g,-62,-20,16,40,5,'#cfd8de');
  rect(g,-70,-11,26,22,6,'#274b66');
  g.fillStyle='#ffe9a8';g.shadowBlur=8;g.shadowColor='#ffdf8a';g.beginPath();g.arc(114,0,3.4,0,Math.PI*2);g.fill();g.shadowBlur=0;
  g.restore();
  g.strokeStyle='#fff';g.lineWidth=1.3;g.strokeRect(planeX-15,PLANE_Y-12,30,24);flag(g,planeX<oceanEnd?2:3,planeX-14,PLANE_Y-11,28,22);
}
function initAiPlanes(){aiPlanes=countries.map((c,id)=>[0,1].map(i=>{let left=countryStart(id)+90,right=countryEnd(id)-90;return {country:id,x:left+(right-left)*(i?.68:.32),y:road(i?4:2)+(i?-30:30),dir:i?-1:1,speed:i?165:140,timer:2+id*.7+i*2.5,hp:3,dead:false,deadT:0};})).flat();}
function updateAirGun(dt){
  airCooldown=Math.max(0,airCooldown-dt);
  if(!hasAirGun&&!aboardTrain&&!aboardPlane&&dist(px,py,AIR_GUN_SPOT.x,AIR_GUN_SPOT.y)<50){hasAirGun=true;message('Air gun picked up! Use FRONT FIRE (G) / REAR FIRE (F) to shoot down bombers — the only way to destroy them!');}
  if(!hasAirGun)return;
  const fireShot=(dirAngle)=>{
    let best=null,bd=1e9;
    for(let p of aiPlanes){if(p.dead)continue;let dx=p.x-px,dy=p.y-py,d=Math.hypot(dx,dy);if(d<560&&d>0&&(dx*Math.cos(dirAngle)+dy*Math.sin(dirAngle))/d>.35&&d<bd){bd=d;best=p;}}
    let a=best?Math.atan2(best.y-py,best.x-px):dirAngle;
    airShots.push({x:px+Math.cos(a)*30,y:py+Math.sin(a)*30,vx:Math.cos(a)*720,vy:Math.sin(a)*720,life:.8,dmg:2});
    burst(px,py,'#bfefff',4);
  };
  if(keys.front&&airCooldown<=0){airCooldown=.25;fireShot(angle);}
  if(keys.fire&&airCooldown<=0){airCooldown=.25;fireShot(angle+Math.PI);}
  for(let i=airShots.length-1;i>=0;i--){
    let s=airShots[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
    let hit=null;
    for(let p of aiPlanes){if(!p.dead&&dist(s.x,s.y,p.x,p.y)<34){hit=p;break;}}
    if(hit){s.life=0;hit.hp-=s.dmg;burst(hit.x,hit.y,'#ffd083',14);if(hit.hp<=0){hit.dead=true;hit.deadT=30;burst(hit.x,hit.y,'#ff9a3c',26);message('Bomber shot down!');}}
    if(s.life<=0)airShots.splice(i,1);
  }
}
function explodeBomb(b){
  let n=0;
  for(let i=buildings.length-1;i>=0;i--){let bd=buildings[i],cx=bd.x+bd.w/2,cy=bd.y+bd.h/2;if(dist(cx,cy,b.tx,b.ty)<115){destroyedBuildings.push(bd);m.fillStyle=countries[countryAt(cx)].terrain;m.fillRect(bd.x-3,bd.y-3,bd.w+6,bd.h+6);buildings.splice(i,1);n++;}}
  burst(b.tx,b.ty,'#ff9a3c',26);burst(b.tx,b.ty,'#8b9296',18);
  if(n&&dist(b.tx,b.ty,px,py)<500)message('Bomber blew up '+n+' building'+(n>1?'s':'')+'!');
}
function aiPlaneUpdate(dt){
  for(let p of aiPlanes){
    if(p.dead){p.deadT-=dt;if(p.deadT<=0){p.dead=false;p.hp=3;p.x=countryStart(p.country)+90;p.dir=1;}continue;}
    p.x+=p.dir*p.speed*dt;
    let left=countryStart(p.country)+90,right=countryEnd(p.country)-90;
    if(p.x>=right){p.x=right;p.dir=-1;}
    if(p.x<=left){p.x=left;p.dir=1;}
    p.timer-=dt;
    if(p.timer<=0){
      p.timer=5;
      if(chasing&&countryAt(p.x)===country){
        let tx=p.x+p.dir*130,ty=p.y,best=null,bd=1e9;
        for(let b of buildings){let cx=b.x+b.w/2,cy=b.y+b.h/2;if(countryAt(cx)!==p.country)continue;let d=dist(cx,cy,tx,ty);if(d<bd){bd=d;best=b;}}
        if(best&&bd<520){tx=best.x+best.w/2;ty=best.y+best.h/2;}
        bombs.push({sx:p.x,sy:p.y,tx,ty,t:0,dur:.9,country:p.country});
      }
    }
  }
  for(let i=bombs.length-1;i>=0;i--){let b=bombs[i];b.t+=dt;if(b.t>=b.dur){explodeBomb(b);bombs.splice(i,1);}}
}
function aiPlaneDraw(p){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.dir===1?0:Math.PI);
  ctx.fillStyle='#00000040';ctx.beginPath();ctx.ellipse(10,16,78,20,0,0,Math.PI*2);ctx.fill();
  rect(ctx,-70,-9,140,18,7,'#f2f6f8');rect(ctx,-14,-46,26,92,6,'#cfd8de');rect(ctx,-74,-26,22,52,5,'#b9c2c8');rect(ctx,38,-6,34,12,5,'#22384c');rect(ctx,-70,-3,140,6,3,countries[p.country].stripe);flag(ctx,p.country,48,-6,22,13);
  ctx.restore();
}
const atAirport=()=>Math.abs(planeX-FR_AP_X)<75?'FR':Math.abs(planeX-AU_AP_X)<75?'AU':null;
function togglePlane(){
  if(aboardPlane){
    if(airborne){message('You are flying - land at an airport first (LAND button / L), then press T to get out.');return;}
    let st=atAirport();
    if(Math.abs(planeV)>8||!st){message('Stop at an airport, then press T or PLANE to get out.');return;}
    aboardPlane=false;keys.gas=keys.brake=false;$('gas').classList.remove('pressed');$('brake').classList.remove('pressed');
    px=planeX;py=PLANE_Y+48;angle=0;speed=0;
    message(st==='AU'?'Welcome to Australia! Your car arrived with you.':'Back in France.');
    updateCountry();updateHUD();draw();canvas.focus({preventScroll:true});return;
  }
  let st=atAirport();
  if(!st){message('Go to the other airport - the plane is parked there.');return;}
  if(Math.abs(speed)>12){message('Stop the car before boarding the plane.');return;}
  if(dist(px,py,planeX,PLANE_Y)>115){message('Stop beside the plane at the airport, then press T or PLANE to board.');return;}
  aboardPlane=true;planeV=0;keys.gas=keys.brake=keys.left=keys.right=false;
  px=planeX+planeDir*85;py=PLANE_Y;angle=planeDir===1?0:Math.PI;
  message('Plane boarded! W = fly east, S = fly west/brake. Stop at the other airport, then press T to get out.');
  updateHUD();draw();canvas.focus({preventScroll:true});
}
function planeCrash(){
  let p=Math.min(money,25);money-=p;
  airborne=false;planeAlt=0;planeAltTarget=0;planeV=0;aboardPlane=false;planeX=FR_AP_X;planeDir=1;
  px=planeX;py=PLANE_Y+48;angle=0;speed=0;
  chasing=false;packageStage=null;pkgStopT=0;spotT=0;spotCooldownT=6;borderChaseT=0;borderChaseCountry=-1;wantedCountries[2]=false;shots=[];enemyShots=[];playerHits=0;
  restoreAllForces();
  message('You ran out of runway over the ocean! −$'+p+' — TAKE OFF before the runway ends!');
  updateCountry();updateHUD();draw();
}
function toggleFly(){
  if(!aboardPlane){toggleVehicle();return;}
  if(airborne){
    if(!atAirport()){message('Line up with Belleville or Sydney runway, then press LAND.');return;}
    airborne=false;planeAltTarget=0;planeV*=.55;
    message('Landing at '+(atAirport()==='AU'?'Sydney Airport, Australia':'Belleville Airport, France')+'...');
  }else{
    airborne=true;planeAltTarget=90;
    message('Take off! W/S fly east/west, A/D change altitude. Press LAND at the far airport - do not run out of runway over the ocean!');
  }
  updateHUD();draw();
}
function toggleVehicle(){
  if(aboardPlane)togglePlane();
  else if(aboardTrain)toggleTrain();
  else if(atAirport()&&dist(px,py,planeX,PLANE_Y)<130)togglePlane();
  else toggleTrain();
}
function toggleTrain(){
  if(aboardTrain){
    let st=atStation();
    if(Math.abs(trainV)>8||!st){message('Stop at a station platform, then press T or TRAIN to get off.');return;}
    aboardTrain=false;keys.gas=keys.brake=false;$('gas').classList.remove('pressed');$('brake').classList.remove('pressed');
    px=trainX;py=TRAIN_Y+42;angle=0;speed=0;
    message(st==='FR'?'Welcome to France! Your car arrived with you.':'Back in Germany.');
    updateCountry();updateHUD();draw();canvas.focus({preventScroll:true});return;
  }
  let st=atStation();
  if(!st){message('Go to Rhein Bahnhof (Germany) - the train is at the other station.');return;}
  if(Math.abs(speed)>12){message('Stop the car before boarding the train.');return;}
  if(dist(px,py,trainX,TRAIN_Y)>110){message('Stop beside the train at the station, then press T or TRAIN to board.');return;}
  aboardTrain=true;trainV=0;keys.gas=keys.brake=keys.left=keys.right=false;
  px=trainX+trainDir*70;py=TRAIN_Y;angle=trainDir===1?0:Math.PI;
  message('Train boarded! W = throttle, S = brake. Stop at the other station, then press T to get off.');
  updateHUD();draw();canvas.focus({preventScroll:true});
}
const nearestRoad=(p,axis=1)=>{let i=clamp(Math.round((p-START)/SP),0,(axis===0?XCOUNT:COUNT)-1);if(axis===0&&isOceanCol(i))i=p<oceanStart+ (oceanEnd-oceanStart)/2?COUNT*4-1:COUNT*4+OCEAN_COLS;return i;};
function pickupSpot(){let l=named('Post Office',0);return {...l,y:l.y+195};}
function dropSpot(){let l=named('Post Office',3);return {...l,y:l.y+195};}
function packageTarget(){return chasing&&packageStage?(packageStage==='pickup'?pickupSpot():dropSpot()):null;}
function target(){if(active)return named(phase===0?active.from:active.to,active.country);return packageTarget();}
function route(){
let t=target();if(!t)return [];
let rx=road(nearestRoad(px,0)),ry=road(nearestRoad(py)),ty=road(t.r),pts=[[px,py]];
if(Math.abs(px-rx)<Math.abs(py-ry))pts.push([rx,py],[rx,ty],[t.x,ty]);
else{let tx=road(nearestRoad((px+t.x)/2,0));pts.push([px,ry],[tx,ry],[tx,ty],[t.x,ty]);}
pts.push([t.x,t.y]);return pts;
}
function gps(g,pts,colour,width){if(!pts.length)return;g.strokeStyle=colour;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();}
function minimap(){
const size=140,xx=VW-size-15,yy=15,left=countryStart(country),right=countryEnd(country),sc=size/(right-left);
rect(ctx,xx-4,yy-4,size+8,size+8,9,'#12202de8');ctx.save();ctx.beginPath();ctx.rect(xx,yy,size,size);ctx.clip();ctx.translate(xx,yy);ctx.scale(sc,size/WORLD_H);ctx.translate(-left,0);ctx.fillStyle='#7f9575';ctx.fillRect(left,0,right-left,WORLD_H);
for(let i=0;i<XCOUNT;i++){if(road(i)<left-80||road(i)>right+80)continue;ctx.fillStyle='#c9ced1';ctx.fillRect(road(i)-40,0,80,WORLD_H);}
for(let i=0;i<COUNT;i++){ctx.fillStyle='#c9ced1';ctx.fillRect(left,road(i)-40,right-left,80);}
for(let b of buildings){if(b.x<left||b.x>right)continue;ctx.fillStyle='#52626b';ctx.fillRect(b.x,b.y,b.w,b.h);}
let t=target();if(t){gps(ctx,route(),'#37d3ee',30);ctx.fillStyle='#f5c34c';ctx.beginPath();ctx.arc(t.x,t.y,40,0,Math.PI*2);ctx.fill();}
if(!hasAirGun){ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.arc(AIR_GUN_SPOT.x,AIR_GUN_SPOT.y,42,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=8;ctx.stroke();}
ctx.strokeStyle='#3a3f45';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(TRAIN_X1,TRAIN_Y);ctx.lineTo(TRAIN_X2,TRAIN_Y);ctx.stroke();
ctx.strokeStyle='#e8e2cc';ctx.lineWidth=2.5;ctx.setLineDash([10,8]);ctx.beginPath();ctx.moveTo(borders[2],0);ctx.lineTo(borders[2],TRAIN_Y-24);ctx.lineTo(borders[2],TRAIN_Y+24);ctx.lineTo(borders[2],WORLD_H);ctx.moveTo(oceanStart,0);ctx.lineTo(oceanStart,WORLD_H);ctx.moveTo(oceanEnd,0);ctx.lineTo(oceanEnd,WORLD_H);ctx.stroke();ctx.setLineDash([]);
ctx.fillStyle='#c0392b';ctx.fillRect(trainX-34,TRAIN_Y-13,68,26);ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeRect(trainX-34,TRAIN_Y-13,68,26);
ctx.strokeStyle='#3f4448';ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(PLANE_X1,PLANE_Y);ctx.lineTo(PLANE_X2,PLANE_Y);ctx.stroke();
ctx.fillStyle='#e9edf0';ctx.fillRect(planeX-52,PLANE_Y-9,104,18);ctx.strokeStyle='#274b66';ctx.lineWidth=4;ctx.strokeRect(planeX-52,PLANE_Y-9,104,18);
for(let p of police){ctx.fillStyle=p.military?'#ffc34b':'#ff424c';ctx.beginPath();ctx.arc(p.x,p.y,35,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.stroke();}
for(let p of aiPlanes){if(p.dead)continue;ctx.fillStyle='#ffe27a';ctx.beginPath();ctx.arc(p.x,p.y,52,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#12202d';ctx.lineWidth=10;ctx.stroke();}
ctx.save();ctx.translate(px,py);ctx.rotate(angle);poly(ctx,[[48,0],[-28,-28],[-15,0],[-28,28]],'#116bd0');ctx.restore();ctx.restore();
ctx.fillStyle='#f9fbff';ctx.font='bold 9px system-ui';ctx.textAlign='left';ctx.fillText('N',xx+5,yy+11);
// The route strip shows your progress through all five countries.
const sy=yy+size+9;rect(ctx,xx-4,sy,size+8,43,7,'#12202de8');
for(let i=0;i<5;i++){let id=[4,0,1,2,3][i],x=xx+i*size/5;flag(ctx,id,x+2,sy+7,21,13);ctx.fillStyle=country===id?'#9fe5ba':'#adbac8';ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillText(['LAR','CAN','DEU','FRA','AUS'][i],x+size/10,sy+34);}
ctx.fillStyle='#66dca5';ctx.fillRect(xx,sy+38,size,2);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(xx+clamp(px/WORLD_W,0,1)*size,sy+39,4,0,Math.PI*2);ctx.fill();
}
function policeBadge(g,p){
if(p.military)return;
const id=p.country??country,c=countries[id],text=c.police;
g.font='bold 10px system-ui';let w=g.measureText(text).width+31;
rect(g,p.x-w/2,p.y+24,w,17,4,'#152331e8');
flag(g,id,p.x-w/2+4,p.y+27,17,11);g.fillStyle='#fff';g.textAlign='left';g.fillText(text,p.x-w/2+25,p.y+36);
}
function draw(){
ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,VW,VH);ctx.globalAlpha=1;ctx.shadowBlur=0;
if(viewMode==='cockpit'&&cockpit){
const vehicles=traffic.map(t=>({...tpos(t),color:t.color,truck:t.truck}));
for(const p of police)vehicles.push({...p,color:'#e4e6e6',police:true,policeName:countries[p.country??country].police,stripe:countries[p.country??country].stripe});
for(const p of disabled)vehicles.push({...p,color:'#8c969b',police:true,dead:true});
if(!aboardTrain&&!aboardPlane)vehicles.push({x:trainX,y:TRAIN_Y,a:trainDir===1?0:Math.PI,train:true,country:countryAt(trainX)});
if(!aboardPlane)vehicles.push({x:planeX,y:PLANE_Y,a:planeDir===1?0:Math.PI,plane:true,country:countryAt(planeX)});
for(const p of aiPlanes)if(!p.dead)vehicles.push({x:p.x,y:p.y,a:p.dir===1?0:Math.PI,plane:true,country:p.country});
cockpit.render(ctx,{px,py,angle,speed:aboardPlane?planeV:aboardTrain?trainV:speed,clock,elapsed,paint:models[selected].color,maxSpeed:aboardPlane?520:aboardTrain?330:models[selected].max,left:keys.left,right:keys.right,vehicles,trainMode:aboardTrain&&!aboardPlane,planeMode:aboardPlane,planeDest:planeX<oceanEnd?'BELLEVILLE → SYDNEY':'SYDNEY → BELLEVILLE',planeAlt,airborne,trainDest:trainX<borders[2]?'RHEIN → BELLEVILLE':'BELLEVILLE → RHEIN',target:(aboardTrain||aboardPlane)?null:target(),packageSpot:(aboardTrain||aboardPlane)?null:packageTarget(),packageLabel:packageStage==='deliver'?'CHASE DROP OFF':'CHASE PICK UP',phase:active?phase:(packageStage==='deliver'?1:0),route:(aboardTrain||aboardPlane)?[]:route(),shots:[...shots,...airShots,...enemyShots.map(s=>({...s,enemy:true}))]},VW,VH);
drawViewHUD();return;
}
cx=clamp(px-VW/(2*ZOOM),0,WORLD_W-VW/ZOOM);cy=clamp(py-VH/(2*ZOOM),0,WORLD_H-VH/ZOOM);ctx.save();ctx.scale(ZOOM,ZOOM);ctx.translate(-cx,-cy);ctx.drawImage(map,cx*MAP_SCALE,cy*MAP_SCALE,(VW/ZOOM)*MAP_SCALE,(VH/ZOOM)*MAP_SCALE,cx,cy,VW/ZOOM,VH/ZOOM);
if(active){let t=target(),pts=route();gps(ctx,pts,'#163c6333',10);gps(ctx,pts,'#3bd3efb5',4);let rr=28+Math.sin(elapsed*3)*4;ctx.fillStyle='#f7cc5b35';ctx.beginPath();ctx.arc(t.x,t.y,rr,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0a4';ctx.lineWidth=3;ctx.stroke();let label=phase===0?'PICK UP':'DROP OFF';rect(ctx,t.x-37,t.y-49,74,22,5,'#192733');ctx.fillStyle='#ffdc79';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(label,t.x,t.y-34);}
if(packageTarget()){let t=packageTarget(),pts=route();gps(ctx,pts,'#63331633',10);gps(ctx,pts,'#f39b3bd5',4);let rr=28+Math.sin(elapsed*3)*4;ctx.fillStyle='#f7730bb8';ctx.beginPath();ctx.arc(t.x,t.y,rr,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffd9a4';ctx.lineWidth=3;ctx.stroke();let label=packageStage==='pickup'?'CHASE PICK UP':'CHASE DROP OFF';rect(ctx,t.x-52,t.y-49,104,22,5,'#332019');ctx.fillStyle='#ffb37a';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(label,t.x,t.y-34);}

for(let t of traffic){let p=tpos(t);if(p.x>cx-50&&p.x<cx+VW/ZOOM+50&&p.y>cy-50&&p.y<cy+VH/ZOOM+50)carDraw(ctx,p.x,p.y,p.a,t.color,t.truck);}
for(let p of disabled){ctx.globalAlpha=clamp(p.life,0,1);if(p.military)armorDraw(p,true);else carDraw(ctx,p.x,p.y,p.a,'#8c969b',false,false,false,true,true,p.country);}ctx.globalAlpha=1;
for(let p of police){if(p.military)armorDraw(p);else carDraw(ctx,p.x,p.y,p.a,'#e4e6e6',false,false,false,true,false,p.country);policeBadge(ctx,p);rect(ctx,p.x-12,p.y-27,24,4,1,'#253443');rect(ctx,p.x-12,p.y-27,24*p.hp/p.maxHp,4,1,p.military?'#f8c95e':'#ef7377');}
for(let s of shots){ctx.shadowBlur=7;ctx.shadowColor='#ffd173';line(ctx,s.x,s.y,s.x-s.vx*.014,s.y-s.vy*.014,'#ffdd8c',2);ctx.shadowBlur=0;}
for(let s of enemyShots){ctx.shadowBlur=9;ctx.shadowColor='#ff5155';ctx.fillStyle='#ff665b';ctx.beginPath();ctx.arc(s.x,s.y,4,0,Math.PI*2);ctx.fill();line(ctx,s.x,s.y,s.x-s.vx*.025,s.y-s.vy*.025,'#ffa38b',2);ctx.shadowBlur=0;}
for(let b of bombs){let k=Math.min(1,b.t/b.dur),x=b.sx+(b.tx-b.sx)*k,y=b.sy+(b.ty-b.sy)*k;ctx.strokeStyle='#ff5a4a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.tx,b.ty,10+16*k,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#20262b';ctx.beginPath();ctx.ellipse(x,y,5+k*4,8+k*5,k,0,Math.PI*2);ctx.fill();}
for(let p of aiPlanes)if(!p.dead)aiPlaneDraw(p);
for(let s of airShots){ctx.shadowBlur=7;ctx.shadowColor='#7fdcff';line(ctx,s.x,s.y,s.x-s.vx*.016,s.y-s.vy*.016,'#aeeaff',2.4);ctx.shadowBlur=0;}
if(!hasAirGun){let rr=30+Math.sin(elapsed*4)*5;ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.arc(AIR_GUN_SPOT.x,AIR_GUN_SPOT.y,rr,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();rect(ctx,AIR_GUN_SPOT.x-22,AIR_GUN_SPOT.y-14,44,28,5,'#7a4a21');rect(ctx,AIR_GUN_SPOT.x-3,AIR_GUN_SPOT.y-14,6,28,2,'#5d3817');rect(ctx,AIR_GUN_SPOT.x-22,AIR_GUN_SPOT.y-3,44,6,2,'#5d3817');rect(ctx,AIR_GUN_SPOT.x-34,AIR_GUN_SPOT.y-34,68,20,5,'#192733');ctx.fillStyle='#ffd9a4';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('AIR GUN',AIR_GUN_SPOT.x,AIR_GUN_SPOT.y-19);}
for(let a of particles){ctx.globalAlpha=clamp(a.life*3,0,1);ctx.fillStyle=a.color;ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
trainDraw();planeDraw();
if(!aboardTrain&&!aboardPlane&&(hitGrace<=0||Math.floor(elapsed*12)%2===0))carDraw(ctx,px,py,angle,models[selected].color,false,true,keys.brake||keys.stop);ctx.restore();
drawViewHUD();
}
function drawViewHUD(){
if(viewMode==='overhead'&&(clock<360||clock>1140)){ctx.fillStyle='#14234536';ctx.fillRect(0,0,VW,VH);}
if(flash>0){ctx.fillStyle='rgba(255,75,60,'+flash*.22+')';ctx.fillRect(0,0,VW,VH);}
minimap();
if(chasing){rect(ctx,15,15,276,47,6,'#512b35eb');ctx.fillStyle='#ffcebc';ctx.font='bold 12px system-ui';ctx.textAlign='left';ctx.fillText(spotT>0?'SPOTTED BY '+countries[country].police.toUpperCase()+'!':countries[country].police.toUpperCase()+' CHASE',25,32);ctx.fillStyle='#fff';ctx.font='11px system-ui';ctx.fillText(spotT>0?'Run! Chase starts in '+Math.ceil(spotT)+'s':police.length+' vehicles left · '+police.filter(p=>p.military).length+' tanks · cannot shoot',25,49);}
if(noticeT>0){ctx.font='bold 14px system-ui';let tw=ctx.measureText(notice).width,y=chasing?70:15;rect(ctx,15,y,tw+24,32,7,'#142331e8');ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(notice,27,y+21);}
welcome();
}
function district(){if(py>road(4))return 'South District';if(px<road(colOffset(country)+2))return 'Westside';if(px>road(colOffset(country)+4))return 'East End';if(py<road(2))return 'Northside';return 'Downtown';}
function updateCountry(){
const next=countryAt(px);if(next===country)return;
const wasChasing=chasing||spotT>0||borderChaseT>0,from=country,recognized=wantedCountries[next];
country=next;welcomeT=4.5;
// Previous country's pursuit stands down, but if it was on you, this country's
// police take over the chase after a 30-second breather (borderChaseT in update).
// If you are re-entering a country you fled from, its police recognize you at once.
chasing=false;spotT=0;shots=[];enemyShots=[];playerHits=0;
police=countryForces[country];
if(recognized&&(aboardTrain||aboardPlane)){borderChaseT=1;borderChaseCountry=next;}
else if(recognized){borderChaseT=0;borderChaseCountry=-1;}
else if(wasChasing){borderChaseT=30;borderChaseCountry=next;message('You escaped the '+countries[from].police+'! '+countries[next].police+' will be after you in 30 seconds — keep moving!');}
else{borderChaseT=0;borderChaseCountry=-1;}
renderJobs();updateCountryLabel();
$('live').textContent='Welcome to '+countries[country].name+'!';
if(recognized&&!aboardTrain&&!aboardPlane){spotCooldownT=0;startSpot(true);}
}
function updateCountryLabel(){
$('country').textContent=countries[country].name;flag($('countryflag').getContext('2d'),country,0,0,54,36);
}
function welcome(){
if(welcomeT<=0)return;
const x=VW/2-160,y=119;
ctx.save();ctx.globalAlpha=Math.min(1,welcomeT*1.7);
rect(ctx,x,y,320,85,13,'#10202dee');flag(ctx,country,x+16,y+19,65,43);
ctx.fillStyle='#fff';ctx.textAlign='left';ctx.font='800 23px system-ui';ctx.fillText('Welcome to '+countries[country].name,x+94,y+35,215);
ctx.font='13px system-ui';ctx.fillStyle='#b8e7c9';ctx.fillText(chasing?countries[country].police+' take over the chase':countries[country].city,x+94,y+57,215);
ctx.restore();
}
function updateHUD(){
$('money').textContent=money;$('speed').textContent=Math.round(Math.abs(speed)*.65);$('area').textContent=district();$('completed').textContent=completed;$('won').textContent=won;
let v=Math.floor(clock)%1440;$('time').textContent=String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
$('chasebar').classList.toggle('hidden',!chasing);$('cops').textContent=police.length;$('wave').textContent=countries[country].police.toUpperCase();$('chasedetail').textContent=spotT>0?'SPOTTED! Chase starts in '+Math.ceil(spotT)+'s':'20 police cars + 5 tanks stationed here · they cannot shoot';
if(active){let t=target(),d=Math.round(dist(px,py,t.x,t.y)*.7);$('objective').textContent=(phase===0?'Pick up at ':'Deliver to ')+t.name;$('detail').textContent=d<28?'Stop inside the yellow circle.':active.title+' · Follow the blue GPS route · '+d+' m away';$('reward').textContent='$'+active.pay;}
else{$('objective').textContent=aboardPlane?'On the plane':aboardTrain?'On the train':chasing&&packageStage?'Chase package':'Free drive in '+countries[country].name;
if(aboardPlane)$('detail').textContent=airborne?'Flying over the ocean · W/S east/west · A/D altitude · LAND (L) at the far airport runway':'On the runway · TAKE OFF (L) when ready · W/S taxi east/west';
else if(aboardTrain)$('detail').textContent='W throttle · S brake · Stop at '+(country>=2?'Rhein Bahnhof (DE)':'Gare Belleville (FR)')+' and press T to get off.';
else if(chasing&&packageStage){let t=packageTarget(),d=Math.round(dist(px,py,t.x,t.y)*.7);$('detail').textContent=packageStage==='pickup'?'CHASE: pick up the package at '+t.name+' in Canada · '+d+' m away':'CHASE: deliver the package to '+t.name+' in Australia · '+d+' m away · chase ends on drop-off · +$'+CHASE_REWARD;}
else if(borderChaseT>0)$('detail').textContent=countries[country].police+' are coming in '+Math.ceil(borderChaseT)+'s — use your 30 seconds of breathing room!';
else if(respawnTimers[country]>0)$('detail').textContent='Country clear! Next squad of 20 police cars + 5 tanks arrives in '+Math.ceil(respawnTimers[country])+'s';
else if(country===4)$('detail').textContent='Drive east to Canada · '+Math.max(0,Math.round((countryEnd(country)-px)*.7))+' m to border';
else if(country===0)$('detail').textContent='Drive east to Germany · '+Math.max(0,Math.round((countryEnd(country)-px)*.7))+' m to border';
else if(country===1)$('detail').textContent='Road to France is CLOSED - train only. Rhein Bahnhof is '+Math.round(dist(px,py,DE_STATION_X,TRAIN_Y)*.7)+' m away · '+Math.max(0,Math.round((countryEnd(country)-px)*.7))+' m to the fence';
else if(country===2)$('detail').textContent='Roads CLOSED: train to Germany, plane to Australia. Belleville Airport is '+Math.round(dist(px,py,FR_AP_X,PLANE_Y)*.7)+' m away · Gare Belleville (train) is '+Math.round(dist(px,py,FR_STATION_X,TRAIN_Y)*.7)+' m away';
else $('detail').textContent='Road to France is CLOSED - plane only. Sydney Airport is '+Math.round(dist(px,py,AU_AP_X,PLANE_Y)*.7)+' m away';
$('reward').textContent=chasing&&packageStage?'DELIVER TO END CHASE':'NO ACTIVE JOB';}
$('train').textContent=aboardPlane?'GET OFF PLANE (T)':aboardTrain?'GET OFF TRAIN (T)':(atAirport()&&dist(px,py,planeX,PLANE_Y)<130)?'PLANE (T)':'TRAIN (T)';
$('fly').textContent=aboardPlane?(airborne?'LAND (L)':'TAKE OFF (L)'):'FLY (L)';
}
function message(t){notice=t;noticeT=3;$('live').textContent=t;}
function renderJobs(){
$('jobs').innerHTML=jobs.map((j,i)=>'<button class="job" data-idx="'+i+'" '+(active?'disabled':'')+'><strong>'+j.title+'</strong><small>'+named(j.from,country).name+' to '+named(j.to,country).name+'</small><span class="pay">Earn $'+j.pay+'</span></button>').join('');
$('cancel').classList.toggle('hidden',!active);
$('jobs').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(active)return;active={...jobs[+b.dataset.idx],country};phase=0;stopTime=0;renderJobs();updateHUD();if(mode==='ready'||mode==='paused')start();message('Mission accepted: '+active.title);canvas.focus();});
}
$('cancel').onclick=()=>{active=null;phase=0;stopTime=0;renderJobs();updateHUD();message('Mission cancelled.');};
function carIcon(col){return '<svg viewBox="0 0 100 54" aria-hidden="true"><ellipse cx="50" cy="44" rx="43" ry="6" fill="#111b25"/><rect x="11" y="31" width="18" height="15" rx="5" fill="#101820"/><rect x="71" y="31" width="18" height="15" rx="5" fill="#101820"/><path d="M10 37L8 27L25 15L34 6H66L75 15L92 27L90 37Z" fill="'+col+'"/><path d="M34 10H66L75 21H25Z" fill="#17303e"/><path d="M12 29H88L85 39H15Z" fill="'+col+'"/><rect x="16" y="30" width="22" height="5" rx="2" fill="#f76454"/><rect x="62" y="30" width="22" height="5" rx="2" fill="#f76454"/><rect x="41" y="30" width="18" height="6" rx="1" fill="#cfd4cb"/></svg>';}
function garage(){
$('garage').innerHTML=models.map((m,i)=>'<button class="car '+(selected===i?'active':'')+'" data-idx="'+i+'">'+carIcon(m.color)+'<strong>'+m.name+'</strong><small>'+Math.round(m.max*.65)+' km/h'+(m.gun>1?' · '+m.gun+'× guns':'')+'</small><em>'+(selected===i?'SELECTED':owned[i]?'SELECT':'$'+m.price)+'</em></button>').join('');
$('garage').querySelectorAll('button').forEach(b=>b.onclick=()=>{let i=+b.dataset.idx;if(Math.abs(speed)>5){message('Stop the car before switching.');return;}if(!owned[i]){if(money<models[i].price){message('Earn $'+(models[i].price-money)+' more.');return;}money-=models[i].price;owned[i]=true;}selected=i;garage();updateHUD();draw();canvas.focus();});
}
function trafficUpdate(dt){
let positions=traffic.map(t=>({...t}));
for(let i=0;i<traffic.length;i++){
let t=traffic[i],desired=t.max,headway=Infinity;
for(let j=0;j<positions.length;j++){
if(i===j)continue;
let q=positions[j];
if(q.axis===t.axis&&q.idx===t.idx&&q.dir===t.dir){
let len=trafficLength(t.axis),gap=((q.pos-t.pos)*t.dir+len)%len;
headway=Math.min(headway,gap);
if(gap<TRAFFIC_GAP+120)desired=Math.min(desired,Math.max(0,q.v+(gap-TRAFFIC_GAP-70)*.55));
}
// Yield to crossing traffic only when needed, rather than stopping whole streets.
if(t.axis===1&&q.axis===0){
let crossY=road(q.idx)+q.dir*24, crossX=road(t.idx)-t.dir*24;
let ahead=(crossY-t.pos)*t.dir, crossing=(crossX-q.pos)*q.dir;
if(ahead>15&&ahead<105&&crossing>-35&&crossing<100){
let arrival=ahead/Math.max(t.v,22),other=crossing/Math.max(q.v,20);
if(Math.abs(arrival-other)<1.6||crossing<24)desired=Math.min(desired,Math.max(0,(ahead-34)*1.7));
}
}
}
t.v+=clamp(desired-t.v,-100*dt,32*dt);
let travel=Math.min(t.v*dt,Math.max(0,headway-TRAFFIC_GAP));
let before=t.pos;
t.pos=wrapTraffic(t.pos+travel*t.dir,t.axis);
if(t.axis===0)for(let bx of [borders[2],oceanStart,oceanEnd]){if((before<bx-30&&t.pos>=bx-30&&t.dir===1)||(before>bx+30&&t.pos<=bx+30&&t.dir===-1)){t.pos=t.dir===1?bx-30:bx+30;t.dir*=-1;t.v=Math.min(t.v,30);break;}}
}
}
function blocked(x,y,a){
if(x<20||y<20||x>WORLD_W-20||y>WORLD_H-20)return true;
let ca=Math.cos(a)*11,sa=Math.sin(a)*11;
for(let b of buildings){
if(x<b.x-24||x>b.x+b.w+24||y<b.y-24||y>b.y+b.h+24)continue;
if((x>b.x-6&&x<b.x+b.w+6&&y>b.y-6&&y<b.y+b.h+6)||(x+ca>b.x-6&&x+ca<b.x+b.w+6&&y+sa>b.y-6&&y+sa<b.y+b.h+6)||(x-ca>b.x-6&&x-ca<b.x+b.w+6&&y-sa>b.y-6&&y-sa<b.y+b.h+6))return true;
}
return false;
}
// Recover to the closest clear street without resetting the mission, cash or chase.
function recoverCar(){
let candidates=[];
for(let i=0;i<XCOUNT;i++)for(let offset of [0,48,-48,96,-96,144,-144]){
let r=road(i),x=clamp(px+offset,START,road(XCOUNT-1)),y=clamp(py+offset,START,road(COUNT-1));
for(let p of [...(i<COUNT?[[x,r,0],[x,r,Math.PI]]:[]),[r,y,Math.PI/2],[r,y,-Math.PI/2]]){
let [xx,yy,a]=p;
if(blocked(xx,yy,a)||blocked(xx+Math.cos(a)*32,yy+Math.sin(a)*32,a))continue;
let clear=traffic.every(t=>{let q=tpos(t);return dist(xx,yy,q.x,q.y)>48;})&&police.every(q=>dist(xx,yy,q.x,q.y)>55);
let heading=Math.abs(Math.atan2(Math.sin(a-angle),Math.cos(a-angle)));
candidates.push({x:xx,y:yy,a,score:dist(px,py,xx,yy)+heading*7+(clear?0:1500)});
}
}
candidates.sort((a,b)=>a.score-b.score);
candidates=candidates.filter(c=>countryAt(c.x)===country&&(c.x<oceanStart||c.x>oceanEnd));
let p=candidates[0];if(!p)return;
px=p.x;py=p.y;angle=p.a;speed=0;stuckT=0;collideT=1.2;
updateCountry();message('Back on the road!');
}
function directClear(x,y,tx,ty){let d=dist(x,y,tx,ty);if(d>420)return false;let a=Math.atan2(ty-y,tx-x),n=Math.ceil(d/16);for(let i=1;i<=n;i++){let r=i/n;if(blocked(x+(tx-x)*r,y+(ty-y)*r,a))return false;}return true;}
function snap(x,y){let rx=road(nearestRoad(x,0)),ry=road(nearestRoad(y));return Math.abs(x-rx)<Math.abs(y-ry)?{x:rx,y:clamp(y,START,road(COUNT-1)),v:true}:{x:clamp(x,START,road(XCOUNT-1)),y:ry,v:false};}
function copPath(p,tx,ty){
let a=snap(p.x,p.y),b=snap(tx,ty),path=[[a.x,a.y]];
if(a.v&&b.v){let r=road(nearestRoad(b.y));path.push([a.x,r],[b.x,r]);}
else if(!a.v&&!b.v){let r=road(nearestRoad(b.x,0));path.push([r,a.y],[r,b.y]);}
else if(a.v&&!b.v)path.push([a.x,b.y]);else path.push([b.x,a.y]);
path.push([b.x,b.y]);if(directClear(b.x,b.y,tx,ty))path.push([tx,ty]);return path;
}
function startSpot(fast=false){
  if(chasing||spotCooldownT>0||borderChaseT>0||!police.length)return;
  chasing=true;spotT=fast?.5:2;playerHits=0;volleyTimer=5;shots=[];enemyShots=[];wantedCountries[country]=true;
  if(!packageStage){packageStage='pickup';pkgStopT=0;}
  message(fast?countries[country].police+' recognized you! Run!':countries[country].police+' spotted you! You have 2 seconds to run!');
  updateHUD();
}
function patrolStep(p,dt){
  p.timer-=dt;
  if(p.path&&p.path.length&&dist(p.x,p.y,p.path[0][0],p.path[0][1])<10)p.path.shift();
  if((!p.path||!p.path.length)&&p.timer<=0){
    let ci=clamp(Math.round((p.x-START)/SP),colOffset(p.country),colOffset(p.country)+COUNT-1),ri=clamp(Math.round((p.y-START)/SP),0,COUNT-1);
    let dirs=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>ci+d[0]>=colOffset(p.country)&&ci+d[0]<colOffset(p.country)+COUNT&&ri+d[1]>=0&&ri+d[1]<COUNT);
    let d=dirs[Math.floor(hash(p.x+p.y+elapsed*3)*dirs.length)];
    p.path=[[road(ci+d[0]),road(ri+d[1])]];p.timer=2.5;
  }
  if(p.path&&p.path.length){
    let [wx,wy]=p.path[0],dx=wx-p.x,dy=wy-p.y,l=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);
    let turn=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a));p.a+=clamp(turn,-dt*4,dt*4);
    p.v+=(32-p.v)*Math.min(1,dt*2);
    let nx=p.x+dx/l*Math.min(l,p.v*dt),ny=p.y+dy/l*Math.min(l,p.v*dt);
    if(!blocked(nx,ny,a)){p.x=nx;p.y=ny;}else{p.timer=0;p.v=0;p.path=[];}
  }
}
function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x:x+rand(-5,5),y:y+rand(-5,5),vx:rand(-32,32),vy:rand(-32,32),life:rand(.2,.7),r:rand(1,3),color});}
function freshForce(id){
  let arr=[];
  for(let i=0;i<25;i++){
    let placed=null;
    for(let att=0;att<49&&!placed;att++){let idx=(i*11+3+att*13)%49,x=road(colOffset(id)+Math.floor(idx/COUNT)),y=road(idx%COUNT);if(dist(x,y,px,py)>170)placed={x,y};}
    if(!placed)placed={x:road(colOffset(id)),y:road(0)};
    let tank=i>=20;
    arr.push({x:placed.x,y:placed.y,a:hash(id*50+i+elapsed)*6.28,hp:tank?3:2,maxHp:tank?3:2,path:[],timer:hash(i*7+id)*2,v:0,military:tank,country:id});
  }
  return arr;
}
function respawnDefeated(silent=false){
  let n=0;
  for(let id=0;id<countries.length;id++){if(countryForces[id].length===0){countryForces[id]=freshForce(id);respawnTimers[id]=-1;n++;}}
  if(n){police=countryForces[country];if(!silent)message('Fresh police force deployed! 20 police cars + 5 tanks are back.');}
  return n;
}
function restoreAllForces(){
  for(let id=0;id<countries.length;id++){countryForces[id]=freshForce(id);respawnTimers[id]=-1;}
  police=countryForces[country];
}
function endChase(win,delivered=false){
if(!chasing)return;
let result;
if(delivered){money+=CHASE_REWARD;wantedCountries[country]=false;result='Package delivered in Australia! +$'+CHASE_REWARD+' - the chase is over!';}
else if(win){money+=ELIMINATION_REWARD;won++;wantedCountries[country]=false;respawnTimers[country]=120;result='Entire country force defeated! +$'+ELIMINATION_REWARD+' — 2 minutes of peace.';}
else{let p=Math.min(money,25);money-=p;wantedCountries[country]=false;restoreAllForces();result='CAUGHT! −$'+p+'. All police forces restored to 20 cars + 5 tanks per country.';}
packageStage=null;pkgStopT=0;spotT=0;spotCooldownT=6;borderChaseT=0;borderChaseCountry=-1;
shots=[];enemyShots=[];chasing=false;wave=0;chaseCooldown=4;fireCooldown=0;frontCooldown=0;keys.fire=false;keys.front=false;$('fire').classList.remove('pressed');$('front').classList.remove('pressed');collideT=1.2;playerHits=0;hitGrace=0;message(result);garage();updateHUD();
}
function segmentHit(x,y,ox,oy,sx,sy,r){let dx=sx-ox,dy=sy-oy,den=dx*dx+dy*dy,u=den?clamp(((x-ox)*dx+(y-oy)*dy)/den,0,1):0;return dist(x,y,ox+u*dx,oy+u*dy)<r;}
function shotBlocked(s){return buildings.some(b=>s.x>b.x&&s.x<b.x+b.w&&s.y>b.y&&s.y<b.y+b.h);}
function fireBlaster(a){
let m=models[selected],ox=px+Math.cos(a)*21,oy=py+Math.sin(a)*21;
let candidate=police.filter(p=>{let dx=p.x-ox,dy=p.y-oy,dd=Math.hypot(dx,dy);return dd<(m.range||350)&&dd>0&&(dx*Math.cos(a)+dy*Math.sin(a))/dd>.48;}).sort((a,b)=>dist(ox,oy,a.x,a.y)-dist(ox,oy,b.x,b.y))[0];
if(candidate)a=Math.atan2(candidate.y-oy,candidate.x-ox);
shots.push({x:ox,y:oy,vx:Math.cos(a)*(m.shotSpeed||510),vy:Math.sin(a)*(m.shotSpeed||510),life:m.shotLife||.85,dmg:m.gun||1});burst(ox,oy,'#ffe3a0',3);
}
function polishDisabled(dt){for(let p of disabled)p.life-=dt;disabled=disabled.filter(p=>p.life>0);}
function policeUpdate(dt){
hitGrace=Math.max(0,hitGrace-dt);
if(!chasing){for(let p of police)patrolStep(p,dt);polishDisabled(dt);return;}
if(spotT>0){
  spotT-=dt;for(let p of police)p.v=0;polishDisabled(dt);
  if(spotT<=0){playerHits=0;volleyTimer=5;message(countries[country].police+' are chasing you! 20 police cars + 5 tanks!');updateHUD();}
  updateHUD();return;
}
for(let p of police){
let tx=px,ty=py,dd=dist(p.x,p.y,tx,ty);p.timer-=dt;
if(p.military&&dd<105&&directClear(p.x,p.y,tx,ty)){p.v=0;p.a=Math.atan2(py-p.y,px-p.x);}
else{
if(dd<220&&directClear(p.x,p.y,tx,ty)){p.path=[[tx,ty]];p.timer=.12;}
else if(p.timer<=0||!p.path.length){p.path=copPath(p,tx,ty);p.timer=.9+hash(p.x*.37+p.y*.91)*.6;}
while(p.path.length&&dist(p.x,p.y,...p.path[0])<9)p.path.shift();
if(p.path.length){let [wx,wy]=p.path[0],dx=wx-p.x,dy=wy-p.y,l=Math.hypot(dx,dy),a=Math.atan2(dy,dx);let turn=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a));p.a+=clamp(turn,-dt*5,dt*5);let desired=clamp(dd*2,18,p.military?104:124);p.v+=clamp(desired-p.v,-150*dt,105*dt);let step=Math.min(l,p.v*dt),nx=p.x+dx/l*step,ny=p.y+dy/l*step;if(nx>oceanStart&&nx<oceanEnd){p.timer=0;p.v=0;}else if(!blocked(nx,ny,a)){p.x=nx;p.y=ny;}else{p.timer=0;p.v=0;}}
else p.v=0;
}
if(!p.military&&dist(px,py,p.x,p.y)<26){endChase(false);return;}
if(p.military&&dist(px,py,p.x,p.y)<28&&collideT<=0){speed*=-.25;collideT=1;}
}
fireCooldown=Math.max(0,fireCooldown-dt);
frontCooldown=Math.max(0,frontCooldown-dt);
if(keys.fire&&fireCooldown<=0){fireCooldown=models[selected].rate||.22;fireBlaster(angle+Math.PI);}
if(keys.front&&frontCooldown<=0){frontCooldown=models[selected].rate||.22;fireBlaster(angle);}
for(let s of shots){let ox=s.x,oy=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(shotBlocked(s)){s.life=0;continue;}
let hit=police.find(p=>segmentHit(p.x,p.y,ox,oy,s.x,s.y,p.military?18:13));
if(hit&&s.life>0){s.life=0;hit.hp-=s.dmg||1;burst(hit.x,hit.y,'#ffd083',9);if(hit.hp<=0){disabled.push({...hit,life:5});police.splice(police.indexOf(hit),1);burst(hit.x,hit.y,'#adb7bc',16);message(hit.military?'Tank disabled!':'Police car disabled!');}}
}
shots=shots.filter(s=>s.life>0);
for(let s of enemyShots){
let ox=s.x,oy=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
if(shotBlocked(s)){s.life=0;continue;}
if(s.life>0&&segmentHit(px,py,ox,oy,s.x,s.y,12)){s.life=0;if(hitGrace<=0){playerHits++;hitGrace=.85;flash=1;burst(px,py,'#ff8b7a',15);if(playerHits>=2){endChase(false);return;}message('HIT! One more hit ends the chase.');}}
}
enemyShots=enemyShots.filter(s=>s.life>0);
for(let p of disabled)p.life-=dt;disabled=disabled.filter(p=>p.life>0);
if(chasing&&spotT<=0&&!police.length)endChase(true);
}
function update(dt){
welcomeT=Math.max(0,welcomeT-dt);elapsed+=dt;clock=(clock+dt*.45)%1440;noticeT=Math.max(0,noticeT-dt);collideT=Math.max(0,collideT-dt);chaseCooldown=Math.max(0,chaseCooldown-dt);flash=Math.max(0,flash-dt*2);let model=models[selected];
barrierMsgT=Math.max(0,barrierMsgT-dt);spotCooldownT=Math.max(0,spotCooldownT-dt);
for(let id=0;id<countries.length;id++){
  if(respawnTimers[id]>0){respawnTimers[id]-=dt;if(respawnTimers[id]<=0){respawnTimers[id]=-1;countryForces[id]=freshForce(id);if(id===country)police=countryForces[id];message('A new squad of 20 police cars + 5 tanks has arrived in '+countries[id].name+'!');}}
}
if(borderChaseT>0){borderChaseT-=dt;if(borderChaseT<=0){if(borderChaseCountry===country&&!chasing&&!aboardTrain&&!aboardPlane){borderChaseT=0;spotCooldownT=0;startSpot();}else if(borderChaseCountry!==country){borderChaseT=0;}else borderChaseT=1;}}
aiPlaneUpdate(dt);updateAirGun(dt);
if(aboardTrain){
  if(keys.gas)trainV=Math.min(255,trainV+150*dt);
  else if(keys.brake)trainV=trainV>2?Math.max(0,trainV-170*dt):Math.max(-255,trainV-150*dt);
  else trainV+=clamp(-trainV,-26*dt,26*dt);
  trainX=clamp(trainX+trainV*dt,DE_STATION_X-30,FR_STATION_X+30);
  if(trainX<=DE_STATION_X-30||trainX>=FR_STATION_X+30)trainV=0;
  if(trainV>3)trainDir=1;else if(trainV<-3)trainDir=-1;
  angle=trainDir===1?0:Math.PI;px=trainX+trainDir*70;py=TRAIN_Y;speed=trainV;
  trafficUpdate(dt);updateCountry();updateHUD();return;
}
if(aboardPlane){
  if(airborne){if(keys.right)planeAltTarget=Math.min(120,planeAltTarget+90*dt);if(keys.left)planeAltTarget=Math.max(25,planeAltTarget-90*dt);}
  planeAlt+=clamp(planeAltTarget-planeAlt,-80*dt,55*dt);
  if(keys.gas)planeV=Math.min(340,planeV+190*dt);
  else if(keys.brake)planeV=planeV>2?Math.max(0,planeV-220*dt):Math.max(-340,planeV-190*dt);
  else planeV+=clamp(-planeV,-30*dt,30*dt);
  planeX=clamp(planeX+planeV*dt,FR_AP_X-30,AU_AP_X+30);
  if(planeX<=FR_AP_X-30||planeX>=AU_AP_X+30)planeV=0;
  if(planeV>3)planeDir=1;else if(planeV<-3)planeDir=-1;
  angle=planeDir===1?0:Math.PI;px=planeX+planeDir*85;py=PLANE_Y;speed=planeV;
  if(!airborne&&planeX>oceanStart-60&&planeX<oceanEnd+60)planeCrash();
  trafficUpdate(dt);updateCountry();updateHUD();return;
}
if(keys.stop)speed+=clamp(-speed,-230*dt,230*dt);else if(keys.gas)speed=Math.min(model.max,speed+model.accel*dt);else if(keys.brake)speed=Math.max(-model.max*.36,speed-(speed>0?180:55)*dt);else speed+=clamp(-speed,-35*dt,35*dt);
let steer=(keys.left?-1:0)+(keys.right?1:0);
let reverse=speed<-.1||(Math.abs(speed)<=.1&&keys.brake&&!keys.gas);
let nextAngle=angle+steer*Math.max(.55,Math.min(Math.abs(speed)/28,1))*(reverse?-1:1)*2.05*dt;
// Steering still works when stopped. Never rotate the body into a building.
if(!blocked(px,py,nextAngle))angle=nextAngle;
let beforeX=px,beforeY=py,dx=Math.cos(angle)*speed*dt,dy=Math.sin(angle)*speed*dt;
let nx=px+dx,ny=py+dy;
// Fences/coasts: cars cannot cross into France (train) or over the ocean (plane).
for(let [bx,msg] of [[borders[2],'Road closed! France is reachable only by train from Rhein Bahnhof.'],[oceanStart,'Ocean ahead! Australia is reachable only by plane from Belleville Airport.'],[oceanEnd,'Ocean ahead! France is reachable only by plane from Sydney Airport.']]){
  if((beforeX<bx&&nx>=bx)||(beforeX>=bx&&nx<bx)){
    nx=beforeX<bx?bx-16:bx+16;speed*=.2;
    if(barrierMsgT<=0){barrierMsgT=3;message(msg);}
  }
}
if(blocked(nx,ny,angle)){
if(Math.abs(speed)>20&&collideT<=0){message('Careful! Watch the buildings.');collideT=1.1;respawnDefeated();}
// Slide alongside a wall if there is space, otherwise stop instead of bouncing.
let slideX=!blocked(nx,py,angle)&&Math.abs(dx)>.001,slideY=!blocked(px,ny,angle)&&Math.abs(dy)>.001;
if(slideX&&(!slideY||Math.abs(dx)>=Math.abs(dy))){px=nx;speed*=.65;}
else if(slideY){py=ny;speed*=.65;}
else speed=0;
}else{px=nx;py=ny;}
// Cars can never be on the water, whatever the route.
if(px>oceanStart&&px<oceanEnd){px=beforeX<=oceanStart?oceanStart-16:oceanEnd+16;speed*=.2;if(barrierMsgT<=0){barrierMsgT=3;message('Ocean! Cars cannot go on the water - fly from Belleville Airport.');}}
let trying=(keys.gas||keys.brake)&&!keys.stop;
if(trying&&dist(beforeX,beforeY,px,py)<5*dt)stuckT+=dt;else stuckT=0;
if(blocked(px,py,angle)||stuckT>1.05)recoverCar();
updateCountry();trafficUpdate(dt);
for(let t of traffic){let p=tpos(t),dd=dist(px,py,p.x,p.y),contact=t.truck?26:21;if(dd<contact&&collideT<=0){
speed=0;collideT=1.2;
let a=dd>.001?Math.atan2(py-p.y,px-p.x):angle+Math.PI,space=contact-dd+6,xx=px+Math.cos(a)*space,yy=py+Math.sin(a)*space;
if(!blocked(xx,yy,angle)){px=xx;py=yy;}
message('You hit a car!');startSpot();
}}
if(!chasing&&Math.abs(speed)>15)for(let p of police){if(dist(px,py,p.x,p.y)<32){startSpot();break;}}
updateCountry();policeUpdate(dt);
if(keys.stop&&Math.abs(speed)>18&&Math.random()<.45)particles.push({x:px-Math.cos(angle)*10,y:py-Math.sin(angle)*10,vx:0,vy:0,life:.5,r:2.5,color:'#687277'});
for(let p of particles){p.life-=dt;p.r+=dt*3;p.x+=p.vx*dt;p.y+=p.vy*dt;}particles=particles.filter(p=>p.life>0);
if(active){let t=target(),near=dist(px,py,t.x,t.y)<36&&Math.abs(speed)<12;stopTime=near?stopTime+dt:0;if(stopTime>.65){stopTime=0;if(phase===0){phase=1;message(active.type==='passenger'?'Passenger picked up!':'Items loaded. Deliver them now!');}else{money+=active.pay;completed++;message('Mission complete! +$'+active.pay);active=null;phase=0;renderJobs();garage();}}}
if(chasing&&packageStage&&!active){let t=packageTarget(),near=t&&dist(px,py,t.x,t.y)<36&&Math.abs(speed)<12;pkgStopT=near?pkgStopT+dt:0;
  if(pkgStopT>.65){pkgStopT=0;
    if(packageStage==='pickup'){packageStage='deliver';message('Package picked up! Deliver it to Australia (Post Office) - the chase ends on drop-off!');}
    else{packageStage=null;endChase(true,true);}
  }}
updateHUD();
}
function toggleView(){
viewMode=viewMode==='cockpit'?'overhead':'cockpit';
const button=$('view');button.textContent=viewMode==='cockpit'?'OVERHEAD':'COCKPIT';button.setAttribute('aria-label','Switch to '+(viewMode==='cockpit'?'overhead':'cockpit')+' view');
draw();if(mode==='running')canvas.focus({preventScroll:true});
}
function clear(){Object.keys(keys).forEach(k=>{keys[k]=false;$(k).classList.remove('pressed');});}
function start(){if(mode==='ready')welcomeT=4;mode='running';$('overlay').classList.add('hidden');$('pause').textContent='PAUSE';lastTime=performance.now();canvas.focus({preventScroll:true});}
function pause(){if(mode==='running'){mode='paused';clear();$('title').textContent='CITY PAUSED';$('description').textContent='Your car and mission will be here when you return.';$('start').textContent='CONTINUE DRIVING';$('overlay').classList.remove('hidden');$('pause').textContent='RESUME';}else if(mode==='paused')start();}
function loop(ts){let dt=clamp((ts-lastTime)/1000,0,.045);lastTime=ts;try{if(mode==='running')update(dt);draw();}catch(err){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.shadowBlur=0;console.error(err);}requestAnimationFrame(loop);}
const mapping={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'gas',w:'gas',arrowdown:'brake',s:'brake',' ':'stop',f:'fire',g:'front'};
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(k==='v'&&!e.repeat){e.preventDefault();toggleView();return;}if(k==='t'&&!e.repeat&&mode==='running'){e.preventDefault();if(aboardPlane&&airborne)toggleFly();else toggleVehicle();return;}if(k==='l'&&!e.repeat&&mode==='running'){e.preventDefault();toggleFly();return;}if(k==='r'&&!e.repeat&&mode==='running'){e.preventDefault();recoverCar();return;}if(k==='p'&&!e.repeat){if(mode==='running'||mode==='paused'){e.preventDefault();pause();}return;}if(mapping[k]&&mode==='running'){e.preventDefault();keys[mapping[k]]=true;$(mapping[k]).classList.add('pressed');}});
window.addEventListener('keyup',e=>{let k=mapping[e.key.toLowerCase()];if(k){keys[k]=false;$(k).classList.remove('pressed');}});window.addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')pause();});
for(let id of ['left','right','gas','brake','stop','fire','front']){
let btn=$(id);
btn.addEventListener('pointerdown',e=>{if(mode==='running'){e.preventDefault();keys[id]=true;btn.classList.add('pressed');try{btn.setPointerCapture(e.pointerId);}catch(_){}}});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(ev,()=>{keys[id]=false;btn.classList.remove('pressed');});
}
$('start').onclick=start;$('pause').onclick=pause;$('view').onclick=toggleView;$('train').onclick=()=>{if(mode==='running')toggleVehicle();};$('fly').onclick=()=>{if(mode==='running')toggleFly();};$('restart').onclick=()=>location.reload();
$('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);$('share').textContent='Link copied!';setTimeout(()=>$('share').textContent='Copy game link',2000);}catch(_){window.prompt('Copy this game link:',location.origin+location.pathname);}};
buildCity();initAiPlanes();cockpit=window.CityCockpit.createRenderer({world:WORLD,worldWidth:WORLD_W,worldHeight:WORLD_H,xCount:XCOUNT,spacing:SP,start:START,count:COUNT,roadWidth:RW,buildings,trees,borderSigns,countries,flag,trainTrack:{y:TRAIN_Y,x1:TRAIN_X1,x2:TRAIN_X2},trainBorderX:borders[2],flightTrack:{y:PLANE_Y,x1:PLANE_X1,x2:oceanStart},flightTrack2:{y:PLANE_Y,x1:oceanEnd,x2:PLANE_X2},ocean:{x1:oceanStart,x2:oceanEnd}});updateCountryLabel();renderJobs();garage();updateHUD();draw();lastTime=performance.now();requestAnimationFrame(loop);
})();
