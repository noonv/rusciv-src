import {paintBase} from './render/ground.js';
import {paintLabels} from './render/labels.js';
import {byMetric,colorFor} from './map.js';
import {metrics,num,scaleKind} from './data.js';
import {css} from './color.js';
import {distanceKm} from './world.js';

export function renderSnapshot(map,selected,pair,center=map.visibleCenter()){
  const {w,extent}=map,state={...map.state,selected,pair};
  // The card occupied the bottom or the left side of the screen. Centre
  // the exported view on the visible map, without exporting an empty strip.
  const [cx,cy]=center;
  const world=extent==='world'&&!pair&&!selected;
  // Keep the entire world in the PNG without the large empty margins of
  // a portrait phone or an ultrawide display.
  const W=world?Math.min(map.W,Math.ceil(w.earth.width*map.s/.96)):map.W;
  const H=world?Math.min(map.H,Math.ceil(map.fullFrame.height*map.s+Math.max(58,map.fullFrame.height*map.s*.055))):
    pair?Math.round(Math.min(map.H,Math.max(cy*2,5800*map.s+50))):map.H;
  const key=map.polar?'':state.lens,compact=W<800,footer=compact?(key?131:96):77;
  const dpr=Math.min(2,4500/Math.max(W,H+footer));
  const out=document.createElement('canvas');
  out.width=Math.round(W*dpr);out.height=Math.round((H+footer)*dpr);
  const g=out.getContext('2d'),v={...map.vp,dpr,width:W,height:H};
  v.x0+=(cx-W/2)/v.s;
  v.y0+=(cy-H/2)/v.sy;
  v.x1=v.x0+W/v.s;
  v.y1=v.y0+H/v.sy;
  paintBase(g,w,v,state);
  g.setTransform(dpr,0,0,dpr,0,0);
  paintLabels(g,w,v,state);
  g.fillStyle='#112334';g.fillRect(0,H,W,footer);
  g.fillStyle='#ccad72';g.fillRect(0,H,W,2);
  g.textBaseline='alphabetic';g.textAlign='left';
  g.font='bold 17px Georgia,serif';g.fillStyle='#f6d79e';
  const space=compact?W-32:W-(key?364:32);
  const visible=map.polar?[]:w.regions.filter(({outlineBounds:[x0,y0,x1,y1]})=>{
    const mid=(v.x0+v.x1)/2;
    return (v.globe?.row(y0)??y0)<v.y1&&(v.globe?.row(y1)??y1)>v.y0&&
      Math.abs(w.wrapX((x0+x1)/2,mid)-mid)*2<v.x1-v.x0+x1-x0;
  });
  const area=map.polar?'Антарктида':map.areaViews.get(extent)?.name||(v.global||!visible.length?'Карта мира':'');
  const title=pair?pair.map(c=>c.name).join(' и '):selected?.name;
  const heading=compact&&title?title+'   ·   RusCiv':(area||'Россия')+'  ·  2026'+(title?'   /   '+title:'')+'   ·   RusCiv';
  g.fillText(heading,16,H+25,space);
  g.font='13px Arial';g.fillStyle='#e2e8e4';
  const projection=map.polar?'Полярная проекция Ламберта':!v.globe?'Проекция Миллера':
    v.globe.mix===1||v.y0>=w.project(0,-20)[1]?'Equal Earth':'Equal Earth и проекция Миллера';
  let desc=key?metrics[key].slice(0,3).join('   ·   '):area?projection+'   ·   Natural Earth':'Население городов на 1 января 2025 года';
  if(pair&&!key){
    const [a,b]=pair.map(c=>c.type==='city'?c:c.center);
    const distance=num(distanceKm(a,b),0);
    const hours=b.utc-a.utc;
    desc=distance+(pair[0].type==='city'?' км по прямой':' км между центрами');
    if(Number.isFinite(hours))desc+='   ·   Б относительно А   '+(hours>0?'+':'')+hours+' ч';
  }
  g.fillText(desc,16,H+47,space);
  if(key){
    const rows=byMetric(w,key);
    const x=compact?16:W-330,y=H+(compact?57:16),width=compact?W-32:314;
    for(let i=0;i<10;i++){
      g.fillStyle=state.bin==null||i===state.bin?css(colorFor(i/9,key)):'#415363';
      g.fillRect(x+i*width/10,y,Math.ceil(width/10),10);
    }
    g.fillStyle='#f7e7c4';g.font='12px Arial';
    g.fillText(num(rows.at(-1)[key],2),x,y+27,width*.3);
    g.textAlign='right';g.fillText(num(rows[0][key],2),x+width,y+27,width*.3);
    g.textAlign='center';
    const middle=state.bin==null?scaleKind(key,rows):'Выделено · '+state.inRange.size;
    g.fillText(middle,x+width/2,y+27,width*.41);
    g.textAlign='left';
  }
  g.font='11px Arial';g.fillStyle='#b9c9d4';
  const note='Штриховка — территории из перечня РФ,';
  const status='международно признанные частью Украины.';
  if(!visible.some(r=>r.id>=84)){
    g.fillText('Границы и береговая линия показаны схематично.',16,H+footer-11,W-32);
  }else if(compact){
    g.fillText(note,16,H+footer-27,W-32);
    g.fillText(status+' Границы схематичны.',16,H+footer-11,W-32);
  }else g.fillText(note+' '+status+' Границы схематичны.',16,H+footer-10,W-32);
  return out;
}
