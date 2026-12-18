import {prepare,landName,reliefName,autoThreshold,cityVisible,distanceKm,worldAreas} from './world.js';
import {svgIcon} from './icons.js';
import {Atlas,countryView,byMetric,ranksFor,clamp,colorFor} from './map.js';
import {mapPoint,southLocation} from './projection.js';
import {num,metrics,topValues,groups,fmt,sources,metricSources,cityMetric,cityGroups,bandPosition,scaleKind,months,periodName,setPeriod,priceMate,populationYear} from './data.js';
import {emblem} from './render/labels.js';
import {areaAges,bindFigures,cityDossier,profileState,populationTimeline,observationLabel,approximate,historyRows,chartReadout,highlightFigures,occupations,employerJobs,nationalJobs,labourStats,workforce} from './profiles.js';
const $=q=>document.querySelector(q);
const custom={
  fit:'M4 10V4H10 M14 4H20V10 M20 14V20H14 M10 20H4V14 M7 12H17 M12 7V17',
  lens:'M2 12Q12 -3 22 12Q12 27 2 12Z M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12Z',
  chart:'M3 20H21 M6 16V10H8V16Z M12 16V4H14V16Z M18 16V8H20V16Z',
  camera:'M3 7H7L9 4H15L17 7H21V20H3Z M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13Z',
  arrow:'M9 5L16 12L9 19',back:'M15 5L8 12L15 19'
};
const icon=(id,size=19)=>custom[id]?'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+custom[id]+'"/></svg>':svgIcon(id,{size});
for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-label',b.lastElementChild.textContent.trim());
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon,el.closest('#tools')?21:18);
function drawStats(){
  $('#stats').innerHTML=Object.entries(topValues).map(([k,val])=>{
    const [name,,date,glyph,color]=metrics[k];
    const stamp=k==='pop25'?'2025':k==='industry'?month+' мес.':'I кв.';
    return '<button data-report="'+k+'" title="'+name+' · '+date+'"><i style="color:'+color+'">'+icon(glyph,28)+'</i><span><strong>'+val+'</strong><small>'+name+'<em>'+stamp+'</em></small></span></button>';
  }).join('');
}
const canvas=$('#map'),panel=$('#panel'),mini=$('#mini'),search=$('#search'),results=$('#results'),legend=$('#legend'),tip=$('#tip');
const data=globalThis.RUSCIV_DATA||await fetch('data/atlas.json').then(r=>r.json()).catch(()=>{
  $('#loading').textContent='Не удалось загрузить данные. Откройте автономный файл RusCiv.html или запустите локальный сервер.';
  throw new Error('Нет данных');
});
const w=prepare(data),map=new Atlas(w,canvas,mini),state=map.state;
let month=setPeriod(w,months.length);
drawStats();
bindFigures(panel);
$('#loading').hidden=true;
function resizeMap(){
  const width=map.W,height=map.H;
  if(width===canvas.clientWidth&&height===canvas.clientHeight&&map.dpr===Math.min(window.devicePixelRatio||1,2))return;
  map.resize();
  if(state.selected?.type==='city')panel.style.setProperty('--head-height',panel.querySelector('.head').offsetHeight+'px');
  if(width!==map.W||height!==map.H){
    if(state.pair)placePair();
    else if(state.selected||state.highlight)map.focus(state.selected||state.highlight,available());
  }
}
window.addEventListener('resize',resizeMap);
// Some embedded browsers deliver the rotation before resuming resize events.
window.screen?.orientation?.addEventListener?.('change',resizeMap);
$('#plus').onclick=()=>map.zoomAt(1.5);
$('#minus').onclick=()=>map.zoomAt(1/1.5);
const extents=['russia','eurasia','world'];
function overview(id='russia'){show('');map.reset(id);}
$('#reset').onclick=()=>overview();
for(const id of extents)$('#'+id).onclick=()=>overview(id);
const reserved=['#tools','#extents','#zoom','#miniFrame','#corner','#panel','#legend'].map($);
map.reserved=()=>{
  const canvasTop=canvas.getBoundingClientRect().top;
  return reserved.filter(el=>el.offsetWidth).map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return {x:x+width/2,y:y-canvasTop+height/2,w:width+10,h:height+10};
  });
};
map.onlayout=()=>{
  const [cx,cy]=map.visibleCenter(),v=map.vp;
  const location=x=>{
    const [lon,lat]=map.polar?southLocation(w,v.x0+x/v.s,v.y0+cy/v.sy):w.unproject(...mapPoint(w,v,x,cy,true));
    return {lon,lat};
  };
  const pxKm=1/distanceKm(location(cx-.5),location(cx+.5));
  const length=[.2,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(x=>x*pxKm<=Math.min(125,map.W*.29)).at(-1)||.2;
  const extent=map.extent;
  canvas.classList.toggle('worldView',v.global||v.polar);
  canvas.classList.toggle('southView',v.polar);
  const padding=(map.H-map.fullFrame.height*map.s)/2;
  const hint=$('#worldHint');
  hint.hidden=extent!=='world'||!panel.hidden||!legend.hidden||!state.layers.geography||padding<176;
  if(!hint.hidden)hint.style.top=(map.H-padding+40)+'px';
  for(const id of extents)$('#'+id).setAttribute('aria-pressed',String(extent===id));
  $('#scale').title='Горизонтальный масштаб в центре карты';
  $('#scale').hidden=!(pxKm>0&&length*pxKm<=125);
  $('#scale').style.width=($('#scale').hidden?0:length*pxKm)+'px';$('#scale').textContent=num(length)+' км';
  const info=$('#filterInfo');
  if(info){
    const rpx=map.s*w.grid.R,min=autoThreshold(state,rpx);
    const count=w.cities.filter(c=>cityVisible(c,state,rpx)).length;
    const message=state.cityLens?'Городская линза отбирает точки по наличию данных и выделенному диапазону.':!state.layers.cities?'Слой городов отключён.':
      state.filter!=='auto'?'Действует выбранный фильтр.':min?'На этом масштабе отобраны центры регионов и города от '+num(min)+' жителей.':'Сейчас нет порога численности.';
    info.textContent=message+' Подходят по всей карте — '+num(count)+'. Подписи появляются, если хватает места.';
  }
};
const tools={pair:['Сопоставление','chart'],transport:['Порты и авиалинии','t-port'],layers:['Слои карты','layers'],lenses:['Линзы','lens'],reports:['Советники','chart'],guide:['Альманах','book'],help:['Управление','help'],country:['Россия · 2026','d-government-plaza'],share:['Поделиться','share'],explore:['Сравнение','chart']};
const layers={cities:'Города',names:'Названия городов',values:'Население на плашках',geography:'Географические подписи',borders:'Границы регионов',grid:'Сетка гексов',terrain:'Рельеф и растительность',rivers:'Реки',wonders:'Достопримечательности',ports:'Морские порты',air:'Авиалинии',rail:'Железные дороги',road:'Автомагистрали'};
const kind={port:'Морской порт',city:'Город',region:'Субъект РФ',feature:'Достопримечательность'};
const disputed='Штриховка обозначает территории, включённые в российский перечень субъектов и международно признанные частью Украины. На общем плане международно признанная граница выделена пунктиром. Карта не отражает фактический контроль.';
const objKey=obj=>obj.type+'-'+obj.id;
const all=[...w.regions,...w.cities,...w.features,...w.ports];
const entities=new Map(all.map(c=>[objKey(c),c]));
function objectIcon(c){
  if(c.type==='port')return 't-port';
  if(c.type==='feature')return emblem(c.kind);
  return c.type==='city'?'l-developed':'terrain';
}
function population(c){return (c.rounded?'≈ ':'')+num(c.population)+' чел.';}
function subtitle(c){
  if(c.type==='city')return w.regions[c.region-1].name+(c.population?' · '+population(c):'');
  if(c.type==='port')return c.basin+' бассейн · '+num(c.cargo)+' млн т';
  if(c.type==='feature')return kind.feature;
  return c.kind+(c.district?' · '+c.district+' округ':'');
}
function item(c,label=subtitle(c),value='',extra=''){
  return '<button class="item" data-entity="'+objKey(c)+'" '+extra+'>'+icon(objectIcon(c),19)+'<span><b>'+c.name+'</b><small>'+label+'</small></span>'+(value?'<strong>'+value+'</strong>':icon('arrow',15))+'</button>';
}
function row(name,value){return '<div class="row"><span>'+name+'</span><strong>'+value+'</strong></div>'}
function action(attr,label,glyph='arrow'){return '<button class="action" '+attr+'>'+icon(glyph,17)+label+'</button>'}
function toggle(k,title){return '<label class="toggle">'+title+'<input type="checkbox" data-layer="'+k+'" '+(state.layers[k]?'checked':'')+'></label>'}
function title(name){return '<h3>'+name+'</h3>'}
function note(content){return '<p class="note">'+content+'</p>'}
function metricButton(key,r=null){
  const [name,,date,id,color]=metrics[key];
  const territory=r&&observationLabel(r,key);
  let sub=date+(territory?' · '+territory:'');
  if(priceMate[key]&&r?.[key]!=null){
    const regionKey=cityMetric(key)?priceMate[key]:key;
    const average=w.country[regionKey];
    const diff=100*(r[key]/average-1);
    sub=(diff>0?'+':'')+num(diff)+' % к средней цене по РФ';
  }
  return '<button class="metric '+(state.lens===key?'on':'')+'" data-'+(r?'report':'lens')+'="'+key+'"><i style="color:'+color+'">'+icon(id,20)+'</i><span>'+name+'<small>'+sub+'</small></span>'+(r?'<strong>'+approximate(r,key)+fmt(key,r[key])+'</strong>':icon('arrow',14))+'</button>';
}
function tabs(city){
  return '<div class="tabs">'+['Регионы','Города'].map((name,i)=>'<button data-tab="'+i+'" aria-pressed="'+(+city===i)+'">'+name+'</button>').join('')+'</div>';
}
let lensTab=false;
function metricsList(r=null,city=false){
  return (city?cityGroups:groups).map(([name,keys])=>{
    const body=keys.map(key=>metricButton(key,r)).join('');
    if(priceMate[keys[0]]||keys[0]==='agri')return '<details><summary>'+name+'</summary>'+body+'</details>';
    return title(name)+body;
  }).join('');
}
function metricSelect(key,id){
  return '<select aria-label="Показатель '+id+'" id="'+id+'">'+(cityMetric(key)?cityGroups:groups).map(([group,keys])=>'<optgroup label="'+group+'">'+keys.map(k=>'<option value="'+k+'" '+(key===k?'selected':'')+'>'+metrics[k][0]+'</option>').join('')+'</optgroup>').join('')+'</select>';
}
let pair=[],profile=profileState();
let view='',report='industry',other='wage',sortDir=-1,scope='',backstack=[],subject=null;
function layout(name,glyph,body,sub=''){
  panel.hidden=false;
  const send=view==='share'?'':'<button class="compactShare" data-page="share" aria-label="Поделиться" title="Поделиться">'+icon('share',17)+'</button>';
  panel.innerHTML='<div class="head">'+(backstack.length?'<button data-back title="Назад">'+icon('back')+'</button>':icon(glyph,23))+'<div><h2>'+name+'</h2>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+send+'<button data-close title="Закрыть" aria-label="Закрыть">'+icon('close',17)+'</button></div><div class="body">'+body+'</div>';
  panel.scrollTop=0;
  if(state.selected?.type==='city')panel.style.setProperty('--head-height',panel.querySelector('.head').offsetHeight+'px');
}
function universe(key){
  return cityMetric(key)?w.cities:w.regions;
}
function coverage(key,rows){
  return cityMetric(key)?'Городов с данными · '+rows.length:rows.length+' из '+w.regions.length+' субъектов';
}
function periodChooser(){
  return '<select aria-label="Период с начала 2026 года" data-period>'+months.map((label,i)=>'<option value="'+(i+1)+'" '+(month===i+1?'selected':'')+'>'+periodName(i+1)+'</option>').join('')+'</select>';
}
function trend(obj,key){
  const series=obj.series[key];
  return '<div class="trend">'+series.map((v,i)=>{
    const hint=periodName(i+1)+' · '+fmt(key,v);
    return '<button data-month="'+(i+1)+'" aria-label="'+hint+'" title="'+hint+'" aria-pressed="'+(month===i+1)+'"><i style="height:'+(v/series.at(-1)*47)+'px"></i>'+months[i].slice(0,3)+'</button>';
  }).join('')+'</div>';
}
function trendBody(obj,key){
  return row(metrics[key][0],fmt(key,obj[key]))+trend(obj,key);
}
function reportContext(key){
  if(w.country.series[key]){
    return title('Россия · с начала года')+trendBody(w.country,key)+
      note('Нажмите на месяц, чтобы поменять период в отраслевых показателях. Общероссийские итоги даны по строке Росстата и могут отличаться от суммы строк регионов.');
  }
  if(['underPct','workingPct','olderPct'].includes(key))return row('Доля по России',fmt(key,w.country[key]))+areaAges(w.country,w.country);
  if(['labour','workers','unemployed','participation','employedPct','jobless','meanAge'].includes(key)){
    return title('Россия · I квартал 2026')+labourStats(w.country)+nationalJobs(w.country,profile.sex)+workforce(w.country);
  }
  if(priceMate[key]){
    const avg=cityMetric(key)?priceMate[key]:key;
    return row('В среднем по России',fmt(avg,w.country[avg]))+
      action('data-report="'+priceMate[key]+'"',cityMetric(key)?'Сравнить регионы по этой цене':'Сравнить города по этой цене','chart');
  }
  return '';
}
function sourceLinks(rows){
  return rows.map(([name,desc,url])=>'<p class="source"><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+name+' ↗</a><small>'+desc+'</small></p>').join('');
}
function reportSubject(key){
  if(cityMetric(key))return subject?.type==='city'?subject:null;
  return subject?.type==='city'?w.regions[subject.region-1]:subject;
}
function areaContext(city,...keys){
  const flags=keys.map(k=>observationLabel(city,k)).filter(Boolean);
  return [w.regions[city.region-1].name,...new Set(flags)].join(' · ');
}
function rankSummary(key,target,rows,ranks){
  if(!target)return '';
  const i=rows.indexOf(target);
  if(i<0)return note(target.name+' · нет данных по этому показателю.');
  const value=approximate(target,key)+fmt(key,target[key]);
  const context=cityMetric(key)?areaContext(target,key):target.kind;
  const regionPrice=cityMetric(key)&&priceMate[key]?w.regions[target.region-1][priceMate[key]]:null;
  return '<button class="focusRank" data-showrank><span>'+target.name+'<small>'+context+'</small></span><strong>'+value+'</strong><small>Место в рейтинге — '+ranks[i]+' из '+rows.length+' ↓</small></button>'+
    (regionPrice!=null?row('Средняя цена в регионе',fmt(key,regionPrice)):'');
}
function reportBody(){
  const key=report,rows=byMetric(w,key);
  const city=cityMetric(key),picker=tabs(city)+metricSelect(key,'reportMetric');
  if(!rows.length)return picker+note('Нет опубликованных значений.');
  const max=rows[0][key],min=rows.at(-1)[key],ranks=ranksFor(rows,key),target=reportSubject(key);
  return picker+populationTimeline(key)+note(metrics[key][2]+' · '+coverage(key,rows))+
    rankSummary(key,target,rows,ranks)+
    '<p>'+metrics[key][5]+'</p><details class="references"><summary>Источники показателя</summary>'+sourceLinks(metricSources(key))+'</details>'+
    reportContext(key)+action('data-lens="'+key+'"','Показать на карте','lens')+
    action('data-page="explore"','Сравнить два показателя','chart')+
    action('data-csv="ranking"','Скачать рейтинг CSV')+
    action('data-page="transport"','Порты и авиалинии','t-port')+
    title(city?'Рейтинг городов':'Рейтинг регионов')+rows.map((r,i)=>{
      const pct=100*(r[key]-Math.min(min,0))/(max-Math.min(min,0));
      return '<button class="rank" '+(r===target?'aria-current="true" ':'')+'data-entity="'+objKey(r)+'"><small>'+ranks[i]+'</small><span>'+r.name+(city?'<small>'+areaContext(r,key)+'</small>':'')+'<i style="width:'+pct+'%;background:'+metrics[key][4]+'"></i></span><strong>'+approximate(r,key)+fmt(key,r[key])+'</strong></button>';
    }).join('')+note('Пропуски исключены из рейтинга. Одинаковые значения делят место.');
}
function comparison(){
  const districts=[...new Set(w.regions.map(r=>r.district).filter(Boolean))].sort();
  const city=cityMetric(report);
  const subset=universe(report).filter(r=>!scope||r.district===scope);
  const rows=subset.filter(r=>r[report]!=null&&r[other]!=null).sort((a,b)=>sortDir*(a[report]-b[report]));
  const range=key=>{
    const vals=rows.map(o=>o[key]),lo=Math.min(...vals),hi=Math.max(...vals);
    return v=>(v-lo)/Math.max(hi-lo,.0001);
  };
  const x=range(report),y=range(other);
  const dots=rows.map(r=>'<button class="point" data-entity="'+objKey(r)+'" title="'+r.name+' · '+fmt(report,r[report])+' / '+fmt(other,r[other])+'" aria-label="'+r.name+'" style="left:'+(3+94*x(r[report]))+'%;bottom:'+(5+90*y(r[other]))+'%"></button>').join('');
  return tabs(city)+'<label class="axis">X'+metricSelect(report,'xMetric')+'</label><label class="axis">Y'+metricSelect(other,'yMetric')+'</label>'+
    '<select aria-label="Федеральный округ" id="district"><option value="">Все округа</option>'+districts.map(d=>'<option '+(d===scope?'selected':'')+' value="'+d+'">'+d+' округ</option>').join('')+'</select>'+
    note('X · '+metrics[report][2]+' · '+metrics[report][1]+'<br>Y · '+metrics[other][2]+' · '+metrics[other][1])+
    (rows.length?'<div class="plot">'+dots+'</div><div class="plot-label"><span>↥ Y</span><span>X →</span></div>'+note('На графике '+rows.length+' из '+subset.length+(city?' городов':' субъектов')+' с данными по обеим осям. Выберите точку или строку, чтобы перейти на карту.')+
    '<div class="listrow"><b>'+(city?'Город':'Регион')+'</b><button data-sort>X '+(sortDir<0?'↓':'↑')+'</button><button data-swap>Y ⇄</button></div>'+
    rows.map(r=>'<button class="listrow" data-entity="'+objKey(r)+'"><span>'+r.name+(city?'<small>'+areaContext(r,report,other)+'</small>':'')+'</span><b>'+approximate(r,report)+num(r[report],2)+'</b><b>'+approximate(r,other)+num(r[other],2)+'</b></button>').join('')+action('data-csv','Скачать таблицу CSV'):'Нет данных для сравнения.');
}
function pairOptions(items,current){
  return items.map(r=>'<option value="'+objKey(r)+'" '+(current===r?'selected':'')+'>'+r.name+(r.type==='city'?' · '+w.regions[r.region-1].name:'')+'</option>').join('');
}
function pairBody(){
  const [a,b]=pair,city=a.type==='city';
  const list=(city?w.cities:w.regions).slice().sort((x,y)=>x.name.localeCompare(y.name,'ru'));
  const keys=city?cityGroups:groups;
  const header=pair.map((c,i)=>'<label class="axis">'+(i?'Б':'А')+'<select aria-label="'+(city?'Город':'Регион')+' '+(i+1)+'" id="pair'+i+'">'+pairOptions(list,c)+'</select></label>').join('');
  const columns='<div class="pairTitle">'+pair.map((c,i)=>'<button data-entity="'+objKey(c)+'"><small>'+(i?'Б':'А')+'</small>'+c.name+'</button>').join('')+'</div>';
  const [from,to]=city?pair:pair.map(r=>r.center);
  const distance=row(city?'По прямой между городами':'По прямой между центрами',num(distanceKm(from,to),0)+' км');
  const delta=to.utc-from.utc;
  const time=Number.isFinite(delta)?row('Разница во времени · Б к А',delta?(delta>0?'+':'')+delta+' ч':'Одно время'):'';
  const content=keys.map(([group,ids])=>{
    const available=ids.filter(k=>a[k]!=null||b[k]!=null);
    if(!available.length)return '';
    const body=available.map(key=>{
      const [name,unit,date]=metrics[key];
      const max=Math.max(Math.abs(a[key]||0),Math.abs(b[key]||0),.00001);
      return '<button class="pairMetric" data-report="'+key+'">'+name+'<small>'+date+' · '+unit+'</small><span>'+pair.map(c=>'<b>'+approximate(c,key)+num(c[key],2)+(observationLabel(c,key)?'<small>'+observationLabel(c,key)+'</small>':'')+'<i style="width:'+100*Math.abs(c[key]||0)/max+'%"></i></b>').join('')+'</span></button>';
    }).join('');
    if(priceMate[ids[0]]||ids[0]==='agri')return '<details><summary>'+group+'</summary>'+body+'</details>';
    return title(group)+body;
  }).join('');
  return header+action('data-pair-focus','Показать оба на карте','fit')+columns+distance+time+content+
    note('Клик по показателю открывает рейтинг. Полосы сравнивают абсолютную величину показателя у двух выбранных объектов. Если наблюдения нет, строка остаётся без полосы.');
}
function placePair(){
  map.polar=false;
  const rect=available();
  const top=rect.top;
  const height=Math.max(80,rect.height-8);
  const left=rect.left+(map.W<=700?61:6);
  const width=Math.max(80,rect.width-(left-rect.left)-(map.W<=700?5:58));
  const sites=pair.map(c=>c.type==='city'?[c.x,c.y]:c.center?[c.center.x,c.center.y]:[w.grid.cx(c.label),w.grid.cy(c.label)]);
  const [[xa,ya],[xb,yb]]=sites;
  const s=Math.min(width/(Math.abs(xa-xb)+80),height/(Math.abs(ya-yb)+80),3)*.74;
  const z=clamp(s/map.unit,map.minZoom,Math.max(28,6/map.unit));
  map.go((xa+xb)/2-(left+width/2-map.W/2)/(z*map.unit),(ya+yb)/2-(top+height/2-map.H/2)/(z*map.unit),z);
}
function startPair(a){
  const next=a.type==='city'?nearby(a,w.cities.filter(c=>c!==a&&c.pop25&&(a.netPay==null||c.netPay!=null)),1)[0].obj:
    w.regions.filter(r=>r!==a&&r.district===a.district).sort((x,y)=>Math.abs((x.pop25||0)-(a.pop25||0))-Math.abs((y.pop25||0)-(a.pop25||0)))[0]||w.regions.find(r=>r!==a);
  pair=[a,next];show('pair',true);placePair();
}
function cityBody(c){
  const region=w.regions[c.region-1];
  return cityDossier(c,region,w.country,profile,{metricButton,action,objKey},()=>cityPlaces(c,region))+
    (region.id>=84?note(disputed):'');
}
function cityPlaces(c,region){
  let html='';
  if(c.founded)html+=row('Основание или первое упоминание',c.founded);
  if(c.status&&c.status!==c.founded)html+=row('Статус города',c.status);
  if(c.utc)html+=row('Часовой пояс','UTC+'+c.utc);
  html+=row('Координаты',coordinates(c.lon,c.lat));
  html+=title('Регион')+item(region);
  if(region.industry!=null)html+='<details><summary>Показатели региона</summary>'+['industry','retail','wage','living','research'].map(k=>metricButton(k,region)).join('')+'</details>';
  const port=nearby(c,w.ports,1)[0];
  if(port.d<22)html+=title('Морской порт рядом')+item(port.obj);
  const nearest=nearby(c,w.cities.filter(t=>t!==c),3);
  html+=title('Рядом на карте')+nearest.map(({obj,d})=>item(obj,subtitle(obj),num(d,0)+' км')).join('');
  return html;
}
function nearby(c,objs,count){
  return objs.map(obj=>({obj,d:distanceKm(c,obj)})).sort((a,b)=>a.d-b.d).slice(0,count);
}
function regionBody(r){
  let html=r.fullName!==r.name?note(r.fullName):'';
  if(r.id>=84)html+=note(disputed);
  if(r.pop25)html+='<div class="highlight"><span>'+num(r.pop25)+' <small>чел.</small></span><small>На 1 января 2025 года</small></div>'+row('Городское население',num(r.urbanPct)+' %')+row('Площадь',num(r.area)+' км²');
  html+=action('data-pair="'+objKey(r)+'"','Сравнить с другим регионом','chart');
  if(r.grant)html+=title('Бюджет · 2026')+row('Дотация',num(r.grant)+' тыс. ₽')+note('Распоряжение от 27 ноября № 3548-р. Сумма по этому распоряжению не отражает все дотации за год.');
  if(r.id===2)html+=title('Органы власти')+item(r.center,'Место расположения областного правительства')+note('Органы власти региона размещаются в Москве и Московской области.');
  else if(r.center?.center)html+=title(r.id>=84?'Центр по российскому перечню':'Административный центр')+item(r.center);
  html+='<details><summary>Города на карте · '+r.cities.length+'</summary>'+r.cities.map(c=>item(c,c.population?(c.pop25?'2025':'2021'):'',c.population?(c.rounded?'≈ ':'')+num(c.population):'')).join('')+'</details>';
  if(r.ages24)html+=areaAges(r,w.country);
  if(r.labour)html+=title('Занятость в регионе')+workforce(r,false,profile.jobType);
  if(r.series)html+=title('Динамика с начала года')+periodChooser()+trendBody(r,'industry')+trendBody(r,'build');
  if(r.grant)html+=title('Прожиточный минимум · 2026')+['living','livingWork','livingPension','livingChild'].map(k=>metricButton(k,r)).join('')+note('В общих региональных таблицах Росстата сопоставимые показатели по этому субъекту отсутствуют.');
  else html+=metricsList(r);
  return html;
}
function coordinates(lon,lat){
  return num(lat,2)+'° с. ш. '+num(Math.abs(lon),2)+'° '+(lon>0?'в.':'з.')+' д.';
}
function portBody(c){
  return '<div class="highlight">'+icon('t-port',40)+'<span>'+num(c.cargo)+' млн т</span><small>Январь 2026 года</small></div>'+
    row('Бассейн',c.basin)+row('К январю 2025 года',(c.delta>=0?'+':'')+num(c.delta)+' %')+
    note('Грузооборот морского порта, округлённый до 0,1 млн т. По данным Ассоциации морских торговых портов.')+
    action('data-page="transport"','Сравнить порты','chart')+title('Ближайшие города')+
    nearby(c,w.cities,3).map(({obj,d})=>item(obj,subtitle(obj),num(d,0)+' км')).join('');
}
function transport(){
  return title('Морские порты')+toggle('ports','Показать порты на карте')+
    note('Грузооборот за январь 2026 года. Показаны 20 портов из сводки Ассоциации морских торговых портов. По всем портам страны за этот месяц перевалено 66,9 млн т.')+
    '<details><summary>По грузообороту · 20 портов</summary>'+w.ports.map(c=>item(c,c.basin+' бассейн',num(c.cargo)+' млн т')).join('')+'</details>'+
    title('Авиалинии')+toggle('air','Показать направления')+
    note('Пять популярных внутренних направлений по каждому из двух источников за июнь–август 2026 года. Дуги соединяют города, траектории полётов условны.')+
    w.air.map((group,i)=>'<h3 class="air'+i+'">'+group.source+'</h3>'+group.to.map((city,j)=>item(city,group.from.name+' → '+city.name,'№ '+(j+1))).join('')).join('')+
    action('data-page="guide"','Источники и методика','book');
}
function entityView(obj){
  const main=obj.type==='region';
  const sub=main?(obj.district?obj.district+' федеральный округ':'Перечень РФ · 2026'):obj.capital?'Столица России':obj.center?'Региональный центр':kind[obj.type];
  const body=main?regionBody(obj):obj.type==='city'?cityBody(obj):obj.type==='port'?portBody(obj):
    '<div class="highlight">'+icon(emblem(obj.kind),55)+'<p>'+obj.caption+'</p></div>'+row('Координаты',coordinates(obj.lon,obj.lat))+title('Ближайшие города')+nearby(obj,w.cities,4).map(({obj,d})=>item(obj,subtitle(obj),num(d,0)+' км')).join('');
  const where=obj.type==='city'?w.regions[obj.region-1].name:'';
  layout(obj.name,objectIcon(obj),body+action('data-focus','Показать на карте','fit')+action('data-page="guide"','Источники и методика','book'),where&&where!==obj.name?where+(obj.center?' · центр':''):sub);
  if(obj.type==='city')drawCityArt(obj);
}
function guide(){
  return '<p>RusCiv — интерактивный атлас России. Кнопки «Россия», «Евразия» и «Мир» переключают охват карты. На карте мира все остальные страны и Антарктида показаны серым. Через Берингов пролив можно перейти с Чукотки на Аляску. На плашках городов указано число жителей. Линзы показывают показатели регионов и городов.</p>'+
    title('Как читать данные')+note('Выпуск 2026 года. Оперативные показатели относятся к разным месяцам 2026 года. Для каждого указан период. Сопоставимые оценки населения на 1 января 2026 года не опубликованы в используемых источниках.')+
    note('Для 1 126 городов приведена оценка на 1 января 2025 года. Знак ≈ означает округление в исходной таблице. Численность по переписи 2021 года указана для сравнения. Границы и статус некоторых населённых пунктов менялись.')+
    note('Для промышленности и строительства можно выбирать период с января по любой месяц до сентября 2026 года. Смена периода обновляет карту, рейтинги, карточки и таблицы сравнения.')+
    note('В карточке города выберите «Жители», «Работа», «История» или «О городе». В истории можно выбрать показатель, посмотреть значения по годам и скачать таблицу. На карте населения переключайте годы в легенде. Переписи начинаются в 1959 году. Исторические слои показывают современные границы и расположение городов.')+
    note('В городских карточках для 100 городов приведена оценка зарплаты после НДФЛ за I полугодие 2026 года. Показатели по всему региону и стране подписаны отдельно. Профессия описывает вид работы человека, отрасль — деятельность организации.')+
    note('В разделе «Жители» наведите указатель на фигурку или нажмите на строку ниже. Одна фигурка соответствует примерно 5 % группы. Числа рядом показывают долю и численность. Если возрастной состав города известен, рядом приведены доли по региону и стране на ту же дату.')+
    note('В разделе «Работа» выберите «Профессии». За 2025 год приведено распределение занятых по профессиям по России. В архиве переписи 2002 года доступны итоги и по 82 региональным территориям. Состав групп и охват по возрасту различаются.')+
    note('На 31 октября 2024 года есть данные о работниках организаций и вакансиях для Вологодской, Кировской и Магаданской областей, Камчатского и Хабаровского краёв, Чукотского АО. Обследование охватывает отдельные виды деятельности без малого бизнеса.')+
    note('Исторические значения приведены для отдельных лет без интерполяции. Охват ряда может включать округ или район. Состав и границы территорий со временем менялись, в том числе у городов федерального значения.')+
    note('Цены в городах и регионах приведены за март 2026 года. Значения по стране и регионам взяты из отдельных строк Росстата. Проценты в карточках показывают отклонение от цены по России. Если наблюдения не было, объект пропускается в рейтинге соответствующего товара.')+
    note('Прожиточный минимум на 2026 год указан для всех 89 субъектов. Сводные региональные таблицы Росстата охватывают до 85 субъектов. У четырёх других в карточках также показаны дотации по отдельному распоряжению. Пропуски не приравниваются к нулю. Тюменская и Архангельская области посчитаны без автономных округов.')+
    title('Границы и рельеф')+note(disputed)+note('Карта мира и мини-карта используют равновеликую проекцию Equal Earth. Она сохраняет соотношения площадей материков. Антарктиду можно рассмотреть целиком в полярной проекции Ламберта. Нулевой меридиан на этом виде направлен вверх.')+
    note('Для России используется проекция Миллера с масштабом, подобранным по 55-й параллели. Линейный масштаб указан для центра карты. Контуры упрощены. Гексагональная сетка включается в слоях. Расстояния вычислены по координатам центров городов.')+
    note('Горы, леса и поля — иллюстрация основных природных зон. Реки, озёра и транспортные линии проведены по опорным точкам. Карта не предназначена для навигации.')+
    action('data-page="transport"','Порты и авиалинии · 2026','t-port')+
    title('Достопримечательности')+note('Авторская подборка природных и культурных объектов. Выберите место, чтобы найти его на карте.')+'<details><summary>Все места · '+w.features.length+'</summary>'+w.features.map(f=>item(f)).join('')+'</details>'+
    title('Источники')+sourceLinks(sources)+note('Данные на основе Википедии и HFLabs переработаны и распространяются на условиях <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ru" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.');
}
function country(){
  const kinds=[...new Set(w.regions.map(r=>r.kind))];
  return '<div class="highlight">'+icon('terrain',36)+'<span>89 субъектов</span><small>Российский перечень · 2026 год</small></div>'+note(disputed)+
    '<details><summary>Состав по видам субъектов</summary>'+kinds.map(k=>row(k,w.regions.filter(r=>r.kind===k).length)).join('')+'</details>'+
    note('Верхняя панель показывает сводные показатели Росстата по доступному охвату. Выберите показатель, чтобы открыть рейтинг.')+
    Object.keys(topValues).map(k=>'<button class="metric" data-report="'+k+'"><i style="color:'+metrics[k][4]+'">'+icon(metrics[k][3])+'</i><span>'+metrics[k][0]+'<small>'+metrics[k][2]+'</small></span><strong>'+topValues[k]+'</strong></button>').join('')+
    areaAges(w.country,w.country)+title('Рабочая сила · I квартал 2026')+labourStats(w.country)+nationalJobs(w.country,profile.sex)+workforce(w.country)+
    action('data-lens="living"','Прожиточный минимум · все 89 субъектов','lens')+
    action('data-page="explore"','Сравнить регионы','chart')+
    '<details><summary>Все субъекты · 89</summary>'+w.regions.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(r=>item(r)).join('')+'</details>'+
    action('data-page="guide"','Источники и методика','book');
}
function help(){
  return '<p>Перетаскивайте карту мышью или пальцем. Меняйте масштаб колесом, кнопками или двумя пальцами. Нажмите на город, значок или землю внутри региона.</p>'+
    title('Карта мира')+note('Выберите «Мир» и нажмите на название материка или введите его в поиске. При выборе Антарктиды откроется вид со стороны Южного полюса. Чтобы увидеть все материки, снова нажмите «Мир». Перетаскивая карту через Берингов пролив, можно перейти с Чукотки на Аляску. Кнопка «Россия» возвращает к общему виду страны.')+
    title('Города')+note('Москва, города-миллионники и региональные центры получают подписи первыми. Другие города добавляются по численности жителей, если хватает места. На общем плане мелкие подписи скрыты. Текущий порог численности указан в «Слоях карты». Поиск работает при любом масштабе.')+
    note('Цвет числа жителей меняется от синего к зелёному для городов от 500 тысяч, к бирюзовому — от миллиона. Золотая звезда обозначает столицу.')+
    title('Быстрые клавиши')+[['Поиск','/'],['Перемещение','← ↑ ↓ →'],['Масштаб','+ −'],['Вся Россия','0'],['Вся Евразия','E'],['Весь мир','W'],['Слои карты','M'],['Линзы','L'],['Советники','A'],['Альманах','B'],['Закрыть окно','Esc'],['Справка','?']].map(([n,k])=>row(n,'<kbd>'+k+'</kbd>')).join('')+
    action('data-page="guide"','О данных и границах','book');
}
function layerMenu(){
  return title('Объекты карты')+Object.entries(layers).map(([k,label])=>toggle(k,label)+(k==='cities'?'<select id="cityFilter" aria-label="Отбор городов">'+[['auto','Автоматически'],['centers','Только центры регионов'],['1000000','От 1 млн жителей'],['500000','От 500 тыс. жителей'],['100000','От 100 тыс. жителей'],['50000','От 50 тыс. жителей'],['10000','От 10 тыс. жителей'],['0','Все города']].map(([value,label])=>'<option value="'+value+'" '+(value===state.filter?'selected':'')+'>'+label+'</option>').join('')+'</select><p class="note" id="filterInfo"></p>':'')).join('')+
    note('Первой подписывается столица, затем миллионники и центры регионов. При выборе города через поиск его подпись получает приоритет.')+
    action('data-page="transport"','Порты и авиалинии · 2026','t-port')+
    note('Линии дорог и железнодорожных магистралей схематичны. Подсветка линзы заменяет рисунок рельефа.')+action('data-defaults','Вернуть исходные слои');
}
function panelState(){
  return {profile:{...profile},folds:[...panel.querySelectorAll('details')].map(el=>el.open)};
}
function show(next,push=false,origin=null,saved=null){
  const recenter=!next&&(state.pair||state.selected||state.highlight);
  const [cx,cy]=map.visibleCenter();
  if(push&&view)backstack.push({...panelState(),view,report,other,scope,sortDir,subject,pair:[...pair],scroll:panel.scrollTop,x:map.x,y:map.y,z:map.zoom,polar:map.polar,cx,cy,highlight:state.highlight,width:map.W,height:map.H});
  else if(!push)backstack=[];
  subject=origin;
  view=next;panel.dataset.view=view;
  state.selected=entities.get(view)||null;
  profile=profileState(state.selected,saved?.profile||{year:populationYear(state.lens)});
  state.highlight=view==='reports'?reportSubject(report):null;
  state.pair=view==='pair'?pair:null;
  document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===view||view==='explore'&&b.dataset.tool==='reports'));
  tip.hidden=true;results.hidden=true;search.setAttribute('aria-expanded','false');
  if(!view){panel.hidden=true;panel.innerHTML='';}
  else if(state.selected)entityView(state.selected);
  else{
    const body={country,guide,help,transport,pair:pairBody,layers:layerMenu,lenses:()=>tabs(lensTab)+note(lensTab?'Цвет точек показывает значение в городе. На карте останутся города, для которых есть данные.':'Цвет показывает величину показателя. Серым обозначены пропуски. Высота столбца в легенде соответствует числу наблюдений.')+
      (state.lens?action('data-lens=""','Обычная карта','terrain'):'')+metricsList(null,lensTab),reports:reportBody,explore:comparison,
      share:()=>note(location.protocol==='file:'?'Для автономного файла сохраните изображение или скопируйте код вида. Его можно вставить в поиск другой копии атласа.':'Ссылка сохранит положение карты, слои и выбранный объект.')+action('data-copy',location.protocol==='file:'?'Скопировать код вида':'Скопировать ссылку','share')+action('data-png','Сохранить PNG','camera')}[view]();
    if(view==='pair')layout(pair[0].type==='city'?'Сравнить города':'Сравнить регионы','chart',body);
    else layout(...tools[view],body);
  }
  if(saved?.folds)panel.querySelectorAll('details').forEach((el,i)=>{if(i<saved.folds.length)el.open=saved.folds[i];});
  if(recenter)map.pan(cx-map.W/2,cy-map.H/2);
  else map.redraw();
}

