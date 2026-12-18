import {populationYears,observationYears} from './data.js';
import {makeGrid,hash01} from './hex.js';
import {parseHex,css,mix,shade} from './color.js';

export const FOREIGN=90;
// Overview label anchor, maximum label width (degrees) and bounds to zoom to.
// Antarctica has a dedicated polar view.
export const worldAreas=[
  ['north-america','Северная Америка',-104,47,63,[-168,7,-12,84]],
  ['south-america','Южная Америка',-59,-12,40,[-82,-56,-34,13]],
  ['antarctica','Антарктида',55,-74,111,[-180,-90,180,-58]],
  ['africa','Африка',15,11,42,[-19,-35,53,38]],
  ['australia','Австралия',134,-25,35,[110,-44,155,-10]],
  ['europe','Европа',15,49,32,[-12,35,43,71]],
  ['asia','Азия',88,34,41,[33,-8,154,73]]
].map(([id,name,lon,lat,span,bounds])=>({type:'area',id,name,lon,lat,span,bounds}));
export const isCapital=city=>city.name==='Москва';
export function cityPriority(c,people){
  return c.capital?1e9:people>=1e6?people+3e6:people+(c.center?1e6:0);
}
export const landName=['','Широколиственный лес','Тайга','Смешанный лес','Полупустыня','Степь','Лесотундра','Поля','Болота','Город','Тундра','Ледники'];
export const reliefName=['Равнина','Холмы','Горы','Снежные вершины'];
export const palettes=['#000000','#8ba950','#518d68','#749e57','#d0b266','#c4bb62','#adb775','#d8be62','#6fa695','#879674','#c9c197','#eaf2ef'].map(parseHex);
const kmRad=Math.PI/180;
export function distanceKm(a,b){
  const u=Math.sin((b.lat-a.lat)*kmRad/2),v=Math.sin((b.lon-a.lon)*kmRad/2);
  const h=u*u+Math.cos(a.lat*kmRad)*Math.cos(b.lat*kmRad)*v*v;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
}
function sampleRiver(line,project,local=false){
  const points=line.map(([x,y])=>project(x,y));
  // Keep the junctions fixed. The closely spaced Baltic control points
  // already describe the bends, so interpolate between them with a spline.
  const path=[];
  points.slice(1).forEach(([x,y],j)=>{
    const [a,b]=points[j],dx=x-a,dy=y-b,dist=Math.hypot(dx,dy);
    const steps=local?4:Math.ceil(dist/12);
    const [x0,y0]=points[j-1]||points[j],[x3,y3]=points[j+2]||points[j+1];
    for(let k=0;k<steps;k++){
      const t=k/steps;
      if(local){
        const change=t*t*(3-2*t),left=.5*t*(1-t)**2,right=.5*t*t*(t-1);
        path.push(a+dx*change+(x-x0)*left+(x3-a)*right,b+dy*change+(y-y0)*left+(y3-b)*right);
        continue;
      }
      const osc=(Math.sin(t*7+j)*5+Math.sin(k*1.6+j)*3)*Math.sin(t*Math.PI)/dist;
      path.push(a+t*dx-osc*dy,b+t*dy+osc*dx);
    }
  });
  return path.concat(points.at(-1));
}
// All thresholds are in CSS pixels. This also keeps small screens legible.
export function minPopulation(rpx){
  return rpx<4?500000:rpx<7?100000:rpx<11?70000:rpx<18?40000:rpx<30?20000:rpx<50?10000:0;
}
export function autoThreshold(settings,rpx){
  return settings.lens&&!settings.cityLens&&rpx<12?1e6:minPopulation(rpx);
}
export function okCity(c,filter){
  return filter==='auto'||(filter==='centers'?c.capital||c.center:c.population>=+filter);
}
export function cityVisible(c,settings,rpx){
  const {layers,filter,lens,cityLens}=settings;
  if(cityLens)return c[lens]!=null&&(!settings.inRange||settings.inRange.has(c));
  if(!layers.cities||!okCity(c,filter))return false;
  return filter!=='auto'||c.center||c.population>=autoThreshold(settings,rpx);
}
export function prepare(data) {
  const {grid:d,cities,regions,features,ports,neighbors,lakes}=data;
  const {owner,cover,relief,tint}=d,grid=makeGrid(d);
  const project=(lon,lat)=>{
    const u=lon-360*Math.floor((lon+180-d.central)/360);
    return [d.k*u*kmRad-d.x0,-d.k*d.stretch/d.miller*Math.asinh(Math.tan(lat*d.miller*kmRad))-d.y0];
  };
  const unproject=(x,y)=>{
    x+=d.x0;y+=d.y0;
    const lon=x/d.k/kmRad;
    const lat=Math.atan(Math.sinh(-y*d.miller/(d.k*d.stretch)))/(d.miller*kmRad);
    return [lon-360*Math.floor((lon+180)/360),lat];
  };
  const [west,north]=project(d.central-180,90);
  const worldWidth=2*Math.PI*d.k,south=project(0,-90)[1];
  const earth={west,east:west+worldWidth,north,south,width:worldWidth,height:south-north,
    x:west+worldWidth/2,y:(north+south)/2};
  // Return the copy of the longitude nearest the given view centre.
  const wrapX=(x,center=earth.x)=>x-worldWidth*Math.floor((x-center)/worldWidth+.5);
  const cityByCell=new Map();
  for(const [id,c] of cities.entries()){
    c.id=id;c.type='city';c.population=c.pop25??c.pop21??0;c.residents=c.pop25;c.census=c.pop21;c.district=regions[c.region-1].district;
    c.observations={};
    for(const entry of c.history.population){
      const metric=populationYears[entry[0]];
      if(metric){c[metric]=entry[1];c.observations[metric]=entry;}
    }
    for(const [key,year] of Object.entries(observationYears)){
      const observation=c.history[key]?.find(e=>e[0]===year);
      if(observation){c[key]=observation[1];c.observations[key]=observation;}
    }
    if(c.women!=null&&c.pop21)c.femalePct=100*c.women/c.pop21;
    if(c.pop21&&c.pop25)c.cityGrowth=100*(c.pop25/c.pop21-1);
    c.cell=grid.cellAt(c.x,c.y);
    c.capital=isCapital(c);
    c.priority=cityPriority(c,c.population);
  }
  cities.slice().sort((a,b)=>a.population-b.population).forEach(c=>cityByCell.set(c.cell,c));
  for (const [id,f] of features.entries()){
    f.id=id; f.type='feature';
    [f.x,f.y]=project(f.lon,f.lat);
    f.cell=grid.cellAt(f.x,f.y);
  }
  for(const [id,p] of ports.entries()){
    p.id=id;p.kind='t-port';p.type='port';
    [p.x,p.y]=project(p.lon,p.lat);
  }
  for(const area of [data.country,...regions]){
    if(area.ages24)[area.underPct,area.workingPct,area.olderPct]=area.ages24.map(n=>100*n/area.pop24);
  }
  for(const r of regions){
    r.type='region';r.cities=cities.filter(c=>c.region===r.id).sort((a,b)=>b.population-a.population);
    r.center=r.cities.find(c=>c.center)||r.cities[0];
    if(r.pop25){
      r.density=r.pop25/r.area;
      r.urbanPct=100*r.urban/r.pop25;
      r.growth=100*(r.pop25/r.pop24-1);
    }
    r.cells=[];
  }
  const water=owner.map(o=>o===0?1:o===91?3:0);
  const depth=water.map(t=>t===1?10:0);
  for(let n=1;n<10;n++){
    for(let i=0;i<grid.size;i++){
      if(depth[i]<=n)continue;
      for(let j=0;j<6;j++)if(depth[grid.neighbour(i,j)]===n-1){depth[i]=n;break;}
    }
  }
  // Elevation classes drive the sprite painter only. They are never exposed as height measurements.
  const elev=relief.map((v,i)=>[100,550,1500,2900][v]);
  const sea=['#4495bf','#4495bf','#347da9','#286890','#20577e','#1c4d72','#194568','#163e61','#15395b','#143757','#133655'].map(parseHex);
  const rgb=owner.map((o,i)=>{
    const h=hash01(i,54)-.5;
    if(water[i]){
      if(depth[i]===1)water[i]=2;
      return shade(sea[depth[i]],h*.019);
    }
    if(o===FOREIGN)return shade([66,80,78],h*.085+.026*Math.sin(i*.029));
    regions[o-1].cells.push(i);
    const base=palettes[cover[i]];
    const col=relief[i]===3?mix(base,[165,161,148],.8):relief[i]===2?mix(base,[149,140,109],.6):base;
    return shade(col,(tint[i]-8)*.015+h*.09);
  });
  // Position regional labels inside the thickest part of each region, away from islands.
  const queue=[],distance=new Uint16Array(grid.size);
  for(const r of regions){
    for(const i of r.cells){
      for(let d=0;d<6;d++){
        if(owner[grid.neighbour(i,d)]!==r.id){queue.push(i);distance[i]=1;break;}
      }
    }
  }
  for(const i of queue){
    for(let d=0;d<6;d++){
      const n=grid.neighbour(i,d);
      if(owner[n]!==owner[i]||distance[n])continue;
      distance[n]=distance[i]+1;queue.push(n);
    }
  }
  for(const r of regions){
    const x=r.cells.reduce((sum,i)=>sum+grid.cx(i),0)/r.cells.length;
    const y=r.cells.reduce((sum,i)=>sum+grid.cy(i),0)/r.cells.length;
    let best=-Infinity;
    for(const i of r.cells){
      const score=distance[i]-.16*Math.hypot(grid.cx(i)-x,grid.cy(i)-y)/grid.W;
      if(score>best){best=score;r.label=i;}
    }
  }
  // A few source polygons include an enclave. Draw smaller regions on top
  // and test them first for pointer interaction.
  const outlines=regions.slice().sort((a,b)=>a.cells.length-b.cells.length);
  for(const r of [...outlines,...neighbors,...lakes]){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const ring of r.rings)for(let i=0;i<ring.length;i+=2){
      const x=ring[i]/10,y=ring[i+1]/10;
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    }
    r.outlineBounds=[x0,y0,x1,y1];
  }
  const colors=rgb.map(c=>css(c));
  // Dense control points in the small Baltic basin do not imply a wide river.
  const balticWidths={'Преголя':6,'Неман':5,'Дейма':8,'Лава':8,'Анграпа':8,'Инструч':8};
  const rivers=Object.entries(data.rivers).map(([name,line])=>({
    name,pts:sampleRiver(line,project,!!balticWidths[name]),rank:balticWidths[name]??(line.length>16?1:line.length>9?3:5)
  }));
  const index=new Map();
  for(const c of cities.slice().sort((a,b)=>a.population-b.population))index.set(c.name.replaceAll(' ','-'),c);
  const routes={};
  const air=data.air.map(group=>({
    source:group.source,from:index.get(group.from),to:group.to.map(name=>index.get(name))
  }));
  for(const [type,lines] of Object.entries(data.routes)){
    routes[type]=lines.map(line=>line.split(' ').map(key=>{
      if(key.includes(',')) return project(...key.split(',').map(Number));
      const {x,y}=index.get(key);
      return [x,y];
    }));
  }
  return {grid,earth,wrapX,owner,water,relief,cover,colors,rgb,coverRGB:palettes,depth,cityByCell,cities,features,regions,country:data.country,neighbors,lakes,
    routes,ports,air,outlines,project,unproject,raw:{owner,elev,rivers},order:cities.slice().sort((a,b)=>b.priority-a.priority)};
}

