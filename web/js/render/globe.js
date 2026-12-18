import {polarRadius,southPoint,worldFrame} from '../projection.js';
import {drawOceanTexture} from './art/water.js';

// Follow a pair of meridians. The outline of the world and the locator
// rectangle on the mini-map are both geographic rectangles.
export function geographicBox(frame,cx,west,east,north,south){
  const path=new Path2D(),n=Math.max(1,Math.ceil((south-north)/100));
  for(let i=0;i<=n;i++){
    const y=north+(south-north)*i/n;
    path.lineTo(cx+(east-cx)*frame.parallel(y),frame.row(y));
  }
  for(let i=n;i>=0;i--){
    const y=north+(south-north)*i/n;
    path.lineTo(cx+(west-cx)*frame.parallel(y),frame.row(y));
  }
  path.closePath();
  return path;
}

// Work with full rings, clipping only at the curved edge of the current
// map. The two artificial corner vertices at the pole never form a coast.
export function globePath(w,v,object,coast=false){
  const path=new Path2D(),frame=v.globe,cx=(v.x0+v.x1)/2;
  const span=w.earth.width,left=cx-span/2,right=cx+span/2;
  for(const [index,r] of object.rings.entries()){
    const cap=index===object.poleRing,end=r.length-(cap?4:0);
    let min=Infinity,max=-Infinity;
    for(let i=0;i<end;i+=2){
      min=Math.min(min,r[i]/10);max=Math.max(max,r[i]/10);
    }
    // The local texture includes a duplicate of Umnak across its own cut.
    if(min<w.earth.west-.1)continue;
    const first=Math.floor((left-max)/span)+1,last=Math.ceil((right-min)/span)-1;
    for(let turn=first;turn<=last;turn++){
      const shift=turn*span-cx;
      for(let i=0;i<end;i+=2){
        const row=r[i+1]/10;
        const x=cx+(r[i]/10+shift)*frame.parallel(row),y=frame.row(row);
        if(!i&&(!cap||turn===first))path.moveTo(x,y);
        else path.lineTo(x,y);
      }
      if(!cap)path.closePath();
    }
    if(cap&&!coast){
      path.lineTo(right+span,frame.bottom);
      path.lineTo(left-span,frame.bottom);
      path.closePath();
    }
  }
  return path;
}

const southPaths=new WeakMap();
function polarPath(w,object){
  if(southPaths.has(object))return southPaths.get(object);
  const path=new Path2D();
  for(const [index,r] of object.rings.entries()){
    const end=r.length-(index===object.poleRing?4:0);
    for(let i=0;i<end;i+=2){
      const [x,y]=southPoint(w,...w.unproject(r[i]/10,r[i+1]/10));
      if(i)path.lineTo(x,y);
      else path.moveTo(x,y);
    }
    path.closePath();
  }
  southPaths.set(object,path);
  return path;
}

export function miniViewport(w,canvas){
  const {width,height}=canvas,globe=worldFrame(w);
  return {globe,x0:w.earth.west,x1:w.earth.east,y0:globe.top,y1:globe.bottom,
    s:width/w.earth.width,sy:height/globe.height,width,height,dpr:1};
}

function gridLines(w,v){
  const line=new Path2D();
  if(v.polar){
    const r=polarRadius(w,-15);
    for(let i=0;i<24;i++){
      line.moveTo(0,0);
      line.lineTo(r*Math.sin(i*Math.PI/12),-r*Math.cos(i*Math.PI/12));
    }
    for(let lat=-80;lat<=-20;lat+=10){
      const d=polarRadius(w,lat);
      line.moveTo(d,0);line.arc(0,0,d,0,2*Math.PI);
    }
    return line;
  }
  const cx=(v.x0+v.x1)/2,frame=v.globe,half=w.earth.width/2;
  for(let lon=-180;lon<180;lon+=15){
    const dx=w.wrapX(w.project(lon,0)[0],cx)-cx;
    for(let lat=-90;lat<=90;lat+=2){
      const y=w.project(0,lat)[1],x=cx+dx*frame.parallel(y);
      if(lat===-90)line.moveTo(x,frame.row(y));
      else line.lineTo(x,frame.row(y));
    }
  }
  for(let lat=-75;lat<=75;lat+=15){
    const y=w.project(0,lat)[1],d=half*frame.parallel(y);
    line.moveTo(cx-d,frame.row(y));line.lineTo(cx+d,frame.row(y));
  }
  return line;
}

