import {drawIcon} from '../icons.js';
import {cathedral} from './art/landmark.js';
import {cityVisible,regionAt,outline,worldAreas,antarcticaAt} from '../world.js';
import {css} from '../color.js';
import {fmt,populationYears} from '../data.js';
import {cityIsDot} from './art/city.js';
import {mapPoint,screenPoint,southPoint} from '../projection.js';
import {globePath} from './globe.js';

const peopleMetrics=new Set(Object.values(populationYears));
// Coordinates are in degrees. The last field is the minimum symbol scale.
const seas=[
  ['СЕВЕРНЫЙ ЛЕДОВИТЫЙ ОКЕАН',122,81.7,0,16,5.2],
  ['БАРЕНЦЕВО МОРЕ',42,73.85,0,12,2.1],['КАРСКОЕ МОРЕ',74,76,0,11,1.4],
  ['МОРЕ ЛАПТЕВЫХ',123,76,0,12,1.6],['ВОСТОЧНО-СИБИРСКОЕ МОРЕ',160,74,0,10,1.2],
  ['ОХОТСКОЕ МОРЕ',149,54,0,12,2.3],['БЕРИНГОВО МОРЕ',180,58,0,12,2.6],
  ['БЕРИНГОВ ПРОЛИВ',-168.9,65.9,-51,10,1,16],
  ['АЛЕУТСКИЕ ОСТРОВА',-174,50.7,-6,10,1.3,6],['Гавайские острова',-157.5,20.2,24,11,1.2,6],
  ['ЯПОНСКОЕ МОРЕ',136,41,-38,10,1.2],['КАСПИЙСКОЕ МОРЕ',51,42,-72,10,1,7],
  ['БАЛТИЙСКОЕ МОРЕ',18.75,56.6,-40,11,1.8,12],['ЧЁРНОЕ МОРЕ',34,43,0,10,1.5,9],
  ['Куршский залив',21.03,55.15,-46,10,.5,90],['Калининградский залив',20.01,54.55,-18,9,.5,124],
  ['БАЛТИЙСКОЕ МОРЕ',19.62,55.45,-29,11,1.8,34],
  ['ТИХИЙ ОКЕАН',165,29,0,16,4],['ИНДИЙСКИЙ ОКЕАН',75,1,0,15,4],
  ['ТИХИЙ ОКЕАН',-128,-9,0,16,4],['АТЛАНТИЧЕСКИЙ ОКЕАН',-37,25,-36,14,2.7],
  ['АТЛАНТИЧЕСКИЙ ОКЕАН',-20,-28,0,14,2.7],['ЮЖНЫЙ ОКЕАН',56,-60,0,15,4],
  ['КАРИБСКОЕ МОРЕ',-75,14.4,0,11,1.3,4],['МЕКСИКАНСКИЙ ЗАЛИВ',-90,24.8,0,10,1,6],
  ['Гудзонов залив',-85,59,15,11,1.3,4],['Залив Аляска',-147,56,0,11,1.3,5],
  ['ПРОЛИВ ДРЕЙКА',-63,-59,-6,10,1.2,4],['МОРЕ УЭДДЕЛЛА',-36,-69,0,12,2,3],
  ['МОРЕ РОССА',177,-75,0,12,2,4],['МОРЕ АМУНДСЕНА',-111,-70,0,11,1.5,4]
];
const oceans=[
  ['ТИХИЙ ОКЕАН',-124,-12,66],['АТЛАНТИЧЕСКИЙ ОКЕАН',-39,25,48],
  ['ИНДИЙСКИЙ ОКЕАН',78,-20,52],['ЮЖНЫЙ ОКЕАН',54,-59,68],
  ['СЕВЕРНЫЙ ЛЕДОВИТЫЙ ОКЕАН',47,85,110]
].map(([name,lon,lat,span])=>({name,lon,lat,span}));
const countries=[
  ['К И Т А Й',103,35,0,16,3],['К А З А Х С Т А Н',67,48.6,0,14,2],
  ['М О Н Г О Л И Я',103.4,46.8,0,14,2],['И Н Д И Я',78.5,22,0,14,2],
  ['БЕЛАРУСЬ',28.1,53.42,0,12,1,6],['УКРАИНА',30.54,49.57,0,11,1.3,5],
  ['ФИНЛЯНДИЯ',25,64,0,10,1.4,6],['НОРВЕГИЯ',11,62,-57,10,1.4,8],
  ['ШВЕЦИЯ',15,60,-66,10,1.3,7],['ЭСТОНИЯ',25.4,58.74,0,10,1,14],
  ['ЛАТВИЯ',25.3,56.85,0,10,1.6,13],['ЛИТВА',23.28,55.36,0,11,1.5,13],
  ['ПОЛЬША',19.85,52.4,0,12,1.8,6],['ПОЛЬША',20.5,53.79,0,12,1.8,29],['ЛИТВА',22.08,55.66,0,11,1.5,29],['ГЕРМАНИЯ',10.36,51.25,0,11,1.1,6],
  ['ФРАНЦИЯ',2.4,46.7,0,11,1.2,5],['ИСПАНИЯ',-3.85,40.5,0,11,1,5],
  ['ИТАЛИЯ',12.15,43.46,40,11,1,8],['РУМЫНИЯ',24.6,45.98,0,10,1,10],
  ['ТУРЦИЯ',35.54,39.04,0,12,2],['ГРУЗИЯ',43.8,42.23,0,10,1,17],
  ['АРМЕНИЯ',44.65,40.46,0,10,1,21],['АЗЕРБАЙДЖАН',47.42,40.37,0,10,1,20],
  ['ИРАН',54.06,32,0,13,2],['УЗБЕКИСТАН',63.9,41.67,0,10,1,9],
  ['КЫРГЫЗСТАН',74.1,41.4,0,10,1,11],['АФГАНИСТАН',66.1,33.6,0,10,1,8],
  ['ЯПОНИЯ',138.8,36.64,-48,11,1.8,5],['КНДР',126.8,39.87,0,10,1,11],
  ['РЕСПУБЛИКА КОРЕЯ',127.8,36.45,0,10,.6,23],['США · АЛЯСКА',-153,65,0,12,1.9],
  ['САУДОВСКАЯ АРАВИЯ',44.28,23.49,0,11,1.3,5],['ПАКИСТАН',69,29,0,10,1,7],
  ['ИНДОНЕЗИЯ',118,-4.8,0,11,2],['ТАИЛАНД',101,15.7,0,10,1,12],
  ['КАНАДА',-111,57.4,0,16,4],['С Ш А',-98.8,39,0,16,4],['МЕКСИКА',-103,23.3,22,12,1.5,1.4],
  ['ГРЕНЛАНДИЯ',-41.8,73,-14,12,1.9,1],['КУБА',-79,21.8,17,11,1,3],
  ['БАГАМЫ',-77.98,24.8,0,10,.8,10],['ЯМАЙКА',-77.3,18.1,0,10,.7,12],
  ['ГАИТИ',-72.7,19.1,0,10,.7,13],['ДОМИНИКАНСКАЯ РЕСПУБЛИКА',-70.3,18.9,0,10,.6,30],
  ['ПУЭРТО-РИКО',-66.5,18.2,0,10,.8,20],['СЕНТ-КИТС И НЕВИС',-62.74,17.33,0,10,.6,47],
  ['АНТИГУА И БАРБУДА',-61.8,17.08,0,10,.6,47],['ДОМИНИКА',-61.36,15.43,0,10,.8,22],
  ['ГВАДЕЛУПА',-61.61,16.18,0,10,.7,24],['МАРТИНИКА',-61.01,14.67,0,10,.7,24],
  ['о. Сен-Мартен',-63.07,18.07,0,10,.6,50],['о. Сен-Бартелеми',-62.85,17.9,0,10,.6,95],
  ['СЕНТ-ЛЮСИЯ',-60.97,13.89,0,10,.6,26],['СЕНТ-ВИНСЕНТ И ГРЕНАДИНЫ',-61.19,13.24,0,10,.6,40],
  ['БАРБАДОС',-59.54,13.17,0,10,.6,24],['ГРЕНАДА',-61.68,12.12,0,10,.7,26],
  ['ТРИНИДАД И ТОБАГО',-61.32,10.48,0,10,.6,27],
  ['БЕЛИЗ',-88.68,17.2,-79,10,.7,18],['САЛЬВАДОР',-88.9,13.73,6,10,.65,23],
  ['ГУАТЕМАЛА',-90.4,15.5,0,10,.8,17],['ГОНДУРАС',-86.5,14.8,0,10,.8,14],
  ['НИКАРАГУА',-85,12.9,0,10,.8,16],['КОСТА-РИКА',-84,10,-10,10,.7,24],
  ['ПАНАМА',-80.1,8.5,0,10,1,16],['КОЛУМБИЯ',-73.4,4.1,0,11,1,3.2],
  ['ВЕНЕСУЭЛА',-66.5,7.7,0,11,1,3.3],['ПЕРУ',-75,-9,0,12,1.7,2.8],
  ['ГАЙАНА',-58.9,4.9,57,10,.7,11],['СУРИНАМ',-55.92,4,0,10,.7,14],
  ['ФРАНЦУЗСКАЯ ГВИАНА',-53.1,3.95,0,10,.6,34],
  ['ЭКВАДОР',-78.4,-1.7,0,10,.9,12],['БРАЗИЛИЯ',-52,-10,0,16,3],
  ['БОЛИВИЯ',-64.7,-16.9,0,11,1.2,3.2],['ПАРАГВАЙ',-58.3,-23.2,0,10,1,7],
  ['УРУГВАЙ',-56,-32.8,0,10,1,12],['АРГЕНТИНА',-65,-38.5,-78,13,2,3],
  ['ЧИЛИ',-70.9,-30,-83,12,2,3],['АВСТРАЛИЯ',134,-25,0,16,3],
  ['НОВАЯ ЗЕЛАНДИЯ',172,-42,-48,11,1.3,4],['АНТАРКТИДА',18,-80,0,17,5],
  ['АНТАРКТИДА',-53,-83.3,0,15,3],['АНТАРКТИДА',113,-78,0,15,3],
  ['ЕГИПЕТ',30,26,0,11,1.3,4],['АЛЖИР',2,28,0,12,1.6,3],['ЛИВИЯ',18,27,0,12,1.5,3],
  ['МАЛИ',-3,17.4,0,11,1,5],['НИГЕР',9,17,0,11,1,5],['НИГЕРИЯ',8,9.3,0,11,1,5],
  ['СУДАН',30,15,0,12,1.3,4],['ЭФИОПИЯ',39.5,8,0,11,1,5],
  ['ДР КОНГО',23,-3,0,12,1,4],['ТАНЗАНИЯ',34.8,-6.5,0,11,1,7],
  ['АНГОЛА',17,-12.7,0,11,1,5],['ЮАР',25,-29.4,0,12,1.7,3],
  ['МАДАГАСКАР',46.8,-19,-68,11,1,6]
];
const areas=[
  ['ЯКУТИЯ',124.4,66,0,22,5],['КРАСНОЯРСКИЙ КРАЙ',94,65,-75,14,2.5],
  ['ЧУКОТКА',171,66,0,13,2.6],['ЯМАЛ',73,66.1,0,16,3],['КОМИ',55,64.5,0,15,3],
  ['ЮГРА',70,61.93,0,15,3],['ИРКУТСКАЯ ОБЛАСТЬ',105,57.7,-13,12,1.9],
  ['КАМЧАТКА',159,56,-61,11,2],['БУРЯТИЯ',111,54.1,0,12,2],
  ['ХАБАРОВСКИЙ КРАЙ',137,54.8,-39,11,1.5],['ЗАБАЙКАЛЬЕ',116,51.9,0,11,1.5],
  ['ТАЙМЫР',99,72,0,12,2],['КАРЕЛИЯ',33,63.5,-68,11,1.3],
  ['АЛТАЙ',86.7,51,0,11,1.7],['КУБАНЬ',39.55,45.46,0,11,1.7]
];
const emblems={kremlin:'w-landmark',palace:'d-government-plaza',church:'l-faith',peak:'terrain',lake:'r-hydro',volcano:'terrain',park:'w-park'};
export const emblem=kind=>emblems[kind]||kind;
export const cityCount=n=>!n?'':n>=1e6?(n/1e6).toFixed(n>=10?1:2).replace(/0$/,'').replace(/\.$/,'').replace('.',',')+' млн':n>=1000?(n/1000).toLocaleString('ru',{maximumFractionDigits:n>=10000?0:1})+' тыс.':String(n);
function gradient(g,y,h,stops){
  const c=g.createLinearGradient(0,y,0,y+h);
  stops.forEach((s,i)=>c.addColorStop(i/(stops.length-1),s));return c;
}
function box(g,x,y,w,h,r,bg,stroke){
  g.fillStyle=bg;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
  if(stroke){g.lineWidth=1;g.strokeStyle=stroke;g.stroke();}
}
function dot(g,x,y,r,bg,border){
  g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=bg;g.fill();
  if(border){g.lineWidth=1.1;g.strokeStyle=border;g.stroke();}
}
function pin(g,b){
  const color=b.selected?'#fff7b2':b.city.capital?'#ffe297':'#cda76a';
  g.save();
  g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.cx,b.tip);g.strokeStyle='#352715';g.lineWidth=2.6;g.stroke();
  g.lineWidth=1;g.strokeStyle=color;g.stroke();
  dot(g,b.cx,b.tip,b.selected?3.5:2.6,color,'#352214');
  g.restore();
}
function flag(g,b){
  const {x,y,w,h,city:c,pw,sz,selected,population}=b;
  const left=x-w/2,top=y-h/2,cap=c.capital;
  const rim=selected?'#fff7b2':cap?'#ffe297':'#cda76a';
  g.save();
  g.shadowColor='#080a09c9';g.shadowBlur=4;g.shadowOffsetY=2;
  box(g,left-1,top-1,w+2,h+2,5,'#302719','#3b3023');
  g.shadowBlur=0;g.shadowOffsetY=0;
  box(g,left,top,w,h,4,gradient(g,top,h,cap?['#914235','#682b21','#401914']:['#354552','#172532','#101c27']),gradient(g,top,h,['#fff3bc',rim,'#a7824b']));
  if(pw){
    const bg=cap?['#fbe69c','#d99c44','#a46025']:population>=1e6?['#74bcc9','#35849f','#235774']:population>=5e5?['#71baa1','#367e72','#21584e']:['#94accc','#536f9a','#304a70'];
    box(g,left+1,top+1,pw-1,h-2,[3,0,0,3],gradient(g,top,h,bg));
    g.fillStyle='#efcf8b';g.fillRect(left+pw,top+1,.8,h-2);
    g.font='bold '+(sz-1.6)+'px Arial';g.fillStyle=cap?'#492811':'#fff';g.textAlign='center';g.textBaseline='middle';
    g.shadowColor=cap?'transparent':'#041e27';g.shadowBlur=1;
    g.fillText(b.value,left+pw/2,y+.65);
  }
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+sz+'px Georgia,serif';g.fillStyle=cap?'#ffe392':'#fff5dc';g.shadowColor='#000';g.shadowBlur=1.4;
  g.fillText((cap?'★ ':'')+c.name,x+pw/2,y+.6);
  if(selected){g.lineWidth=1.4;g.strokeStyle='#fff9b2';g.beginPath();g.roundRect(left-1,top-1,w+2,h+2,5);g.stroke();}
  g.restore();
}
function textLabel(g,text,x,y,angle,size,spacing,land,limit=1e4){
  g.save();g.translate(x,y);g.rotate(angle*Math.PI/180);
  g.font=(land?'':'italic ')+size+'px Georgia,serif';
  g.textAlign='center';g.textBaseline='middle';g.letterSpacing=spacing+'px';
  g.lineJoin='round';g.lineWidth=2.2;g.strokeStyle=land?'#2733217a':'#10202c44';g.strokeText(text,0,0,limit);
  g.fillStyle=land==='foreign'?'#dce4e4ae':land==='continent'?'#e1ecec':land?'#fff1c8cc':'#c2dfeb99';g.fillText(text,0,0,limit);
  g.restore();
}
function clash(a,b,p=3){
  return Math.abs(a.x-b.x)*2<(a.w+b.w+2*p)&&Math.abs(a.y-b.y)*2<(a.h+b.h+2*p);
}
// Fit a comparison flag into a free horizontal interval. On a narrow screen
// the toolbar or the side panel may occupy a large part of that interval.
function pairFlag(W,H,boxes,cx,cy,ideal,index){
  const positions=[];
  for(const delta of [-33,33,-59,59,-85,85]){
    const y=cy+(index?-delta:delta);
    if(y<18||y>H-18)continue;
    let runs=[[6,W-6]];
    for(const b of boxes){
      if(Math.abs(y-b.y)>b.h/2+17)continue;
      const a=b.x-b.w/2-4,z=b.x+b.w/2+4;
      runs=runs.flatMap(([l,r])=>a>=r||z<=l?[[l,r]]:[[l,a],[z,r]].filter(([u,v])=>v-u>=30));
    }
    for(const [left,right] of runs){
      const w=Math.min(ideal,Math.floor(right-left));
      if(w<30)continue;
      const x=Math.min(right-w/2,Math.max(left+w/2,cx));
      const cost=Math.abs(x-cx)+Math.abs(delta)*1.6+Math.max(0,ideal-w)*3;
      positions.push({x,y,w,h:27,cost});
    }
  }
  return positions.sort((a,b)=>a.cost-b.cost)[0];
}
function textBox(g,t,x,y,angle,size,spacing){
  g.font=size+'px Georgia,serif';
  const len=g.measureText(t).width+spacing*t.length+6;
  const r=angle*Math.PI/180;
  return {x,y,w:Math.max(size,len*Math.abs(Math.cos(r))),h:size+len*Math.abs(Math.sin(r))};
}
function polarLabels(g,w,v,settings,reserved){
  if(!settings.layers.geography)return ()=>{};
  const {s,width,height,x0,y0}=v,boxes=[...reserved];
  const narrow=Math.min(width,height)<540;
  const portrait=height>width*1.35;
  const place=(title,x,y,size,spacing,land=false,angle=0)=>{
    const b=textBox(g,title,x,y,angle,size,spacing);
    if(x-b.w/2<5||x+b.w/2>width-5||y-b.h/2<5||y+b.h/2>height-5||boxes.some(r=>clash(b,r,5)))return;
    textLabel(g,title,x,y,angle,size,spacing,land);
    boxes.push(b);
  };
  const coord=(lon,lat)=>{
    const [x,y]=southPoint(w,lon,lat);
    return [(x-x0)*s,(y-y0)*s];
  };
  const cx=-x0*s,cy=-y0*s;
  if(cx>=0&&cx<width&&cy>=0&&cy<height){
    dot(g,cx,cy,7,'#162a36','#f6d79e');dot(g,cx,cy,2.4,'#ffe7ac');
    boxes.push({x:cx,y:cy,w:16,h:16});
    place('Южный полюс',cx,cy+23,narrow?11:14,.7,'continent');
  }
  place('АНТАРКТИДА',...coord(40,-79),narrow?13:20,narrow?1.7:4,'continent');
  for(const [name,lon,lat,angle] of [
    ['МОРЕ УЭДДЕЛЛА',-39,-67,0],['МОРЕ РОССА',-172,-73,0],
    ['ПРОЛИВ ДРЕЙКА',-63,-59,36],['МОРЕ АМУНДСЕНА',-115,-66,-55],
    ['МОРЕ БЕЛЛИНСГАУЗЕНА',-87,-64,-77],['ЮЖНЫЙ ОКЕАН',portrait?180:86,-55,0]
  ]){
    const [x,y]=coord(lon,lat);
    const size=name==='ЮЖНЫЙ ОКЕАН'?15:Math.min(12,Math.max(10,s*65));
    if(narrow&&name.includes('МОРЕ'))continue;
    place(name,x,y,narrow?10:size,narrow?.7:1.55,false,angle);
  }
  for(const [name,lon,lat] of [['0°',0,-62],['90° в. д.',90,-51],['180°',180,-62],['90° з. д.',-90,-51]]){
    place(name,...coord(lon,lat),narrow?11:13,.6,'foreign');
  }
  return ()=>{};
}
export function paintLabels(g,w,v,settings,reserved=[]){
  if(v.polar)return polarLabels(g,w,v,settings,reserved);
  const {width:W,height:H,s,sy,x0,y0}=v;
  const {layers,lens,cityLens}=settings;
  const selected=settings.selected||settings.highlight;
  const center=(x0+v.x1)/2;
  const px=(x,y)=>W/2+(w.wrapX(x,center)-center)*s*(v.globe?.parallel(y)??1);
  const py=y=>((v.globe?.row(y)??y)-y0)*sy;
  const boxes=[...reserved],markers=[],banners=[],features=[],areaLabels=[];
  const compact=W<700,rpx=w.grid.R*s;
  const scale=Math.min(1.48,Math.sqrt(s*5.96));
  const inside=a=>a.x>=a.w/2+4&&a.y>=a.h/2+4&&a.x<=W-a.w/2-4&&a.y<=H-a.h/2-4;
  const fit=(a,p=3)=>inside(a)&&!boxes.some(b=>clash(a,b,p));
  const visible=(x,y,r=0)=>x>=-r&&x<=W+r&&y>=-r&&y<=H+r;
  const chosen=selected?.type==='city'?selected:null;
  if(selected?.type==='region'){
    const anchor=(selected.outlineBounds[0]+selected.outlineBounds[2])/2;
    g.save();g.translate(v.global?-x0*s:px(anchor,selected.outlineBounds[1])-anchor*s,-y0*sy);g.scale(s,sy);
    const path=v.global?globePath(w,v,selected):outline(selected);
    g.strokeStyle='#352611';g.lineWidth=4/s;g.stroke(path);
    g.strokeStyle='#ffed9c';g.lineWidth=2.2/s;g.stroke(path);
    g.fillStyle='#ffdd7430';g.fill(path);g.restore();
  }
  const pins=[];
  if(settings.pair){
    settings.pair.forEach((entity,i)=>{
      const target=entity.type==='city'?entity:entity.center;
      const cx=px(target.x,target.y),cy=py(target.y);
      if(!visible(cx,cy))return;
      const color=i?'#8ddad8':'#f5cf81';
      const text=(i?'Б':'А')+'   '+entity.name;
      g.font='bold 14px Georgia,serif';
      const width=Math.min(W-24,Math.ceil(g.measureText(text).width)+19);
      const b=pairFlag(W,H,boxes,cx,cy,width,i);
      if(!b)return;
      const short=b.w<width*.72;
      if(short)b.w=30;
      pins.push({...b,cx,cy,text:short?text[0]:text,color,entity});
      boxes.push(b,{x:cx,y:cy,w:15,h:15});
    });
  }
  // Keep isolated administrative centres visible, including the western
  // exclave. A neighbour's flag must not cover the point to click.
  const centres=w.regions.map(r=>r.center).filter(c=>cityVisible(c,settings,rpx)&&visible(px(c.x,c.y),py(c.y)));
  const protectedDots=centres.filter(c=>!centres.some(d=>d!==c&&Math.hypot(c.x-d.x,c.y-d.y)*s<29))
    .map(c=>({x:px(c.x,c.y),y:py(c.y),w:10,h:10,c}));
  const room=W*H-reserved.reduce((sum,r)=>sum+r.w*r.h,0)*.82;
  const budget=Math.max(3,Math.round(Math.min(room/(lens?41000:24500),W*rpx/92)));
  const symbolScale=v.global?Math.min(.6,Math.max(.32,rpx/4)):Math.min(1,Math.max(.5,rpx/2.5));
  const ordered=settings.labelOrder||w.order;
  const people=c=>peopleMetrics.has(lens)?c[lens]||0:c.population;
  if(layers.cities||chosen||cityLens)for(const c of chosen?[chosen,...ordered.filter(t=>t!==chosen)]:ordered){
    const cx=px(c.x,c.y),cy=py(c.y),isSel=chosen===c;
    if(!visible(cx,cy,4)||!isSel&&!cityVisible(c,settings,rpx))continue;
    const tile=!lens&&cityVisible(c,settings,rpx)&&w.cityByCell.get(c.cell)===c&&!cityIsDot(c,rpx);
    markers.push({cx,cy,c,tile});
    if(!isSel&&(!layers.names||v.global||banners.length>=budget||lens&&!cityLens&&rpx<9&&c.population<1e6))continue;
    if(!isSel&&boxes.some(b=>clash({x:cx,y:cy,w:6,h:6},b,1)))continue;
    const important=isSel||c.capital||people(c)>=1e6;
    const sz=(c.capital?16:important?14:13)+(rpx>15?1:0)-(compact?1:0)-(rpx<1.6?1:0);
    const h=sz+8;
    g.font='bold '+sz+'px Georgia,serif';
    const tw=Math.ceil(g.measureText((c.capital?'★ ':'')+c.name).width);
    g.font='bold '+(sz-1.6)+'px Arial';
    const value=cityLens?(c[lens]==null?'':(peopleMetrics.has(lens)?cityCount(c[lens]):fmt(lens,c[lens]))):cityCount(c.population);
    const full=(cityLens||layers.values&&!lens)&&value&&(rpx>3.1||isSel)?Math.ceil(g.measureText(value).width)+10:0;
    const widths=full&&(isSel||important||c.center)?[full,0]:[full];
    place:for(const pw of widths){
      const width=pw+tw+16;
      const art=tile?Math.min(rpx,36)*(c.population<150000?.36:.74):c.capital&&layers.terrain&&!lens?12*symbolScale:0;
      const gap=h/2+art+9;
      const positions=[[0,-gap],[0,gap],[-width*.33,-gap],[width*.33,-gap]];
      if(c.center||important)positions.push([Math.min(W-width/2-9,Math.max(width/2+9,cx))-cx,-gap],[Math.min(W-width/2-9,Math.max(width/2+9,cx))-cx,gap]);
      if(important||c.center)positions.push([-width*.33,gap],[width*.33,gap]);
      if(c.center||important)positions.push([-width*.44,-gap],[width*.44,-gap],[-width*.44,gap],[width*.44,gap]);
      if(important||c.center&&rpx<7)positions.push([-(width/2+art+10),0],[width/2+art+10,0]);
      for(const [dx,dy] of positions){
        const b={x:Math.round(cx+dx)+.5,y:Math.round(cy+dy)+.5,w:width,h,city:c,population:people(c),pw,value,cx,cy,tip:cy,sz,selected:isSel};
        if(isSel)b.x=Math.max(width/2+5,Math.min(W-width/2-5,b.x));
        if(!fit(b,important?6:c.center?7:rpx<10?13:18))continue;
        if(!isSel&&protectedDots.some(o=>o.c!==c&&clash(b,o,0)))continue;
        // Protect the connector, the skyline and the city point from later banners.
        const line={x:(cx+b.x)/2,y:(cy+b.y)/2,w:Math.abs(cx-b.x)+4,h:Math.abs(cy-b.y)+4};
        if(!isSel&&boxes.some(o=>clash(line,o,0)))continue;
        boxes.push(b,line,{x:cx,y:cy,w:Math.max(14,art*1.7),h:Math.max(14,art*1.65)});
        banners.push(b);break place;
      }
    }
  }
  // Reserve landmarks before setting type. Closely spaced city sights can move
  // a few pixels, with a short line leading back to the original location.
  const objects=[...(layers.ports?w.ports:[]),...(layers.wonders?w.features:[])];
  if(selected?.type==='feature'||selected?.type==='port')objects.unshift(selected);
  for(const f of new Set(objects)){
    const ax=px(f.x,f.y),ay=py(f.y),chosen=selected===f;
    const port=f.type==='port';
    if(!visible(ax,ay)||(!chosen&&!port&&(rpx<3||lens&&rpx<10)))continue;
    const radius=chosen?17:port?Math.min(15,9+Math.sqrt(f.cargo)):Math.min(15,8.5+rpx*.18);
    const d=Math.min(94,Math.max(24,rpx*.8+radius));
    const places=[[0,0]];
    if(rpx>=9||chosen||port)places.push([d,0],[-d,0],[d*.72,d*.72],[-d*.72,d*.72],[0,d],[0,-d]);
    for(const [dx,dy] of places){
      const x=ax+dx,y=ay+dy,box={x,y,w:2*radius,h:2*radius};
      if(!fit(box,2)&&!(chosen&&!dx&&!dy))continue;
      if(!chosen&&markers.some(m=>Math.hypot(m.cx-x,m.cy-y)<radius+4))continue;
      boxes.push(box);features.push({x,y,radius,f,ax,ay,chosen});break;
    }
  }
  if(layers.geography&&v.global){
    for(const entry of [...worldAreas,...oceans]){
      const {lon,lat,span}=entry,title=entry.name.toUpperCase(),land=entry.type==='area';
      let [x,y]=screenPoint(w,v,...w.project(lon,lat));
      if(entry.id==='antarctica'&&v.globe.height*s<395)y=(v.globe.bottom-y0)*sy+14;
      if(lat>83)y=(v.globe.top-y0)*sy-15;
      if(!visible(x,y))continue;
      const size=Math.max(land?9:8,Math.min(land?17:14,s*248));
      const spacing=Math.max(.5,Math.min(3.2,s*49));
      const limit=w.earth.width*s*span/360;
      const length=t=>textBox(g,t,0,0,0,size,spacing).w-6;
      const lines=length(title)>limit?title.split(' '):[title];
      const width=Math.max(...lines.map(length));
      if(!land&&(width>limit*1.25||lines.length>2))continue;
      const box={x,y,w:Math.min(width,limit)+4,h:(size+2)*lines.length};
      if(!fit(box,2))continue;
      lines.forEach((t,i)=>textLabel(g,t,x,y+(i-(lines.length-1)/2)*(size+2),0,size,spacing,land?'continent':false,limit));
      if(land)areaLabels.push({...box,entry});
      boxes.push(box);
    }
  }else if(layers.geography){
    const placed=new Set();
    for(const list of [seas,countries])for(const [t,lon,lat,angle,size,spacing,min=0] of list){
      if(rpx<min||placed.has(t))continue;
      const [a,b]=w.project(lon,lat>81&&rpx<2.1?85.5:lat),x=px(a,b),y=py(b);
      if(!visible(x,y))continue;
      const fs=Math.min(size*1.6,Math.max(10,size*scale));
      const rect=textBox(g,t,x,y,angle,fs,spacing);
      if(fit(rect,0)){
        textLabel(g,t,x,y,angle,fs,spacing,list===countries?'foreign':false);boxes.push(rect);placed.add(t);
      }
    }
    const names=rpx<2.1?[]:rpx<11?areas:w.regions.map(r=>[r.name.toUpperCase(),...w.unproject(w.grid.cx(r.label),w.grid.cy(r.label)),0,13,2]);
    for(const [t,lon,lat,angle,size,spacing] of names){
      const [a,b]=w.project(lon,lat),x=px(a,b),y=py(b);
      if(!visible(x,y))continue;
      const fs=Math.max(10,size*scale);
      for(const offset of [0,-fs*1.6,fs*1.6]){
        const rect=textBox(g,t,x,y+offset,angle,fs,spacing);
        if(fit(rect,1)){
          textLabel(g,t,x,y+offset,angle,fs,spacing,true);boxes.push(rect);break;
        }
      }
    }
    if(layers.rivers&&rpx>9)for(const {name,pts} of w.raw.rivers){
      for(let j=12;j<pts.length-12;j+=18){
        const x=px(pts[j],pts[j+1]),y=py(pts[j+1])-7;
        if(!visible(x,y))continue;
        let angle=Math.atan2(pts[j+11]-pts[j-9],pts[j+10]-pts[j-10])*180/Math.PI;
        if(angle>90)angle-=180;
        if(angle<-90)angle+=180;
        const rect=textBox(g,name,x,y,angle,13,1.3);
        if(fit(rect,10)&&!markers.some(m=>clash(rect,{x:m.cx,y:m.cy,w:12,h:12},2))){
          textLabel(g,name,x,y,angle,13,1.3,false);boxes.push(rect);break;
        }
      }
    }
  }
  for(const {cx,cy,c,tile} of markers){
    if(cityLens)continue;
    if(tile||c.capital&&layers.cities&&layers.terrain&&!lens&&rpx<9)continue;
    const size=(c.center?3.2:2.25)*symbolScale;
    dot(g,cx+.5,cy+1,size+symbolScale,'#08151e80');
    dot(g,cx,cy,size,c.center?'#ffde8a':'#f3d5a5','#48341b');
  }
  for(const b of banners)pin(g,b);
  if(chosen&&!cityLens){
    const cx=px(chosen.x,chosen.y),cy=py(chosen.y);
    g.save();g.strokeStyle='#ffed9a';g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,7.5,0,Math.PI*2);g.stroke();
    dot(g,cx,cy,4,'#fff8c7','#342519');g.restore();
  }
  if(cityLens)for(const {cx,cy,c} of markers.slice().reverse()){
    const color=settings.colors[c.id];
    const radius=chosen===c?9:(people(c)>=1000000?7:c.center?6:5)*symbolScale;
    dot(g,cx+.5,cy+1,radius+1.5,'#08151e8f');
    dot(g,cx,cy,radius,css(color),chosen===c?'#fff092':'#f6ead3');
  }
  if(layers.cities&&layers.terrain&&!lens&&rpx<9){
    const c=w.cities.find(c=>c.capital);
    if(visible(px(c.x,c.y),py(c.y)))cathedral(g,px(c.x,c.y),py(c.y)+4*symbolScale,26*symbolScale);
  }
  for(const {x,y,f,ax,ay,radius,chosen} of features){
    if(x!==ax||y!==ay){
      g.beginPath();g.moveTo(x,y);g.lineTo(ax,ay);g.lineWidth=2;g.strokeStyle='#362614';g.stroke();
      g.lineWidth=1;g.strokeStyle='#ffe19a';g.stroke();
    }
    dot(g,x+1,y+1.5,radius+1.4,'#19130980');
    const nature=['park','peak','lake','volcano'].includes(f.kind);
    dot(g,x,y,radius,gradient(g,y-radius,radius*2,f.type==='port'?['#247895','#0b3651']:nature?['#386964','#163b38']:['#91583b','#532e20']),chosen?'#fff9c9':'#ffe19a');
    drawIcon(g,emblem(f.kind),x,y,radius*1.5,{color:'#ffe19b'});
    if(rpx>17||chosen||f.type==='port'&&rpx>7){
      g.font='bold 13px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
      const text={x,y:y+radius+11,w:g.measureText(f.name).width,h:15};
      if(fit(text,1)){
        g.lineWidth=3.3;g.strokeStyle='#1f251f';g.strokeText(f.name,x,text.y);
        g.fillStyle='#fff2ca';g.fillText(f.name,x,text.y);boxes.push(text);
      }
    }
  }
  for(const b of banners.slice().reverse())flag(g,b);
  for(const p of pins){
    g.save();
    g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.cx,p.cy);g.lineWidth=2;g.strokeStyle=p.color;g.stroke();
    dot(g,p.cx,p.cy,6,p.color,'#102233');
    box(g,p.x-p.w/2,p.y-p.h/2,p.w,p.h,5,'#0e1e2f',p.color);
    g.font='bold 14px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=p.color;g.fillText(p.text,p.x,p.y+.5,p.w-12);g.restore();
  }
  return (x,y)=>{
    const pin=pins.find(b=>Math.hypot(x-b.cx,y-b.cy)<8||Math.abs(x-b.x)<b.w/2+2&&Math.abs(y-b.y)<b.h/2+2);
    if(pin)return pin.entity;
    const b=banners.find(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(y-b.y)<b.h/2+2);
    if(b)return b.city;
    const feature=features.find(p=>Math.hypot(x-p.x,y-p.y)<p.radius+4);
    if(feature)return feature.f;
    const area=areaLabels.find(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(y-b.y)<Math.max(12,b.h/2+2));
    if(area)return area.entry;
    let d=10,target;
    for(const m of markers){
      const dist=Math.hypot(x-m.cx,y-m.cy);
      if(dist<d){target=m.c;d=dist;}
    }
    if(target)return target;
    for(const m of markers)if(m.tile&&Math.hypot(x-m.cx,y-m.cy)<Math.min(rpx,36)*(m.c.population>150000?.64:.3))return m.c;
    const p=mapPoint(w,v,x,y);
    if(p)return antarcticaAt(w,...p)||regionAt(w,...p);
  };
}