export function outline(r,coast=false){
  const key=coast&&r.poleRing!=null?'coast':'path';
  if(!r[key]){
    const p=new Path2D();
    for(const [index,ring] of r.rings.entries()){
      // The two artificial corners at the South Pole close only the fill.
      const polar=index===r.poleRing;
      const end=ring.length-(polar?4:0);
      p.moveTo(ring[0]/10,ring[1]/10);
      for(let j=2;j<end;j+=2)p.lineTo(ring[j]/10,ring[j+1]/10);
      if(polar){
        if(coast)continue;
        // Extend just the fill beyond both clip edges to prevent a hairline
        // from antialiasing the artificial meridian on fractional pixels.
        const west=ring[0]/10,east=ring[end-2]/10,south=ring[end+1]/10;
        const extra=(east-west)/180;
        p.lineTo(east+extra,ring[1]/10);p.lineTo(east+extra,south);
        p.lineTo(west-extra,south);p.lineTo(west-extra,ring[1]/10);
      }
      p.closePath();
    }
    r[key]=p;
  }
  return r[key];
}
function shapeAt(shapes,x,y,isLake=false){
  for(const r of shapes){
    const [a,b,c,d]=r.outlineBounds;
    if(x<a||y<b||x>c||y>d)continue;
    let hit=false;
    for(const ring of r.rings){
      let inside=false;
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const xi=ring[i]/10,yi=ring[i+1]/10,xj=ring[j]/10,yj=ring[j+1]/10;
        if((yi>y)!==(yj>y)&&x<xi+(y-yi)*(xj-xi)/(yj-yi))inside=!inside;
      }
      if(inside)hit=isLake?!hit:true;
    }
    if(hit)return r;
  }
}
export function regionAt(w,x,y){
  x=w.wrapX(x);
  if(shapeAt(w.lakes,x,y,true))return;
  return shapeAt(w.outlines,x,y);
}
export function antarcticaAt(w,x,y){
  if(y<w.earth.y)return;
  if(shapeAt(w.neighbors,w.wrapX(x),y)?.poleRing!=null){
    return worldAreas.find(a=>a.id==='antarctica');
  }
}
