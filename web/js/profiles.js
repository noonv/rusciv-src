import {num,counted,metrics,fmt,priceKeys,populationYears,observationYears,sources} from './data.js';
import {citizenSVG} from './render/art/people.js';

const sections={people:'Жители',work:'Работа',history:'История',place:'О городе'};
const scopeLabels={district:'Городской округ',area:'Включая район',shared:'Вместе с другим округом'};
const archives={
  population:['Население','чел.'],
  children:['До 16 лет','тыс. чел.','0107'],
  workAge:['Трудоспособный возраст','тыс. чел.','0108'],
  seniors:['Старше трудоспособного возраста','тыс. чел.','0109'],
  birthRate:['Рождаемость','‰','0120'],
  deathRate:['Смертность','‰','0121'],
  migration:['Миграционный прирост','чел.','0172'],
  employees:['Работники организаций','тыс. чел.','0506'],
  orgStaff:['Работники без малого бизнеса','тыс. чел.'],
  registeredJan:['Зарегистрированные безработные','чел.'],
  pay:['Начисленная зарплата','₽/мес.','1004'],
  payLarge:['Зарплата в крупных и средних организациях','₽/мес.'],
  payHalf:['Начисленная зарплата за I полугодие','₽/мес.'],
  pension:['Средняя пенсия','₽/мес.','1020'],
  homeArea:['Площадь жилья на человека','м²/чел.','5821']
};
const sectors={
  agriculture:'Сельское и лесное хозяйство, рыболовство',mining:'Добыча полезных ископаемых',
  manufacturing:'Обрабатывающие производства',energy:'Электроэнергия, газ и пар',water:'Водоснабжение и отходы',
  construction:'Строительство',retail:'Торговля и ремонт автомобилей',transport:'Транспорт и хранение',
  lodging:'Гостиницы и общепит',communication:'Информация и связь',estate:'Недвижимость',
  education:'Образование',health:'Здравоохранение и социальные услуги',other:'Остальные отрасли'
};
const jobs={
  manager:['Руководители','executive'],
  specialist:['Специалисты высшей квалификации','scholar'],
  technician:['Специалисты среднего уровня квалификации','engineer'],
  clerk:['Служащие по обработке информации и учёту','clerk'],
  service:['Работники сферы услуг и торговли, охраны','service'],
  farmer:['Квалифицированные работники сельского и лесного хозяйства, рыболовства','farmer'],
  worker:['Квалифицированные рабочие промышленности, строительства и транспорта','builder'],
  driver:['Операторы оборудования, сборщики и водители','maker'],
  labourer:['Неквалифицированные рабочие','young']
};
const colors=['#86cce3','#acd48d','#eac582','#c8a9e3','#e19780','#7cd3bc','#e3a9c5','#aebcea','#bcb7a1'];
const note=text=>'<p class="note">'+text+'</p>';
const title=text=>'<h3>'+text+'</h3>';
const row=(text,value)=>'<div class="row"><span>'+text+'</span><strong>'+value+'</strong></div>';
const fold=(id,label,body,open=false)=>'<details data-fold="'+id+'" '+(open?'open':'')+'><summary>'+label+'</summary>'+body+'</details>';
const anchor=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>';
const source=(index,label)=>anchor(sources.find(s=>s[0]===index)[2],label||index);
const sign=n=>n>0?'+':'';
const pointFormat=(key,[,value,scope])=>(scope==='rounded'?'≈ ':'')+num(value,2)+' '+archives[key][1];
function scopeText(key,point){
  if(scopeLabels[point?.[2]])return scopeLabels[point[2]];
  if(key==='population')return point[0]===2025?'Оценка на 1 января':'Перепись';
  if(key==='registeredJan')return 'На 1 января';
  if(key==='payHalf')return 'I полугодие';
  if(key==='payLarge')return 'Весь год';
  return 'Город';
}
export function observationLabel(c,key){
  const entry=c.observations?.[key];
  return entry?scopeLabels[entry[2]]||'':'';
}
export function approximate(c,key){
  return c.observations?.[key]?.[2]==='rounded'||key==='cityGrowth'&&c.rounded?'≈ ':'';
}
export function profileState(c,raw={}){
  const section=Object.hasOwn(sections,raw.section)?raw.section:'people';
  const series=c?.history&&Object.hasOwn(c.history,raw.series)?raw.series:'population';
  const year=c?.history?.[series]?.find(p=>p[0]===Number(raw.year))?.[0]||null;
  const sex=['men','women'].includes(raw.sex)?raw.sex:'total';
  const jobPage=['city','region','jobs'].includes(raw.jobPage)?raw.jobPage:'';
  const survey=['regional','national','employers'].includes(raw.survey)?raw.survey:'latest';
  const jobType=raw.jobType==='vacancies'?'vacancies':'staff';
  return {section,series,year,sex,jobPage,survey,jobType};
}
export function populationTimeline(metric){
  if(!Object.values(populationYears).includes(metric))return '';
  return '<div class="years" role="group" aria-label="Год наблюдения">'+Object.entries(populationYears).map(([year,key])=>
    '<button data-year-lens="'+key+'" title="'+metrics[key][2]+'" aria-pressed="'+(key===metric)+'">'+year+'</button>').join('')+'</div>';
}

