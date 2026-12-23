// keeps everyone in the room in step. Positions are shared as state; destruction is shared as small numbered events that every device replays.
const num=(v,a,b,d=0)=>typeof v=='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d,str=(v,n)=>typeof v=='string'?v.slice(0,n):'';
export class Net{
  constructor(o){this.o=o;this.on=false;this.others=[];this.map=new Map();this.seq=0;this.q=[];this.id=null;this.off=0;this.up0=performance.now();this.t=0;this.msg='';this.mt=0;this.joinT=0;this.init()}
  now(){return Date.now()/1000+this.off}
  async init(){try{const o=this.o.online,r=o?await(await import('./online.js')).openRoom(o.code,o.opt):await window.claude?.use?.('room');if(!r)return;this.p2p=o?r:null;this.room=r;r.onConnection?.(c=>{this.on=!!c});r.onPeers(e=>this.peers(e),()=>{this.on=false})}catch(e){this.err=1;console.warn(e)}}
  get mayChat(){return !this.p2p||!!this.p2p.code}
  say(m){if(this.mayChat){this.msg=m.slice(0,80);this.mt=9}}
  push(e){this.q.push([++this.seq,...e]);if(this.q.length>40)this.q.splice(0,this.q.length-40)}
  live(q){return performance.now()-q.at<2500}
  cap(){return this.others.reduce((a,q)=>Math.min(a,q.cap||999),999)}
  oldest(){const up=(performance.now()-this.up0)/1000;return!this.others.some(q=>this.live(q)&&(q.u>up+.5||Math.abs(q.u-up)<=.5&&q.id<this.id))}
  clock(q){const up=(performance.now()-this.up0)/1000;let b=null;for(const p of this.others)if(this.live(p)&&(!b||p.u>b.u+.5||Math.abs(p.u-b.u)<=.5&&p.id<b.id))b=p;if(b!==q||!(q.u>up+.5||Math.abs(q.u-up)<=.5&&q.id<this.id))return;const e=q.ct+.04-this.now();this.off+=Math.abs(e)>.4?e:e*.08}
  peers({peers,left}){for(const l of left||[]){const q=this.map.get(l.peer);if(q){this.o.leave(q);this.map.delete(l.peer);this.others.splice(this.others.indexOf(q),1)}}
    for(const p of peers||[]){if(p.sameTab){this.id=p.peer;continue}const s=p.presence?.s;if(!s||typeof s!='object')continue;let q=this.map.get(p.peer);if(!q){q={id:p.peer,seen:-1,at:0};this.map.set(p.peer,q);this.others.push(q);this.joinT=performance.now();this.o.join(q,str(s.n,14)||'?',s)}
      if(q.tk===s.t)continue;q.tk=s.t;q.at=performance.now();q.ct=num(s.t,0,1e11);q.u=num(s.u,0,1e8);q.cap=num(s.cp,20,999,192);this.clock(q);
      q.s={k:str(s.k,12),x:num(s.x,-1e3,1e3),y:num(s.y,-40,900),z:num(s.z,-1e3,1e3),r:num(s.r,-7,7),v:num(s.v,0,120),vx:num(s.vx,-150,150),vy:num(s.vy,-150,150),vz:num(s.vz,-150,150),f:num(s.f,0,65535)|0,g:num(s.g,.2,9,1),car:num(s.car,-1,999,-1)|0,h:num(s.h,0,20)|0,sc:num(s.sc,0,1e15),ms:num(s.ms,0,1e15),cr:num(s.cr,0,1e6)};q.name=str(s.n,14)||'?';q.msg=this.mayChat?str(p.presence.m,80):'';
      this.o.state(q);const en=p.presence.e;q.en=Array.isArray(en)?en.slice(0,14).filter(e=>Array.isArray(e)&&typeof e[0]=='string').map(e=>({id:e[0].slice(0,16),k:num(e[1],0,4)|0,x:num(e[2],-1e3,1e3),y:num(e[3],-20,300),z:num(e[4],-1e3,1e3),r:num(e[5],-7,7),hp:num(e[6],0,1e4),a:num(e[7],0,9)|0})):[];
      const d=p.presence.d;if(Array.isArray(d)){if(q.seen<0)q.seen=d.length?num(d.at(-1)?.[0],0,1e9):0;else for(const e of d)if(Array.isArray(e)&&typeof e[0]=='number'&&e[0]>q.seen){q.seen=e[0];try{this.o.event(q,e.slice(1).map(v=>typeof v=='number'?num(v,-1e12,1e12):str(v,24)))}catch(x){console.warn(x)}}}
      const m=p.presence.g;if(m&&typeof m=='object')this.o.mode({k:str(m.k,8),t:num(m.t,0,1e11),c:str(m.c,64)},q);
      const b=p.presence.b;if(Array.isArray(b)&&q.bt!==p.presence.bt){q.bt=p.presence.bt;this.o.damage(b.slice(0,40).filter(e=>Array.isArray(e)&&typeof e[2]=='string').map(e=>[num(e[0],0,1e4)|0,num(e[1],0,1e11),e[2].slice(0,400)]))}}}
  step(dt,state){this.t-=dt;if(this.mt>0&&(this.mt-=dt)<=0)this.msg='';if(!this.room||this.t>0)return;this.t=this.others.length?.07:.6;const s=state();s.t=+this.now().toFixed(3);s.u=+((performance.now()-this.up0)/1000).toFixed(2);const o={s,d:this.q.slice(this.p2p?-40:-16),e:this.o.enemies(),m:this.msg,g:this.o.getMode()};
    // whoever has been here longest tells newcomers which rooms are already gone, and repeats it now and then
    const fresh=performance.now()-this.joinT<5000;if(this.others.length&&this.oldest()&&(fresh||performance.now()-(this.bT||0)>12000)&&performance.now()-(this.bT||0)>1200){this.bT=performance.now();o.b=this.o.getDamage().slice(this.p2p?-40:-8);o.bt=this.bT|0}
    this.room.presence(o).catch(()=>{})}}
