// Run with node --experimental-default-type=module tests/check.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {prepare,regionAt,antarcticaAt,distanceKm,minPopulation,autoThreshold,cityVisible,worldAreas} from '../web/js/world.js';
import {worldFrame,southPoint,southLocation,screenPoint,mapPoint} from '../web/js/projection.js';
import {searchIndex,normalize} from '../web/js/search.js';
import {metrics,cityMetric,groups,cityGroups,topValues,fmt,scaleKind,bandPosition,sources,metricSources,setPeriod,priceMate,periodName} from '../web/js/data.js';
import {byMetric,colorFor,ranksFor} from '../web/js/map.js';
import {emblem,cityCount} from '../web/js/render/labels.js';
import {hasIcon} from '../web/js/icons.js';

const w=prepare(JSON.parse(readFileSync(new URL('../web/data/atlas.json',import.meta.url))));
const entities=[...w.regions,...w.cities,...w.ports,...w.features];
const find=searchIndex(entities,w.regions);
assert.equal(entities.length,1273);
assert.equal(new Set(entities.map(o=>o.type+'-'+o.id)).size,entities.length);
for(const obj of entities) {
  assert.ok(find(obj.name).includes(obj),'Search for '+obj.type+' '+obj.name);
  if(obj.type==='region'){
    assert.ok(find(obj.fullName).includes(obj),obj.fullName);
    assert.ok(obj.cells.length>0&&obj.cells.includes(obj.label),obj.name);
    assert.equal(obj.center.region,obj.id);
    assert.equal(obj.center.center,1);
    assert.deepEqual(obj.cities.map(c=>c.population),obj.cities.map(c=>c.population).sort((a,b)=>b-a));
    continue;
  }
  const [x,y]=w.project(obj.lon,obj.lat);
  const [lon,lat]=w.unproject(x,y);
  assert.ok(Math.abs(lat-obj.lat)<1e-8 && Math.abs(lon-obj.lon)<1e-8,obj.name);
  assert.ok(Math.hypot(x-obj.x,y-obj.y)<.008,obj.name);
  if(obj.type!=='city')continue;
  const region=w.regions[obj.region-1];
  assert.ok(find(obj.name+' '+region.name).includes(obj),obj.name);
  assert.equal(regionAt(w,obj.x,obj.y)?.id,region.id,'Граница региона у города '+obj.name);
  assert.ok(!obj.population||cityCount(obj.population),obj.name);
}
const moscow=find('Москва')[0],spb=find('спб')[0];
assert.equal(Math.round(distanceKm(moscow,spb)),634);
assert.equal(distanceKm(moscow,moscow),0);
assert.equal(distanceKm(moscow,spb),distanceKm(spb,moscow));
assert.equal(find('спб')[0].name,'Санкт-Петербург');
assert.equal(find('екб')[0].name,'Екатеринбург');
assert.equal(find('ХМАО')[0].name,'Ханты-Мансийский АО');
assert.equal(find('город Калининград')[0].type,'city');
assert.equal(find('благовещенск башкортостан')[0].region,w.regions.find(r=>r.name==='Башкортостан').id);
assert.equal(normalize('Орёл — город!'),'орелгород');
assert.equal(find('абвгдежзийъ').length,0);
console.log('Геометрия, области выбора и поиск по',entities.length,'объектам проверены.');

const state={layers:{cities:true},filter:'auto',lens:'',cityLens:false};
const count=(px,params=state)=>w.cities.filter(c=>cityVisible(c,params,px)).length;
for(const [radius,threshold,total] of [[3,5e5,93],[4,1e5,182],[7,7e4,241],[11,4e4,378],[18,2e4,661],[30,1e4,912],[50,0,1133]]){
  assert.equal(minPopulation(radius),threshold);
  assert.equal(count(radius),total);
  if(radius>3)assert.ok(minPopulation(radius-.0001)>threshold);
  assert.equal(count(radius,{...state,filter:'centers'}),89);
  assert.equal(count(radius,{...state,filter:'1000000'}),16);
  assert.equal(count(radius,{...state,filter:'0'}),1133);
  assert.equal(count(radius,{...state,layers:{cities:false}}),0);
}
assert.equal(autoThreshold({...state,lens:'living'},11.99),1e6);
assert.equal(autoThreshold({...state,lens:'living'},12),4e4);
const price={...state,cityLens:true,lens:'rent'};
assert.equal(count(3,price),201);
assert.equal(count(50,{...price,inRange:new Set([find('Москва')[0]])}),1);
assert.equal(w.order[0].name,'Москва');
assert.ok(w.order.slice(0,16).every(c=>c.population>=1e6));
console.log('Пороги, фильтры, приоритет городов и отбор по цене проверены.');

