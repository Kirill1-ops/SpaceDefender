'use strict';
class Asteroid {
  constructor(x,y,size,wave){
    this.x=x;this.y=y;this.size=size;this.r=[23,35,48][size];this.hp=[1,2,4][size];
    this.points=[100,180,300][size];this.vx=(Math.random()-.5)*(45+wave*11);
    this.vy=89+wave*18+Math.random()*32-size*9;this.angle=Math.random()*6;
    this.spin=(Math.random()-.5)*1.8;this.variant=Math.floor(Math.random()*7);this.flash=0;
  }
  update(dt,w){
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.angle+=this.spin*dt;
    if(this.x<this.r||this.x>w-this.r){this.vx*=-1;this.x=Math.max(this.r,Math.min(w-this.r,this.x));}
    this.flash=Math.max(0,this.flash-dt);
  }
}
