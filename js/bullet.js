'use strict';
class Bullet {
  constructor(x,y,vx){this.x=x;this.y=y;this.vx=vx;this.r=5;}
  update(dt){this.y-=dt*860;this.x+=this.vx*dt;}
  hits(rock){return Math.hypot(this.x-rock.x,this.y-rock.y)<this.r+rock.r;}
}
