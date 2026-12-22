 'use strict';
(()=>{
const $=id=>document.getElementById(id),canvas=$('field'),g=canvas.getContext('2d'),stage=$('stage');
const TAU=Math.PI*2, keys=new Set(),counts=[8,10,12,14,16];
let W=1280,H=720,portrait=false,mode='menu',player,target=null,pointer=null,rocks=[],bullets=[],drops=[],particles=[];
let score=0,best=0,wave=1,spawned=0,delay=0,intermission=0,banner=0,clock=0,damage=0,previous=0,oldBest=0,lastX=0;
let audio=null,sound=false,sky,stars=[],art=[],menuShip,smallShip;
const fmt=v=>v.toLocaleString('ru-RU');
try{best=Number(localStorage.getItem('space-defender-best-v1'))||0;}catch(e){}
$('best').textContent=fmt(best);
function remember(){if(score>best){best=score;$('best').textContent=fmt(best);try{localStorage.setItem('space-defender-best-v1',String(best));}catch(e){}}}
function tone(freq,end,len,type='sine',amp=.045){
 if(!audio||!sound)return;
 const node=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime;
 node.type=type;node.frequency.setValueAtTime(freq,t);node.frequency.exponentialRampToValueAtTime(end,t+len);
 vol.gain.setValueAtTime(amp,t);vol.gain.exponentialRampToValueAtTime(.0001,t+len);
 node.connect(vol);vol.connect(audio.destination);node.start();node.stop(t+len);
}
$('sound').onclick=()=>{
 try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();sound=!sound;}catch(e){$('sound').title='Звук недоступен';return;}
 $('audioIcon').setAttribute('d',sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'m16 9 6 6m0-6-6 6');
 $('sound').title=sound?'Выключить звук':'Включить звук';$('sound').setAttribute('aria-label',$('sound').title);tone(460,900,.15);
};
// Генерация фоновых текстур и спрайтов без внешних изображений.
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function gradient(c,x,y,x2,y2,colors){const a=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a;}
function glow(c,x,y,r,color){const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'transparent');c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);}
function disc(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();}
function poly(c,points,color,stroke,width=1){c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fillStyle=color;c.fill();if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}}
function texture(){
 const c=surface(W,H),q=c.getContext('2d'),rnd=random(250),grid=Float32Array.from({length:65536},rnd);
 function noise(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;const a=(i&255)+256*(j&255),b=((i+1)&255)+256*(j&255);return (grid[a]*(1-u)+grid[b]*u)*(1-v)+(grid[(a+256)&65535]*(1-u)+grid[(b+256)&65535]*u)*v;}
 const img=q.createImageData(W,H),buf=img.data;
 for(let y=0;y<H;y++){for(let x=0;x<W;x++){
   const i=(y*W+x)*4,u=x/W,v=y/H;
   const n=noise(x/175,y/175)*.45+noise(x/80,y/80)*.27+noise(x/33,y/33)*.16+noise(x/14,y/14)*.08+noise(x/5,y/5)*.04;
   const d=v+u*.69-.98+(n-.5)*.9,band=Math.exp(-d*d*13),f=Math.pow(n,2.4)*(band*1.8+.24),grain=rnd()*3;
   buf[i]=5+f*(25+85*v)+grain;buf[i+1]=12+f*(118-67*v)+grain;buf[i+2]=29+f*165+grain;buf[i+3]=255;
 }}q.putImageData(img,0,0);
 stars=[];
 for(let i=0;i<1750;i++){
  const x=rnd()*W,y=rnd()*H,r=.23+rnd()**5*1.15;
  q.globalAlpha=.25+rnd()*.73;disc(q,x,y,r,i%6?'#c9ddff':'#8cfff9');
  if(i%72===0){glow(q,x,y,10,'#7dddffac');q.fillStyle='#ccfaff';q.fillRect(x-.45,y-4,1,8);q.fillRect(x-4,y-.45,8,1);}
  if(i<110)stars.push({x,y,v:6+rnd()*23});
 }q.globalAlpha=1;
 const px=W*(portrait?.89:.82),py=H*(portrait?.4:.295),R=W*(portrait?.235:.139);
 q.save();q.translate(px,py);q.rotate(-.34);glow(q,0,0,R*1.8,'#288df3af');
 function rings(front){q.save();q.scale(1,.21);for(let i=0;i<90;i++){
  q.beginPath();q.arc(0,0,R*(1.22+rnd()*.78),front?0:Math.PI,front?Math.PI:TAU);
  q.lineWidth=rnd()*2+.5;q.strokeStyle='rgba(117,204,255,'+(rnd()*.22)+')';q.stroke();
 }q.restore();}rings(false);
 q.shadowBlur=23;q.shadowColor='#69d9ff';disc(q,0,0,R,'#07396d');q.shadowBlur=0;
 q.save();q.beginPath();q.arc(0,0,R,0,TAU);q.clip();
 const pg=q.createRadialGradient(R*.44,R*.42,R*.25,R*.3,R*.35,R*1.48);
 ['#080e23','#0c1734','#122957','#1c5590','#2d94bf','#a1fff9'].forEach((col,i)=>pg.addColorStop([0,.4,.65,.84,.945,1][i],col));disc(q,0,0,R,pg);
 for(let i=0;i<430;i++){
  const y=(rnd()*2-1)*R;q.strokeStyle=i%4?'#a2e8ff09':'#08163813';q.lineWidth=.2+rnd()*4;q.beginPath();q.moveTo(-R,y);q.quadraticCurveTo(0,y+R*.23,R,y);q.stroke();
 }q.restore();q.strokeStyle='#a1edff9e';q.lineWidth=2;q.beginPath();q.arc(0,0,R,Math.PI,4.8);q.stroke();rings(true);q.restore();
 return c;
}
function asteroidArt(seed){
 const spr=surface(280,280),q=spr.getContext('2d'),rnd=random(seed*721+15);q.translate(140,140);
 const points=[];for(let i=0;i<16;i++){const a=i*TAU/16,r=97+rnd()*24;points.push(Math.cos(a)*r,Math.sin(a)*r);}
 poly(q,points,gradient(q,-80,-92,67,88,['#b6bbc3','#69677a','#333246','#161d32']),'#8390a9',3);q.save();q.clip();
 for(let i=0;i<32;i+=2){const x=points[i],y=points[i+1];poly(q,[x,y,points[(i+2)%32],points[(i+3)%32],x*.45+rnd()*30,y*.48+rnd()*30],i%6?'#11142946':'#e5e4f51c');}
 for(let i=0;i<65;i++){const x=rnd()*220-110,y=rnd()*220-110,r=1+rnd()**3*16;disc(q,x+2,y+3,r,'#c7daff23');disc(q,x,y,r,'#1113294c');}
 for(let i=0;i<4;i++){const x=rnd()*145-73,y=rnd()*145-73,r=8+rnd()*17;disc(q,x+2,y+3,r,'#abb8cc55');disc(q,x,y,r,gradient(q,x,y-r,x,y+r,['#161c30','#515064']));}
 q.restore();q.lineWidth=3;q.strokeStyle='#e2e0d9b0';q.beginPath();for(let i=16;i<=24;i+=2)q.lineTo(points[i],points[i+1]);q.stroke();return spr;
}
function shipArt(scale){
 const s=surface(460*scale,500*scale),q=s.getContext('2d');q.scale(scale,scale);q.translate(230,250);q.lineJoin='round';
 const p=(a,b,c,d)=>poly(q,a,b,c,d);const metal=gradient(q,-45,0,48,0,['#486784','#f9feff','#c6dfef','#597195','#1c304e']);
 for(const side of [1,-1]){q.save();q.scale(side,1);
 p([10,-85,41,-59,62,-4,163,91,188,37,194,41,203,190,131,160,103,170,54,143,17,161],'#111f37','#7acada',3);
 p([40,-38,177,106,194,174,90,128,56,131],gradient(q,50,5,148,157,['#91aec9','#e7f6ff','#7892b1','#2c4968']));
 p([71,34,152,119,189,159,153,148,80,95],'#0b425d');p([70,38,172,140,146,127,81,73],'#39f5e0');
 p([178,83,189,23,199,179,187,154],'#9fb5cf','#1a3650',3);p([186,61,189,23,192,59],'#6cfff7');
 p([43,21,81,-51,113,130,103,183,57,187,32,118],'#10263d','#223b58',4);
 p([55,47,79,-64,108,116,88,146,58,146],gradient(q,55,0,109,0,['#1f405c','#bad0e4','#fafbfc','#586e88']));
 p([66,31,80,-64,80,45,66,100],'#3ce9df');p([58,104,101,86,108,118,92,137,57,142],'#35455f');
 p([57,148,105,143,108,161,53,167],'#06172e');p([57,152,104,147,104,153,57,159],'#59fcff');
 p([58,171,105,165,101,183,62,189],'#416683');p([62,181,101,176,99,186,63,191],'#afffff');
 q.restore();}
 p([0,-233,21,-161,34,-93,57,61,42,149,20,180,-20,180,-42,149,-57,61,-34,-93,-21,-161],metal,'#19304e',4);
 p([0,-230,5,-147,19,-98,0,-118,-19,-98,-5,-147],'#f4fcff');p([0,-212,5,-128,0,-120,-5,-128],'#4cdad5');
 p([0,-122,25,-61,30,-15,0,32,-30,-15,-25,-61],'#122841','#6e92ac',3);
 p([0,-111,20,-58,22,-18,0,16,-22,-18,-20,-58],gradient(q,-13,-95,15,-9,['#fff7bf','#ffbc58','#eb702a','#88333d','#18253e']),'#ffe39a',2);
 p([-16,-49,0,-101,-7,-45,-18,-22],'#fff9d8b8');
 for(const side of [1,-1]){q.save();q.scale(side,1);p([32,-45,53,66,31,116,15,68,31,25],'#1b3853');p([34,-19,43,43,24,76,21,62,35,29],'#50fff1');for(let i=0;i<4;i++)p([29,89+i*10,44,74+i*10,41,82+i*10,28,97+i*10],'#071a2c');q.restore();}
 p([0,24,21,76,17,159,0,173,-17,159,-21,76],'#d2e7fa','#334661',3);p([0,32,7,111,0,159,-7,111],'#167b91');p([-28,160,28,160,25,187,-25,187],'#14253b');p([-22,175,22,175,18,186,-18,186],'#86ffff');return s;
}
function ship(x,y,k,angle,t,hero=false){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);
 g.globalCompositeOperation='lighter';
 for(const a of [-80,0,80]){
  const len=(hero?355:169)*(a?1:1.24)*(1+.08*Math.sin(28*t+a));
  const jet=gradient(g,a,171,a,180+len,['#e7ffff','#2ef8fcaa','#22bfff44','#248aff00']);
  poly(g,[a-22,177,a+22,177,a+13,223,a,180+len,a-15,220],jet);
  poly(g,[a-12,179,a+12,179,a,180+len*.48],'#b0ffffbc');glow(g,a,194,83,'#35ffffaa');
 }g.globalCompositeOperation='source-over';g.drawImage(hero?menuShip:smallShip,-230,-250,460,500);g.restore();
}
function rock(x,y,r,a,i){g.save();g.translate(x,y);g.rotate(a);g.drawImage(art[i],-r*1.27,-r*1.27,r*2.54,r*2.54);g.restore();}
function resize(){
 const vertical=stage.clientWidth/stage.clientHeight<1;if(sky&&vertical===portrait)return;
 const ow=W,oh=H;portrait=vertical;W=portrait?720:1280;H=portrait?960:720;canvas.width=W;canvas.height=H;
 if(player){for(const item of [player,...rocks,...bullets,...drops,...particles]){item.x*=W/ow;item.y*=H/oh;}target=null;lastX*=W/ow;}
 sky=texture();
}
function background(t,menu){
 g.drawImage(sky,0,0);if(!menu){g.fillStyle='#02091c88';g.fillRect(0,0,W,H);}
 for(const s of stars){g.fillStyle='#e1ffff90';g.fillRect(s.x,(s.y+t*s.v)%H,1.6,menu?1.7:3.7);}
 if(!menu)return;
 const bob=Math.sin(t*1.5)*7;
 if(portrait){rock(84,599+bob,55,t*.1,5);rock(674,692,80,-t*.06,3);rock(435,405,23,-t*.15,2);ship(424,569+bob,.79,.78,t,true);}
 else{
  rock(827,100+bob,46,t*.08,0);rock(1238,544,106,-t*.055,3);rock(645,645-bob,61,t*.09,5);rock(1146,394-bob,21,.2+t*.16,4);rock(710,236+bob,16,t*.13,2);rock(1091,637+bob,29,t*.09,1);
  for(let i=0;i<37;i++){const x=580+(i*137%790),y=(i*173%730)+bob*.5;g.strokeStyle=i%4?'#99e7ff60':'#ffe3bd94';g.lineWidth=i%3+1;g.beginPath();g.moveTo(x,y);g.lineTo(x-9-i%15,y+8+i%14);g.stroke();}
  ship(915,356+bob,.985,.79+Math.sin(t*.74)*.025,t,true);
 }
}
// Состояния: меню, игра, пауза, победа, поражение.
function clearInput(){keys.clear();pointer=null;target=null;}
function setMode(next){
 mode=next;clearInput();$('home').hidden=mode!=='menu';$('pause').hidden=mode!=='play';$('veil').hidden=!['pause','win','loss'].includes(mode);
 if(!$('veil').hidden){
  const paused=mode==='pause';$('resultTag').textContent=paused?'Волна '+wave+' из 5':mode==='win'?'Миссия выполнена':'Миссия завершена';
  $('result').textContent=paused?'Пауза':mode==='win'?'Орбита защищена!':'Защита исчерпана';
  $('details').textContent='Очки: '+fmt(score)+'   ·   '+(!paused&&score>oldBest?'Новый рекорд!':'Рекорд: '+fmt(best));
  $('again').textContent=paused?'Продолжить':'Играть снова';$('restart').hidden=!paused;
 }
}
function beginWave(){spawned=0;delay=1.15;banner=1.7;intermission=0;lastX=W/2;tone(360,720,.28);}
function start(){resize();player=new Player(W,H);score=0;oldBest=best;wave=1;damage=0;clock=0;rocks=[];bullets=[];particles=[];drops=[];beginWave();setMode('play');}
function pause(){if(mode==='play')setMode('pause');}
function toggle(){if(mode==='play')pause();else if(mode==='pause')setMode('play');}
$('start').onclick=start;$('pause').onclick=pause;$('again').onclick=()=>mode==='pause'?toggle():start();$('restart').onclick=start;$('back').onclick=()=>setMode('menu');
$('help').onclick=()=>{pause();$('guide').showModal();};
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)toggle();return;}
 if(mode!=='play')return;
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function aim(e){const rect=canvas.getBoundingClientRect();target={x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height-(e.pointerType==='touch'?72:0)};}
canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||pointer!==null||e.button!==0)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);aim(e);});
canvas.addEventListener('pointermove',e=>{if(pointer===e.pointerId)aim(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(e.pointerId===pointer){target=null;pointer=null;}});
function burst(x,y,color,n=18){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=40+Math.random()*220;particles.push({x,y,vx:s*Math.cos(a),vy:s*Math.sin(a),ttl:.2+Math.random()*.42,color});}}
function hit(x,y){player.life--;damage=.32;player.flash=.45;burst(x,y,'#ff815e');tone(160,34,.35,'sawtooth',.09);if(!player.life){remember();setMode('loss');}}
function spawn(){
 const v=Math.random(),size=v<.08*wave&&wave>1?2:v<.32+.075*wave?1:0;
 const reach=portrait?420:480;const left=Math.max(58,lastX-reach),right=Math.min(W-58,lastX+reach);lastX=left+Math.random()*(right-left);
 rocks.push(new Asteroid(lastX,-51,size,wave));spawned++;delay=1.47-wave*.135;
}
function update(dt){
 clock+=dt;banner-=dt;damage=Math.max(0,damage-dt);player.update(dt,keys,target,W,H);
 if((keys.has('Space')||target)&&player.cool<=0){bullets.push(...player.shoot());tone(780,215,.092,'triangle',.04);}
 if(spawned<counts[wave-1]){delay-=dt;if(delay<=0)spawn();}
 for(const b of bullets)b.update(dt);
 bullets=bullets.filter(b=>b.y>-20&&b.x>-10&&b.x<W+10);
 for(let i=rocks.length-1;i>=0;i--){
  const r=rocks[i];r.update(dt,W);
  for(let j=bullets.length-1;j>=0;j--){const b=bullets[j];if(!b.hits(r))continue;
   bullets.splice(j,1);r.hp--;r.flash=.065;burst(b.x,b.y,'#95fff4',4);if(!r.hp)break;
  }
  if(!r.hp){
   rocks.splice(i,1);score+=r.points;remember();burst(r.x,r.y,'#ffbc63',26);tone(138,38,.22,'triangle',.16);
   if(Math.random()<.17)drops.push({x:r.x,y:r.y,kind:player.life<5&&Math.random()<.45?'repair':'boost'});continue;
  }
  if(r.y-r.r>H||Math.hypot(player.x-r.x,player.y-r.y)<player.r+r.r*.94){
   rocks.splice(i,1);hit(r.x,Math.min(r.y,H-12));if(mode!=='play')return;
  }
 }
 for(let i=drops.length-1;i>=0;i--){const item=drops[i];item.y+=dt*175;
  if(Math.hypot(item.x-player.x,item.y-player.y)<46){
   if(item.kind==='repair')player.life=Math.min(5,player.life+1);else player.boost=7;
   burst(item.x,item.y,'#5dffcf');tone(460,1150,.23);drops.splice(i,1);
  }else if(item.y>H+30)drops.splice(i,1);
 }
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.ttl-=dt;}particles=particles.filter(p=>p.ttl>0);
 if(spawned===counts[wave-1]&&!rocks.length){
  if(wave===counts.length){remember();setMode('win');tone(380,1220,.8);return;}
  intermission+=dt;if(intermission>=1.8){wave++;player.life=Math.min(5,player.life+1);beginWave();}
 }
}
function text(str,x,y,size,color,align='left',weight=700){g.textAlign=align;g.font=weight+' '+size+'px Arial, sans-serif';g.fillStyle=color;g.fillText(str,x,y);}
function hud(){
 const shade=gradient(g,0,0,0,115,['#040b1cf7','#040b1cbd','#040b1c00']);g.fillStyle=shade;g.fillRect(0,0,W,115);
 const f=portrait?1.13:1;text('ОЧКИ',28,31,14*f,'#98afce');text(fmt(score),27,64,28*f,'#fff');
 text('ВОЛНА  '+wave+' / 5',W*.49,40,19*f,'#e1fafa','center');
 const total=counts[wave-1];g.fillStyle='#384961';g.fillRect(W*.49-83,55,166,5);g.fillStyle='#50e8da';g.fillRect(W*.49-83,55,166*(spawned-rocks.length)/total,5);
 const base=W-(portrait?268:278);text('ЗАЩИТА',base,31,14*f,'#b0c6dc');
 for(let i=0;i<5;i++){const x=base+i*30;poly(g,[x,44,x+23,44,x+18,61,x-5,61],i<player.life?'#5ef2d4':'#313e59');}
 if(player.boost>0)text('×3   '+Math.ceil(player.boost)+' с',28,97,20,'#64ffed');
 if(banner>0||intermission>0){g.save();g.globalAlpha=banner>0?Math.min(1,banner*2):1;const msg=intermission>0?'Волна пройдена':'Волна '+wave;text(msg,W/2,H*.43,portrait?45:50,'#f3ffff','center',800);if(intermission>0&&player.life<5)text('+1 к защите',W/2,H*.43+39,24,'#65ffd0','center');g.restore();}
 if(damage>0){g.strokeStyle='rgba(255,83,73,'+damage*2+')';g.lineWidth=22;g.strokeRect(0,0,W,H);}
}
function draw(){
 background(clock,false);
 for(const d of drops){const repair=d.kind==='repair',color=repair?'#78ff9f':'#52fff6';glow(g,d.x,d.y,45,color+'80');disc(g,d.x,d.y,20,color);disc(g,d.x,d.y,17,'#112438');if(repair)text('+',d.x,d.y+10,31,color,'center');else{g.save();g.translate(d.x,d.y);poly(g,[3,-13,-10,2,-1,2,-4,14,10,-3,2,-3],color);g.restore();}}
 for(const b of bullets){glow(g,b.x,b.y,17,'#2bfaffab');g.fillStyle='#6afdef';g.fillRect(b.x-3,b.y-8,6,21);g.fillStyle='white';g.fillRect(b.x-1,b.y-8,2,14);}
 for(const r of rocks){rock(r.x,r.y,r.r,r.angle,r.variant);if(r.flash>0)disc(g,r.x,r.y,r.r*.9,'#feebd570');if(r.size>0){for(let k=0;k<r.hp;k++)disc(g,r.x+10*(k-(r.hp-1)/2),r.y-r.r-7,3.4,'#ffbe77');}}
 for(const p of particles){g.globalAlpha=Math.min(1,p.ttl*3);g.fillStyle=p.color;g.fillRect(p.x,p.y,4,4);}g.globalAlpha=1;
 if(player.flash<=0||Math.floor(player.flash*19)%2===0)ship(player.x,player.y,.18,player.lean,clock);
 hud();
}
function frame(now){
 let elapsed=Math.min(.07,(now-previous)/1000);previous=now;
 if(mode==='menu')background(now/1000,true);else{
  while(mode==='play'&&elapsed>0){const dt=Math.min(.01,elapsed);update(dt);elapsed-=dt;}draw();
 }requestAnimationFrame(frame);
}
art=Array.from({length:7},(_,i)=>asteroidArt(i));menuShip=shipArt(2);smallShip=shipArt(1);resize();window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);requestAnimationFrame(frame);
})();
