import {cityMetric,bandPosition,diverging,populationYear} from './data.js';
import {paintBase} from './render/ground.js';
import {paintLabels} from './render/labels.js';
import {cityPriority,worldAreas,antarcticaAt} from './world.js';
import {worldFrame,mapPoint,polarRadius} from './projection.js';
import {geographicBox,globePath,miniViewport} from './render/globe.js';
import {rampColor,parseHex} from './color.js';

export const countryView={x:7500,y:4780,width:11400,height:5800};
export const continentView={x:6240,y:6730,width:14300,height:10200};

export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const ramp=['#244664','#296986','#3f9993','#a6c47b','#f2d271','#f1974f','#cc573b'].map(parseHex);
const diverge=['#af4544','#d9905c','#d6c197','#6cb398','#227b76'].map(parseHex);
export function colorFor(t,key){
  return rampColor(diverging(key)?diverge:ramp,t);
}
export function byMetric(w,key){
  return (cityMetric(key)?w.cities:w.regions).filter(r=>r[key]!=null).sort((a,b)=>b[key]-a[key]);
}
export function ranksFor(rows,key){
  let rank=0;
  return rows.map((r,i)=>{
    if(!i||r[key]!==rows[i-1][key])rank=i+1;
    return rank;
  });
}
export class Atlas {
  constructor(w,canvas,mini){
    this.w=w;this.canvas=canvas;this.mini=mini;
    this.base=document.createElement('canvas');
    this.state={layers:{cities:true,names:true,values:true,terrain:true,borders:true,grid:false,geography:true,wonders:true,ports:false,air:false,rail:false,road:false,rivers:true},filter:'auto',lens:'',selected:null};
    this.resize();
    this.drawMiniBase();
  }
  resize(){
    const extent=this.unit?this.extent:'russia';
    this.W=this.canvas.clientWidth;this.H=this.canvas.clientHeight;
    this.dpr=Math.min(window.devicePixelRatio||1,2);
    this.canvas.width=Math.round(this.W*this.dpr);
    this.canvas.height=Math.round(this.H*this.dpr);
    this.unit=Math.min(this.W/countryView.width,this.H/countryView.height);
    this.fullFrame=worldFrame(this.w);
    this.localFrame=worldFrame(this.w,0);
    this.areaViews=new Map(worldAreas.map(({id,name,bounds:[west,south,east,north]})=>{
      if(id==='antarctica'){
        const z=.435*Math.min(this.W,this.H)/(polarRadius(this.w,-63)*this.unit);
        return [id,{name,x:0,y:0,z}];
      }
      const [x0,a]=this.w.project(west,north),[x1,b]=this.w.project(east,south);
      const y0=this.localFrame.row(a),y1=this.localFrame.row(b);
      const z=.89*Math.min(this.W/(x1-x0),this.H/(y1-y0))/this.unit;
      return [id,{name,x:(x0+x1)/2,y:this.localFrame.inverse((y0+y1)/2),z:Math.max(this.continentZoom,z)}];
    }));
    if(extent)this.reset(extent);
    else this.go(this.x,this.y,this.zoom);
    this.invalidate();
  }
  // Keep the entire country on portrait screens and use spare height for
  // the rest of the continent, instead of centring empty space near the pole.
  get homeY(){
    return countryView.y+clamp((this.H/this.unit-9250)*.35,0,2340);
  }
  get extent(){
    const at=(x,y,z)=>Math.abs(this.zoom-z)<.001&&Math.hypot(this.x-x,this.y-y)<1;
    if(this.polar)return at(0,0,this.areaViews.get('antarctica').z)?'antarctica':'';
    if(at(countryView.x,this.homeY,1))return 'russia';
    if(at(continentView.x,continentView.y,this.continentZoom))return 'eurasia';
    if(at(this.w.earth.x,this.w.earth.y,this.worldZoom))return 'world';
    for(const [id,p] of this.areaViews)if(id!=='antarctica'&&at(p.x,p.y,p.z))return id;
    return '';
  }
  get s(){return this.unit*this.zoom;}
  get sy(){return this.s;}
  frameAt(z){
    if(this.polar||this.state.pair)return null;
    if(z>=this.continentZoom)return this.localFrame;
    const start=Math.max(this.worldZoom,Math.min(this.worldZoom*1.25,this.continentZoom*.82));
    if(z<=start)return this.fullFrame;
    const t=(this.continentZoom-z)/(this.continentZoom-start);
    return worldFrame(this.w,t*t*(3-2*t));
  }
  get continentZoom(){
    return Math.min(this.W/continentView.width,this.H/continentView.height)/this.unit;
  }
  get worldZoom(){
    const pad=clamp(64-.025*this.H,.035*this.H,.145*this.H);
    return Math.min(.96*this.W/this.w.earth.width,(this.H-2*pad)/this.fullFrame.height)/this.unit;
  }
  get minZoom(){
    if(this.polar)return this.areaViews.get('antarctica').z;
    if(!this.state.pair)return this.worldZoom;
    const width=this.focusArea?.()?.width||this.W;
    return Math.min(.42,.7*Math.max(120,width-68)/(10800*this.unit));
  }
  get vp(){
    const {s,sy}=this;
    const frame=this.frameAt(this.zoom),cy=frame?frame.row(this.y):this.y;
    // The regional renderer can use its fast, cached native grid whenever
    // the whole viewport is north of the equator.
    const globe=frame&&!frame.mix&&cy+this.H/2/sy<=this.w.earth.y?null:frame;
    return {x0:this.x-this.W/2/s,y0:cy-this.H/2/sy,
      x1:this.x+this.W/2/s,y1:cy+this.H/2/sy,
      width:this.W,height:this.H,s,sy,zoom:this.zoom,dpr:this.dpr,
      global:!!globe?.mix,globe,polar:!!this.polar};
  }
  reset(extent='russia'){
    this.polar=extent==='antarctica';
    const area=this.areaViews.get(extent);
    if(area)this.go(area.x,area.y,area.z);
    else if(extent==='world')this.go(this.w.earth.x,this.w.earth.y,this.worldZoom);
    else if(extent==='eurasia')this.go(continentView.x,continentView.y,this.continentZoom);
    else this.go(countryView.x,this.homeY,1);
  }
  // When a panel covers most of the canvas, bound the centre of the exposed
  // part. The centre of the canvas itself may legitimately be off the map.
  visibleCenter(){
    const area=this.focusArea?.();
    return area?[area.left+area.width/2,area.top+area.height/2]:[this.W/2,this.H/2];
  }
  go(x,y,z){
    this.zoom=clamp(z,this.minZoom,Math.max(28,6/this.unit));
    if(this.polar){
      const length=Math.hypot(x,y),limit=polarRadius(this.w,-50);
      const k=length>limit?limit/length:1;
      this.x=x*k;this.y=y*k;
      return this.redraw();
    }
    const [,cy]=this.visibleCenter(),dy=(cy-this.H/2)/this.sy;
    this.x=this.w.wrapX(x);
    const frame=this.frameAt(this.zoom),{north,south}=this.w.earth;
    const inset=Math.min(1740,.44*this.H/this.sy);
    if(frame&&this.zoom===this.worldZoom)this.y=this.w.earth.y;
    else if(frame){
      const center=clamp(frame.row(y)+dy,frame.top+inset,frame.bottom-inset)-dy;
      this.y=!frame.mix&&center<=this.w.earth.y?center:frame.inverse(center);
    }
    else this.y=clamp(y+dy,north+inset,south-inset)-dy;
    this.redraw();
  }
  pan(dx,dy,atY=this.H/2){
    const v=this.vp;
    if(!v.globe)return this.go(this.x+dx/v.s,this.y+dy/v.sy,this.zoom);
    const row=v.globe.inverse(v.y0+atY/v.sy);
    this.go(this.x+dx/(v.s*v.globe.parallel(row)),v.globe.inverse(v.globe.row(this.y)+dy/v.sy),this.zoom);
  }
  zoomAt(f,x,y,toX,toY){
    if(x==null)[x,y]=this.visibleCenter();
    if(this.polar&&f<1&&this.zoom<=this.minZoom*1.001)return this.reset('world');
    const target=clamp(this.zoom*f,this.minZoom,Math.max(28,6/this.unit));
    if(!this.state.pair&&!this.polar&&target===this.worldZoom)return this.reset('world');
    // A pinch can move its centre while changing scale. Apply both parts
    // together so a final pointer move cannot undo the full-world reset.
    const v=this.vp,scale=this.unit*target;
    if(f>1&&v.globe&&!this.state.selected&&!this.state.highlight){
      const p=mapPoint(this.w,v,x,y);
      if(p&&antarcticaAt(this.w,...p))return this.reset('antarctica');
    }
    const [ax,ay]=v.globe?mapPoint(this.w,v,x,y,true):[v.x0+x/v.s,v.y0+y/v.sy];
    const frame=this.frameAt(target);
    const mx=ax-((toX??x)-this.W/2)/(scale*(frame?.parallel(ay)??1));
    const my=(frame?.row(ay)??ay)-((toY??y)-this.H/2)/scale;
    this.go(mx,frame?frame.inverse(my):my,target);
  }
  setLens(key){
    const sorted=byMetric(this.w,key);
    const colors={};
    this.state.cityLens=cityMetric(key);
    this.state.labelOrder=populationYear(key)?sorted.slice().sort((a,b)=>cityPriority(b,b[key])-cityPriority(a,a[key])):null;
    if(key)for(const r of this.state.cityLens?this.w.cities:this.w.regions){
      colors[r.id]=r[key]==null?parseHex('#657481'):colorFor(bandPosition(key,r,sorted),key);
    }
    this.state.lens=key;this.state.colors=colors;
    this.invalidate();
  }
  focus(obj,available){
    this.polar=false;
    let x=obj.x,y=obj.y,z;
    const {left,top,width,height}=available;
    if(obj.type==='region'){
      const [x0,y0,x1,y1]=obj.outlineBounds;
      x=(x0+x1)/2;y=(y0+y1)/2;
      z=Math.min(width/(x1-x0+80),height/(y1-y0+80))/this.unit*.9;
    }else{
      z=Math.max(this.zoom,Math.min(width/370,height/240)/this.unit);
    }
    z=clamp(z,1,Math.max(28,6/this.unit));
    const scale=this.unit*z;
    this.go(x-(left+width/2-this.W/2)/scale,y-(top+height/2-this.H/2)/scale,z);
  }
  invalidate(){
    this.last=null;this.cache={};this.redraw();
  }
  redraw(){
    if(this.frame)return;
    const draw=()=>{
      if(this.frame!==frame)return;
      cancelAnimationFrame(frame);
      clearTimeout(this.fallback);
      this.frame=null;
      this.paint();
    };
    const frame=this.frame=requestAnimationFrame(draw);
    // Some embedded and off-screen browsers suspend animation frames while
    // still allowing interaction. Only schedule a fallback for dirty frames.
    this.fallback=setTimeout(draw,140);
  }
  move(){
    this.moving=true;
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>{this.moving=false;this.redraw()},135);
  }
  paint(){
    const v=this.vp,g=this.canvas.getContext('2d');
    if(v.globe||v.polar){
      this.last=null;
      paintBase(g,this.w,{...v,cache:this.cache,moving:this.moving},this.state);
    }else this.paintRegional(g,v);
    g.setTransform(v.dpr,0,0,v.dpr,0,0);
    this.onlayout?.();
    this.hit=paintLabels(g,this.w,v,this.state,this.reserved?.()||[]);
    if(!v.global&&!v.polar)this.drawMini();
    this.onpaint?.();
  }
  paintRegional(g,v){
    const prev=this.last,{s,sy,dpr}=v;
    const outside=prev&&Math.max((prev.x0-v.x0)*s,(prev.y0-v.y0)*sy,(v.x1-prev.x1)*s,(v.y1-prev.y1)*sy);
    const pad=96;
    if(!prev||(!this.moving&&(s!==prev.s||sy!==prev.sy||outside>0))||outside>68||s/prev.s>1.75||sy/prev.sy>1.75){
      const p=pad/s,q=pad/sy;
      this.last={...v,x0:v.x0-p,x1:v.x1+p,y0:v.y0-q,y1:v.y1+q};
      this.base.width=this.canvas.width+Math.ceil(2*pad*dpr);
      this.base.height=this.canvas.height+Math.ceil(2*pad*dpr);
      paintBase(this.base.getContext('2d'),this.w,this.last,this.state,pad+68);
    }
    const l=this.last;
    g.setTransform(dpr,0,0,dpr,0,0);
    g.fillStyle='#102d46';g.fillRect(0,0,v.width,v.height);
    // Clip the moving image, not the cached map, to one full turn. This
    // keeps the margins stationary and labels aligned during short drags.
    const span=this.w.earth.width*s;
    g.save();
    if(span<v.width){
      g.beginPath();g.rect((v.width-span)/2,0,span,v.height);g.clip();
    }
    g.drawImage(this.base,(l.x0-v.x0)*s,(l.y0-v.y0)*sy,this.base.width/dpr*s/l.s,this.base.height/dpr*sy/l.sy);
    g.restore();
  }
  drawMiniBase(){
    const m=document.createElement('canvas');this.preview=m;
    m.width=this.mini.width;m.height=this.mini.height;
    const g=m.getContext('2d'),e=this.w.earth;
    const v=this.locator=miniViewport(this.w,m);
    g.fillStyle='#0a1e2e';g.fillRect(0,0,m.width,m.height);
    g.scale(v.s,v.sy);g.translate(-v.x0,-v.y0);
    const earth=geographicBox(v.globe,e.x,e.west,e.east,e.north,e.south);
    g.fillStyle='#1b4964';g.fill(earth);g.clip(earth);
    g.fillStyle='#55636a';
    for(const o of this.w.neighbors)g.fill(globePath(this.w,v,o));
    g.fillStyle='#91ad69';
    for(const o of this.w.regions)g.fill(globePath(this.w,v,o));
    g.fillStyle='#225a77';
    for(const o of this.w.lakes)g.fill(globePath(this.w,v,o),'evenodd');
  }
  drawMini(){
    const m=this.mini,g=m.getContext('2d');
    g.drawImage(this.preview,0,0);
    const v=this.vp,area=this.focusArea?.(),e=this.w.earth,loc=this.locator;
    const x=this.w.wrapX(v.x0+(area?.left||0)/v.s);
    const y=v.y0+(area?.top||0)/v.sy;
    const width=Math.min(e.width,(area?.width||this.W)/v.s);
    const row=h=>v.globe?v.globe.inverse(h):clamp(h,e.north,e.south);
    const top=row(y),bottom=row(y+(area?.height||this.H)/v.sy);
    // The view can straddle the two sides of the Bering Strait.
    const visible=new Path2D();
    for(const left of [x,x-e.width]){
      if(left+width>e.west)visible.addPath(geographicBox(loc.globe,e.x,
        Math.max(left,e.west),Math.min(left+width,e.east),top,bottom));
    }
    g.save();g.scale(loc.s,loc.sy);g.translate(-loc.x0,-loc.y0);
    const shade=new Path2D(visible);
    shade.rect(loc.x0,loc.y0,e.width,loc.globe.height);
    g.fillStyle='#020c1966';g.fill(shade,'evenodd');
    g.lineWidth=2.7/loc.s;g.strokeStyle='#ffdc8c';g.stroke(visible);g.restore();
  }
}
