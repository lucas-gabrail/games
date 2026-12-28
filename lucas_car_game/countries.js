// Countries in the game's fictional, connected driving world.
(function(){
  'use strict';
  const countries=[
    {name:'Canada', police:'Canadian Police', local:'POLICE', stripe:'#d63542', terrain:'#8e9f80', roofs:['#bfbaa8','#9aa9aa','#b99f8c','#a0aaa0','#ae9c91','#8d9da6','#d0c4ae'], city:'Maple City'},
    {name:'Germany', police:'German Police', local:'POLIZEI', stripe:'#2456a4', terrain:'#8d9e7c', roofs:['#bca88f','#c4b8a4','#bd8f79','#c0a47e','#ad6f58','#9eaaa1','#d2c4ae'], city:'Rhine City'},
    {name:'France', police:'French Police', local:'POLICE', stripe:'#345eb0', terrain:'#a1aa83', roofs:['#ded0b5','#c6b399','#b6aeb1','#c3af8e','#c9bdb1','#aeb0aa','#ded8c8'], city:'Belleville'},
    {name:'Australia', police:'Australian Police', local:'POLICE', stripe:'#1d4e89', terrain:'#b49b72', roofs:['#cbb391','#d8c3a3','#c8a887','#d3bda0','#baa183','#cbb7a0','#e0cdb2'], city:'Sydney Cove'},
    {name:'Larmania', police:'Larmanian Police', local:'POLICE', stripe:'#2563eb', terrain:'#8fae94', roofs:['#b7c4b2','#c9bda6','#aeb8a4','#c2aa96','#b0a89a','#9db3a8','#d3c8ae'], city:'Larmania City'}
  ];
  function flag(g,id,x,y,w,h){
    const fill=(c,a,b,d,e)=>{g.fillStyle=c;g.fillRect(a,b,d,e);};
    if(id===1){fill('#111111',x,y,w,h/3);fill('#df2028',x,y+h/3,w,h/3);fill('#ffcc33',x,y+2*h/3,w,h/3);}
    else if(id===2){fill('#174493',x,y,w/3,h);fill('#fff',x+w/3,y,w/3,h);fill('#e33c43',x+2*w/3,y,w/3,h);}
    else if(id===3){
      // Australia: blue ensign, Union Jack canton, white stars.
      fill('#0a2a6b',x,y,w,h);
      const cw=w*.5,ch=h*.5;
      fill('#012169',x,y,cw,ch);
      g.save();g.beginPath();g.rect(x,y,cw,ch);g.clip();
      const seg=(a,b,c2,d2,col,wd)=>{g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.moveTo(a,b);g.lineTo(c2,d2);g.stroke();};
      seg(x,y,x+cw,y+ch,'#ffffff',Math.max(1.2,ch*.16));seg(x+cw,y,x,y+ch,'#ffffff',Math.max(1.2,ch*.16));
      seg(x,y,x+cw,y+ch,'#C8102E',Math.max(.7,ch*.07));seg(x+cw,y,x,y+ch,'#C8102E',Math.max(.7,ch*.07));
      fill('#ffffff',x+cw*.42,y,cw*.16,ch);fill('#ffffff',x,y+ch*.42,cw,ch*.16);
      fill('#C8102E',x+cw*.455,y,cw*.09,ch);fill('#C8102E',x,y+ch*.455,cw,ch*.09);
      g.restore();
      g.fillStyle='#ffffff';
      const star=(sx,sy,r)=>{g.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;let px2=sx+Math.cos(a)*rr,py2=sy+Math.sin(a)*rr;i?g.lineTo(px2,py2):g.moveTo(px2,py2);}g.closePath();g.fill();};
      star(x+cw*.5,y+h*.68,h*.11);star(x+w*.82,y+h*.3,h*.09);star(x+w*.72,y+h*.62,h*.07);star(x+w*.9,y+h*.78,h*.055);star(x+w*.6,y+h*.88,h*.05);
    }
    else if(id===4){
      // Larmania: horizontal tricolour — blue on top, white in the middle, green at the bottom.
      fill('#2563eb',x,y,w,h/3);fill('#ffffff',x,y+h/3,w,h/3);fill('#16a34a',x,y+2*h/3,w,h/3);
    }
    else{
      fill('#fff',x,y,w,h);fill('#d92736',x,y,w*.25,h);fill('#d92736',x+w*.75,y,w*.25,h);
      // Stylized Canadian maple leaf, with eleven tips and a stem.
      const p=[[.5,.13],[.55,.29],[.60,.25],[.59,.43],[.68,.36],[.7,.44],[.78,.42],[.74,.53],[.79,.57],[.59,.69],[.61,.76],[.52,.74],[.52,.9],[.48,.9],[.48,.74],[.39,.76],[.41,.69],[.21,.57],[.26,.53],[.22,.42],[.3,.44],[.32,.36],[.41,.43],[.4,.25],[.45,.29]];
      g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(x+w*.25+a*w*.5,y+b*h):g.moveTo(x+w*.25+a*w*.5,y+b*h));g.closePath();g.fillStyle='#d92736';g.fill();
    }
  }
  window.CityCountries={countries,flag};
})();