import {drawCityTile} from './render/art/city.js';
import {drawTerrainGlyphs} from './render/art/terrain.js';
import {makeGrid} from './hex.js';
import {hexAt} from './render/art/lod.js';
import {palettes} from './world.js';
import {css,shade} from './color.js';
function drawCityArt(c){
  const g=$('#cityArt').getContext('2d'),grid=makeGrid({radius:104,cols:7,rows:5});
  const base=grid.cols*2+3;
  const cv=w.cover[c.cell]||3;
  const cells=Array.from({length:grid.size},(_,i)=>i);
  const city={...c,cell:base};
  const stage={grid,cityByCell:new Map([[base,city]]),cover:cells.map(i=>i===base?9:i%3===0?3:cv),
    coverRGB:palettes,relief:cells.map(i=>i===base?0:i%5===1?1:0),raw:{elev:cells.map(()=>30),owner:cells.map(()=>c.region)},water:cells.map(()=>0)};
  g.translate(350-grid.cx(base),142-grid.cy(base));
  for(const i of cells){
    g.beginPath();hexAt(g,grid.cx(i),grid.cy(i),grid.R,1.01);g.fillStyle=css(shade(palettes[stage.cover[i]],.03*(i%4)));g.fill();
  }
  drawTerrainGlyphs(g,cells,stage,{s:1,Rpx:104});
  drawCityTile(g,city,grid.cx(base),grid.cy(base),116,{s:1,Rpx:116,seed:c.id,stateColor:[212,137,68]});
}
const initialLayers={...state.layers};
let noticeTimer;
function notify(msg){
  const n=$('#notice');n.textContent=msg;n.hidden=false;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{n.hidden=true},2600);
}
function available(){
  const portrait=map.W<=700;
  const left=portrait?0:panel.hidden?0:panel.getBoundingClientRect().right+8;
  const top=!portrait&&legend.offsetHeight?legend.offsetHeight+24:0;
  const bottom=portrait&&!panel.hidden?panel.offsetHeight+7:0;
  return {left,top,width:map.W-left,height:Math.max(80,map.H-top-bottom)};
}
map.focusArea=()=>state.pair||state.selected||state.highlight?available():null;
function select(obj,focus=true,push=false){
  if(!obj)return;
  if(obj.type==='area')return overview(obj.id);
  show(objKey(obj),push);
  if(focus)map.focus(obj,available());
}
function toggleView(name){
  show(view===name?'':name);
}
function setLens(key){
  map.setLens(key);legend.hidden=!key;state.bin=null;state.inRange=null;
  if(!key)return;
  const sorted=byMetric(w,key),[name,unit,date]=metrics[key];
  lensTab=cityMetric(key);
  if(!sorted.length){setLens('');return;}
  const bins=Array.from({length:10},()=>[]);
  for(const r of sorted){
    const t=bandPosition(key,r,sorted);
    bins[clamp(Math.floor(t*10),0,9)].push(r);
  }
  const max=Math.max(...bins.map(a=>a.length));
  const period=w.country.series[key]?periodChooser():date+' · ';
  const mate=priceMate[key]?'<button class="mate" data-lens="'+priceMate[key]+'">'+(cityMetric(key)?'По регионам':'По городам')+' ⇄</button>':'';
  legend.innerHTML='<button data-lens="" title="Снять линзу" aria-label="Снять линзу">'+icon('close',17)+'</button><button class="legendTitle" data-report="'+key+'" title="Открыть рейтинг">'+name+'</button>'+mate+(w.country.series[key]?period+'<small>':'<small>'+period)+unit+' · '+coverage(key,sorted)+'</small>'+populationTimeline(key)+'<div class="bins" title="Шкала · '+scaleKind(key,sorted)+'">'+bins.map((a,i)=>{
    const tooltip=a.length?num(a.at(-1)[key],2)+' – '+num(a[0][key],2)+' · '+a.length+(cityMetric(key)?' гор.':' рег.'):'Нет данных';
    return '<button '+(!a.length?'disabled':'')+' title="'+tooltip+'" aria-label="'+tooltip+'" style="height:'+(4+27*a.length/max)+'px;color:'+css(colorFor(i/9,key))+'"></button>';
  }).join('')+'</div><div class="ends"><span>'+num(sorted.at(-1)[key],2)+'</span><span id="binLabel">Выделить диапазон</span><span>'+num(sorted[0][key],2)+'</span></div>';
  const colors={...state.colors};
  legend.querySelectorAll('.bins button').forEach((b,i)=>{
    const preview=()=>{$('#binLabel').textContent=b.title};
    const reset=()=>{$('#binLabel').textContent=legend.querySelector('.bins .on')?.title||'Выделить диапазон'};
    b.onpointerenter=preview;b.onfocus=preview;b.onpointerleave=reset;b.onblur=reset;
    b.onclick=()=>{
      state.bin=state.bin===i?null:i;
      state.inRange=state.bin==null?null:new Set(bins[i]);
      legend.querySelectorAll('.bins button').forEach((el,j)=>el.classList.toggle('on',j===state.bin));
      for(const r of universe(key))state.colors[r.id]=state.bin===null||state.inRange.has(r)?colors[r.id]:[56,72,81];
      $('#binLabel').textContent=state.bin===null?'Выделить диапазон':b.title;
      map.invalidate();
    };
  });
}
function download(url,name){
  const link=document.createElement('a');link.download=name;link.href=url;link.click();
}
function saveCSV(ranking){
  const rows=ranking?byMetric(w,report):universe(report).filter(r=>(!scope||r.district===scope)&&r[report]!=null&&r[other]!=null).sort((a,b)=>sortDir*(a[report]-b[report]));
  const keys=ranking?[report]:[report,other];
  const city=cityMetric(report);
  const extra=keys.filter(k=>rows.some(r=>approximate(r,k)||observationLabel(r,k)));
  const header=[...(ranking?['Место']:[]),...(city?['Город','Регион']:['Регион']),...keys.map(k=>metrics[k].slice(0,3).join(', ')),...extra.map(k=>'Уточнение · '+metrics[k][0])];
  const ranks=ranking?ranksFor(rows,report):null;
  const data=rows.map((r,i)=>[...(ranking?[ranks[i]]:[]),r.name,...(city?[w.regions[r.region-1].name]:[]),...keys.map(k=>String(+r[k].toFixed(3)).replace('.',',')),...extra.map(k=>approximate(r,k)?'округлено':observationLabel(r,k))]);
  const period=keys.some(k=>w.country.series[k])?'-2026-0'+month:'';
  exportTable('RusCiv-'+keys.join('-')+period+'.csv',[header,...data]);
}
function exportTable(filename,rows){
  const escape=value=>/[;"\r\n]/.test(value)?'"'+String(value).replaceAll('"','""')+'"':value;
  const url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(line=>line.map(escape).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  download(url,filename);
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
import {renderSnapshot} from './snapshot.js';
function saveMap(){
  const saved=view==='share'?backstack.at(-1):null;
  const target=saved?entities.get(saved.view)||saved.highlight:state.selected||state.highlight;
  const savedPair=saved?.view==='pair'?saved.pair:state.pair;
  const center=saved?[saved.cx,saved.cy]:map.visibleCenter();
  renderSnapshot(map,target,savedPair,center).toBlob(blob=>{
    if(!blob){notify('Не удалось подготовить изображение');return;}
    const url=URL.createObjectURL(blob);
    const area=map.extent==='world'||map.areaViews.has(map.extent);
    download(url,'RusCiv-'+(map.polar?'antarctica':state.lens||(area?map.extent:'map'))+'.png');
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  },'image/png');
}
function encode(){
  const q=new URLSearchParams({x:map.x.toFixed(1),y:map.y.toFixed(1),z:map.zoom.toFixed(3)});
  if(map.extent)q.set('extent',map.extent);
  else if(map.polar)q.set('projection','south');
  if(month!==months.length)q.set('through',month);
  if(state.lens)q.set('lens',state.lens);
  if(state.bin!=null)q.set('bin',state.bin);
  const changes=Object.keys(layers).filter(k=>state.layers[k]!==initialLayers[k]);
  if(changes.length)q.set('toggle',changes.join(','));
  if(state.filter!=='auto')q.set('filter',state.filter);
  const savedView=view==='share'?(backstack.at(-1)?.view||''):view;
  const origin=view==='share'?backstack.at(-1)?.subject:subject;
  if(savedView){
    q.set('view',savedView);
    const savedProfile=view==='share'?backstack.at(-1)?.profile:profile;
    if(entities.get(savedView)?.type==='city'){
      if(savedProfile.section!=='people')q.set('section',savedProfile.section);
      if(savedProfile.section==='work'&&savedProfile.jobPage)q.set('jobPage',savedProfile.jobPage);
      if(savedProfile.section==='work'&&savedProfile.survey!=='latest')q.set('survey',savedProfile.survey);
      if(savedProfile.series!=='population')q.set('series',savedProfile.series);
      if(savedProfile.year)q.set('year',savedProfile.year);
    }
    if(savedProfile?.sex!=='total'&&savedProfile?.sex)q.set('sex',savedProfile.sex);
    if(savedProfile?.jobType==='vacancies')q.set('jobType','vacancies');
    if(savedView==='pair'||entities.has(savedView)||savedView==='reports'&&origin)q.set('size',map.W+'x'+map.H);
    if(savedView==='pair')q.set('pair',pair.map(objKey).join(','));
    if(savedView==='lenses'&&lensTab)q.set('tab','cities');
    if(['reports','explore'].includes(savedView))q.set('report',report);
    if(savedView==='reports'&&origin)q.set('subject',objKey(origin));
    if(savedView==='explore'){q.set('other',other);q.set('scope',scope);q.set('dir',sortDir)}
  }
  return '#'+q;
}
function restore(hash){
  const params=new URLSearchParams(hash.replace(/^#/,''));
  const get=(k,v)=>params.has(k)&&Number.isFinite(+params.get(k))?+params.get(k):v;
  const lens=params.get('lens'),mode=params.get('view');
  month=setPeriod(w,get('through',months.length));drawStats();
  state.layers={...initialLayers};
  for(const k of (params.get('toggle')||'').split(','))if(Object.hasOwn(layers,k))state.layers[k]=!initialLayers[k];
  state.filter=['0','10000','50000','100000','500000','1000000','centers'].includes(params.get('filter'))?params.get('filter'):'auto';
  for(const key of ['report','other'])if(Object.hasOwn(metrics,params.get(key))){
    if(key==='report')report=params.get(key);else other=params.get(key);
  }
  if(cityMetric(report)!==cityMetric(other))other=cityMetric(report)?(report==='netPay'?'residents':'netPay'):'wage';
  scope=w.regions.some(r=>r.district===params.get('scope'))?params.get('scope'):'';
  sortDir=params.get('dir')==='1'?1:-1;
  setLens(Object.hasOwn(metrics,lens)?lens:'');
  if(state.lens&&params.has('bin'))legend.querySelectorAll('.bins button')[get('bin',-1)]?.click();
  if(mode==='lenses')lensTab=params.get('tab')==='cities';
  if(mode==='pair'){
    const selected=(params.get('pair')||'').split(',').map(k=>entities.get(k));
    const valid=selected.length===2&&selected[0]&&['city','region'].includes(selected[0].type)&&selected[1]?.type===selected[0].type;
    pair=valid?selected:[w.regions[0],w.regions[3]];
  }
  const origin=entities.get(params.get('subject'));
  show(entities.has(mode)||Object.hasOwn(tools,mode)?mode:'',false,
    mode==='reports'&&['city','region'].includes(origin?.type)?origin:null,{profile:{year:populationYear(state.lens),...Object.fromEntries(params)}});
  if(params.has('sex')&&panel.querySelector('[data-fold="occupations"]'))panel.querySelector('[data-fold="occupations"]').open=true;
  const extent=params.get('extent');
  if(extents.includes(extent)||map.areaViews.has(extent))map.reset(extent);
  else{
    map.polar=params.get('projection')==='south'&&!state.pair&&!state.selected;
    map.go(get('x',countryView.x),get('y',map.homeY),get('z',1));
  }
  if(params.get('size')!==map.W+'x'+map.H){
    if(state.pair)placePair();
    else if(state.selected||state.highlight)map.focus(state.selected||state.highlight,available());
  }
}
async function share(){
  const code=encode();
  const link=location.protocol==='file:'?code:location.href.split('#')[0]+code;
  try{
    await navigator.clipboard.writeText(link);
    notify(location.protocol==='file:'?'Код вида скопирован':'Ссылка скопирована');
  }catch{
    if(view!=='share')show('share',true);
    let box=$('#copyField');
    if(!box){box=document.createElement('input');box.id='copyField';box.readOnly=true;box.setAttribute('aria-label','Код вида');panel.querySelector('.body').append(box)}
    box.value=link;box.select();
    notify('Скопируйте выделенный текст');
  }
}
function changePeriod(value){
  month=setPeriod(w,+value);
  drawStats();
  if(w.country.series[state.lens])setLens(state.lens);
  if(view){
    const y=panel.scrollTop;
    refresh();
    panel.scrollTop=y;
  }
  map.redraw();
}
legend.addEventListener('change',e=>{
  if(e.target.matches('[data-period]'))changePeriod(e.target.value);
});
function refresh(saved={profile}){
  const stack=backstack.slice();
  show(view,false,subject,saved);backstack=stack;
  if(stack.length)showBackButton();
}
function showBackButton(){
  const h=panel.querySelector('.head');
  if(h&&!h.querySelector('[data-back]'))h.firstElementChild.outerHTML='<button data-back title="Назад">'+icon('back')+'</button>';
}
function goBack(){
  const prev=backstack.pop();
  if(!prev){show('');return;}
  ({report,view,other,scope,sortDir,pair,subject}=prev);
  refresh(prev);panel.scrollTop=prev.scroll;map.polar=prev.polar;map.go(prev.x,prev.y,prev.z);
  if(prev.width!==map.W||prev.height!==map.H){
    if(state.pair)placePair();
    else if(state.selected||state.highlight)map.focus(state.selected||state.highlight,available());
  }
}
function closePanel(){
  if(view==='share'&&backstack.length)goBack();
  else show('');
}
function showCitySection(section,series='population',year=null){
  profile={...profile,section,series,year};
  refresh();
  panel.querySelector('#historySeries,[data-section][aria-pressed="true"]')?.focus({preventScroll:true});
}
function showPoint(b){
  const chart=b.closest('.historyGraph'),year=+b.dataset.point;
  profile.year=year;
  chart.querySelector('.readout').innerHTML=chartReadout(state.selected,chart.dataset.series,year);
  chart.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  scheduleHash();
}
document.addEventListener('click',e=>{
  if(highlightFigures(e.target))return;
  const b=e.target.closest('button');
  if(!e.target.closest('#searchBox'))closeSearch();
  if(!b)return;
  const d=b.dataset;
  if(d.section){
    if(d.section!==profile.section){
      const sameSeries=profile.series==='population'&&['people','history'].includes(d.section);
      showCitySection(d.section,'population',sameSeries?profile.year:null);
    }
  }else if(d.seriesJump)showCitySection('history',d.seriesJump,d.seriesJump==='population'?profile.year:null);
  else if(d.point)showPoint(b);
  else if(d.jobs){
    profile.jobPage=d.jobs;
    refresh();
    panel.querySelector('[data-jobs="'+d.jobs+'"]').focus({preventScroll:true});
  }else if(d.sex){
    profile.sex=d.sex;
    $('#occupations').innerHTML=occupations(w.country,profile.sex);
    panel.querySelector('[data-sex="'+d.sex+'"]').focus({preventScroll:true});
    scheduleHash();
  }else if(d.jobType){
    profile.jobType=d.jobType;
    const box=b.closest('.employerJobs');
    box.innerHTML=employerJobs(w.regions[Number(box.dataset.region)-1],profile.jobType);
    box.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    scheduleHash();
  }else if(d.historyCsv!=null){
    const c=state.selected;
    exportTable('RusCiv-'+c.name+'-история.csv',historyRows(c,w.regions[c.region-1]));
  }else if(d.yearLens){
    if(legend.contains(b)){
      setLens(d.yearLens);
      legend.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    }else{
      report=d.yearLens;refresh();
      panel.querySelector('.years [aria-pressed="true"]')?.focus({preventScroll:true});
    }
  }else if(d.month)changePeriod(d.month);
  else if(d.pair)startPair(entities.get(d.pair));
  else if(d.pairFocus!=null)placePair();
  else if(d.tab!=null){
    const city=d.tab==='1';
    if(view==='lenses')lensTab=city;
    else if(city!==cityMetric(report)){
      report=priceMate[report]||(city?'residents':'industry');
      other=priceMate[other]||(city?'netPay':'wage');scope='';
      if(other===report||cityMetric(other)!==city)other=city?(report==='netPay'?'residents':'netPay'):(report==='wage'?'industry':'wage');
    }
    refresh();
  }else if(d.entity){
    select(entities.get(d.entity)||worldAreas.find(a=>objKey(a)===d.entity),true,panel.contains(b));
    search.value='';search.blur();closeSearch();
  }else if(d.tool)toggleView(d.tool);
  else if(d.page){
    if(d.page==='explore'){
      if(view==='country'&&cityMetric(report))report='industry';
      if(cityMetric(report)!==cityMetric(other)||other===report)other=cityMetric(report)?(report==='netPay'?'residents':'netPay'):(report==='wage'?'industry':'wage');
    }
    show(d.page,true);
  }
  else if(d.report){
    const previous=report;
    const origin=panel.contains(b)?state.selected||subject:null;
    report=d.report;show('reports',panel.contains(b),origin);
    if(backstack.length)backstack.at(-1).report=previous;
  }else if(d.showrank!=null){
    const row=panel.querySelector('.rank[aria-current]');
    row?.focus({preventScroll:true});
    row?.scrollIntoView({block:'center'});
  }else if(d.lens!=null){
    setLens(d.lens);show('');
    if(d.lens&&map.polar)map.reset('russia');
  }else if(d.close!=null)closePanel();
  else if(d.back!=null)goBack();
  else if(d.defaults!=null){
    state.layers={...initialLayers};state.filter='auto';map.invalidate();refresh();
  }else if(d.focus!=null){
    const c=state.selected;map.focus(c,available());
  }else if(d.copy!=null)share();
  else if(d.png!=null)saveMap();
  else if(d.csv!=null)saveCSV(d.csv==='ranking');
  else if(d.sort!=null){sortDir*=-1;refresh()}
  else if(d.swap!=null){[report,other]=[other,report];refresh()}
});
panel.addEventListener('change',e=>{
  const {id,value,dataset,checked}=e.target;
  if(id==='survey'){profile.survey=value;refresh();$('#survey').focus({preventScroll:true});return;}
  if(id==='historySeries'){showCitySection('history',value);$('#historySeries').focus({preventScroll:true});return;}
  if(dataset.period!=null){changePeriod(value);return;}
  if(id==='pair0'||id==='pair1'){
    const index=id==='pair0'?0:1;
    const c=entities.get(value);
    if(pair[1-index]===c)pair.reverse();else pair[index]=c;
    refresh();placePair();return;
  }
  if(dataset.layer){
    state.layers[dataset.layer]=checked;
    map.invalidate();return;
  }
  if(id==='cityFilter'){state.filter=value;map.invalidate();return;}
  if(id==='reportMetric'||id==='xMetric')report=value;
  if(id==='yMetric')other=value;
  if(id==='district')scope=value;
  refresh();
});
$('#country').onclick=()=>toggleView('country');
$('#help').onclick=()=>toggleView('help');
$('#share').onclick=()=>view==='share'?closePanel():show('share',true);
$('#capture').onclick=saveMap;
import {normalize,searchIndex} from './search.js';
const searchFor=searchIndex([...all,...worldAreas],w.regions);
let matches=[],cursor=0;
function closeSearch(){
  results.hidden=true;search.setAttribute('aria-expanded','false');search.removeAttribute('aria-activedescendant');
}
function highlight(){
  [...results.children].forEach((el,i)=>el.setAttribute('aria-selected',i===cursor));
  search.setAttribute('aria-activedescendant','option'+cursor);
  results.children[cursor]?.scrollIntoView({block:'nearest'});
}
function find(){
  const q=normalize(search.value);
  matches=searchFor(q);
  if(!q)matches=[w.regions[0].center,w.regions[3].center,w.regions[48],w.features.find(f=>f.kind==='lake'),w.regions[47]];
  cursor=0;
  results.innerHTML=matches.length?matches.map((c,i)=>item(c,c.type==='area'?'Приблизить на карте мира':kind[c.type]+' · '+subtitle(c),'','id="option'+i+'" role="option"')).join(''):'<p>Ничего не найдено</p>';
  results.hidden=false;search.setAttribute('aria-expanded','true');highlight();
}
search.addEventListener('input',find);
search.addEventListener('focus',find);
search.addEventListener('click',find);
search.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();search.blur();closeSearch();return;}
  if(e.key==='Enter'){
    if(search.value.trim().startsWith('#x=')){restore(search.value.trim());search.value='';search.blur();closeSearch();}
    else if(matches.length)results.children[cursor]?.click();
  }
  if(matches.length&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();cursor=(cursor+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;highlight();
  }
});
const pointers=new Map();
let moved=false,start=null;
const point=e=>[e.clientX,e.clientY-canvas.getBoundingClientRect().top];
function fingers(){
  const [[x,y],b]=pointers.values();
  return b?[(x+b[0])/2,(y+b[1])/2,Math.hypot(x-b[0],y-b[1])]:[x,y,1];
}
function inspect(x,y){
  const obj=map.hit?.(x,y);
  canvas.style.cursor=obj?.type==='area'?'zoom-in':obj?'pointer':'grab';
  if(!obj||obj.type==='area'||!results.hidden){tip.hidden=true;return;}
  const [mx,my]=mapPoint(w,map.vp,x,y,true);
  const i=w.grid.cellAt(w.wrapX(mx),my);
  const c=obj.type==='city',r=c?w.regions[obj.region-1]:obj.type==='region'?obj:null;
  let info=c?subtitle(obj)+(obj.population?' · '+(obj.pop25?'2025':'2021'):''):obj.type==='feature'?obj.caption:obj.type==='port'?kind.port+' · '+subtitle(obj)+' · январь 2026':w.cover[i]&&w.owner[i]===obj.id?landName[w.cover[i]]+' · '+reliefName[w.relief[i]]:subtitle(obj);
  if(state.lens&&(state.cityLens?c:r)){
    const target=state.cityLens?obj:r,k=state.lens,where=observationLabel(target,k);
    info+='<br>'+metrics[k][0]+' · '+approximate(target,k)+fmt(k,target[k])+' · '+metrics[k][2]+(where?' · '+where:'');
  }
  if(r&&r.id>=84)info+='<br>В перечне РФ · международно признанная территория Украины';
  tip.innerHTML='<b>'+obj.name+'</b><small>'+info+'</small>';
  tip.hidden=false;
  tip.style.left=Math.max(2,Math.min(map.W-tip.offsetWidth-8,x+16))+'px';
  tip.style.top=(y+tip.offsetHeight+22<map.H?y+18:y-12-tip.offsetHeight)+'px';
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  closeSearch();tip.hidden=true;
  if(!pointers.size){start=point(e);moved=false;}else moved=true;
  pointers.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)){
    if(e.pointerType==='mouse'&&!pointers.size)inspect(...point(e));return;
  }
  const [a,b,d]=fingers(),p=point(e);
  pointers.set(e.pointerId,p);
  if(!moved&&Math.hypot(p[0]-start[0],p[1]-start[1])<4)return;
  moved=true;canvas.style.cursor='grabbing';map.move();
  const [x,y,dist]=fingers();
  if(pointers.size>1&&d&&dist)map.zoomAt(dist/d,a,b,x,y);
  else map.pan(a-x,b-y,b);
});
canvas.addEventListener('pointerup',e=>{
  if(!pointers.delete(e.pointerId)||moved)return;
  const obj=map.hit?.(...point(e));
  if(!obj){show('');return}
  select(obj);
});
canvas.addEventListener('lostpointercapture',e=>{pointers.delete(e.pointerId);canvas.style.cursor='grab'});
canvas.addEventListener('pointerleave',()=>tip.hidden=true);
canvas.addEventListener('wheel',e=>{
  e.preventDefault();tip.hidden=true;map.move();
  const amount=e.deltaY*(e.deltaMode===1?22:1);
  map.zoomAt(Math.exp(-clamp(amount,-220,220)*(e.ctrlKey?.009:.0023)),...point(e));
},{passive:false});
function jump(e){
  const b=mini.getBoundingClientRect();
  const pt=mapPoint(w,map.locator,mini.width*(e.clientX-b.left)/b.width,mini.height*(e.clientY-b.top)/b.height);
  if(!pt)return;
  const [x,y]=pt;
  if(!state.selected&&!state.highlight&&w.unproject(x,y)[1]<-60)return overview('antarctica');
  const [cx,cy]=map.visibleCenter(),z=Math.max(2,map.zoom);
  map.go(x-(cx-map.W/2)/(z*map.unit),y-(cy-map.H/2)/(z*map.unit),z);
}
mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);jump(e)});
mini.addEventListener('pointermove',e=>{if(mini.hasPointerCapture(e.pointerId)){map.move();jump(e)}});
document.addEventListener('keydown',e=>{
  if(e.target===search||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){closePanel();closeSearch();return;}
  if(['INPUT','SELECT'].includes(e.target.tagName))return;
  const key=e.key.toLowerCase(),shortcut={KeyL:'lenses',KeyM:'layers',KeyA:'reports',KeyB:'guide'}[e.code];
  if(key==='/'||e.code==='Slash'&&!e.shiftKey){e.preventDefault();search.focus();search.select()}
  else if(shortcut)toggleView(shortcut);
  else if(key==='?')toggleView('help');
  else if(key==='0')overview();
  else if(e.code==='KeyE')overview('eurasia');
  else if(e.code==='KeyW')overview('world');
  else if(key==='+'||key==='=')map.zoomAt(1.45);
  else if(key==='-')map.zoomAt(1/1.45);
  else if(key.startsWith('arrow')){
    e.preventDefault();map.move();
    map.pan({'arrowleft':-90,'arrowright':90}[key]||0,{'arrowup':-90,'arrowdown':90}[key]||0);
  }
});
let hashTimer;
function scheduleHash(){
  clearTimeout(hashTimer);
  hashTimer=setTimeout(()=>{
    const code=encode();
    if(code!==location.hash)try{history.replaceState(null,'',code)}catch{}
  },160);
}
map.onpaint=scheduleHash;
window.addEventListener('hashchange',()=>restore(location.hash));
if(location.hash)restore(location.hash);
