// The data grid and saved camera positions use Miller coordinates. Transform
// the view at small scales, keeping the original regional geometry intact.
const degree=Math.PI/180;
const A1=1.340264,A2=-.081106,A3=.000893,A4=.003796,M=Math.sqrt(3)/2;
const tables=new WeakMap();
const steps=8192;

// Equal Earth on a sphere, Šavrič, Patterson & Jenny (2018).
// https://doi.org/10.1080/13658816.2018.1504949
// Normalise the equator to the same width as the regional map.
function earthTable(w){
  if(tables.has(w))return tables.get(w);
  const {north,height,width,y}=w.earth;
  const offset=new Float64Array(steps+1),shrink=new Float64Array(steps+1);
  const southern=new Float64Array(steps+1);
  const radius=width/(2*Math.PI)*M*A1;
  for(let i=0;i<=steps;i++){
    const row=north+height*i/steps;
    const lat=w.unproject(0,row)[1]*degree;
    const p=Math.asin(M*Math.sin(lat)),p2=p*p,p6=p2*p2*p2;
    const h=p*(A1+A2*p2+p6*(A3+A4*p2));
    const derivative=A1+3*A2*p2+p6*(7*A3+9*A4*p2);
    offset[i]=y-radius*h-row;
    shrink[i]=A1*Math.cos(p)/derivative-1;
    // At regional scales keep the northern atlas grid. Ease into Equal
    // Earth between the equator and 20° S, so even a tall portrait view
    // or a free pan to Antarctica cannot bring back the Miller polar band.
    const t=Math.max(0,Math.min(1,-lat/(20*degree)));
    southern[i]=t*t*(3-2*t);
  }
  const result={offset,shrink,southern};
  tables.set(w,result);
  return result;
}

// A latitude corresponds to a horizontal line in both projections. The same
// lookup is used for painting, picking, dragging, zooming and the mini-map.
export function worldFrame(w,mix=1){
  const {north,height}=w.earth,{offset,shrink,southern}=earthTable(w);
  const step=height/steps;
  const value=(array,i)=>array[i]*(mix+(1-mix)*southern[i]);
  function sample(array,y){
    const t=Math.max(0,Math.min(steps,(y-north)/step)),i=Math.min(steps-1,Math.floor(t));
    const a=value(array,i);
    return a+(value(array,i+1)-a)*(t-i);
  }
  const row=y=>y+sample(offset,y);
  const parallel=y=>1+sample(shrink,y);
  const at=i=>north+i*step+value(offset,i);
  const top=at(0),bottom=at(steps);
  function inverse(h){
    if(h<=top)return north;
    if(h>=bottom)return north+height;
    let a=0,b=steps;
    while(b-a>1){
      const m=(a+b)>>1;
      if(at(m)<h)a=m;else b=m;
    }
    return north+(a+(h-at(a))/(at(b)-at(a)))*step;
  }
  return {mix,row,parallel,inverse,top,bottom,height:bottom-top};
}

export function screenPoint(w,v,x,y){
  const mid=(v.x0+v.x1)/2;
  const u=w.wrapX(x,mid);
  return [v.width/2+(u-mid)*v.s*(v.globe?.parallel(y)??1),
    ((v.globe?.row(y)??y)-v.y0)*v.sy];
}

export function mapPoint(w,v,x,y,constrain=false){
  const mid=(v.x0+v.x1)/2,half=w.earth.width/2;
  const h=v.y0+y/v.sy;
  if(v.globe&&!constrain&&(h<v.globe.top||h>v.globe.bottom))return;
  const row=v.globe?v.globe.inverse(h):h;
  const delta=(x-v.width/2)/(v.s*(v.globe?.parallel(row)??1));
  if(!constrain&&Math.abs(delta)>half)return;
  return [mid+(constrain&&v.globe?Math.max(-half,Math.min(half,delta)):delta),row];
}

// South-polar Lambert azimuthal equal-area coordinates. The zero meridian
// points up. There is only one point at the pole, with no meridian cut.
export function polarRadius(w,lat){
  return w.earth.width/Math.PI*Math.sin((90+lat)*degree/2);
}
export function southPoint(w,lon,lat){
  const r=polarRadius(w,lat);
  return [r*Math.sin(lon*degree),-r*Math.cos(lon*degree)];
}
export function southLocation(w,x,y){
  const r=Math.hypot(x,y);
  return [r?Math.atan2(x,-y)/degree:0,2*Math.asin(Math.min(1,r*Math.PI/w.earth.width))/degree-90];
}
