import {drawIcon} from '../icons.js';
import {drawTerrainGlyphs} from './art/terrain.js';
import {drawOceanTexture,drawRivers} from './art/water.js';
import {cityVisible,outline} from '../world.js';
import {drawCityTile,cityIsDot} from './art/city.js';
import {mix,css} from '../color.js';
import {hexAt} from './art/lod.js';
import {paintGlobe} from './globe.js';

function stroke(g,path,color,width){
  g.lineWidth=width;g.strokeStyle=color;g.stroke(path);
}
function routePath(points){
  const p=new Path2D();
  p.moveTo(...points[0]);
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i], [u,v]=points[i-1];
    const [a,b]=points[i-2]||points[i-1],[c,d]=points[i+1]||points[i];
    p.bezierCurveTo(u+(x-a)/8,v+(y-b)/8,x-(c-u)/8,y-(d-v)/8,x,y);
  }
  return p;
}
function routes(g,w,s,layers){
  g.save();
  g.lineJoin='round';g.lineCap='round';
  for(const kind of ['road','rail']){
    if(!layers[kind])continue;
    const rail=kind==='rail';
    const paths=w.routes[kind].map(routePath);
    const u=Math.min(3,Math.max(.54,s*2.7))/s;
    if(!rail)g.translate(1.7,-2.1);
    for(const p of paths){
      stroke(g,p,rail?'#38291fb3':'#654421d1',u*(rail?3.5:3.1));
      stroke(g,p,rail?'#e1c699':'#ffc675',u*(rail?1.95:1.75));
      if(rail){
        g.setLineDash([u*.9,2.4*u]);stroke(g,p,'#483426',u*2.7);g.setLineDash([]);
      }
    }
  }
  g.restore();
  if(layers.air){
    const drawn=new Set();
    g.save();
    for(const [i,group] of w.air.entries()){
      for(const to of group.to){
        const from=group.from;
        const id=[from.id,to.id].sort().join('-');
        if(drawn.has(id))continue;
        drawn.add(id);
        const dx=to.x-from.x,dy=to.y-from.y;
        const lx=from.x+dx/2,ly=from.y+dy/2;
        const k=dx>0?1:-1;
        const cx=lx+dy*.39*k,cy=ly-dx*.39*k;
        const p=new Path2D();
        p.moveTo(from.x,from.y);p.quadraticCurveTo(cx,cy,to.x,to.y);
        g.setLineDash([]);stroke(g,p,'#0e2939a6',3.3/s);
        const gold=i?'#9cf8f5':'#ffe6a4';
        g.setLineDash([6/s,3/s]);stroke(g,p,gold,1.6/s);g.setLineDash([]);
        g.save();
        g.translate((lx+cx)/2,(ly+cy)/2);
        g.beginPath();g.arc(0,0,9/s,0,7);g.fillStyle='#153040';g.fill();
        g.lineWidth=1/s;g.strokeStyle=gold;g.stroke();
        drawIcon(g,'t-airport',0,0,13/s,{color:gold});g.restore();
      }
    }
    g.restore();
  }
}
function visibleShapes(items,v){
  return items.filter(o=>{
    const [a,b,c,d]=o.outlineBounds;
    return a<v.x1+20&&b<v.y1+20&&c>v.x0-20&&d>v.y0-20;
  });
}
// Interpolate the decorative land-cover colours in map space. Only the
// optional grid uses flat hex fills. Neither layer changes vector borders.
const textures=new WeakMap();
function terrainTexture(w){
  if(textures.has(w))return textures.get(w);
  const {grid,owner,rgb}=w,step=grid.R/3;
  const canvas=document.createElement('canvas');
  const width=canvas.width=Math.ceil(grid.cols*grid.W/step);
  const height=canvas.height=Math.ceil(grid.rows*grid.H/step);
  const g=canvas.getContext('2d'),image=g.createImageData(width,height);
  const sums=new Float32Array(image.data.length);
  const reach=7;
  for(let i=0;i<grid.size;i++){
    if(owner[i]<=0||owner[i]>=90)continue;
    const cx=grid.cx(i)/step-.5,cy=grid.cy(i)/step-.5;
    const [red,green,blue]=rgb[i];
    for(let y=Math.max(0,Math.ceil(cy-reach));y<height&&y<cy+reach;y++){
      const dy=(cy-y)**2;
      for(let x=Math.max(0,Math.ceil(cx-reach));x<width&&x<cx+reach;x++){
        const d=1-((x-cx)**2+dy)/(reach*reach);
        if(d<=0)continue;
        const weight=d*d*d,p=4*(y*width+x);
        sums[p]+=red*weight;sums[p+1]+=green*weight;sums[p+2]+=blue*weight;
        sums[p+3]+=weight;
      }
    }
  }
  for(let p=0;p<sums.length;p+=4){
    const mass=sums[p+3];
    if(!mass)continue;
    for(let k=0;k<3;k++)image.data[p+k]=sums[p+k]/mass;
    image.data[p+3]=255*Math.min(1,mass*8);
  }
  g.putImageData(image,0,0);
  const result={canvas,width:width*step,height:height*step};
  textures.set(w,result);
  return result;
}
function terrainCells(w,v,extend){
  const grid=w.grid,R=grid.R;
  const {r0,c0,r1,c1}=grid.range(v.x0-2*R,v.y0-2*R,v.x1+2*R,v.y1+2*R);
  const home=[],fringe=[];
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    const i=r*grid.cols+c;
    if(w.owner[i]>0&&w.owner[i]<90)home.push(i);
    else if(extend)for(let j=0;j<6;j++){
      const n=grid.neighbour(i,j);
      if(w.owner[n]>0&&w.owner[n]<90){fringe.push([i,n]);break;}
    }
  }
  return {home,fringe};
}
function domesticLayer(w,v,settings){
  const {s,dpr}=v,previous=v.cache?.terrain;
  if(previous&&previous.dpr===dpr&&
     (previous.s===s||v.moving&&Math.abs(Math.log(s/previous.s))<.45))return previous;
  const x0=0,x1=w.earth.east,y0=w.earth.north,y1=w.earth.y;
  const scale=Math.min(3000/(x1-x0),Math.max(.085,s*dpr*1.35));
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil((x1-x0)*scale);canvas.height=Math.ceil((y1-y0)*scale);
  const g=canvas.getContext('2d');
  g.setTransform(scale,0,0,scale,-x0*scale,-y0*scale);
  paintSlice(g,w,{x0,x1,y0,y1,s,dpr:scale/s,domestic:true},settings);
  const layer={canvas,x0,y0,y1,scale,s,dpr};
  if(v.cache)v.cache.terrain=layer;
  return layer;
}

