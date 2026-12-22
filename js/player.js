'use strict';
class Player {
  constructor(w,h){this.x=w/2;this.y=h-83;this.r=17;this.life=5;this.cool=0;this.boost=0;this.flash=0;this.lean=0;}
  update(dt,keys,target,w,h){
    let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
    let dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
    let step=525*dt;
    if(target){dx=target.x-this.x;dy=target.y-this.y;step=Math.min(step*1.35,Math.hypot(dx,dy));}
    const len=Math.hypot(dx,dy)||1;
    this.x=Math.max(34,Math.min(w-34,this.x+step*dx/len));
    this.y=Math.max(119,Math.min(h-43,this.y+step*dy/len));
    this.lean+=(dx/len*.18-this.lean)*Math.min(1,dt*11);
    for(const k of ['cool','boost','flash'])this[k]=Math.max(0,this[k]-dt);
  }
  shoot(){
    this.cool=.135;
    const shots=[new Bullet(this.x,this.y-31,0)];
    if(this.boost>0)shots.push(new Bullet(this.x-19,this.y-12,-115),new Bullet(this.x+19,this.y-12,115));
    return shots;
  }
}
