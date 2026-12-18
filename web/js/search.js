export const normalize=str=>str.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'');
const aliases={
  'Санкт-Петербург':['спб','питер','ленинград','петербург'],'Москва':['мск','moscow'],
  'Екатеринбург':['екб','свердловск'],'Нижний Новгород':['нн','горький'],
  'Ханты-Мансийский АО':['хмао','югра','хмао-югра'],'Ямало-Ненецкий АО':['янао'],
  'Якутия':['саха'],'Кемеровская область':['кузбасс'],'Московская область':['подмосковье'],
  'Чукотский АО':['чукотка'],'Камчатский край':['камчатка'],'Ненецкий АО':['нао'],
  'Еврейская АО':['еао'],'Тыва':['тува'],'Северная Осетия':['алания'],
  'Татарстан':['рт'],'Башкортостан':['башкирия'],'Крым':['республика крым']
};
export function searchIndex(objects,regions){
  const indexed=objects.map(obj=>{
    const name=normalize(obj.name);
    const alt=[...(aliases[obj.name]||[])];
    if(obj.type==='region')alt.push(obj.fullName,obj.kind+' '+obj.name);
    if(obj.type==='port')alt.push('порт '+obj.name,'морской порт '+obj.name);
    if(obj.type==='city'){
      const region=regions[obj.region-1];
      alt.push('г '+obj.name,'город '+obj.name,obj.name+' '+region.name,obj.name+' '+region.fullName);
    }
    return {obj,name,alt:alt.map(normalize)};
  });
  return term=>{
    const q=normalize(term);
    if(!q)return [];
    const result=[];
    for(const {obj,name,alt} of indexed){
      const score=name===q?0:alt.includes(q)?1:name.startsWith(q)?2:name.includes(q)?3:alt.some(t=>t.startsWith(q))?4:9;
      if(score<9)result.push({obj,score});
    }
    return result.sort((a,b)=>a.score-b.score||(b.obj.population||0)-(a.obj.population||0)).slice(0,20).map(r=>r.obj);
  };
}