// Each person represents about five percent. Allocate remaining figures to
// the largest fractional parts and retain exact observations in the key.
export function figureCounts(values,n=20){
  const total=values.reduce((s,v)=>s+v,0);
  if(!total)return values.map(()=>0);
  const sizes=values.map(v=>v*n/total),counts=sizes.map(Math.floor);
  const order=sizes.map((v,i)=>[i,v-counts[i]]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
  for(let i=0,left=n-counts.reduce((s,v)=>s+v,0);i<left;i++)counts[order[i][0]]++;
  return counts;
}
function figures(rows,total,vacancies=false){
  const counts=figureCounts(rows.map(r=>r.pct));
  const color=i=>rows[i].tint||colors[i%colors.length];
  const people=rows.map(({kind},i)=>Array.from({length:counts[i]},(_,j)=>
    '<span data-group="'+i+'" style="--tint:'+color(i)+'">'+citizenSVG(kind,{size:31,variant:j+i})+'</span>').join('')).join('');
  const n=Math.round(total/20);
  const caption='Одна фигурка ≈ '+(vacancies?places(n):num(n)+' чел.')+' · 5 %';
  return '<div class="citizens"><div class="people" aria-hidden="true">'+people+'</div>'+
    '<small class="figureCaption">'+caption+'</small><small class="figureReadout" role="status" hidden></small>'+
    rows.map(({label,value,pct,kind,compare},i)=>'<button data-group="'+i+'" style="--tint:'+color(i)+'" aria-pressed="false">'+
      citizenSVG(kind,{size:26,variant:i})+'<span><span class="groupName">'+label+'</span><small>'+value+'</small>'+
      (compare?'<small>'+compare+'</small>':'')+'</span><b>'+num(pct)+' %</b></button>').join('')+'</div>';
}
function showGroup(node,group){
  const card=node.closest('.citizens'),live=card.querySelector('.figureReadout');
  const buttons=card.querySelectorAll('button[data-group]'),button=buttons[group];
  const active=!!button,represented=active&&card.querySelector('.people [data-group="'+group+'"]');
  for(const el of card.querySelectorAll('[data-group]')){
    const match=group===el.dataset.group;
    el.classList.toggle('dim',active&&!match&&(!!represented||el.tagName==='BUTTON'));
    el.classList.toggle('preview',match);
  }
  card.querySelector('.figureCaption').hidden=active;
  live.hidden=!active;
  if(active)live.textContent=['.groupName','small','b'].map(s=>button.querySelector(s).textContent).join(' · ');
}
export function bindFigures(root){
  for(const event of ['pointerover','pointerout','focusin','focusout']){
    root.addEventListener(event,e=>{
      if(e.pointerType==='touch')return;
      const item=e.target.closest('.citizens [data-group]');
      if(!item||e.relatedTarget?.nodeType&&item.contains(e.relatedTarget))return;
      const card=item.closest('.citizens');
      const leave=event.endsWith('out');
      showGroup(item,leave?card.dataset.active:item.dataset.group);
    });
  }
}
export function highlightFigures(target){
  const node=target.closest('.citizens [data-group]');
  if(!node)return false;
  const panel=node.closest('.citizens'),group=node.dataset.group;
  const active=panel.dataset.active===group?'':group;
  panel.dataset.active=active;
  for(const el of panel.querySelectorAll('button[data-group]'))el.setAttribute('aria-pressed',String(active===el.dataset.group));
  showGroup(node,active);
  return true;
}
function distribution(items){
  const max=Math.max(1,...items.map(([,pct])=>pct||0));
  return '<div class="distribution">'+items.map(([name,pct],i)=>
    '<div style="--pct:'+100*(pct||0)/max+'%;--tint:'+colors[i%colors.length]+'"><span>'+name+'</span><b>'+(pct==null?'нет данных':num(pct,2)+' %')+'</b></div>').join('')+'</div>';
}
function industryBars(obj){
  const records=Object.entries(obj.sectors).filter(([id])=>id!=='other').sort((a,b)=>b[1]-a[1]);
  records.push(['other',obj.sectors.other]);
  return distribution(records.map(([id,value])=>[sectors[id],value]));
}
function places(n){
  return num(n)+' '+counted(n,'место','места','мест');
}
export function occupations(country,sex='total'){
  const [whole,...groups]=country.occupations;
  const rows=groups.map(r=>{
    const [label,kind]=jobs[r.occupation];
    return {label,kind,value:num(r[sex])+' тыс. чел.',pct:r[sex==='total'?'share':sex+'Share']};
  });
  return '<div class="tabs subTabs" role="group" aria-label="Группы занятий по полу">'+
    Object.entries({total:'Все',men:'Мужчины',women:'Женщины'}).map(([key,name])=>'<button data-sex="'+key+'" aria-pressed="'+(sex===key)+'">'+name+'</button>').join('')+'</div>'+
    row('Занятые в России · 2025',num(whole[sex])+' тыс. чел.')+figures(rows,whole[sex]*1000)+
    note('Доли рассчитаны внутри выбранной группы по всей стране. В таблице округлены и доли, и численность. '+source('Росстат · Группы занятий','Росстат, табл. 2.40'));
}
const historicalJobs={
  manager:'Руководители',specialist:'Специалисты высшей квалификации',
  technician:'Специалисты среднего уровня квалификации',clerk:'Служащие по обработке информации и учёту',
  service:'Обслуживание, ЖКХ и торговля',farmer:'Квалифицированные работники сельского и лесного хозяйства, рыболовства',
  worker:'Квалифицированные рабочие промышленности, строительства и транспорта',
  driver:'Операторы и машинисты установок и машин',labourer:'Неквалифицированные рабочие',
  military:'Военная служба',remainder:'Не распределены по группам'
};
export function historicalOccupations(area){
  const values=area.occupations02;
  if(!values)return '';
  const count=values.all;
  const sum=Object.entries(values).reduce((n,[k,v])=>k==='all'?n:n+v,0);
  const items=Object.entries(historicalJobs).map(([k,label])=>{
    const total=k==='remainder'?count-sum:values[k];
    return {label,value:num(total)+' чел.',pct:100*total/count,kind:jobs[k]?.[1]||'midlife'};
  });
  return title((area.name||'Россия')+' · 2002')+
    note('Перепись 2002 года. Занятые жители частных домохозяйств в возрасте 15–64 лет. Состав групп и возрастной охват отличаются от обследования 2025 года.')+
    row('Всего занятых',num(count)+' чел.')+figures(items,count)+
    note('Границы на дату переписи. Отдельно показана разница между итогом и суммой опубликованных категорий. '+source('Перепись 2002 · Занятия','Росстат, табл. 14.35'));
}
export function employerJobs(r,jobType='staff'){
  const {staff,vacancies,source:url}=r.survey24;
  const values=r.survey24[jobType],open=jobType==='vacancies';
  const rows=Object.entries(jobs).map(([id,[label,kind]])=>({
    label,kind,value:open?places(values[id]):num(values[id])+' чел.',pct:100*values[id]/values.all
  }));
  return '<small>'+r.name+' · 31 октября 2024</small>'+
    '<div class="tabs" role="group" aria-label="Данные организаций по профессиям">'+
    Object.entries({staff:'Работники',vacancies:'Вакансии'}).map(([k,label])=>
      '<button data-job-type="'+k+'" aria-pressed="'+(k===jobType)+'">'+label+'</button>').join('')+'</div>'+
    row(open?'Вакантные места':'Списочная численность',open?places(values.all):num(values.all)+' чел.')+
    row('Доля вакансий среди всех мест',num(100*vacancies.all/(vacancies.all+staff.all))+' %')+
    figures(rows,values.all,open)+note('Доли групп рассчитаны от числа '+(open?'вакансий':'работников')+' в обследованных отраслях. Малый бизнес исключён. Из-за округления сумма групп может отличаться от итога на единицу. '+anchor(url,'Росстат · 1-Т (проф)'));
}
function employerPanel(r,jobType){
  return '<div class="employerJobs" data-region="'+r.id+'">'+employerJobs(r,jobType)+'</div>';
}
function occupationSurvey(r,country,state){
  const options={latest:'Россия · 2025'};
  if(r.survey24)options.employers=r.name+' · организации, 2024';
  if(r.occupations02)options.regional=r.name+' · архив 2002';
  options.national='Россия · архив 2002';
  const survey=Object.hasOwn(options,state.survey)?state.survey:'latest';
  return title(survey==='employers'?'Профессии и вакансии':'Занятые по профессиям')+
    '<select aria-label="Территория и год распределения по профессиям" id="survey">'+Object.entries(options).map(([k,label])=>
      '<option value="'+k+'" '+(k===survey?'selected':'')+'>'+label+'</option>').join('')+'</select>'+
    (survey==='latest'?'<div id="occupations">'+occupations(country,state.sex)+'</div>':
      survey==='employers'?employerPanel(r,state.jobType):historicalOccupations(survey==='regional'?r:country));
}
export function nationalJobs(country,sex,open=false){
  return fold('occupations','Занятые по профессиям · Россия, 2025','<div id="occupations">'+occupations(country,sex)+'</div>',open);
}
export function workforce(r,open=false,jobType='staff'){
  if(!r.sectors)return '';
  const scope=r.name||'Россия';
  return fold('sectors','Занятые по отраслям · 2024',note(scope+' · Доли в среднегодовой численности занятых в экономике.')+industryBars(r)+
    note('Сумма долей может отличаться от 100 % из-за округления. '+source('Росстат · Занятость','Росстат, табл. 3.5–3.6')),open)+
    fold('profile','Возраст и образование занятых · 2024',note(scope+' · Обследование рабочей силы.')+
      row('Средний возраст, лет',num(r.meanAge))+
      title('Возраст, лет')+distribution(['15–19','20–29','30–39','40–49','50–59','60–69','70 и старше'].map((l,i)=>[l,r.workAges[i]]))+
      title('Образование')+distribution(['Высшее','Среднее профессиональное','Среднее общее','Основное общее','Без основного общего'].map((l,i)=>[l,r.workEdu[i]]))+
      note(anchor('https://rosstat.gov.ru/storage/mediabank/Region_Pokaz_2025.pdf#page=140','Росстат, табл. 3.8–3.9'))) +
    (r.survey24?fold('jobs24','Профессии и вакансии · 2024',employerPanel(r,jobType),jobType==='vacancies'):'')+
    (r.occupations02?fold('jobs02','Профессии · перепись 2002 года',historicalOccupations(r)):'');
}
export function labourStats(r){
  if(!r.labour)return '';
  return '<div class="labour">'+['labour','workers','unemployed','participation','employedPct','jobless'].map(key=>{
    const html='<span>'+metrics[key][0]+'</span><b>'+fmt(key,r[key])+'</b>';
    return r.type==='region'?'<button data-report="'+key+'">'+html+'</button>':'<div>'+html+'</div>';
  }).join('')+'</div>';
}

const cp='https://www.citypopulation.de/en/';
const extraSources={
  crimea:cp+'ukraine/krym/',sev:cp+'ukraine/admin/85__m_sevastopol/',ukrcities:cp+'ukraine/cities/',henichesk:cp+'ukraine/cherson/',
  osetia:'https://mojgorod.ru/r_sevosetia/index.html',saratov:'https://www.mojgorod.ru/saratov_obl/index.html',mur:'https://www.mojgorod.ru/murmansk_obl/index.html'
};
const recentTables={
  'Новоселье':'Петростат · Новоселье','Колтуши':'Колтуши · 2025','Алагир':'Северная Осетия · 2025',
  'Ардон':'Северная Осетия · 2025','Дигора':'Северная Осетия · 2025','Гаджиево':'Мурманская область · 2025',
  'Снежногорск':'Мурманская область · 2025','Заозёрск':'Заозёрск · 2025','Шелковская':'Шелковская · 2025'
};
function boundaryNote(c){
  const notes={
    'Шелковская':['В 2024 году в городскую черту вошла станица Гребенская.','shelkovsk'],
    'Наурская':['В 2024 году к городу присоединили село Чернокозово и станицу Мекенскую.','naurskaja'],
    'Ойсхара':['В 2024 году в городскую черту вошли сёла Верхний-Нойбер и Нижний-Нойбер.','ojshara']
  };
  if(notes[c.name]){
    const [text,slug]=notes[c.name];
    return note(text+' '+anchor('https://www.mojgorod.ru/chechen_r/'+slug+'/index.html','Мой Город'));
  }
  if(c.name==='Колтуши')return note('Город образован в 2023 году. Для 2021 года сложены результаты переписи двух деревень, Колтушей и Старой. '+source('Колтуши · Перепись','Областной законопроект'));
  if(c.name==='Севастополь')return note('Оценка относится ко всей территории города федерального значения, включая сельскую местность.');
  if(c.name==='Сочи')return note('В источниках различается охват Сочи по переписи 2021 года. В атласе использован итог 466 078 человек из сводной таблицы городов.');
  if(c.name==='Новоселье')return note('На дату оценки Новоселье было городским посёлком.');
  if(typeof c.founded==='number'&&c.history.population[0][0]<c.founded)return note('В архиве есть сведения о населении этой территории до указанного в справочнике года основания города.');
  if(c.status>2021)return note('Городской статус получен в '+c.status+' году. Более ранние значения относятся к населённому пункту до изменения статуса.');
  return '';
}
function populationSources(c){
  const links=[];
  if(c.historySource)links.push(anchor(cp+'russia/'+c.historySource+'/','City Population'));
  if(c.firstSource){
    const domain=[4,7].includes(c.firstSource)?'mojgorod.ru':'www.mojgorod.ru';
    links.push(anchor('https://'+domain+'/cities/pop1970_'+c.firstSource+'.html','Мой Город · 1959 и 1970'));
  }
  if(c.early)links.push(anchor('https://www.mojgorod.ru/cities/pop1989_'+c.early+'.html','Мой Город · 1979 и 1989'));
  if(c.extra)links.push(anchor(extraSources[c.extra],extraSources[c.extra].includes('mojgorod')?'Мой Город':'City Population'));
  if(c.pop21)links.push(source('Список городов','Перепись 2021'));
  if(c.pop25)links.push(recentTables[c.name]?source(recentTables[c.name]):source('Число жителей городов','Оценки 2025'));
  return links.join(' · ');
}
function historySource(c,key){
  if(key==='population')return populationSources(c);
  const local=c.localWork;
  if(local?.references[key])return local.publisher+' · '+local.references[key].map(([label,url])=>anchor(url||local.source,label)).join(' · ');
  if(key==='orgStaff')return source('Институт экономики УрО РАН');
  return anchor('https://www.mojgorod.ru/stat/city/tabC'+archives[key][2]+'.html','Мой Город · архив')+' · '+source('Росстат · Города России');
}
function explainSeries(c,key){
  if(key==='population')return 'До 2025 года показаны переписи. Границы и статус населённых пунктов могли измениться. Знак ≈ означает округление в источнике.';
  if(key==='orgStaff')return c.localWork?'Работники крупных и средних предприятий города.':'Среднесписочная численность работников организаций без малого бизнеса по данным Института экономики УрО РАН.';
  if(key==='registeredJan')return 'На учёте в службе занятости на начало года. На '+c.localWork.asOf+' зарегистрировано '+num(c.localWork.registered)+' чел.';
  if(key==='payLarge'||key==='payHalf')return 'Средняя месячная зарплата до удержаний в крупных и средних организациях городского округа. Суммы в ценах соответствующего года.';
  if(['children','workAge','seniors'].includes(key))return 'Данные на 1 января. Верхняя граница трудоспособного возраста менялась в 2020, 2022 и 2024 годах.';
  return metrics[key][5]+(['pay','pension'].includes(key)?' Суммы в ценах соответствующего года.':'');
}
function metricAt(key,year){
  if(key==='orgStaff'&&year===2024)return 'org24';
  return key==='population'?populationYears[year]:observationYears[key]===year?key:null;
}
export function chartReadout(c,key,year){
  const points=c.history[key],i=points.findIndex(e=>e[0]===year);
  const point=points[i],previous=points[i-1];
  let change='';
  if(previous){
    const delta=point[1]-previous[1];
    const approx=point[2]==='rounded'||previous[2]==='rounded'?'≈ ':'';
    const comparable=scopeLabels[point[2]]===scopeLabels[previous[2]];
    const text=comparable?approx+sign(delta)+num(delta,2)+' '+archives[key][1]+' к '+previous[0]+' г.':'Изменился охват территории';
    change='<small>'+text+'</small>';
  }
  return '<span>'+year+'<small>'+scopeText(key,point)+'</small></span><strong>'+pointFormat(key,point)+change+'</strong>';
}
function seriesGraph(c,key,year){
  const entries=c.history[key],values=entries.map(e=>e[1]);
  const max=Math.max(...values,0),min=Math.min(...values,0),range=max-min||1;
  const zero=100*-min/range;
  const selected=entries.find(e=>e[0]===year)||entries.at(-1);
  // Discrete columns keep missing periods empty of estimates. Dates are categories.
  return '<div class="historyGraph" data-series="'+key+'">'+
    '<div class="readout" role="status">'+chartReadout(c,key,selected[0])+'</div>'+
    '<div class="columns" style="--zero:'+zero+'%">'+entries.map(point=>{
      const [y,value]=point,label=y+' · '+scopeText(key,point)+' · '+pointFormat(key,point);
      return '<button data-point="'+y+'" aria-pressed="'+(y===selected[0])+'" aria-label="'+label+'" title="'+label+'">'+
        '<i style="height:'+100*Math.abs(value)/range+'%;bottom:'+100*(Math.min(value,0)-min)/range+'%;--ink-bar:'+(value<0?'#d99281':'#80c1d9')+'"></i><span>'+y+'</span></button>';
    }).join('')+'</div></div>';
}
function timeline(c,state){
  const key=state.series,points=c.history[key];
  const current=points.find(e=>e[0]===state.year)||points.at(-1);
  const choices=Object.keys(archives).filter(k=>c.history[k]);
  const picker=choices.length>1?'<label class="picker">Показатель<select id="historySeries">'+choices.map(k=>
    '<option value="'+k+'" '+(k===key?'selected':'')+'>'+archives[k][0]+'</option>').join('')+'</select></label>':title('Население');
  const links=points.map(point=>{
    const lens=metricAt(key,point[0]);
    const cell='<b>'+point[0]+'</b><span>'+scopeText(key,point)+'</span><strong>'+pointFormat(key,point)+'</strong>';
    return lens?'<button data-lens="'+lens+'" title="Показать на карте за '+point[0]+' год">'+cell+'<i>↗</i></button>':'<div>'+cell+'</div>';
  }).join('');
  return picker+seriesGraph(c,key,current[0])+
    note(explainSeries(c,key))+(key==='population'?boundaryNote(c):'')+'<div class="archive">'+links+'</div>'+
    (points.some(([y])=>metricAt(key,y))?note('Строки со стрелкой открывают карту за указанный год.'):'')+
    '<button data-history-csv class="action">Скачать историю · CSV</button>'+note(historySource(c,key));
}
export function historyRows(c,region){
  const header=['Город','Регион','Показатель','Единица','Год','Значение','Охват','Округлено'];
  const rows=[header];
  for(const [key,def] of Object.entries(archives)){
    for(const entry of c.history[key]||[]){
      const [year,value,flag]=entry;
      rows.push([c.name,region.name,def[0],def[1],year,String(value).replace('.',','),scopeText(key,entry),flag==='rounded'?'да':'']);
    }
  }
  return rows;
}
const ageLabels=['До 16 лет','Трудоспособный возраст','Старше трудоспособного возраста'];
const ageKinds=['child','midlife','elder'];
const ageShare=(area,i)=>num(100*area.ages24[i]/area.pop24)+' %';
export function areaAges(area,country,opened=false){
  if(!area.ages24)return '';
  const rows=area.ages24.map((value,i)=>({
    kind:ageKinds[i],label:ageLabels[i],value:num(value)+' чел.',pct:100*value/area.pop24,
    compare:area===country?'':'Россия · '+ageShare(country,i)
  }));
  const name=area.name||'Россия';
  return fold('ages','Возраст жителей · '+name,note(name+' · 1 января 2024')+
    row('Всего жителей',num(area.pop24)+' чел.')+figures(rows,area.pop24)+
    note('В трудоспособную группу включены мужчины 16–62 лет и женщины 16–57 лет. '+source('Росстат · Возраст жителей')),opened);
}
function ages(c,r,country){
  const keys=['children','workAge','seniors'],points=keys.map(k=>c.observations[k]);
  if(!points.every(Boolean)||!points.every(e=>e[2]===points[0][2]))return '';
  const total=points.reduce((s,p)=>s+p[1],0);
  const rows=points.map((point,i)=>({
    kind:ageKinds[i],label:ageLabels[i],
    pct:100*point[1]/total,value:pointFormat(keys[i],point),
    compare:(r.ages24&&r.name!==c.name?'Регион '+ageShare(r,i)+' · ':'')+'Россия '+ageShare(country,i)
  }));
  return title('Жители по возрасту')+'<small>'+scopeText(keys[0],points[0])+' · 1 января 2024</small>'+figures(rows,total*1000)+
    note('В трудоспособном возрасте учтены мужчины 16–62 лет и женщины 16–57 лет. Доли вычислены от суммы трёх групп.')+
    '<div class="factsFoot"><button class="textLink" data-series-jump="workAge">Динамика →</button>'+source('Росстат · Возраст жителей','Доли по регионам')+'</div>';
}
function gender(c,country,illustrated){
  if(!c.genderSource)return '';
  const link=cp+(c.genderSource.startsWith('ukraine/')?'':'russia/')+c.genderSource+'/';
  const {men,women}=country.sex21;
  const rows=[c.men,c.women].map((n,i)=>({
    kind:i?'censusWoman':'censusMan',label:i?'Женщины':'Мужчины',tint:i?'#eac2e3':'#addaf2',
    value:num(n)+' чел.',pct:100*n/c.pop21
  }));
  const chart=illustrated?figures(rows,c.pop21):
    '<div class="genderBar" aria-hidden="true"><i style="width:'+(100-c.femalePct)+'%"></i></div>'+
    '<div class="genderKey">'+rows.map(({label,value,pct})=>'<div><b>'+label+' · '+num(pct)+' %</b><small>'+value+'</small></div>').join('')+'</div>';
  return title('Состав населения')+'<small>Перепись · 1 октября 2021</small>'+
    chart+note('Доля женщин по России · '+source('Росстат · Пол и возраст',num(100*women/(men+women))+' %'))+
    '<div class="factsFoot">'+anchor(link,'Данные переписи')+'<button class="textLink" data-report="femalePct">Сравнить →</button></div>';
}
function residents(c,r,country,state,{metricButton}){
  let body='';
  if(c.pop25){
    body+='<div class="popHero"><div><b>'+approximate(c,'residents')+num(c.pop25)+'</b> чел.<small>На 1 января 2025</small></div>';
    if(c.pop21)body+='<button data-report="cityGrowth" class="'+(c.cityGrowth<0?'fall':'rise')+'">'+sign(c.cityGrowth)+num(c.cityGrowth,2)+' %<small>с переписи 2021</small></button>';
    body+='</div>';
    if(r.cities.length>1)body+='<small>По числу жителей в регионе · '+(r.cities.indexOf(c)+1)+' из '+r.cities.length+'</small>';
  }else body+=note('Для города доступны только архивные переписи. Сопоставимой современной оценки в источниках нет.');
  body+=boundaryNote(c);
  const dates=c.history.population,mapped=dates.filter(e=>populationYears[e[0]]).at(-1);
  body+='<div class="chartHead">'+title('Население')+'<button class="textLink" data-series-jump="population">История →</button></div>'+
    seriesGraph(c,'population',state.year)+
    '<div class="factsFoot"><span>Переписи'+(c.pop25?' и оценка 2025':'')+'</span><button class="textLink" data-report="'+(c.pop25?'residents':populationYears[mapped[0]])+'">Рейтинг →</button></div>';
  const ageFigures=ages(c,r,country);
  body+=ageFigures+gender(c,country,!ageFigures);
  if(!ageFigures&&r.ages24)body+=areaAges(r,country);
  const other=['birthRate','deathRate','migration','homeArea'].filter(key=>c[key]!=null);
  if(other.length)body+=title('Демография и жильё')+other.map(key=>metricButton(key,c)).join('');
  if(dates.some(e=>e[2]==='rounded'))body+=note('Знак ≈ указывает на округление в источнике.');
  body+=note('В истории собраны наблюдения за отдельные годы. Границы города могли меняться.');
  return body;
}
function townWork(c,{metricButton}){
  let html='';
  const loc=c.localWork;
  if(loc){
    const [year,gross]=c.history.payHalf.at(-1);
    html+=title(c.name+' · '+loc.asOf)+
      row('Рабочая сила',num(loc.labour)+' тыс. чел.')+row('Зарегистрированы безработными',num(loc.registered)+' чел.')+
      row('Зарегистрированная безработица',num(loc.regRate)+' %')+
      '<button class="textLink" data-series-jump="registeredJan">Безработные на начало года →</button>'+
      row('Начисленная зарплата',num(gross,2)+' ₽/мес.')+
      note('Зарплата в крупных и средних организациях до удержаний · I полугодие '+year+'. '+anchor(loc.source,loc.publisher))+
      '<div class="factsFoot"><button class="textLink" data-series-jump="payHalf">По полугодиям →</button><button class="textLink" data-series-jump="payLarge">За полные годы →</button></div>';
  }
  if(c.netPay!=null){
    html+=title('Доходы · I полугодие 2026')+['netPay','payChange','basket'].map(k=>metricButton(k,c)).join('')+
      note('Средняя зарплата после НДФЛ на крупных и средних предприятиях. Покупательная способность измерена в фиксированных наборах товаров и услуг. '+source('РИА Рейтинг · Зарплаты в 100 городах','РИА Рейтинг'));
  }
  if(c.sectors){
    html+=title('Занятость по отраслям в городе')+metricButton('org24',c)+
      '<button class="textLink" data-series-jump="orgStaff">Численность работников с '+c.history.orgStaff[0][0]+' года →</button>'+industryBars(c)+
      note('Доли в среднесписочной численности работников '+(c.name==='Калининград'?
        'крупных и средних организаций города. '+source('Паспорт Калининграда · 2026'):
        'организаций города без малого бизнеса. '+source('Институт экономики УрО РАН'))); 
  }
  const oldKeys=['employees','pay','pension'].filter(k=>c[k]!=null);
  if(oldKeys.length)html+=title('Занятость и доходы за прошлые годы')+oldKeys.map(k=>metricButton(k,c)).join('');
  const archive=['employees','pay','pension'].find(k=>c.history[k]);
  if(c.org24&&c.employees)html+=note('В муниципальном архиве и в разбивке по отраслям охват организаций может отличаться.');
  if(archive)html+='<button class="textLink" data-series-jump="'+archive+'">Архив занятости и доходов →</button>';
  return html;
}
function work(c,r,country,state,helpers){
  const local=townWork(c,helpers);
  const pages={};
  if(local)pages.city='Город';
  if(r.labour)pages.region='Регион';
  pages.jobs='Профессии';
  const current=Object.hasOwn(pages,state.jobPage)?state.jobPage:Object.keys(pages)[0];
  const options=Object.keys(pages).length>1?'<div class="workNav" role="group" aria-label="Показатели занятости">'+
    Object.entries(pages).map(([id,title])=>'<button data-jobs="'+id+'" aria-pressed="'+(current===id)+'">'+title+'</button>').join('')+'</div>':'';
  const missing=!local?note('В собранных таблицах нет отдельной статистики занятости для этого города.'):'';
  if(current==='city')return options+local;
  if(current==='jobs')return options+missing+occupationSurvey(r,country,state);
  return options+missing+title(r.name)+'<small>Весь регион · I квартал 2026</small>'+labourStats(r)+
    note('По обследованию рабочей силы среди жителей от 15 лет. '+source('Росстат · I квартал 2026','Росстат'))+
    workforce(r,true,state.jobType);
}
export function cityDossier(c,r,country,state,helpers,place){
  const {metricButton,action,objKey}=helpers;
  const panels={people:()=>residents(c,r,country,state,helpers),history:()=>timeline(c,state),place,work:()=>work(c,r,country,state,helpers)};
  const keys=priceKeys.filter(k=>c[k]!=null);
  const prices=keys.length?fold('prices','Средние цены в городе · март 2026',note('Средние потребительские цены Росстата за месяц. Для сравнения нажмите на строку.')+keys.map(k=>metricButton(k,c)).join('')):'';
  return '<div class="vista" '+(!['people','place'].includes(state.section)?'hidden':'')+'><canvas id="cityArt" aria-label="Условная панорама города" width="700" height="260"></canvas></div>'+
    '<div class="tabs cityTabs" role="group" aria-label="Разделы города">'+Object.entries(sections).map(([id,label])=>
      '<button data-section="'+id+'" aria-pressed="'+(id===state.section)+'">'+label+'</button>').join('')+'</div>'+
    '<section class="dossier" data-section-current="'+state.section+'">'+panels[state.section]()+'</section>'+
    action('data-pair="'+objKey(c)+'"','Сравнить с другим городом','chart')+prices;
}