const regionKeys=groups.flatMap(g=>g[1]),cityKeys=cityGroups.flatMap(g=>g[1]);
assert.deepEqual(ranksFor([4,3,3,1].map(score=>({score})),'score'),[1,2,2,4]);
const rents=byMetric(w,'rent');
assert.equal(ranksFor(rents,'rent')[rents.indexOf(find('Калининград')[0])],42);
const keys=[...regionKeys,...cityKeys];
assert.equal(fmt('basket',3.06),'3,06 набора');
assert.equal(fmt('meanAge',41.3),'41,3 года');
assert.equal(regionKeys.length,47);
assert.equal(cityKeys.length,36);
assert.deepEqual([...keys].sort(),Object.keys(metrics).sort());
assert.equal(keys.filter(k=>metrics[k][2].includes('2026')).length,51);
assert.ok(Object.keys(topValues).every(k=>regionKeys.includes(k)));
for(const key of keys){
  const [label,unit,period,icon,color,definition]=metrics[key];
  assert.ok([label,unit,period,definition].every(v=>v.trim().length),key);
  assert.ok(hasIcon(icon)&&/^#[0-9a-f]{6}$/i.test(color),key);
  assert.equal(cityMetric(key),cityKeys.includes(key));
  assert.ok(metricSources(key).length>0,'Missing source for '+key);
  const rows=byMetric(w,key);
  assert.ok(rows.length>1&&rows.length<=(cityMetric(key)?1133:89),key);
  assert.equal(fmt(key,null),'нет данных');
  assert.ok(scaleKind(key,rows),key);
  let prev=Infinity,lastPosition=Infinity;
  for(const row of rows){
    const value=row[key];
    assert.ok(Number.isFinite(value)&&value<=prev,key);
    const pos=bandPosition(key,row,rows);
    assert.ok(pos>=-1e-9&&pos<=1+1e-9&&pos<=lastPosition,key);
    assert.ok(colorFor(pos,key).every(v=>v>=0&&v<=255),key);
    if(key==='basket')assert.match(fmt(key,value),/ набор(а|ов)?$/);
    else if(key==='meanAge')assert.match(fmt(key,value),/ (год|года|лет)$/);
    else assert.ok(fmt(key,value).includes(unit),key);
    prev=value;lastPosition=pos;
  }
}
for(const k of [...w.features.map(f=>emblem(f.kind)),'layers','help','book','share','close','search','d-government-plaza','terrain','l-developed','t-port','t-airport'])assert.ok(hasIcon(k),k);
for(const [name,description,url] of sources){
  assert.ok(name && description && new URL(url).protocol==='https:',name);
}
for(const [key,mate] of Object.entries(priceMate)){
  assert.equal(priceMate[mate],key);
  assert.notEqual(cityMetric(key),cityMetric(mate));
  assert.deepEqual(metrics[key],metrics[mate]);
  if(!cityMetric(key))assert.ok(Number.isFinite(w.country[key]));
}
for(let n=1;n<=9;n++){
  assert.equal(setPeriod(w,n),n);
  for(const key of ['industry','build']){
    assert.equal(metrics[key][2],periodName(n));
    const data=byMetric(w,key);
    assert.equal(data.length,85);
    for(const obj of data){
      assert.equal(obj[key],obj.series[key][n-1]);
      assert.ok(Number.isFinite(bandPosition(key,obj,data)));
    }
  }
}
assert.equal(setPeriod(w,-1),9);
assert.equal(setPeriod(w,1.2),9);
assert.equal(topValues.industry,'66,1 трлн ₽');
console.log('Все показатели проверены —',keys.length+'. Проверены шкалы, 9 периодов, значки и адреса источников.');

import {populationYears,populationYear,observationYears,priceKeys} from '../web/js/data.js';
import {figureCounts,profileState,cityDossier,historyRows,approximate,observationLabel,workforce,occupations,chartReadout} from '../web/js/profiles.js';
import {countryView,continentView,Atlas} from '../web/js/map.js';

// Check geographic coordinates rather than the centre of an illustration tile.
const kaliningrad=find('Калининград')[0];
assert.ok(kaliningrad.x<moscow.x&&kaliningrad.y>moscow.y&&kaliningrad.y-moscow.y<140);
assert.equal(regionAt(w,...w.project(20.5073,54.7075)).name,'Калининградская область');
assert.equal(regionAt(w,...w.project(20.92,55.02)),undefined,'Curonian Lagoon');
assert.equal(regionAt(w,...w.project(20.03,54.58)),undefined,'Vistula Lagoon');
assert.equal(regionAt(w,...w.project(20.45,53.79)),undefined,'Poland');
assert.equal(regionAt(w,...w.project(22.5,55.8)),undefined,'Lithuania');
assert.ok(w.project(179.99,66)[0]<w.project(-179.99,66)[0]);
const locate=searchIndex([...entities,...worldAreas],w.regions);
assert.deepEqual(locate('Америка').map(o=>o.id),['north-america','south-america']);
assert.equal(locate('Антарктида')[0].id,'antarctica');
const {earth}=w;
const fullFrame=worldFrame(w);
assert.ok(Math.abs(earth.width/fullFrame.height-2.05458)<.00001);
assert.equal(antarcticaAt(w,...w.project(55,-74))?.id,'antarctica');
assert.equal(antarcticaAt(w,...w.project(-85,-62)),undefined);
// Compare the drawn area with an independent spherical area calculation
// on the same rings (longitude and sine of latitude). This catches a return
// of the enlarged polar strip even when all individual coordinate tests pass.
function antarcticShare(transform){
  let land=0,antarctic=0;
  for(const object of [...w.regions,...w.neighbors])for(const ring of object.rings){
    const vertex=i=>transform(ring[i]/10-earth.x,ring[i+1]/10);
    let [x,y]=vertex(ring.length-2),twiceArea=0;
    for(let i=0;i<ring.length;i+=2){
      const [a,b]=vertex(i);
      twiceArea+=x*b-y*a;
      x=a;y=b;
    }
    land+=Math.abs(twiceArea);
    if(object.poleRing!=null)antarctic+=Math.abs(twiceArea);
  }
  return antarctic/land;
}
const spherical=antarcticShare((x,y)=>[x,Math.sin(w.unproject(0,y)[1]*Math.PI/180)]);
const original=antarcticShare((x,y)=>[x,y]);
const projected=antarcticShare((x,y)=>[x*fullFrame.parallel(y),fullFrame.row(y)]);
assert.ok(projected>.07&&projected<.10&&Math.abs(projected-spherical)<.0001);
assert.ok(projected<original*.23);
console.log('Доля Антарктиды по площади контуров на карте, % —',
  (original*100).toFixed(2),'→',(projected*100).toFixed(2),'(сфера — '+(spherical*100).toFixed(2)+').');
for(const mix of [0,.25,.5,.75,1]){
  const frame=worldFrame(w,mix);
  for(let lat=-90;lat<=90;lat++){
    const [,y]=w.project(0,lat);
    assert.ok(Math.abs(frame.inverse(frame.row(y))-y)<1e-6);
    if(lat<=-60){
      assert.equal(frame.row(y),fullFrame.row(y));
      assert.equal(frame.parallel(y),fullFrame.parallel(y));
    }
    if(lat>=0&&mix===0){
      assert.equal(frame.row(y),y);
      assert.equal(frame.parallel(y),1);
    }
  }
}
const [cape]=w.project(-169.65,66.1),[alaska]=w.project(-168.1,65.6);
assert.ok(cape>earth.east-90&&alaska<earth.west+40);
assert.ok(w.wrapX(alaska,cape)>cape&&w.wrapX(alaska,cape)-cape<100);
assert.equal(regionAt(w,kaliningrad.x-earth.width,kaliningrad.y)?.id,kaliningrad.region);
for(let lat=-90;lat<=90;lat+=5)for(let lon=-180;lon<180;lon+=5){
  const [x,y]=w.project(lon,lat);
  assert.ok(x>=earth.west&&x<=earth.east&&y>=earth.north&&y<=earth.south);
  const [a,b]=w.unproject(x,y);
  assert.ok(Math.abs(lat-b)<1e-8&&Math.abs(lon-a)<1e-8);
  if(lat<=-15){
    const [u,v]=southLocation(w,...southPoint(w,lon,lat));
    assert.ok(Math.abs(v-lat)<1e-8&&(lat===-90||Math.abs(lon-u)<1e-8));
  }
}
const camera=Object.assign(Object.create(Atlas.prototype),{w,state:{},canvas:{},redraw(){}});
globalThis.window={devicePixelRatio:1};
for(const [width,height] of [[320,510],[390,740],[780,966],[1366,702],[1600,894],[1920,1014],[2560,660],[3440,1374]]){
  Object.assign(camera.canvas,{clientWidth:width,clientHeight:height});
  camera.resize();
  for(const id of ['russia','eurasia',...worldAreas.map(a=>a.id),'world']){
    camera.reset(id);
    assert.equal(camera.extent,id);
    // Both coasts, the Canadian Arctic, eastern Greenland and Cape Horn
    // must fit even on a narrow phone. The polar view fits the entire coast.
    const extremes={
      'north-america':[[-168.1,65.6],[-12.3,81.4],[-72,83.2],[-79,7.3]],
      'south-america':[[-81.3,-4.6],[-34.8,-7.2],[-71.6,12.4],[-67.3,-55.97]],
      'antarctica':[[-63,-64],[-67,-70],[-45,-80],[0,-90],[175,-77],[95,-70]]
    };
    for(const coords of extremes[id]||[]){
      const v=camera.vp,[x,y]=v.polar?southPoint(w,...coords):w.project(...coords);
      const row=v.globe?.row(y)??y;
      assert.ok(x>=v.x0&&x<=v.x1&&row>=v.y0&&row<=v.y1,[id,width,height,...coords].join(' '));
    }
    if(id==='antarctica'){
      const v=camera.vp;
      assert.ok(v.polar&&!v.global&&Math.abs(v.x0+v.x1)+Math.abs(v.y0+v.y1)<1e-8);
      for(const ring of w.neighbors.find(r=>r.poleRing!=null).rings){
        for(let i=0;i<ring.length;i+=2){
          const [x,y]=southPoint(w,...w.unproject(ring[i]/10,ring[i+1]/10));
          assert.ok(x>v.x0&&x<v.x1&&y>v.y0&&y<v.y1);
        }
      }
    }
    if(extremes[id]||id==='world'){
      Object.assign(camera.canvas,{clientWidth:height,clientHeight:width});
      camera.resize();
      assert.equal(camera.extent,id);
      Object.assign(camera.canvas,{clientWidth:width,clientHeight:height});
      camera.resize();
      assert.equal(camera.extent,id);
    }
  }
  const v=camera.vp;
  assert.ok(v.global&&v.x0<=earth.west&&v.x1>=earth.east&&v.y0<=v.globe.top&&v.y1>=v.globe.bottom);
  assert.equal(v.globe.mix,1);
  assert.equal(mapPoint(w,v,0,0),undefined);
  for(let lat=-85;lat<=85;lat+=5)for(let lon=-180;lon<180;lon+=20){
    const [x,y]=w.project(lon,lat);
    const [a,b]=mapPoint(w,v,...screenPoint(w,v,x,y));
    assert.ok(Math.hypot(x-a,y-b)<1e-6);
  }
  assert.ok(camera.worldZoom<camera.continentZoom&&camera.continentZoom<1);
  const anchor=[width*.41,height*.57];
  const point=(p=anchor)=>mapPoint(w,camera.vp,...p);
  const [ax,ay]=point();
  camera.zoomAt(1.13,...anchor);
  assert.ok(Math.hypot(point()[0]-ax,point()[1]-ay)<1e-6);
  const end=[anchor[0]+14,anchor[1]-7];
  camera.zoomAt(1.24,...anchor,...end);
  assert.ok(Math.hypot(point(end)[0]-ax,point(end)[1]-ay)<1e-6);
  camera.zoomAt(.1,...end,...anchor);
  assert.equal(camera.extent,'world');
  camera.zoomAt(1.5,...screenPoint(w,camera.vp,...w.project(55,-74)));
  assert.equal(camera.extent,'antarctica');
  camera.zoomAt(1.5);
  assert.ok(camera.polar&&!camera.extent);
  camera.zoomAt(1/1.5);
  assert.equal(camera.extent,'antarctica');
  camera.zoomAt(.8);
  assert.equal(camera.extent,'world');
  camera.go(earth.east+17,earth.y,2);
  assert.ok(Math.abs(camera.x-earth.west-17)<1e-6);
  camera.go(earth.west-17,earth.y,2);
  assert.ok(Math.abs(camera.x-earth.east+17)<1e-6);
}
delete globalThis.window;
console.log('Проверены карта мира, поиск материков, масштаб и переход между Аляской и Чукоткой.');
for(const [lon,lat] of [[-9.5,38.8],[141,45],[104,1.3],[112,-8],[0,71],[-169,66]]){
  const [x,y]=w.project(lon,lat);
  assert.ok(Math.abs(x-continentView.x)<continentView.width/2&&Math.abs(y-continentView.y)<continentView.height/2);
}
for(const c of w.cities){
  assert.ok(Math.abs(c.x-countryView.x)<countryView.width/2&&Math.abs(c.y-countryView.y)<countryView.height/2,c.name);
}
const sample={w,state:{},invalidate(){}};
for(const [year,k] of Object.entries(populationYears)){
  assert.equal(populationYear(k),Number(year));
  Atlas.prototype.setLens.call(sample,k);
  assert.equal(sample.state.labelOrder.length,byMetric(w,k).length);
  assert.equal(sample.state.labelOrder[0].name,'Москва');
  for(const c of w.cities){
    const value=c.history.population.find(r=>r[0]===+year);
    assert.equal(c[k]??null,value?.[1]??null);
    assert.equal(!!approximate(c,k),value?.[2]==='rounded');
  }
}
assert.equal(populationYear('rent'),null);
assert.equal(Object.keys(priceMate).length,priceKeys.length*2);
assert.equal(approximate(kaliningrad,'pop1959'),'≈ ');
assert.equal(approximate(kaliningrad,'residents'),'');
assert.equal(kaliningrad.pop1959,203600);
assert.equal(byMetric(w,'netPay').length,100);
assert.equal(byMetric(w,'employees').length,179);
assert.equal(byMetric(w,'femalePct').length,1009);
assert.equal(byMetric(w,'labour').length,85);
assert.ok(!('employees' in find('Великие Луки')[0]),'Historical records must not leak into a later ranking');
const municipality=w.cities.find(c=>c.observations.employees?.[2]==='district');
assert.equal(observationLabel(municipality,'employees'),'Городской округ');
const seriesDump=historyRows(kaliningrad,w.regions[kaliningrad.region-1]);
assert.ok(seriesDump.some(r=>r[4]===1959&&r[5]==='203600'&&r[7]==='да'));
assert.equal(seriesDump.length,1+Object.values(kaliningrad.history).flat().length);
assert.ok(seriesDump.some(r=>r[4]===2026&&r[5]==='99228,7'&&r[6]==='I полугодие'));
assert.match(chartReadout(kaliningrad,'population',1979),/≈ \+/);
assert.match(chartReadout({history:{pay:[[2010,200],[2015,300,'district']]}},'pay',2015),/Изменился охват/);
assert.equal(profileState(kaliningrad,{section:'constructor',series:'toString',year:1990}).section,'people');
assert.equal(profileState(kaliningrad,{section:'history',series:'pay',year:2015}).year,2015);
assert.equal(profileState(kaliningrad,{section:'history',series:'pay',year:2026}).year,null);
assert.deepEqual(figureCounts([0,0,0]),[0,0,0]);
assert.deepEqual(figureCounts([1,1,1]),[7,7,6]);
assert.deepEqual(figureCounts([0,3,7]),[0,6,14]);
assert.ok(occupations(w.country,'women').includes('Женщины'));
const helpers={metricButton:k=>metrics[k][0],action:(_,value)=>value,objKey:c=>c.id};
const checkHtml=(html,name)=>{
  assert.doesNotMatch(html,/NaN|undefined|\[object Object\]|Infinity|href="undefined"/,name);
};
for(const r of w.regions){
  checkHtml(workforce(r),r.name);
  if(r.ages24)assert.ok(Math.abs(r.underPct+r.workingPct+r.olderPct-100)<1e-8);
}
for(const c of w.cities){
  for(const [key,y] of Object.entries(observationYears)){
    assert.equal(c[key],c.history[key]?.find(r=>r[0]===y)?.[1]);
  }
  const render=raw=>cityDossier(c,w.regions[c.region-1],w.country,profileState(c,raw),helpers,()=>c.name);
  checkHtml(render({section:'people'}),c.name);
  checkHtml(render({section:'work'}),c.name);
  for(const series of Object.keys(c.history)){
    const html=render({section:'history',series});
    checkHtml(html,c.name+' · '+series);
    assert.equal((html.match(/data-point="/g)||[]).length,c.history[series].length);
  }
}
console.log('Проверены восемь лет на карте, доступные показатели и история всех городов.');
