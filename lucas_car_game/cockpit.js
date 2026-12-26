/* Perspective renderer for the existing city. It reads game state and never
   changes the driving, collision, mission or chase simulation. */
(function(){
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const TAU=Math.PI*2, NEAR=3.5, FAR=1350;
const rgbCache=new Map();
function colorMix(hex,scale=1,fog=0,night=false){
  let rgb=rgbCache.get(hex);
  if(!rgb){let h=hex.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');rgb=[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];rgbCache.set(hex,rgb);}
  const haze=night?[56,70,91]:[179,197,201], light=night?.58:1;
  return 'rgb('+rgb.map((v,i)=>Math.round(clamp(v*scale*light*(1-fog)+haze[i]*fog,0,255))).join(',')+')';
}
function shape(g,points,color){
  if(points.length<3)return false;
  g.beginPath();g.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);
  g.closePath();g.fillStyle=color;g.fill();return true;
}
function round(g,x,y,w,h,r,color){
  if(!(w>0&&h>0))return;
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();
}
function camPoint(cam,p){
  const dx=p[0]-cam.x,dy=p[1]-cam.y;
  return [dx*cam.rx+dy*cam.ry,dx*cam.fx+dy*cam.fy,p[2]||0];
}
function clipPlane(pts,bound,near){
  let out=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],insideA=near?a[1]>=bound:a[1]<=bound,insideB=near?b[1]>=bound:b[1]<=bound;
    if(insideA)out.push(a);
    if(insideA!==insideB){const t=(bound-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,bound,a[2]+(b[2]-a[2])*t]);}
  }
  return out;
}
function projected(cam,p){return [cam.w/2+p[0]*cam.f/p[1],cam.horizon+(cam.eye-p[2])*cam.f/p[1]];}
function polygon3(g,cam,points,color){
  let v=points.map(p=>camPoint(cam,p));v=clipPlane(v,NEAR,true);if(v.length<3)return false;
  v=clipPlane(v,FAR,false);if(v.length<3)return false;
  const pts=v.map(p=>projected(cam,p));
  if(pts.every(p=>p[0]<-2)||pts.every(p=>p[0]>cam.w+2)||pts.every(p=>p[1]<-2)||pts.every(p=>p[1]>cam.h+2))return false;
  return shape(g,pts,color);
}
function groundQuad(g,cam,x,y,w,h,color,z=0){
  return polygon3(g,cam,[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color);
}
function worldPoint(cam,x,y,z=0){
  const p=camPoint(cam,[x,y,z]);if(p[1]<NEAR||p[1]>FAR)return null;
  const [sx,sy]=projected(cam,p);return {x:sx,y:sy,d:p[1],s:cam.f/p[1]};
}
function depth(cam,x,y){return (x-cam.x)*cam.fx+(y-cam.y)*cam.fy;}
function visible(cam,x,y,r){
  const dx=x-cam.x,dy=y-cam.y,d=dx*cam.fx+dy*cam.fy,l=dx*cam.rx+dy*cam.ry;
  return d+r>=NEAR&&d-r<FAR&&Math.abs(l)<Math.max(0,d)*1.22+r*1.6;
}
function makeCamera(s,yaw,w,h,mirror=false){
  const fx=Math.cos(yaw),fy=Math.sin(yaw);
  return {x:s.px,y:s.py,fx,fy,rx:-fy,ry:fx,eye:15.5+(s.planeMode?(s.planeAlt||0)*1.1:0),w,h,horizon:h*(mirror?.47:.39),f:w*.57,night:s.clock<360||s.clock>1140,mirror};
}
function drawSky(g,c){
  const grad=g.createLinearGradient(0,0,0,c.horizon+30);
  grad.addColorStop(0,c.night?'#122139':'#628fb5');grad.addColorStop(1,c.night?'#53657e':'#cbdbe3');
  g.fillStyle=grad;g.fillRect(0,0,c.w,c.h);
  if(!c.mirror){
    g.globalAlpha=c.night?.15:.25;g.fillStyle='#f5f8f8';
    for(let i=0;i<6;i++){const xx=(i*187+110)%c.w,yy=28+(i*23)%72;g.beginPath();g.ellipse(xx,yy,48+(i%3)*24,9+(i%2)*6,0,0,TAU);g.fill();}g.globalAlpha=1;
    const haze=g.createLinearGradient(0,c.horizon-26,0,c.horizon+12);haze.addColorStop(0,'#cbdbe300');haze.addColorStop(1,c.night?'#77899b':'#b7c9ce');g.fillStyle=haze;g.fillRect(0,c.horizon-26,c.w,38);
  }
  const ground=g.createLinearGradient(0,c.horizon,0,c.h);
  ground.addColorStop(0,c.night?'#586977':'#a7b3a2');ground.addColorStop(.15,c.night?'#34423e':'#80956c');ground.addColorStop(1,c.night?'#324239':'#889d70');
  g.fillStyle=ground;g.fillRect(0,c.horizon,c.w,c.h-c.horizon);
}
function createRenderer(config){
  const {world,worldWidth=world,worldHeight=world,spacing,start,count,xCount=count,roadWidth,buildings,trees,borderSigns=[],countries,flag,trainTrack=null,trainBorderX=null,flightTrack=null,flightTrack2=null,flightBorderX=null,ocean=null}=config,SP=spacing,START=start,RW=roadWidth;
  const xRoads=Array.from({length:xCount},(_,i)=>START+i*SP),yRoads=Array.from({length:count},(_,i)=>START+i*SP);
  const sidewalks=[],asphalt=[],markings=[];
  const land=(x,y,w,h,color)=>({x,y,w,h,color});
  for(const r of xRoads){
    sidewalks.push(land(r-RW/2-8,0,RW+16,worldHeight,'#bfc4b8'));
    asphalt.push(land(r-RW/2,0,RW,worldHeight,'#535b5f'));
  }
  for(const r of yRoads){
    sidewalks.push(land(0,r-RW/2-8,worldWidth,RW+16,'#bfc4b8'));
    asphalt.push(land(0,r-RW/2,worldWidth,RW,'#535b5f'));
  }
  function laneMarks(r,roads,vertical){
    for(let j=0;j<roads.length-1;j++){
      const a=roads[j]+RW/2+6,b=roads[j+1]-RW/2-6;
      for(let t=a;t<b;t+=25){const len=Math.min(13,b-t);markings.push(vertical?land(r-.8,t,1.6,len,'#dccb87'):land(t,r-.8,len,1.6,'#dccb87'));}
      for(let edge of [-RW/2+3,RW/2-3])markings.push(vertical?land(r+edge-.6,a,1.2,b-a,'#e2e3da'):land(a,r+edge-.6,b-a,1.2,'#e2e3da'));
    }
  }
  for(const r of xRoads)laneMarks(r,yRoads,true);
  for(const r of yRoads)laneMarks(r,xRoads,false);
  for(const x of xRoads)for(const y of yRoads)for(let k=0;k<9;k++){
    const o=-40+k*10;
    markings.push(land(x+o,y-45,5,9,'#dce2dc'),land(x+o,y+36,5,9,'#dce2dc'),land(x-45,y+o,9,5,'#dce2dc'),land(x+36,y+o,9,5,'#dce2dc'));
  }
  const mirror=document.createElement('canvas');mirror.width=246;mirror.height=91;const mg=mirror.getContext('2d');
  let frame=0;
  function ground(g,c,s){
    for(const q of sidewalks)groundQuad(g,c,q.x,q.y,q.w,q.h,c.night?'#747f82':q.color);
    for(const q of asphalt)groundQuad(g,c,q.x,q.y,q.w,q.h,c.night?'#353d48':q.color,.015);
    for(const q of markings){
      const r=Math.hypot(q.w,q.h)/2;
      if(!visible(c,q.x+q.w/2,q.y+q.h/2,r))continue;
      if(c.mirror&&depth(c,q.x+q.w/2,q.y+q.h/2)>430)continue;
      groundQuad(g,c,q.x,q.y,q.w,q.h,c.night?'#979b99':q.color,.04);
    }
    if(trainTrack){
      const {y:ty,x1,x2}=trainTrack;
      groundQuad(g,c,x1,ty-15,x2-x1,30,c.night?'#4c4a44':'#776e60',.03);
      groundQuad(g,c,x1,ty-7,x2-x1,2.2,'#aeb6ba',.09);
      groundQuad(g,c,x1,ty+5,x2-x1,2.2,'#aeb6ba',.09);
      for(let x=x1;x<x2;x+=22){
        if(!visible(c,x,ty,30))continue;
        groundQuad(g,c,x,ty-11,10,22,c.night?'#3a2e22':'#54402c',.06);
      }
    }
    if(trainBorderX!==null&&trainTrack){
      const bx=trainBorderX,ty=trainTrack.y;
      // Fence along the whole DE-FR border, with a gap only where the railway crosses.
      for(let y=0;y<worldHeight;y+=190){
        if(y<ty+30&&y+190>ty-30)continue;
        groundQuad(g,c,bx-1.4,y,2.8,190,c.night?'#8b9296':'#d9d5c4',.05);
      }
      // Red/white road barriers across every road at the border.
      for(const ry of yRoads){
        if(Math.abs(ry-ty)<60)continue;
        for(let k=0;k<7;k++)groundQuad(g,c,bx-RW/2+k*(RW/7),ry-RW/2+2,RW/7,RW-4,k%2?'#f2f2ee':'#d83a34',.08);
      }
    }
    if(ocean){
      groundQuad(g,c,ocean.x1,0,ocean.x2-ocean.x1,worldHeight,c.night?'#14344d':'#1e6cb4',.055);
      groundQuad(g,c,ocean.x1-7,0,7,worldHeight,c.night?'#9db3a8':'#e8d9ae',.06);
      groundQuad(g,c,ocean.x2,0,7,worldHeight,c.night?'#9db3a8':'#e8d9ae',.06);
    }
    for(let ft of [flightTrack,flightTrack2]){
      if(!ft)continue;
      const {y:fy,x1:fx1,x2:fx2}=ft;
      groundQuad(g,c,fx1,fy-24,fx2-fx1,48,c.night?'#2c3136':'#3f4448',.03);
      groundQuad(g,c,fx1,fy-24,fx2-fx1,2,'#e8c33c',.09);
      groundQuad(g,c,fx1,fy+22,fx2-fx1,2,'#e8c33c',.09);
      for(let x=fx1+18;x<fx2-20;x+=44){
        if(!visible(c,x,fy,30))continue;
        groundQuad(g,c,x,fy-2,24,4,'#f2f2ee',.09);
      }
    }
    if(flightBorderX!==null&&flightTrack){
      const bx=flightBorderX;
      // FR-AU fence: no gap at ground level - only the plane crosses (over it).
      for(let y=0;y<worldHeight;y+=190)groundQuad(g,c,bx-1.4,y,2.8,190,c.night?'#8b9296':'#d9d5c4',.05);
      for(const ry of yRoads)for(let k=0;k<7;k++)groundQuad(g,c,bx-RW/2+k*(RW/7),ry-RW/2+2,RW/7,RW-4,k%2?'#f2f2ee':'#d83a34',.08);
    }
    if(s.route&&s.route.length>1){
      for(let i=1;i<s.route.length;i++){
        const a=s.route[i-1],b=s.route[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
        if(l<1)continue;const nx=-dy/l*2.3,ny=dx/l*2.3;
        polygon3(g,c,[[a[0]+nx,a[1]+ny,.12],[a[0]-nx,a[1]-ny,.12],[b[0]-nx,b[1]-ny,.12],[b[0]+nx,b[1]+ny,.12]],'#36d1efb5');
      }
    }
    if(s.target){
      const t=s.target,p=[];
      for(let j=0;j<32;j++){let a=j/32*TAU;p.push([t.x+Math.cos(a)*28,t.y+Math.sin(a)*28,.15]);}
      polygon3(g,c,p,'#f6d26466');
    }
    if(s.packageSpot&&(!s.target||Math.abs(s.packageSpot.x-s.target.x)>2||Math.abs(s.packageSpot.y-s.target.y)>2)){
      const t=s.packageSpot,p=[];
      for(let j=0;j<32;j++){let a=j/32*TAU;p.push([t.x+Math.cos(a)*30,t.y+Math.sin(a)*30,.16]);}
      polygon3(g,c,p,'#f7730b80');
      const q=[];
      for(let j=0;j<32;j++){let a=j/32*TAU;q.push([t.x+Math.cos(a)*17,t.y+Math.sin(a)*17,.18]);}
      polygon3(g,c,q,'#f7730b66');
    }
  }
  const fog=(d,c)=>clamp((d-160)/1400,0,c.night?.5:.68);
  function facade(g,c,o){
    const {a,b,building:B,d,shade}=o,H=B.height3d,night=c.night;
    const wallColor=colorMix(B.roof,shade,fog(d,c),night);
    if(!polygon3(g,c,[[a[0],a[1],0],[b[0],b[1],0],[b[0],b[1],H],[a[0],a[1],H]],wallColor))return;
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len;
    const point=(u,z)=>[a[0]+dx*u,a[1]+dy*u,z];
    const quad=(u1,u2,z1,z2,col)=>polygon3(g,c,[point(u1,z1),point(u2,z1),point(u2,z2),point(u1,z2)],col);
    quad(0,len,Math.max(0,H-2.2),H,colorMix(B.roof,1.15,fog(d,c),night));
    if(d>650||c.mirror&&d>280)return;
    const cols=Math.max(2,Math.floor((len-9)/15)),step=(len-8)/cols,rows=Math.max(1,Math.floor((H-5)/13));
    const windowColor=colorMix('#456474',.95,fog(d,c),night),windowLight=colorMix('#8cabb8',.8,fog(d,c),night);
    const sill=colorMix(B.roof,.78,fog(d,c),night);
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const u=4+col*step+step*.2,ww=step*.65,z=6+row*12.5,top=Math.min(H-3,z+6.5);if(top-z<2)continue;
      const lit=night&&(col+row*3+Math.round(B.x+B.y))%5===0;
      quad(u,u+ww,z,top,lit?'#dfcd85':windowColor);
      if(!c.mirror&&d<340){quad(u,u+ww,top-.7,top,lit?'#f4e0a5':windowLight);quad(u-1,u+ww+1,z-.7,z,sill);}
    }
    if(d<430&&H>24){
      const u=len*.45,w=Math.min(11,len*.2);quad(u,u+w,0,12,colorMix('#354b55',1,fog(d,c),night));
      if(B.label&&!c.mirror&&B.label.length<21){
        const p=worldPoint(c,a[0]+dx*len/2,a[1]+dy*len/2,Math.min(H-5,18));
        if(p&&p.s>.7&&p.x>8&&p.x<c.w-8&&p.y>8&&p.y<c.h-8){
          const fs=clamp(p.s*2.6,8,15);g.font='bold '+fs+'px system-ui';g.textAlign='center';g.fillStyle='#eef2ed';g.fillText(B.label,p.x,p.y,Math.min(180,step*cols*p.s*.87));
        }
      }
    }
  }
  function tree3(g,c,t){
    const foot=worldPoint(c,t.x,t.y,0),r=t.r||9,H=19+r*.9,top=worldPoint(c,t.x,t.y,H);
    if(!foot||!top||foot.x<-r*foot.s*2||foot.x>c.w+r*foot.s*2)return;
    const s=foot.s,rr=r*s;
    if(rr<1)return;
    g.fillStyle=c.night?'#2c392e':'#655d49';g.fillRect(foot.x-Math.max(1,s*1.3),foot.y-H*s*.63,Math.max(2,s*2.6),H*s*.63);
    const colors=c.night?['#263f37','#345145','#426353']:['#365a3f','#517747','#72945b'];
    for(let i=0;i<3;i++){g.fillStyle=colors[i];g.beginPath();let cx=foot.x+(i-1)*rr*.28,cy=top.y+rr*.32+i*rr*.08;g.ellipse(cx,cy,rr*(.72-i*.08),rr*(.9-i*.08),0,0,TAU);g.fill();}
  }
  function vehicle3(g,c,o){
    const p=o.obj,d=o.d,a=p.a||0,fx=Math.cos(a),fy=Math.sin(a),rx=-fy,ry=fx;
    if(p.train){trainBoxes(g,c,p,d);return;}
    if(p.plane){planeBoxes(g,c,p,d);return;}
    const armored=!!p.military,truck=!!p.truck,L=armored?40:truck?46:32,W=armored?23:truck?20:15;
    const bodyH=armored?14:truck?17:7.8,base='#'+(p.color||p.paint||'#e2e4e5').replace('#','');
    const fogAmount=fog(d,c),night=c.night,paint=p.dead?'#777d7c':armored?'#6d8054':base;
    const loc=(u,v,z)=>[p.x+fx*u+rx*v,p.y+fy*u+ry*v,z];
    const face=(ps,col)=>({p:ps.map(a=>loc(...a)),col});
    const faces=[];
    const add=(ps,col)=>faces.push(face(ps,col));
    function box(l,w,z0,z1,color,u0=0){
      const l1=u0-l/2,l2=u0+l/2,v1=-w/2,v2=w/2;
      add([[l1,v1,z0],[l2,v1,z0],[l2,v1,z1],[l1,v1,z1]],colorMix(color,.76,fogAmount,night));
      add([[l1,v2,z0],[l1,v2,z1],[l2,v2,z1],[l2,v2,z0]],colorMix(color,.91,fogAmount,night));
      add([[l2,v1,z0],[l2,v2,z0],[l2,v2,z1],[l2,v1,z1]],colorMix(color,.86,fogAmount,night));
      add([[l1,v1,z0],[l1,v1,z1],[l1,v2,z1],[l1,v2,z0]],colorMix(color,.79,fogAmount,night));
      add([[l1,v1,z1],[l2,v1,z1],[l2,v2,z1],[l1,v2,z1]],colorMix(color,1.14,fogAmount,night));
    }
    // Wheels and shaded metal body.
    const side=(c.x-p.x)*rx+(c.y-p.y)*ry>0?1:-1;
    for(const u of [-L*.31,L*.31]){
      const v=W/2*side+.07;
      add([[u-3.5,v,.2],[u+3.5,v,.2],[u+3.5,v,5.2],[u-3.5,v,5.2]],'#171e24');
    }
    box(L,W,2,bodyH,paint);
    if(!armored&&!truck){
      const a0=-L*.31,a1=L*.31,b0=-L*.20,b1=L*.12,w0=W*.44,w1=W*.34,z0=bodyH,z1=14;
      const glass=colorMix('#344f60',1.05,fogAmount,night);
      add([[a0,-w0,z0],[a1,-w0,z0],[b1,-w1,z1],[b0,-w1,z1]],glass);
      add([[a0,w0,z0],[b0,w1,z1],[b1,w1,z1],[a1,w0,z0]],glass);
      add([[a1,-w0,z0],[a1,w0,z0],[b1,w1,z1],[b1,-w1,z1]],colorMix('#648a9d',1,fogAmount,night));
      add([[a0,-w0,z0],[b0,-w1,z1],[b0,w1,z1],[a0,w0,z0]],glass);
      add([[b0,-w1,z1],[b1,-w1,z1],[b1,w1,z1],[b0,w1,z1]],colorMix(paint,1.18,fogAmount,night));
    }else if(armored){box(14,W*.67,bodyH,bodyH+4,'#455b42');}
    else{box(L*.30,W*.91,bodyH,bodyH+5,'#566a76',L*.28);}
    faces.sort((a,b)=>avgDepth(c,b.p)-avgDepth(c,a.p));
    for(const f of faces)polygon3(g,c,f.p,f.col);
    const front=((c.x-p.x)*fx+(c.y-p.y)*fy)>0,ul=front?L/2+.08:-L/2-.08;
    for(let s of [-1,1]){
      const v=s*W*.31;
      polygon3(g,c,[loc(ul,v-2.3,4.1),loc(ul,v+2.3,4.1),loc(ul,v+2.3,6.5),loc(ul,v-2.3,6.5)],front?'#fff3cf':'#ea5550');
    }
    if(p.police&&!armored&&p.stripe){
      // Country-colored trim on the side and end of the vehicle.
      const v=W/2*side+.10;
      polygon3(g,c,[loc(-L*.46,v,4.5),loc(L*.46,v,4.5),loc(L*.46,v,6.8),loc(-L*.46,v,6.8)],p.stripe);
      polygon3(g,c,[loc(ul,-W*.44,3),loc(ul,W*.44,3),loc(ul,W*.44,4.3),loc(ul,-W*.44,4.3)],p.stripe);
    }
    if(armored&&!p.dead){
      // Small flag on the tank's side, same modest style as the original police-car flags.
      const fp=worldPoint(c,...loc(0,side*(W/2+.15),9));
      if(fp&&fp.s>0.25){
        const fw=clamp(fp.s*8,7,c.mirror?12:16),fh=fw*.64;
        flag(g,p.country??0,fp.x-fw/2,fp.y-fh/2,fw,fh);
      }
    }
    if(p.police&&!armored&&!p.dead){
      const blink=Math.floor(o.time*8)%2===0;
      for(let side of [-1,1]){
        const pt=loc(-1,side*W*.23,16),v=worldPoint(c,...pt);
        if(v){g.fillStyle=side<0?(blink?'#ff535b':'#9b3c47'):(blink?'#487cd2':'#58b8ff');g.shadowBlur=c.mirror?2:9;g.shadowColor=g.fillStyle;g.fillRect(v.x-2*v.s,v.y-1.3*v.s,4*v.s,2.3*v.s);g.shadowBlur=0;}
      }
      if(p.policeName&&d<370){
        const q=worldPoint(c,p.x,p.y,18.5);
        if(q&&q.x>8&&q.x<c.w-8&&q.y>8&&q.y<c.h-8){
          const fs=clamp(q.s*2.1,c.mirror?6:9,c.mirror?9:13),fw=fs*1.6;
          g.font='bold '+fs+'px system-ui';const width=g.measureText(p.policeName).width+fw+12;
          round(g,q.x-width/2,q.y-fs-5,width,fs+10,4,'#142331ed');
          flag(g,p.country??0,q.x-width/2+4,q.y-fs-1,fw,fs);
          g.textAlign='left';g.fillStyle='#fff';g.fillText(p.policeName,q.x-width/2+fw+8,q.y+1);
        }
      }
    }
  }
  function trainBoxes(g,c,p,d){
    const a=p.a||0,fx=Math.cos(a),fy=Math.sin(a),rx=-fy,ry=fx,fogAmount=fog(d,c),night=c.night;
    const loc=(u,v,z)=>[p.x+fx*u+rx*v,p.y+fy*u+ry*v,z];
    const faces=[],add=(ps,col)=>faces.push({p:ps.map(q=>loc(...q)),col});
    function box(l,w,z0,z1,color,u0=0){
      const l1=u0-l/2,l2=u0+l/2,v1=-w/2,v2=w/2;
      add([[l1,v1,z0],[l2,v1,z0],[l2,v1,z1],[l1,v1,z1]],colorMix(color,.76,fogAmount,night));
      add([[l1,v2,z0],[l1,v2,z1],[l2,v2,z1],[l2,v2,z0]],colorMix(color,.91,fogAmount,night));
      add([[l2,v1,z0],[l2,v2,z0],[l2,v2,z1],[l2,v1,z1]],colorMix(color,.86,fogAmount,night));
      add([[l1,v1,z1],[l2,v1,z1],[l2,v2,z1],[l1,v2,z1]],colorMix(color,1.12,fogAmount,night));
    }
    const W=21;
    // Locomotive at the front, then three carriages trailing behind.
    box(52,W,2.5,15,'#9c2f36',62);
    box(20,W*.78,15,21,'#7e242c',78);
    box(14,W*.9,15,17.5,'#2b3c4c',52);
    for(let i=0;i<3;i++){
      const u=8-i*56;
      box(48,W,2.5,14,i%2?'#31506e':'#274b66',u);
      box(48,W*.82,14,16.5,'#d8dde0',u);
      box(40,W*.6,16.5,18,'#22384c',u);
    }
    faces.sort((x,y)=>avgDepth(c,y.p)-avgDepth(c,x.p));
    for(const f of faces)polygon3(g,c,f.p,f.col);
    const front=((c.x-p.x)*fx+(c.y-p.y)*fy)>0,ul=front?88.2:-69.2;
    for(let s of [-1,1])polygon3(g,c,[loc(ul,s*W*.31-2.3,7),loc(ul,s*W*.31+2.3,7),loc(ul,s*W*.31+2.3,9.6),loc(ul,s*W*.31-2.3,9.6)],front?'#fff3cf':'#ea5550');
    if(front){
      const hp=worldPoint(c,...loc(88.4,0,12));
      if(hp){g.fillStyle='#ffe9a8';g.shadowBlur=10;g.shadowColor='#ffdf8a';g.beginPath();g.arc(hp.x,hp.y,clamp(hp.s*1.6,1.5,6),0,TAU);g.fill();g.shadowBlur=0;}
    }
  }
  function planeBoxes(g,c,p,d){
    const a=p.a||0,fx=Math.cos(a),fy=Math.sin(a),rx=-fy,ry=fx,fogAmount=fog(d,c),night=c.night;
    const loc=(u,v,z)=>[p.x+fx*u+rx*v,p.y+fy*u+ry*v,z];
    const faces=[],add=(ps,col)=>faces.push({p:ps.map(q=>loc(...q)),col});
    function box(l,w,z0,z1,color,u0=0){
      const l1=u0-l/2,l2=u0+l/2,v1=-w/2,v2=w/2;
      add([[l1,v1,z0],[l2,v1,z0],[l2,v1,z1],[l1,v1,z1]],colorMix(color,.76,fogAmount,night));
      add([[l1,v2,z0],[l1,v2,z1],[l2,v2,z1],[l2,v2,z0]],colorMix(color,.91,fogAmount,night));
      add([[l2,v1,z0],[l2,v2,z0],[l2,v2,z1],[l2,v1,z1]],colorMix(color,.86,fogAmount,night));
      add([[l1,v1,z1],[l2,v1,z1],[l2,v2,z1],[l1,v2,z1]],colorMix(color,1.12,fogAmount,night));
    }
    box(128,19,3,13,'#e9edf0',0);                 // fuselage
    box(128,19.6,7.5,9.8,'#7fa8c9',0);             // cheatline stripe
    box(42,17,13,15.5,'#22384c',38);               // cockpit glazing band
    box(20,66,8,10.5,'#cfd8de',-8);                // main wing
    box(14,30,9,11,'#cfd8de',-56);                 // tailplane
    box(16,4,13,24,'#274b66',-58);                 // vertical tail fin
    faces.sort((x,y)=>avgDepth(c,y.p)-avgDepth(c,x.p));
    for(const f of faces)polygon3(g,c,f.p,f.col);
    const front=((c.x-p.x)*fx+(c.y-p.y)*fy)>0;
    if(front){
      const hp=worldPoint(c,...loc(65,0,9));
      if(hp){g.fillStyle='#ffe9a8';g.shadowBlur=10;g.shadowColor='#ffdf8a';g.beginPath();g.arc(hp.x,hp.y,clamp(hp.s*1.6,1.5,6),0,TAU);g.fill();g.shadowBlur=0;}
    }
  }
  function countrySign(g,c,sign){
    const p=worldPoint(c,sign.x,sign.y,24),foot=worldPoint(c,sign.x,sign.y,0);
    if(!p||!foot||p.x<-80||p.x>c.w+80)return;
    const w=clamp(p.s*46,32,c.mirror?75:180),h=w*.50;
    if(w<40&&c.mirror)return;
    g.strokeStyle='#62706b';g.lineWidth=Math.max(1,p.s*1.25);g.beginPath();g.moveTo(p.x-w*.25,p.y+h*.25);g.lineTo(foot.x-w*.25,foot.y);g.moveTo(p.x+w*.25,p.y+h*.25);g.lineTo(foot.x+w*.25,foot.y);g.stroke();
    round(g,p.x-w/2,p.y-h/2,w,h,4,'#173d35');g.strokeStyle='#e4ebda';g.lineWidth=Math.max(1,w*.014);g.strokeRect(p.x-w/2+2,p.y-h/2+2,w-4,h-4);
    flag(g,sign.country,p.x-w*.41,p.y-h*.27,w*.32,h*.54);
    g.textAlign='left';g.fillStyle='#e8f1e7';g.font='bold '+Math.max(5,w*.075)+'px system-ui';g.fillText('WELCOME',p.x-w*.045,p.y-h*.08,w*.49);
    g.font='800 '+Math.max(7,w*.105)+'px system-ui';g.fillText(countries[sign.country].name.toUpperCase(),p.x-w*.045,p.y+h*.21,w*.49);
  }
  function avgDepth(c,p){return p.reduce((sum,q)=>sum+depth(c,q[0],q[1]),0)/p.length;}
  function billboard(g,c,s){
    const t=s.target||s.packageSpot;if(!t||c.mirror)return;
    const p=worldPoint(c,t.x,t.y,26);if(!p||p.x<0||p.x>c.w||p.y<0||p.y>c.h)return;
    const isSpot=!s.target;
    const text=isSpot?(s.packageLabel||'CHASE PICKUP'):(s.phase===0?'PICK UP':'DROP OFF');
    const col=isSpot?'#ffb37a':'#ffe18a';
    const fs=clamp(p.s*3.3,11,18);g.font='bold '+fs+'px system-ui';g.textAlign='center';
    const width=g.measureText(text).width+19;round(g,p.x-width/2,p.y-20,width,25,5,isSpot?'#332019f0':'#152331e8');
    g.fillStyle=col;g.fillText(text,p.x,p.y-3);
    shape(g,[[p.x-6,p.y+5],[p.x+6,p.y+5],[p.x,p.y+14]],col);
  }
  function scene(g,c,s){
    drawSky(g,c);ground(g,c,s);
    const objects=[];
    for(const b of buildings){
      const midX=b.x+b.w/2,midY=b.y+b.h/2,r=Math.hypot(b.w,b.h)/2;
      if(!visible(c,midX,midY,r))continue;
      const H=13+(b.height||10)*2.25,B={...b,height3d:H};
      const sides=[
        {a:[b.x,b.y],b:[b.x+b.w,b.y],show:c.y<=b.y,shade:.98},
        {a:[b.x+b.w,b.y],b:[b.x+b.w,b.y+b.h],show:c.x>=b.x+b.w,shade:.77},
        {a:[b.x+b.w,b.y+b.h],b:[b.x,b.y+b.h],show:c.y>=b.y+b.h,shade:.88},
        {a:[b.x,b.y+b.h],b:[b.x,b.y],show:c.x<=b.x,shade:.84}
      ];
      for(const f of sides)if(f.show){
        const d=depth(c,(f.a[0]+f.b[0])/2,(f.a[1]+f.b[1])/2);objects.push({...f,kind:'wall',d,building:B});
      }
    }
    for(const t of trees)if(visible(c,t.x,t.y,t.r+10))objects.push({kind:'tree',d:depth(c,t.x,t.y),obj:t});
    for(const car of s.vehicles)if(visible(c,car.x,car.y,car.plane?75:car.train?95:26))objects.push({kind:'car',d:depth(c,car.x,car.y),obj:car,time:s.elapsed});
    for(const sign of borderSigns)if((sign.x-c.x)*sign.dir>0&&visible(c,sign.x,sign.y,28))objects.push({kind:'sign',d:depth(c,sign.x,sign.y),obj:sign});
    objects.sort((a,b)=>b.d-a.d);
    for(const o of objects){
      if(o.kind==='wall')facade(g,c,o);
      else if(o.kind==='tree')tree3(g,c,o.obj);
      else if(o.kind==='sign')countrySign(g,c,o.obj);
      else if(o.d>NEAR)vehicle3(g,c,o);
    }
    for(const shot of s.shots){
      const p=worldPoint(c,shot.x,shot.y,8);if(!p||p.x<-10||p.x>c.w+10||p.y<-10||p.y>c.h+10)continue;
      g.fillStyle=shot.enemy?'#ff6c61':'#ffdd8c';g.shadowBlur=6;g.shadowColor=g.fillStyle;g.beginPath();g.arc(p.x,p.y,clamp(p.s*1.7,1.5,6),0,TAU);g.fill();g.shadowBlur=0;
    }
    billboard(g,c,s);
  }
  function interior(g,s,w,h){
    if(s.planeMode){ // Aircraft cockpit: yoke, flight instruments, throttle quadrant.
      const dashboardY=h*.78;
      const grad=g.createLinearGradient(0,dashboardY-6,0,h);
      grad.addColorStop(0,'#39434e');grad.addColorStop(.3,'#232b34');grad.addColorStop(1,'#0d1218');
      shape(g,[[0,dashboardY-12],[w*.16,dashboardY-2],[w*.84,dashboardY-2],[w,dashboardY-18],[w,h],[0,h]],grad);
      shape(g,[[0,0],[w*.045,0],[w*.065,h*.13],[w*.12,dashboardY+6],[0,dashboardY+4]],'#2b333c');
      shape(g,[[w,0],[w*.955,0],[w*.935,h*.13],[w*.88,dashboardY+6],[w,dashboardY+4]],'#2b333c');
      shape(g,[[0,0],[w,0],[w,h*.028],[w*.72,h*.016],[w*.28,h*.016],[0,h*.028]],'#232a32');
      // Nose cone visible beyond the windshield.
      shape(g,[[w*.36,h*.74],[w*.64,h*.74],[w*.58,h*.695],[w*.42,h*.695]],'#d7dde2');
      const pspeed=Math.round(Math.abs(s.speed)*.65);
      round(g,w*.265,dashboardY-14,w*.47,72,12,'#0a0e13');
      round(g,w*.28,dashboardY-6,w*.44,56,9,'#10161d');
      g.textAlign='center';g.fillStyle='#7fd4ff';g.font='800 16px system-ui';
      g.fillText(s.planeDest||'BELLEVILLE → SYDNEY',w*.5,dashboardY+12);
      g.font='700 24px system-ui';g.fillStyle='#dff2ff';g.fillText(String(pspeed)+' km/h',w*.5,dashboardY+36);
      g.font='bold 12px system-ui';g.fillStyle='#8fd0ff';g.fillText('ALT '+Math.round((s.planeAlt||0)*10)+' m · '+(s.airborne?(s.planeAlt>2?'AIRBORNE':'TAKING OFF'):'ON GROUND'),w*.5,dashboardY+52);
      // Artificial horizon.
      const hx=w*.20,hy=dashboardY+28,hr=23;
      g.save();g.beginPath();g.arc(hx,hy,hr,0,TAU);g.clip();
      g.fillStyle='#3d6f9e';g.fillRect(hx-hr,hy-hr,hr*2,hr);g.fillStyle='#7a5c38';g.fillRect(hx-hr,hy,hr*2,hr);
      g.strokeStyle='#ffe9a8';g.lineWidth=2;g.beginPath();g.moveTo(hx-11,hy);g.lineTo(hx-4,hy);g.moveTo(hx+4,hy);g.lineTo(hx+11,hy);g.stroke();
      g.beginPath();g.arc(hx,hy,3,0,TAU);g.fillStyle='#ffe9a8';g.fill();g.restore();
      g.strokeStyle='#8fa0ae';g.lineWidth=2;g.beginPath();g.arc(hx,hy,hr,0,TAU);g.stroke();
      // Yoke.
      const yx=w*.5,yy=h*.97;
      g.strokeStyle='#12181f';g.lineWidth=13;g.beginPath();g.arc(yx,yy,w*.062,Math.PI*1.08,Math.PI*1.92);g.stroke();
      g.strokeStyle='#4b5966';g.lineWidth=7;g.beginPath();g.arc(yx,yy,w*.062,Math.PI*1.08,Math.PI*1.92);g.stroke();
      // Throttle quadrant, right side.
      const tx=w*.82,ty=dashboardY+16,lean=clamp((s.speed||0)/340,-1,1);
      round(g,tx-16,ty,w*.075,64,8,'#141a20');
      g.strokeStyle='#0c1015';g.lineWidth=9;g.beginPath();g.moveTo(tx+2,ty+52);g.lineTo(tx+2+lean*8,ty+8);g.stroke();
      g.fillStyle='#d8402e';g.beginPath();g.arc(tx+2+lean*8,ty+8,9,0,TAU);g.fill();
      g.fillStyle='#cfe0ee';g.font='bold 10px system-ui';g.fillText('THRUST',tx+4,ty+78);
      round(g,w*.06,dashboardY+16,w*.20,46,8,'#11171e');
      g.fillStyle='#ffd9a0';g.font='bold 11px system-ui';g.fillText('W/S = EAST/WEST',w*.16,dashboardY+33);g.fillText('A/D = ALTITUDE',w*.16,dashboardY+49);g.fillText(s.airborne?'L = LAND':'L = TAKE OFF',w*.16,dashboardY+65);
      return;
    }
    if(s.trainMode){ // Locomotive cab: long hood, throttle lever, destination board.
      const dashboardY=h*.80;
      shape(g,[[w*.30,dashboardY+8],[w*.38,h*.72],[w*.62,h*.72],[w*.70,dashboardY+8]],'#8f2b33');
      shape(g,[[w*.38,h*.72],[w*.62,h*.72],[w*.66,h*.755],[w*.34,h*.755]],'#b03a42');
      const grad=g.createLinearGradient(0,dashboardY-6,0,h);
      grad.addColorStop(0,'#3b2f2c');grad.addColorStop(.3,'#241d1a');grad.addColorStop(1,'#0d0b0a');
      shape(g,[[0,dashboardY-14],[w*.16,dashboardY-3],[w*.84,dashboardY-3],[w,dashboardY-20],[w,h],[0,h]],grad);
      shape(g,[[0,0],[w*.05,0],[w*.07,h*.14],[w*.13,dashboardY+8],[0,dashboardY+6]],'#2b201c');
      shape(g,[[w,0],[w*.95,0],[w*.93,h*.14],[w*.87,dashboardY+8],[w,dashboardY+6]],'#2b201c');
      shape(g,[[0,0],[w,0],[w,h*.03],[w*.72,h*.018],[w*.28,h*.018],[0,h*.03]],'#241a16');
      const tspeed=Math.round(Math.abs(s.speed)*.65);
      round(g,w*.30,dashboardY-16,w*.40,74,12,'#0c0a09');
      round(g,w*.315,dashboardY-8,w*.37,58,9,'#3a1414');
      g.textAlign='center';g.fillStyle='#ffce54';g.font='800 17px system-ui';
      g.fillText(s.trainDest||'RHEIN → BELLEVILLE',w*.5,dashboardY+13);
      g.font='700 26px system-ui';g.fillStyle='#ffe9b0';g.fillText(String(tspeed)+' km/h',w*.5,dashboardY+40);
      // Throttle lever on the right of the cab.
      const tx=w*.80,ty=dashboardY+52,lean=clamp((s.speed||0)/260,-1,1);
      g.strokeStyle='#0c0a09';g.lineWidth=13;g.beginPath();g.moveTo(tx,ty+44);g.lineTo(tx+lean*36,ty);g.stroke();
      g.fillStyle='#d8402e';g.beginPath();g.arc(tx+lean*36,ty,11,0,TAU);g.fill();
      g.fillStyle='#e8ddd2';g.font='bold 11px system-ui';g.fillText('THROTTLE',tx,ty+66);
      round(g,w*.08,dashboardY+18,w*.20,46,8,'#14100e');
      g.fillStyle='#ffd9a0';g.font='bold 11px system-ui';g.fillText('W = GO',w*.18,dashboardY+37);g.fillText('S = BRAKE',w*.18,dashboardY+53);
      return;
    }
    const dashboardY=h*.785,hood=s.paint||'#416c99';
    // A little painted hood is visible beyond the windshield.
    shape(g,[[w*.18,dashboardY+18],[w*.27,h*.735],[w*.73,h*.735],[w*.82,dashboardY+18]],colorMix(hood,.86,0,false));
    shape(g,[[w*.28,h*.735],[w*.72,h*.735],[w*.77,h*.764],[w*.23,h*.764]],colorMix(hood,1.2,0,false));
    const grad=g.createLinearGradient(0,dashboardY-6,0,h);
    grad.addColorStop(0,'#34404a');grad.addColorStop(.22,'#202832');grad.addColorStop(1,'#0d131a');
    shape(g,[[0,dashboardY-14],[w*.16,dashboardY-3],[w*.34,dashboardY+1],[w*.55,dashboardY-2],[w*.78,dashboardY-7],[w,dashboardY-20],[w,h],[0,h]],grad);
    g.strokeStyle='#73808b45';g.lineWidth=3;g.beginPath();g.moveTo(0,dashboardY-14);g.lineTo(w*.25,dashboardY);g.lineTo(w*.75,dashboardY-7);g.lineTo(w,dashboardY-20);g.stroke();
    // The windshield frame, pillars and roof lining frame the driving view.
    shape(g,[[0,0],[w*.038,0],[w*.045,h*.12],[w*.12,dashboardY+7],[0,dashboardY+6]],'#242c34');
    shape(g,[[w,0],[w*.962,0],[w*.955,h*.12],[w*.88,dashboardY+7],[w,dashboardY+6]],'#202831');
    shape(g,[[0,0],[w,0],[w,h*.028],[w*.74,h*.018],[w*.26,h*.018],[0,h*.028]],'#1b222a');
    shape(g,[[0,h*.05],[w*.012,h*.09],[w*.084,dashboardY],[w*.055,dashboardY]],'#52606a66');
    shape(g,[[w,h*.05],[w*.988,h*.09],[w*.916,dashboardY],[w*.945,dashboardY]],'#52606a66');
    const speed=Math.round(Math.abs(s.speed)*.65),gear=s.speed<-.5?'R':speed<1?'P':'D';
    // Instrument binnacle behind the steering wheel.
    round(g,w*.254,dashboardY-13,w*.37,87,15,'#080f17');
    round(g,w*.268,dashboardY-5,w*.342,70,10,'#17222c');
    g.textAlign='center';g.fillStyle='#8fa7b9';g.font='bold 12px system-ui';g.fillText('GEAR',w*.306,dashboardY+13);
    g.font='bold 25px system-ui';g.fillStyle='#dae7f2';g.fillText(gear,w*.306,dashboardY+39);
    g.font='700 36px system-ui';g.fillStyle='#e6f3fa';g.fillText(String(speed),w*.447,dashboardY+32);
    g.font='12px system-ui';g.fillStyle='#9eb7ca';g.fillText('km/h',w*.447,dashboardY+49);
    const pct=clamp(speed/(s.maxSpeed*.65),0,1);
    round(g,w*.345,dashboardY+55,w*.208,4,2,'#304351');
    if(pct>0)round(g,w*.345,dashboardY+55,w*.208*pct,4,2,'#70e1b3');
    // Vents and trim.
    const vent=(x,y,ww)=>{round(g,x,y,ww,21,6,'#121b24');for(let i=0;i<4;i++){g.fillStyle='#52606a';g.fillRect(x+7,y+5+i*3,ww-14,1.3);}};
    vent(w*.075,dashboardY+7,w*.125);vent(w*.72,dashboardY+8,w*.17);
    // Small GPS display, distinct from the minimap.
    round(g,w*.69,dashboardY+38,w*.23,55,7,'#111923');
    round(g,w*.70,dashboardY+43,w*.21,45,5,'#263d49');
    g.textAlign='center';g.fillStyle='#8ee5ac';g.font='bold 12px system-ui';g.fillText(s.target?'GPS ACTIVE':'FREE DRIVE',w*.805,dashboardY+60);
    g.fillStyle='#e0e8ec';g.font='11px system-ui';g.fillText(s.target?'Follow blue route':'Explore the city',w*.805,dashboardY+75);
    // A turning steering wheel, with its lower arc below the driver's view.
    const wx=w*.437,wy=h*1.05,r=w*.09,turn=((s.right?1:0)-(s.left?1:0))*.30;
    g.save();g.translate(wx,wy);g.rotate(turn);
    g.strokeStyle='#090d12';g.lineWidth=22;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
    g.strokeStyle='#414c57';g.lineWidth=15;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
    g.strokeStyle='#79848e';g.lineWidth=2;g.beginPath();g.arc(0,0,r-6,Math.PI*1.08,Math.PI*1.82);g.stroke();
    for(let a of [-.1,Math.PI+.1,Math.PI/2]){g.save();g.rotate(a);shape(g,[[13,-9],[r-6,-7],[r-6,7],[13,9]],'#313b46');g.restore();}
    g.beginPath();g.arc(0,0,r*.33,0,TAU);g.fillStyle='#202a34';g.fill();g.strokeStyle='#65727d';g.lineWidth=2;g.stroke();
    g.textAlign='center';g.font='bold 9px system-ui';g.fillStyle='#b0c0c9';g.fillText('CITY',0,3);g.restore();
  }
  function render(g,s,w=900,h=535){
    g.setTransform(1,0,0,1,0,0);
    const c=makeCamera(s,s.angle,w,h);scene(g,c,s);
    if(!c.night){
      const glass=g.createLinearGradient(0,0,0,h*.78);glass.addColorStop(0,'#c3e2f215');glass.addColorStop(1,'#e0f7ff00');g.fillStyle=glass;g.fillRect(0,0,w,h*.78);
    }
    interior(g,s,w,h);
    // Render a true backward-looking view in the mirror, not a separate game.
    if(frame++%3===0){
      mg.setTransform(1,0,0,1,0,0);
      const mc=makeCamera(s,s.angle+Math.PI,mirror.width,mirror.height,true);scene(mg,mc,{...s,route:[],target:null});
    }
    const mx=w*.5-127,my=11,mw=254,mh=94;
    round(g,mx-4,my-3,mw+8,mh+7,14,'#131a20');
    g.save();g.beginPath();g.roundRect(mx,my,mw,mh,10);g.clip();g.translate(mx+mw,my);g.scale(-1,1);g.drawImage(mirror,0,0,mw,mh);g.restore();
    g.strokeStyle='#4c5a64';g.lineWidth=2;g.beginPath();g.roundRect(mx,my,mw,mh,10);g.stroke();
    round(g,w*.5-27,my+mh+3,54,9,3,'#222b33');
  }
  return {render};
}
window.CityCockpit={createRenderer};
})();
