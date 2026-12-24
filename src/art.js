// Original per-machine artwork, painted once to a canvas.
export function drawArt(m,S,title=true){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),w=S,k=S/1024,[c0,c1,c2,c3]=m.art;
  const bg=g.createRadialGradient(w/2,w*.62,40*k,w/2,w*.62,w*.8);bg.addColorStop(0,c0);bg.addColorStop(.35,c1);bg.addColorStop(.7,c2);bg.addColorStop(1,c3);g.fillStyle=bg;g.fillRect(0,0,w,w);
  g.save();g.translate(w/2,w*.62);for(let i=0;i<32;i++){g.rotate(Math.PI/16);g.fillStyle=i%2?'rgba(255,255,255,.13)':'rgba(255,255,255,.04)';g.beginPath();g.moveTo(0,0);g.lineTo(-60*k,-900*k);g.lineTo(60*k,-900*k);g.fill()}g.restore();
  g.save();g.translate(w/2,w*.6);g.beginPath();for(let i=0;i<48;i++){const r=(i%2?250:330)*k,a=i/48*Math.PI*2;g.lineTo(Math.cos(a)*r*1.25,Math.sin(a)*r)}g.closePath();g.fillStyle=c0;g.globalAlpha=.85;g.fill();g.globalAlpha=1;g.lineWidth=10*k;g.strokeStyle=c3;g.stroke();g.restore();
  g.save();g.translate(w/2,w*.6);g.scale(k,k);g.lineJoin='round';g.lineWidth=10;g.strokeStyle='#1b1024';MOTIF[m.motif](g,m);g.restore();
  g.font=`${120*k}px "Lilita One",Impact,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=18*k;g.strokeStyle=c3;g.fillStyle='#fff';
  if(!title)return c;
  const words=m.name.split(' ');const line=words.length>2?[words.slice(0,2).join(' '),words.slice(2).join(' ')]:[m.name];
  const fs=Math.min(120,880/Math.max(...line.map(l=>l.length))*1.9)*k;g.font=`${fs}px "Lilita One",Impact,sans-serif`;
  line.forEach((l,i)=>{const y=w*.13+i*fs*1.02;g.strokeText(l,w/2,y);g.fillText(l,w/2,y)});return c}
const steelGrad=(g,x0,x1,dark='#3a4148',lite='#eef2f5')=>{const s=g.createLinearGradient(x0,0,x1,0);s.addColorStop(0,dark);s.addColorStop(.32,lite);s.addColorStop(.55,'#9aa4ad');s.addColorStop(1,'#262b30');return s};
export const star=(g,x,y,R,r,n=5)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,q=i%2?r:R;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()};
const MOTIF={
 pot(g){const pg=steelGrad(g,-210,210);g.fillStyle='#1b1f23';g.beginPath();g.ellipse(0,175,220,30,0,0,7);g.fill();
  g.fillStyle=pg;g.beginPath();g.moveTo(-200,-40);g.bezierCurveTo(-250,120,-140,170,0,170);g.bezierCurveTo(140,170,250,120,200,-40);g.closePath();g.fill();g.stroke();
  for(let i=0;i<60;i++){const a=Math.random()*Math.PI,r=Math.random(),x=Math.cos(a)*190*r,y=-40-Math.sin(a)*120*r*r;const cg=g.createRadialGradient(x-8,y-6,2,x,y,30);cg.addColorStop(0,'#fff');cg.addColorStop(.6,'#c3ccd3');cg.addColorStop(1,'#68717a');g.fillStyle=cg;g.beginPath();g.ellipse(x,y,30,15,0,0,7);g.fill()}
  g.fillStyle=pg;g.beginPath();g.ellipse(0,-40,212,34,0,0,Math.PI);g.fill();g.stroke()},
 clover(g){g.fillStyle='#2f9e4f';for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2+Math.PI/4);g.beginPath();g.arc(-55,-120,75,0,7);g.arc(55,-120,75,0,7);g.moveTo(-125,-100);g.lineTo(0,0);g.lineTo(125,-100);g.fill();g.stroke();g.restore()}
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(40,150,-20,230);g.lineWidth=26;g.strokeStyle='#1d6b33';g.stroke()},
 star(g){g.shadowColor='#fff';g.shadowBlur=40;g.fillStyle='#fff36a';star(g,0,0,270,115);g.fill();g.shadowBlur=0;g.stroke();g.fillStyle='#fff';for(let i=0;i<14;i++){star(g,(Math.random()-.5)*800,(Math.random()-.5)*600,18,7);g.fill()}},
 gem(g){const P=[[-230,-70],[-150,-170],[150,-170],[230,-70],[0,240]];const gr=g.createLinearGradient(-230,-170,230,240);gr.addColorStop(0,'#ffd0d6');gr.addColorStop(.5,'#ff3b5c');gr.addColorStop(1,'#7a0a1c');g.fillStyle=gr;g.beginPath();P.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fill();g.stroke();
  g.lineWidth=5;g.beginPath();g.moveTo(-230,-70);g.lineTo(230,-70);for(const x of[-150,-50,50,150]){g.moveTo(x,-170);g.lineTo(x*.6,-70);g.lineTo(0,240)}g.stroke()},
 wave(g){for(let j=0;j<4;j++){g.fillStyle=['#e8fdff','#7fe3f5','#2ec4e6','#0b7ea0'][j];g.beginPath();g.moveTo(-460,-60+j*70);for(let x=-460;x<=460;x+=20)g.lineTo(x,-60+j*70+Math.sin(x/60+j)*28);g.lineTo(460,400);g.lineTo(-460,400);g.fill()}
  g.fillStyle='#ffffffaa';for(let i=0;i<12;i++){g.beginPath();g.arc((Math.random()-.5)*600,-120-Math.random()*200,8+Math.random()*16,0,7);g.fill()}
  g.fillStyle='#8a5a22';g.fillRect(-120,40,240,140);g.fillStyle='#ffcf5a';g.fillRect(-120,40,240,30);g.strokeRect(-120,40,240,140)},
 bolt(g){g.fillStyle='#ffe14d';g.beginPath();[[40,-300],[-140,40],[-10,40],[-70,300],[150,-60],[10,-60],[90,-300]].forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.shadowColor='#fff6a8';g.shadowBlur=50;g.fill();g.shadowBlur=0;g.lineWidth=14;g.stroke()},
 candy(g){g.fillStyle='#f6f0ff';g.fillRect(-14,120,28,240);g.save();g.beginPath();g.arc(0,-20,220,0,7);g.clip();g.fillStyle='#fff';g.fillRect(-230,-240,460,460);g.lineWidth=23;g.strokeStyle='#ff5fa2';g.beginPath();for(let a=0;a<Math.PI*10;a+=.05){const r=a*7;g.lineTo(Math.cos(a)*r,-20+Math.sin(a)*r)}g.stroke();g.restore();g.lineWidth=10;g.strokeStyle='#1b1024';g.beginPath();g.arc(0,-20,220,0,7);g.stroke()},
 moon(g){g.fillStyle='#fff3b8';g.beginPath();g.arc(0,0,230,-1.95,1.05,true);g.arc(95,-55,185,1.35,-2.25,false);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';for(let i=0;i<10;i++){star(g,80+Math.random()*320,-260+Math.random()*420,18,7);g.fill()}},
 planet(g){g.lineWidth=34;g.strokeStyle='#7dffb2';g.beginPath();g.ellipse(0,0,360,90,-.25,Math.PI,Math.PI*2);g.stroke();const pg=g.createRadialGradient(-70,-70,20,0,0,230);pg.addColorStop(0,'#ffe0c4');pg.addColorStop(.6,'#ff6ad5');pg.addColorStop(1,'#5a2ca0');g.fillStyle=pg;g.beginPath();g.arc(0,0,210,0,7);g.fill();g.lineWidth=10;g.strokeStyle='#1b1024';g.stroke();g.lineWidth=34;g.strokeStyle='#7dffb2';g.beginPath();g.ellipse(0,0,360,90,-.25,0,Math.PI);g.stroke()},
 flame(g){[[1,'#c2321a'],[.72,'#ff8a1a'],[.45,'#ffe36a']].forEach(([s,c])=>{g.fillStyle=c;g.beginPath();g.moveTo(0,260*s+20);g.bezierCurveTo(-260*s,200*s,-200*s,-80*s,-40*s,-330*s);g.bezierCurveTo(-20*s,-140*s,80*s,-160*s,60*s,-260*s);g.bezierCurveTo(260*s,-60*s,240*s,200*s,0,260*s+20);g.fill();g.stroke()})},
 snow(g){g.lineCap='round';for(const [c,w] of [['#173a5c',44],['#4fa8e0',24]]){g.strokeStyle=c;g.lineWidth=w;for(let i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-250);for(const y of[-110,-185]){g.moveTo(0,y);g.lineTo(-58,y-55);g.moveTo(0,y);g.lineTo(58,y-55)}g.stroke();g.restore()}}},
 cactus(g){g.fillStyle='#ffe36a';g.beginPath();g.arc(200,-170,110,0,7);g.fill();g.fillStyle='#3f9a4a';const rr=(x,y,w,h)=>{g.beginPath();g.roundRect(x,y,w,h,w/2);g.fill();g.stroke()};rr(-60,-240,120,500);rr(-210,-110,90,210);rr(110,-60,90,190);g.fillRect(-150,40,100,60);g.fillRect(50,60,90,60)},
 vault(g){g.fillStyle=steelGrad(g,-250,250,'#3a2a08','#fff3c4');g.beginPath();g.arc(0,0,250,0,7);g.fill();g.stroke();g.fillStyle='#9a6b12';g.beginPath();g.arc(0,0,170,0,7);g.fill();g.stroke();
  g.lineWidth=22;g.strokeStyle='#f5c84c';for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(Math.cos(a)*60,Math.sin(a)*60);g.lineTo(Math.cos(a)*150,Math.sin(a)*150);g.stroke()}
  g.fillStyle='#fff3c4';g.font='170px "Lilita One",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',0,8)},
};
