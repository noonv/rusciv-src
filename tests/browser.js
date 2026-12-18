// Runs the same checks in the standalone file and in the ES-module site.
async function checkBrowser(win,log=()=>{}) {
  const doc=win.document;
  let assertions=0;
  const check=(ok,message)=>{
    if(!ok)throw new Error(message);
    assertions++;
  };
  const wait=ms=>new Promise(resolve=>win.setTimeout(resolve,ms));
  const until=async (test,description)=>{
    for(let i=0;i<120;i++){
      if(test()){check(true,description);return;}
      await wait(35);
    }
    throw new Error(description);
  };
  const q=selector=>doc.querySelector(selector);
  const all=selector=>[...doc.querySelectorAll(selector)];
  const click=selector=>{
    const button=q(selector);
    check(button,'Не найден элемент '+selector);
    button.click();
  };
  const set=(selector,value)=>{
    const el=q(selector);
    el.value=value;
    check(el.value===value,'В списке '+selector+' отсутствует '+value);
    el.dispatchEvent(new win.Event('change',{bubbles:true}));
  };
  const key=(key,code='',target=doc.body)=>target.dispatchEvent(new win.KeyboardEvent('keydown',{key,code,bubbles:true,cancelable:true}));
  const query=term=>{
    q('#search').focus();
    q('#search').value=term;
    q('#search').dispatchEvent(new win.Event('input',{bubbles:true}));
  };
  const enter=()=>key('Enter','Enter',q('#search'));
  const close=()=>key('Escape');
  const panel=()=>q('#panel').dataset.view;
  const safe=()=>{
    check(!/NaN|undefined|\[object Object\]|Infinity/.test(q('#panel').textContent+q('#legend').textContent),'Ошибка значения в '+panel());
    check(q('#panel').scrollWidth<=q('#panel').clientWidth+2,'Панель шире экрана '+panel());
  };
  const downloads=[];
  const old=win.HTMLAnchorElement.prototype.click;
  const original=win.location.hash;
  const failures=[];
  const onError=e=>failures.push(e.message||String(e.reason));
  win.addEventListener('error',onError);
  win.addEventListener('unhandledrejection',onError);
  try{
    win.HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,url:this.href});};
    await until(()=>q('#loading')?.hidden&&q('#scale').textContent,'Карта не появилась');
    check(q('#russia').getAttribute('aria-pressed')==='true','При первом запуске видна вся страна');
    check(q('#map').width>=win.innerWidth,'Разрешение холста');
    check(all('#stats button').length===5,'Пять сводных величин');
    const arms=q('#country svg.arms')?.getBoundingClientRect();
    check(arms?.width>15&&arms.height>15&&arms.right<=q('#country').getBoundingClientRect().right,'Герб в шапке');
    check(q('#stats [data-report="workers"]')&&!q('#stats [data-report="milk"],#stats [data-report="eggs"]'),'Занятость в шапке');
    check(all('[data-tool]').every(b=>b.getAttribute('aria-label')),'Подписи кнопок');
    click('#country');
    check(all('#panel [data-entity^="region-"]').length===89,'Перечень субъектов');
    safe();close();
    key('м','KeyM');
    await until(()=>q('#filterInfo')?.textContent.length>0,'Порог в слоях карты');
    for(const [filter,n] of [['centers',89],['1000000',16],['100000',170],['0',1133]]){
      set('#cityFilter',filter);
      await until(()=>q('#filterInfo').textContent.replace(/\s/g,'').includes('—'+n+'.'),'Количество городов '+filter);
    }
    for(const box of all('#panel input[data-layer]'))box.click();
    await wait(65);safe();
    click('[data-defaults]');
    check(q('#cityFilter').value==='auto'&&q('[data-layer="cities"]').checked,'Сброс слоёв');
    close();
    key('/','Slash');
    check(doc.activeElement===q('#search'),'Поиск с клавиатуры');
    query('мск');
    check(q('#option0 b').textContent==='Москва','Найти Москву');
    key('ArrowDown','ArrowDown',q('#search'));
    check(q('#search').getAttribute('aria-activedescendant')==='option1','Навигация по поиску');
    key('ArrowUp','ArrowUp',q('#search'));enter();
    check(panel().startsWith('city-')&&q('#cityArt'),'Карточка города');
    check(q('#panel').textContent.includes('март 2026')&&q('#panel').textContent.includes('2025'),'Периоды в карточке');
    click('#panel [data-report="rent"]');
    check(q('.focusRank').textContent.includes('Москва'),'Позиция выбранного города');
    click('[data-showrank]');
    check(doc.activeElement===q('.rank[aria-current]'),'Переход к строке в рейтинге');
    click('#panel [data-report="avgRent"]');
    check(q('.rank[aria-current]').dataset.entity==='region-1','Регион выбранного города');
    click('[data-back]');
    check(q('#reportMetric').value==='rent'&&q('.focusRank').textContent.includes('Москва'),'Возврат к позиции');
    click('[data-back]');
    check(q('#cityArt'),'Возврат к карточке города');
    click('[data-pair]');
    check(panel()==='pair'&&q('#pair0').options.length===1133,'Выбор двух городов');
    query('Владивосток');
    const vlad=q('#option0').dataset.entity;
    key('Escape','Escape',q('#search'));
    set('#pair1',vlad);
    query('Калининград');
    const kaliningrad=q('#option0').dataset.entity;
    key('Escape','Escape',q('#search'));
    set('#pair0',kaliningrad);
    const labels=new Map();
    const canvas=win.CanvasRenderingContext2D.prototype,fillText=canvas.fillText;
    try{
      canvas.fillText=function(text,x,y,...args){
        if(this.canvas===q('#map')&&/^[АБ]   /.test(text))labels.set(text,{x,y});
        return fillText.call(this,text,x,y,...args);
      };
      click('[data-pair-focus]');
      await until(()=>labels.size===2,'Видимость меток Калининграда и Владивостока');
      const top=q('#map').getBoundingClientRect().top;
      for(const [text,pt] of labels){
        check(doc.elementFromPoint(pt.x,pt.y+top)===q('#map'),'Метка за панелью '+text);
      }
    }finally{
      canvas.fillText=fillText;
    }
    check(q('.pairTitle').textContent.includes('Владивосток'),'Сравнение городов');
    const pairDetails=q('#panel').textContent.replace(/\s/g,'');
    check(pairDetails.includes('7357км')&&pairDetails.includes('+8ч'),'Расстояние и разница во времени');
    click('#panel [data-page="share"]');
    check(q('[data-copy]')&&q('[data-png]'),'Отправка из карточки');
    click('[data-close]');
    check(panel()==='pair'&&q('#pair0').value===kaliningrad&&q('#pair1').value===vlad,'Пара после возврата из меню отправки');
    safe();
    click('[data-back]');
    check(q('h2').textContent==='Москва','Возврат к первому городу');
    click('#panel [data-section="place"]');
    click('#panel [data-entity="region-1"]');
    click('[data-pair]');
    check(q('#pair1').options.length===89,'Выбор двух регионов');
    set('#pair1','region-89');safe();
    check(q('.pairMetric').textContent.includes('нет данных'),'Пропущенные значения в сравнении');
    close();
    key('0');
    query('Херсонская область');enter();
    check(q('h2').textContent==='Херсонская область'&&all('#panel [data-report]').length===4,'Охват для 89-й строки');
    check(q('#panel').textContent.includes('штриховк')||q('#panel').textContent.includes('Штриховка'),'Уточнение о границах');
    close();key('0');
    log('Слои, поиск, сравнение и границы проверены');
    key('е','KeyE');
    await until(()=>q('#eurasia').getAttribute('aria-pressed')==='true','Обзор Евразии');
    const worldCaption=new Set();
    const parameter=k=>new URLSearchParams(win.location.hash.slice(1)).get(k);
    try{
      canvas.fillText=function(text,...args){
        if(this.canvas===q('#map'))worldCaption.add(text);
        return fillText.call(this,text,...args);
      };
      click('#world');
      await until(()=>q('#world').getAttribute('aria-pressed')==='true'&&parameter('extent')==='world','Карта мира');
      check(q('#miniFrame').offsetWidth===0,'Дублирующая мини-карта скрыта');
      check(q('#extents').scrollWidth<=q('#extents').clientWidth+1,'Все три охвата поместились');
      check(q('#extents').getBoundingClientRect().left>q('#tools').getBoundingClientRect().right,'Кнопки разнесены');
      for(const title of ['СЕВЕРНАЯ','ЮЖНАЯ','АНТАРКТИДА','ЕВРОПА','АЗИЯ','АФРИКА','АВСТРАЛИЯ']){
        check([...worldCaption].some(s=>s.startsWith(title)), 'Подпись на карте мира '+title);
      }
    }finally{
      canvas.fillText=fillText;
    }
    const worldCode=win.location.hash;
    click('#plus');
    await until(()=>q('#world').getAttribute('aria-pressed')==='false','Приближение от мира');
    click('#minus');
    await until(()=>q('#world').getAttribute('aria-pressed')==='true','Отдаление до мира');
    const surface=q('#map'),box=surface.getBoundingClientRect();
    const pinch=(type,spread)=>{
      for(const sign of [-1,1]){
        surface.dispatchEvent(new win.PointerEvent(type,{
          bubbles:true,pointerType:'touch',pointerId:100+sign,
          clientX:box.left+box.width/2+sign*spread,clientY:box.top+box.height/2
        }));
      }
    };
    // Synthetic touch pointers cannot be captured by the browser.
    surface.setPointerCapture=()=>{};
    try{
      pinch('pointerdown',36);
      pinch('pointermove',90);
      await until(()=>q('#world').getAttribute('aria-pressed')==='false'&&!parameter('extent'),'Жест увеличения');
      pinch('pointermove',21);
      await until(()=>q('#world').getAttribute('aria-pressed')==='true'&&win.location.hash===worldCode,
        'Возврат к центру карты мира после сведения пальцев');
    }finally{
      pinch('pointerup',21);
      pinch('lostpointercapture',21);
      delete surface.setPointerCapture;
    }
    query('Америка');
    check(all('#results [data-entity^="area-"]').length===2,'В поиске обе Америки');
    for(const [name,id] of [['Северная Америка','north-america'],['Южная Америка','south-america'],['Антарктида','antarctica']]){
      query(name);enter();
      await until(()=>parameter('extent')===id,'Переход к материку '+name);
      check(q('#panel').hidden&&q('#results').hidden,'Карта после поиска материка');
    }
    check(q('#map').classList.contains('southView')&&!q('#miniFrame').offsetWidth,'Отдельный вид со стороны Южного полюса');
    const southCode=win.location.hash;
    click('#plus');
    await until(()=>parameter('projection')==='south'&&!parameter('extent'),'Приближение на полярной карте');
    const zoomedSouthCode=win.location.hash;
    key('0');
    await until(()=>parameter('extent')==='russia','Выход из полярной проекции');
    query(zoomedSouthCode);enter();
    await until(()=>q('#map').classList.contains('southView')&&parameter('projection')==='south','Полярный вид по коду карты');
    query(southCode);enter();
    await until(()=>parameter('extent')==='antarctica','Весь материк по коду карты');
    click('#capture');
    await until(()=>downloads.length,'Снимок Антарктиды');
    const polarFile=downloads.pop();
    check(polarFile.name==='RusCiv-antarctica.png'&&(await win.fetch(polarFile.url).then(r=>r.blob())).size>5000,'Экспорт Антарктиды в PNG');
    click('#minus');
    await until(()=>parameter('extent')==='world'&&!q('#map').classList.contains('southView'),'Возврат с Южного полюса к карте мира');
    query(worldCode);enter();
    await until(()=>q('#world').getAttribute('aria-pressed')==='true','Возврат по коду карты мира');
    key('0');
    await until(()=>q('#russia').getAttribute('aria-pressed')==='true','Возврат из обзорного вида');
    key('ц','KeyW');
    await until(()=>q('#world').getAttribute('aria-pressed')==='true','Обзор по клавише W');
    click('#capture');
    await until(()=>downloads.length,'Снимок карты мира');
    const globalFile=downloads.pop();
    check(globalFile.name==='RusCiv-world.png'&&(await win.fetch(globalFile.url).then(r=>r.blob())).size>5000,'Экспорт карты мира в PNG');
    log('Америки, Антарктида, карта мира, поиск материков и экспорт PNG проверены');
    click('#russia');
    await until(()=>q('#russia').getAttribute('aria-pressed')==='true','Обзор России');
    const flat=selector=>q(selector).textContent.replace(/\s/g,'');
    query('Калининград');enter();
    check(q('[data-section="people"][aria-pressed="true"]')&&flat('.popHero').includes('488690'),'Численность Калининграда');
    check(!q('[data-fold="prices"]').open&&q('[data-fold="prices"] [data-report="rent"]'),'Цены свёрнуты');
    check(all('.historyGraph [data-point]').length===8,'Число наблюдений населения');
    await until(()=>parameter('view')===kaliningrad,'Переход к городу записан в адрес');
    click('[data-point="1959"]');
    check(flat('.readout').includes('≈203600'),'Округлённая оценка численности');
    await until(()=>parameter('year')==='1959','Год на графике записан в адрес');
    check(all('.people [data-group]').length===20,'Возрастные группы жителей');
    check(flat('.citizens').includes('Регион17,4%')&&flat('.citizens').includes('Россия18,4%'),'Сопоставление возрастных долей');
    const firstCitizen=q('.people [data-group]');
    firstCitizen.dispatchEvent(new win.PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
    check(!q('.figureReadout').hidden&&flat('.figureReadout').includes('84,9'),'Подсказка на фигурке');
    firstCitizen.dispatchEvent(new win.PointerEvent('pointerout',{bubbles:true,pointerType:'mouse'}));
    check(q('.figureReadout').hidden,'Снятие подсказки');
    click('.citizens button[data-group="1"]');
    check(q('.citizens [aria-pressed="true"]').dataset.group==='1'&&q('.people .dim'),'Выделение возрастной группы');
    check(flat('.genderKey').includes('229524')&&flat('.genderKey').includes('260925'),'Состав по полу');
    safe();
    click('[data-section="work"]');
    check(flat('.dossier').includes('268,8')&&flat('.dossier').includes('839')&&flat('.dossier').includes('86300'),'Рабочая сила и зарплаты в городе');
    click('[data-series-jump="payHalf"]');
    check(flat('.readout').includes('99228,7')&&flat('.archive').includes('87909,7'),'Сопоставимые полугодия');
    click('[data-section="work"]');
    click('[data-jobs="region"]');
    check(flat('.labour').includes('556,2')&&q('.distribution'),'Рынок труда области');
    click('[data-jobs="jobs"]');
    check(all('.people [data-group]').length===20&&all('.citizens button').length===9,'Профессии по стране');
    await until(()=>parameter('jobPage')==='jobs','Раздел записан в адрес');
    click('[data-sex="women"]');
    check(flat('#occupations').includes('36436'),'Занятые женщины');
    await until(()=>parameter('sex')==='women','Фильтр по полу записан в адрес');
    set('#survey','regional');
    check(flat('.dossier').includes('400793')&&flat('.dossier').includes('Калининградскаяобласть'),'Занятия в регионе по переписи 2002 года');
    safe();
    click('[data-section="history"]');
    set('#historySeries','pay');
    check(flat('.readout').includes('67801,2'),'Начисленная зарплата в 2023 году');
    click('[data-point="2015"]');
    await until(()=>parameter('year')==='2015'&&parameter('series')==='pay','Сохранение показателя и года');
    const link=win.location.hash;
    click('[data-history-csv]');
    const records=await win.fetch(downloads.pop().url).then(r=>r.text());
    check(records.includes('Калининград;Калининградская область;')&&records.includes('1959;203600;Перепись;да')&&records.includes('2026;99228,7;I полугодие;'),'История и охват в CSV');
    set('#historySeries','population');
    click('.archive [data-lens="pop1959"]');
    check(all('#legend .years button').length===8&&q('#legend [data-year-lens="pop1959"][aria-pressed="true"]'),'Восемь лет на карте');
    for(const lens of ['census','residents']){
      click('#legend [data-year-lens="'+lens+'"]');
      check(q('#legend [data-report]').dataset.report===lens,'Смена года на карте '+lens);
    }
    click('#legend [data-lens=""]');
    query(link);enter();
    check(panel()===kaliningrad&&q('#historySeries').value==='pay'&&q('[data-point="2015"][aria-pressed="true"]')&&flat('.readout').includes('34142'),'Возврат к зарплате в 2015 году по ссылке');
    safe();close();
    query('Геническ');enter();
    check(q('.historyGraph')&&!q('.popHero'),'Город только с архивными данными');
    click('[data-section="work"]');
    check(q('#survey')&&!q('.labour')&&!q('[data-jobs="city"]'),'Отсутствие неподтверждённых городских показателей');
    safe();close();key('0');
    query('Хабаровск');enter();
    click('[data-section="work"]');click('[data-jobs="jobs"]');
    set('#survey','employers');
    check(flat('.employerJobs').includes('249353')&&flat('.employerJobs').includes('Хабаровскийкрай'),'Численность в организациях края');
    click('[data-job-type="vacancies"]');
    check(flat('.employerJobs').includes('25240')&&flat('.employerJobs').includes('9,2%'),'Вакансии края');
    await until(()=>parameter('jobType')==='vacancies'&&parameter('survey')==='employers','Восстановление переключателя вакансий');
    safe();close();key('0');
    log('Герб, Евразия, жители, занятость, история, CSV и сохранение ссылки проверены');
    for(const tab of ['0','1']){
      key('l','KeyL');
      click('#panel [data-tab="'+tab+'"]');
      const metrics=all('#panel [data-lens]').map(b=>b.dataset.lens).filter(Boolean);
      check(metrics.length===(tab==='0'?47:36),'Список линз');
      for(const metric of metrics){
        click('#panel [data-lens="'+metric+'"]');
        await wait(24);
        check(!q('#legend').hidden&&all('.bins button').length===10,'Легенда '+metric);
        const bins=all('.bins button:enabled');
        check(bins.length>=2,'Распределение '+metric);
        bins[0].click();
        check(q('.bins .on')===bins[0],'Выбор диапазона '+metric);
        await wait(22);
        bins[0].click();
        check(!q('.bins .on'),'Сброс диапазона '+metric);
        click('#legend [data-report]');
        check(q('#reportMetric').value===metric,'Рейтинг '+metric);
        check(q('.references a')?.href.startsWith('https://'),'Прямая ссылка на источник '+metric);
        const rows=all('.rank');
        if(['residents','industry','avgRent'].includes(metric)){
          click('[data-csv="ranking"]');
          const file=downloads.pop(),csv=await win.fetch(file.url).then(r=>r.text());
          const lines=csv.split('\r\n');
          check(lines[0].startsWith('Место;')&&lines.length===rows.length+1&&lines[1].startsWith('1;'),'Выгрузка рейтинга '+metric);
          if(metric==='residents')check(lines.length===1127&&!csv.includes('округлено'),'Точные значения на начало 2025 года');
        }
        const n=bins.reduce((sum,b)=>sum+Number(b.title.split(' · ')[1].split(' ')[0]),0);
        check(n===rows.length,'Совпадение рейтинга и гистограммы '+metric);
        safe();
        key('l','KeyL');
      }
      click('#panel [data-lens=""]');
      log('Проверено '+metrics.length+' линз и рейтингов');
    }
    click('#stats [data-report="industry"]');
    click('[data-month="6"]');
    check(q('#stats [data-report="industry"]').textContent.includes('42,6'),'Итоги за полугодие');
    click('#panel [data-lens="industry"]');
    check(q('#legend [data-period]').value==='6','Сохранение периода в легенде');
    set('#legend [data-period]','3');
    check(q('#stats [data-report="industry"]').textContent.includes('19,5'),'Итоги за квартал');
    click('#legend [data-report]');
    check(q('[data-month="3"]').getAttribute('aria-pressed')==='true','Месяц в рейтинге');
    click('[data-page="explore"]');
    set('#yMetric','build');
    click('[data-csv]');
    const quarter=await win.fetch(downloads.pop().url).then(r=>r.text());
    check(quarter.split('\r\n')[0].split('Январь–март 2026').length===3,'Синхронизация периодов в CSV');
    click('[data-back]');click('[data-month="9"]');close();
    click('#legend [data-lens=""]');
    query('#x=6400&y=3000&z=2&through=6&lens=build');enter();
    check(q('#legend [data-period]').value==='6'&&q('#stats [data-report="industry"]').textContent.includes('42,6'),'Сохранение периода в коде вида');
    query('#x=6770&y=3820&z=1&lens=rent');enter();
    click('#legend .mate');
    check(q('#legend [data-report]').dataset.report==='avgRent','От города к региону по одному товару');
    click('#legend [data-report]');
    check(q('#panel').textContent.replace(/\s/g,'').includes('30224,78'),'Среднее по стране');
    click('#panel [data-report="rent"]');
    check(all('.rank').length===201,'Обратный переход к городам');
    close();click('#legend [data-lens=""]');
    click('#stats [data-report="industry"]');
    click('[data-page="explore"]');
    set('#xMetric','living');set('#yMetric','livingChild');
    check(all('.point').length===89,'Все 89 субъектов на диаграмме');
    set('#district','Центральный');
    check(all('.point').length===18&&all('button.listrow').length===18,'Отбор по округу');
    click('[data-sort]');click('[data-swap]');safe();
    check(q('#yMetric').value==='living','Перестановка осей');
    click('[data-csv]');
    const first=downloads.pop();
    const csv=await win.fetch(first.url).then(r=>r.text());
    check(csv.split('\r\n').length===19&&csv.includes('Москва;21903;25342'),'Значения CSV по регионам');
    click('[data-tab="1"]');
    set('#xMetric','rent');set('#yMetric','bus');
    check(all('.point').length===all('button.listrow').length,'Строки сравнения городов');
    click('[data-csv]');
    const second=downloads.pop();
    const cityCsv=await win.fetch(second.url).then(r=>r.text());
    check(cityCsv.startsWith('Город;Регион;')&&cityCsv.includes('Москва;Москва;58120,08;'),'Городская выгрузка');
    click('.point');check(panel().startsWith('city-'),'Переход с графика');
    click('[data-back]');check(panel()==='explore'&&q('#xMetric').value==='rent','Возврат к диаграмме');
    close();key('0');log('Диаграммы, рейтинг и обе выгрузки CSV проверены');
    const code='#x=5000.0&y=3300.0&z=2.500&lens=rent&toggle=road%2Crail&filter=centers&view=reports&report=bus';
    query(code);enter();await wait(70);
    check(q('#reportMetric').value==='bus'&&q('#legend [data-report]').dataset.report==='rent','Восстановление кода вида');
    key('m','KeyM');
    check(q('#cityFilter').value==='centers'&&q('[data-layer="rail"]').checked&&q('[data-layer="road"]').checked,'Запомненные слои');
    click('[data-defaults]');close();
    click('.bins button:enabled');
    click('#capture');
    await until(()=>downloads.length,'Создание PNG');
    const file=downloads.pop();
    const blob=await win.fetch(file.url).then(r=>r.blob());
    const img=await win.createImageBitmap(blob);
    check(file.name==='RusCiv-rent.png'&&blob.type==='image/png'&&img.width>=win.innerWidth&&img.height>q('#map').clientHeight,'Формат и размер PNG');
    img.close();
    click('#legend [data-lens=""]');
    query('#x=NaN&z=Infinity&view=pair&pair=bad&lens=constructor&toggle=invalid');enter();
    check(panel()==='pair'&&q('#legend').hidden,'Повреждённая ссылка');
    close();key('0');key('?');check(panel()==='help','Справка');
    click('[data-page="guide"]');safe();
    check(all('.source a').length>=30,'Источники');
    click('[data-page="transport"]');
    check(all('#panel [data-entity^="port-"]').length===20,'Порты');
    click('[data-layer="ports"]');click('[data-layer="air"]');await wait(105);
    click('#panel [data-entity^="port-"]');safe();
    check(panel().startsWith('port-')&&q('#panel').textContent.includes('Январь 2026'),'Карточка порта');
    close();key('b','KeyB');click('#panel [data-entity^="feature-"]');safe();
    check(panel().startsWith('feature-'),'Карточка достопримечательности');
    close();key('0');
    await wait(120);
    check(failures.length===0,failures.join('\n'));
    return {assertions,dimensions:[win.innerWidth,win.innerHeight],png:blob.size};
  }finally{
    win.HTMLAnchorElement.prototype.click=old;
    win.removeEventListener('error',onError);
    win.removeEventListener('unhandledrejection',onError);
    query(original.startsWith('#x=')?original:'#x=6770&y=3820&z=1');enter();
  }
}