// The canvas may cross the cut in the Bering Strait. Include an optional
// margin for panning in the cache. Snapshots show a single revolution.
export function paintBase(g,w,v,settings,padding=0){
  if(v.globe||v.polar){
    const showRussia=!v.polar&&v.y0<w.earth.y&&(settings.layers.air||
      w.regions.some(r=>v.globe.row(r.outlineBounds[3])>v.y0-18/v.s));
    const terrain=showRussia?domesticLayer(w,v,settings):null;
    return paintGlobe(g,w,v,terrain);
  }
  const {s,sy,dpr,x0,x1,y0}=v,{west,east,north,width,height}=w.earth;
  const mid=(x0+x1)/2,half=width/2+padding/s;
  const left=Math.max(x0,mid-half),right=Math.min(x1,mid+half);
  g.setTransform(1,0,0,1,0,0);
  g.fillStyle='#102d46';g.fillRect(0,0,g.canvas.width,g.canvas.height);
  g.save();
  g.beginPath();
  g.rect((left-x0)*s*dpr,(north-y0)*sy*dpr,(right-left)*s*dpr,height*sy*dpr);
  g.clip();
  g.fillStyle='#153957';g.fillRect(0,0,g.canvas.width,g.canvas.height);
  drawOceanTexture(g,v,{Rpx:w.grid.R*s});
  for(let n=Math.floor((left-west)/width);n*width+west<right;n++){
    const dx=n*width;
    g.save();
    // Adjacent clips must meet on a device pixel boundary. Otherwise the
    // ocean shows through the middle of Umnak and the Antarctic ice sheet.
    const x=Math.round((dx+west-x0)*s*dpr),end=Math.round((dx+east-x0)*s*dpr);
    g.beginPath();g.rect(x,0,end-x,g.canvas.height);g.clip();
    g.setTransform(s*dpr,0,0,sy*dpr,(dx-x0)*s*dpr,-y0*sy*dpr);
    paintSlice(g,w,{...v,x0:Math.max(left-dx,west),x1:Math.min(right-dx,east)},settings);
    g.restore();
  }
  g.restore();
}
// Draw the statistics on true geographic polygons. Hexes are a texture
// under the border lines and can be switched on as a separate grid.
function paintSlice(g,w,v,settings){
  const {layers,lens,colors:theme,cityLens}=settings;
  const {grid}=w,{R}=grid;
  const {s,dpr,x0,y0,x1,y1}=v;
  const Rpx=R*s;
  const detail={s,Rpx,lens:!!lens};
  const regions=visibleShapes(w.outlines,v);
  const lakes=v.domestic?[]:visibleShapes(w.lakes,v);
  const {home,fringe}=terrainCells(w,v,layers.grid);
  const regionLens=lens&&!cityLens;
  const mask=new Path2D();
  for(const r of regions)mask.addPath(outline(r));
  g.lineCap='round';g.lineJoin='round';
  if(!v.domestic){
    const countries=visibleShapes(w.neighbors,v);
    const others=new Path2D();
    for(const o of countries)others.addPath(outline(o));
    const lines=new Path2D();
    for(let lon=-180;lon<180;lon+=10){
      const x=w.project(lon,0)[0];lines.moveTo(x,y0);lines.lineTo(x,y1);
    }
    for(let lat=-85;lat<=85;lat+=5){
      const y=w.project(0,lat)[1];lines.moveTo(x0,y);lines.lineTo(x1,y);
    }
    stroke(g,lines,'rgba(149,194,225,.09)',.78/s);
    g.save();
    g.shadowColor='#88c6d9a8';g.shadowBlur=10*dpr;
    g.fillStyle='#42545c';g.fill(others);
    g.restore();
    g.fillStyle='#42545c';
    for(const o of countries)g.fill(outline(o));
    for(const o of countries)stroke(g,outline(o,true),'#aab5aa5e',.86/s);
  }
  if(!regions.length&&!lakes.length&&!layers.air)return;
  g.save();
  g.fillStyle='#668d61';
  g.shadowColor='#7cc5edc7';g.shadowBlur=13*dpr;g.fill(mask);
  g.shadowColor='#0c2437';g.shadowBlur=4*dpr;g.fill(mask);
  g.restore();
  g.save();
  g.clip(mask);
  // Vector fill covers islands too small to hold a full hexagon.
  for(let j=regions.length-1;j>=0;j--){
    const r=regions[j];
    g.fillStyle=regionLens?css(theme[r.id]):cityLens?'#314652':w.colors[r.label];
    g.fill(outline(r));
  }
  const tile=new Path2D();
  hexAt(tile,0,0,R,1+.63/(Rpx*dpr));
  function fill(i,sample){
    const x=grid.cx(i),y=grid.cy(i);
    const color=w.rgb[sample];
    g.fillStyle=cityLens?css(mix(color,[33,56,72],.68)):w.colors[sample];
    g.translate(x,y);g.fill(tile);g.translate(-x,-y);
  }
  if(!regionLens&&layers.grid){
    for(const i of home)fill(i,i);
    for(const [i,n] of fringe)fill(i,n);
  }else if(!regionLens){
    const texture=terrainTexture(w);
    g.save();
    g.imageSmoothingEnabled=true;
    if(cityLens)g.globalAlpha=.32;
    g.drawImage(texture.canvas,0,0,texture.width,texture.height);
    g.restore();
  }
  if(!lens&&layers.terrain)drawTerrainGlyphs(g,home,w,detail);
  if(layers.grid){
    const mesh=new Path2D();
    for(const i of home)hexAt(mesh,grid.cx(i),grid.cy(i),R);
    stroke(g,mesh,'#16291560',.7/s);
  }
  if(layers.rivers)drawRivers(g,w,detail);
  if(layers.borders||lens){
    for(const r of regions){
      const path=outline(r);
      stroke(g,path,'rgba(26,38,33,.58)',(Rpx<6?1.1:1.75)/s);
      stroke(g,path,'rgba(255,230,158,.68)',(Rpx<6?.52:.83)/s);
    }
  }
  const disputed=regions.filter(o=>o.id>=84);
  if(disputed.length){
    const zone=new Path2D();
    for(const r of disputed)zone.addPath(outline(r));
    g.save();g.clip(zone);g.beginPath();
    const span=y1-y0+4*R;
    for(let x=x0-span;x<x1+R*2;x+=6/s){g.moveTo(x,y1+2*R);g.lineTo(x+span,y0-2*R);}
    g.strokeStyle='rgba(255,237,196,.46)';g.lineWidth=1.6/s;g.stroke();g.restore();
    g.setLineDash([4/s,3/s]);stroke(g,zone,'#ffecb5',1.8/s);g.setLineDash([]);
  }
  g.restore();
  // Outward halo on the silhouette only, so a border never depends on a tile edge.
  g.save();
  const outside=new Path2D();
  outside.rect(x0-10,y0-10,x1-x0+20,y1-y0+20);
  outside.addPath(mask);
  g.clip(outside,'evenodd');
  stroke(g,mask,'#11262fbd',3/s);
  stroke(g,mask,'#fce5a2',1.55/s);
  g.restore();
  for(const lake of lakes){
    const path=outline(lake);
    const color=lake.name.includes('залив')?'#235c80':'#3284b3';
    g.fillStyle=color;g.fill(path,'evenodd');
    stroke(g,path,'#9ccdd3a6',.8/s);
  }
  routes(g,w,s,layers);
  if(layers.cities&&!lens&&Rpx>=9){
    for(const i of home){
      const c=w.cityByCell.get(i);
      if(c&&!cityIsDot(c,Rpx)&&cityVisible(c,settings,Rpx))
        drawCityTile(g,c,c.x,c.y,Math.min(R*.8,29/s),{s,Rpx:Math.min(Rpx,36),stateColor:[217,158,76]});
    }
  }
}