function transform(g,v){
  const scale=v.s*v.dpr;
  g.setTransform(scale,0,0,v.sy*v.dpr,-v.x0*scale,-v.y0*v.sy*v.dpr);
}

// Coastlines and political boundaries are projected as vectors. Only the
// decorative terrain layer needs to be sampled from the original grid.
export function paintGlobe(g,w,v,terrain){
  const {s,dpr,globe}=v,earth=w.earth,cx=(v.x0+v.x1)/2;
  g.setTransform(1,0,0,1,0,0);
  g.fillStyle='#102d46';g.fillRect(0,0,g.canvas.width,g.canvas.height);
  const clip=v.polar?new Path2D():geographicBox(globe,cx,cx-earth.width/2,cx+earth.width/2,earth.north,earth.south);
  if(v.polar)clip.arc(0,0,polarRadius(w,-15),0,2*Math.PI);
  transform(g,v);
  g.save();
  g.shadowColor='#030e18b3';g.shadowBlur=18*dpr;
  g.fillStyle='#153957';g.fill(clip);
  g.restore();
  g.save();g.clip(clip);
  drawOceanTexture(g,v,{Rpx:w.grid.R*s});
  transform(g,v);
  g.lineJoin='round';g.lineCap='round';
  g.lineWidth=.85/s;g.strokeStyle='rgba(153,195,220,.15)';
  g.stroke(gridLines(w,v));
  const land=new Path2D(),shapes=[];
  const north=v.polar?w.project(0,-15)[1]:globe.inverse(v.y0-16/s);
  const south=v.polar?earth.south:globe.inverse(v.y1+16/s);
  const visible=o=>o.outlineBounds[3]>=north&&o.outlineBounds[1]<=south;
  for(const o of w.neighbors){
    if(!visible(o))continue;
    const path=v.polar?polarPath(w,o):globePath(w,v,o);
    land.addPath(path);
    shapes.push([path,!v.polar&&o.poleRing!=null?globePath(w,v,o,true):path]);
  }
  g.save();
  g.shadowColor='#88c6d9a8';g.shadowBlur=10*dpr;
  g.fillStyle='#42545c';g.fill(land);g.restore();
  g.fillStyle='#42545c';g.strokeStyle='#aab5aa77';g.lineWidth=(v.polar?1.15:.86)/s;
  for(const [path,border] of shapes){g.fill(path);g.stroke(border)}
  if(terrain)drawTerrain(g,w,v,terrain);
  g.fillStyle='#3284b3';g.strokeStyle='#9ccdd3a6';g.lineWidth=.75/s;
  for(const lake of w.lakes){
    if(!visible(lake))continue;
    const path=v.polar?polarPath(w,lake):globePath(w,v,lake);
    g.fill(path,'evenodd');g.stroke(path);
  }
  g.restore();
  g.lineWidth=1/s;g.strokeStyle='rgba(197,193,158,.48)';g.stroke(clip);
}

function drawTerrain(g,w,v,terrain){
  const {canvas,x0,y0,y1,scale}=terrain;
  const {globe}=v,ratio=v.s*v.dpr,mid=(v.x0+v.x1)/2;
  // In a regional view that reaches the Southern Hemisphere, all of the
  // Russian artwork still lies on its native grid. A single blit suffices.
  if(!globe.mix){
    for(let turn=-1;turn<=1;turn++){
      const x=x0+turn*w.earth.width;
      if(x<v.x1&&x+canvas.width/scale>v.x0)g.drawImage(canvas,x,y0,canvas.width/scale,canvas.height/scale);
    }
    return;
  }
  const first=Math.max(0,Math.floor((globe.row(y0)-v.y0)*ratio));
  const end=Math.min(g.canvas.height,Math.ceil((globe.row(y1)-v.y0)*ratio));
  g.save();g.setTransform(1,0,0,1,0,0);
  let prev=globe.inverse(v.y0+first/ratio);
  for(let row=first;row<end;row++){
    const next=globe.inverse(v.y0+(row+1)/ratio);
    const dx=ratio*globe.parallel((prev+next)/2);
    const width=canvas.width*dx/scale;
    for(let turn=-1;turn<=1;turn++){
      const x=v.width*v.dpr/2+(x0+turn*w.earth.width-mid)*dx;
      if(x<g.canvas.width&&x+width>0){
        g.drawImage(canvas,0,(prev-y0)*scale,canvas.width,(next-prev)*scale,x,row,width,1);
      }
    }
    prev=next;
  }
  g.restore();
}
