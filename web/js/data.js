const q='I квартал 2026',nine='Январь–сентябрь 2026',jan='1 января 2025',year='2024 год';
const minimum='Региональный норматив на месяц. В отдельных районах могут применяться другие суммы.';
export const metrics={
  living:['Прожиточный минимум','₽','2026 год','l-income','#ebc66e','В расчёте на душу населения. '+minimum],
  livingWork:['Минимум для трудоспособных','₽','2026 год','g-people','#e7c883',minimum],
  livingPension:['Минимум для пенсионеров','₽','2026 год','pop','#e4c989',minimum],
  livingChild:['Минимум для детей','₽','2026 год','l-home','#f3c878',minimum],
  pop25:['Население','чел.',jan,'pop','#8ec9e9','Оценка постоянного населения на начало 2025 года. Региональные данные доступны по 85 субъектам.'],
  industry:['Промышленность','млн ₽',nine,'y-production','#efac65','Отгрузка товаров, работ и услуг обрабатывающих производств. Сумма с начала года в текущих ценах.'],
  retail:['Торговля','млн ₽',q,'y-gold','#ffda64','Оборот розничной торговли.'],
  research:['Исследователи','чел.',q,'y-science','#68d5cb','Без совместителей и исполнителей по гражданско-правовым договорам. Часть значений не раскрывается.'],
  milk:['Молоко','тыс. т',q,'y-food','#b8d978','Производство молока в хозяйствах всех категорий.'],
  build:['Строительство','млн ₽',nine,'i-construction','#e6b07f','Объём работ по виду деятельности «Строительство».'],
  housing:['Ввод жилья','тыс. м²',q,'l-home','#dacdd6','Общая площадь введённых жилых помещений, включая дома на садовых участках.'],
  mine:['Добыча','млн ₽',q,'r-coal-mine','#edbf84','Отгрузка по виду деятельности «Добыча полезных ископаемых».'],
  eggs:['Яйца','млн шт.',q,'y-food','#c8d996','Производство яиц в хозяйствах всех категорий.'],
  agri:['Индекс сельского хозяйства','%',q,'l-farmland','#bedf80','Объём производства относительно I квартала 2025 года. 100 % означает тот же объём.'],
  wage:['Средняя зарплата','₽','Январь–февраль 2026','l-income','#ffd67e','Среднемесячная номинальная начисленная зарплата работников организаций до удержаний.'],
  cost:['Стоимость набора','₽','Март 2026','i-retail','#ffaf92','Фиксированный набор потребительских товаров и услуг для сравнения цен в регионах.'],
  labour:['Рабочая сила','тыс. чел.',q,'g-people','#91c9ef','Занятые и безработные в возрасте от 15 лет. Среднее за три месяца по обследованию рабочей силы.'],
  unemployed:['Безработные','тыс. чел.',q,'unemployment','#efb79a','Люди от 15 лет, которые не имели оплачиваемой работы, искали её и были готовы приступить к ней. По обследованию рабочей силы.'],
  participation:['Участие в рабочей силе','%',q,'g-people','#9cc9e1','Доля занятых и безработных среди жителей от 15 лет.'],
  employedPct:['Уровень занятости','%',q,'g-people','#89d7b4','Доля занятых среди жителей от 15 лет.'],
  meanAge:['Средний возраст занятых','лет',year,'pop','#dac9a3','Средний возраст занятых в экономике по обследованию рабочей силы.'],
  workers:['Занятые','тыс. чел.',q,'g-people','#a9c5e1','В среднем за три месяца среди жителей от 15 лет по обследованию рабочей силы.'],
  jobless:['Безработица','%',q,'unemployment','#efa990','Доля безработных в рабочей силе в возрасте от 15 лет.'],
  org:['Научные организации','ед.',q,'d-campus','#81cdc7','Организации, выполнявшие исследования и разработки.'],
  rnd:['Затраты на исследования','тыс. ₽',q,'y-science','#8bdbd1','Внутренние затраты организаций на исследования и разработки.'],
  young:['Молодые исследователи','чел.',q,'d-campus','#a29eee','Число исследователей в возрасте до 39 лет включительно.'],
  density:['Плотность населения','чел./км²',jan,'l-density','#99bff0','Население региона, делённое на справочную площадь.'],
  growth:['Изменение населения','%','2024 → 2025','g-people','#87d5af','Изменение численности с 1 января 2024 года по 1 января 2025 года.'],
  urbanPct:['Городское население','%',jan,'l-developed','#bbd3a6','Доля городского населения в общей численности.'],
  underPct:['До 16 лет','%','1 января 2024','pop','#83cbdc','Доля детей до 16 лет в населении региона.'],
  workingPct:['Трудоспособный возраст','%','1 января 2024','g-people','#a7d69c','Доля мужчин 16–62 лет и женщин 16–57 лет в населении региона. Возрастная группа включает и неработающих жителей.'],
  olderPct:['Старше трудоспособного возраста','%','1 января 2024','pop','#eac582','Доля мужчин от 63 лет и женщин от 58 лет в населении региона.'],
  area:['Площадь','км²','Справочно','terrain','#bad89d','Площадь региона по справочнику. Размер гексов условный.'],
  grp:['Валовой региональный продукт','млрд ₽',year,'y-gold','#ffda72','Валовая добавленная стоимость в основных ценах. Годовой показатель публикуется с задержкой.'],
  pc:['ВРП на душу населения','тыс. ₽',year,'l-income','#ebc66e','Валовой региональный продукт на одного жителя.']
};
export const topValues={pop25:'146,1 млн',industry:'66,1 трлн ₽',retail:'15,3 трлн ₽',research:'334,7 тыс.',workers:'74,6 млн'};
export const groups=[
  ['Экономика',['industry','build','retail','housing','mine']],
  ['Сельское хозяйство',['agri','milk','eggs']],
  ['Прожиточный минимум · 2026',['living','livingWork','livingPension','livingChild']],
  ['Рабочая сила',['labour','workers','unemployed','participation','employedPct','jobless','meanAge']],
  ['Доходы и расходы',['wage','cost']],
  ['Наука',['research','org','young','rnd']],
  ['Население и территория',['pop25','density','growth','urbanPct','area']],
  ['Возраст жителей · 2024',['underPct','workingPct','olderPct']],
  ['Региональные счета',['grp','pc']]
];
export const num=(v,d=1)=>v==null?'нет данных':v.toLocaleString('ru-RU',{maximumFractionDigits:d});
const ruCount=new Intl.PluralRules('ru');
export function counted(n,one,few,many){
  return ({one,few,other:few})[ruCount.select(n)]||many;
}
export function fmt(key,v){
  if(v==null)return 'нет данных';
  const unit=key==='basket'?counted(v,'набор','набора','наборов'):key==='meanAge'?counted(v,'год','года','лет'):metrics[key][1];
  return num(v,cityMetric(key)||priceMate[key]||['density','growth','urbanPct'].includes(key)?2:1)+' '+unit;
}
export const sources=[
  ['Росстат · Возраст жителей','Численность населения по трём основным возрастным группам на 1 января 2024 года.','https://rosstat.gov.ru/storage/mediabank/osn-07-2024.pdf#page=347','underPct workingPct olderPct'],
  ['Росстат · Пол и возраст','Распределение населения России по полу и возрасту по переписи 2021 года.','https://rosstat.gov.ru/storage/mediabank/Demogr_ejegod_2023.pdf#page=22'],
  ['Административные центры','Российский перечень. Пояснения по размещению органов власти Московской области и по четырём спорным регионам.','https://neuromisha.ru/spravochnik/subekty-rf/'],
  ['Состав РФ','Перечень из 89 субъектов по статье 65 Конституции РФ.','https://minjust.gov.ru/ru/documents/8011/'],
  ['Статус территорий','Резолюция Генассамблеи ООН ES-11/4 о территориальной целостности Украины.','https://digitallibrary.un.org/record/3990673?ln=ru'],
  ['Крым и Севастополь','Резолюция Генассамблеи ООН 68/262.','https://docs.un.org/ru/A/RES/68/262'],
  ['Прожиточный минимум · 2026','Сводка нормативных актов регионов на сайте КонсультантПлюс. Использованы значения в целом по субъекту.','https://www.consultant.ru/document/cons_doc_LAW_407365/','living livingWork livingPension livingChild'],
  ['Социальный фонд России','Приложение к сборнику за 2026 год, в том числе значения по четырём дополнительным строкам российского перечня.','https://sfr.gov.ru/files/id/press_center/pr/booklet/2026/Posobiya_grajdanam_imeyuschim_detey_2026.pdf#page=26','living livingWork livingChild'],
  ['Социальный фонд России · Пенсионеры','Прожиточный минимум для пенсионеров в субъектах на 2026 год.','https://sfr.gov.ru/grazhdanam/spravochnaya_informaciya/prozhitochniy_minimum_pensionery/','livingPension'],
  ['Росстат · I квартал 2026','Доклад о социально-экономическом положении России. Занятость, зарплата, цены, добыча, розница, животноводство и ввод жилья.','https://rosstat.gov.ru/storage/mediabank/osn-03-2026.pdf#page=241','retail mine housing milk eggs workers wage jobless cost labour unemployed participation employedPct'],
  ['Росстат · Промышленность','Ежемесячные объёмы отгрузки за январь–сентябрь 2026 в таблице Roschart.','https://roschart.ru/dataset/otgruz-sub-mes-09-2026-obem-otgruzhennyh-tovarov-sobstvennog-3','industry'],
  ['Росстат · Строительство','Январь–сентябрь 2026, таблица Roschart.','https://roschart.ru/dataset/operativ-09-obem-rabot-vypolnennyh-po-vidu-deyatelnosti-stro','build'],
  ['Росстат · Наука','Январь–март 2026, таблица Roschart.','https://roschart.ru/dataset/osn-pok-nauka-1kv-2026-osnovnye-pokazateli-deyatelnosti-orga','research org young rnd'],
  ['Росстат · Сельское хозяйство','Индекс выпуска за I квартал 2026, таблица Roschart.','https://roschart.ru/dataset/sbkv-1-2026-indeksy-proizvodstva-produkcii-selskogo-hozyayst','agri'],
  ['Распоряжение № 3548-р','Дотации на балансировку бюджетов от 27 ноября 2026 года.','https://www.consultant.ru/document/cons_doc_LAW_549949/c8175eee4d418d55afda4c471655494362e168d9/'],
  ['Росстат · Население','Оценка на 1 января 2025 года, таблица Roschart.','https://roschart.ru/dataset/okpopul-comp2025-site-ocenka-chislennosti-postoyannogo-nasel','pop25 growth density urbanPct'],
  ['Росстат · Городское население','На 1 января 2025 года, таблица Roschart.','https://roschart.ru/dataset/okpopul-comp2025-site-gorod','urbanPct'],
  ['Валовой региональный продукт','Росстат, отчёты по федеральным округам за I квартал 2026 года, таблицы за 2024 год.','https://www.rosstat.gov.ru/folder/11109/document/13260','grp pc'],
  ['ВРП центральных регионов','Сводка за 2024 год в Википедии.','https://ru.wikipedia.org/wiki/Центральный_федеральный_округ#ВРП_и_экономика_ЦФО','grp pc'],
  ['Площадь и перепись','Сводная таблица по субъектам из Википедии.','https://en.wikipedia.org/wiki/List_of_federal_subjects_of_Russia_by_population','area density'],
  ['Крупные города · 2025','Оценки Росстата для 78 городов в таблице «НейроМиша».','https://neuromisha.ru/spravochnik/krupneyshie-goroda-rossii/krupneyshie-goroda-rossii.pdf','residents'],
  ['Число жителей городов','Оценки на 1 января 2025 года по Росстату. Перепроверены по сводке «Мой Город».','https://www.statgorod.ru/rating','residents'],
  ['Мой Город','Численность на 1 января 2025 года с округлением в тысячах человек, разделы по размеру города.','https://www.mojgorod.ru/cities/pop2025_3.html','residents'],
  ['Петростат · Новоселье','Оценка на 1 января 2025 года по Ленинградской области. В тот момент Новоселье было городским посёлком.','https://78.rosstat.gov.ru/storage/mediabank/%D0%9B%D0%9E%20%D1%87%D0%B8%D1%81%D0%BB%20%D0%BD%D0%B0%2001.01.2025%20%D0%BF%D0%BE%20%D0%9C%D0%9E%20.pdf','residents'],
  ['Северная Осетия · 2025','Уточнены оценки для Алагира, Ардона и Дигоры.','https://www.statgorod.ru/region/respublika-severnaia-osetiia-alaniia','residents'],
  ['Мурманская область · 2025','Оценки для Гаджиево и Снежногорска.','https://www.statgorod.ru/region/murmanskaia-oblast?type=city','residents'],
  ['Заозёрск · 2025','Региональная программа Мурманской области. Данные на начало 2025 года.','https://base.garant.ru/413325542/','residents'],
  ['Шелковская · 2025','Оценка населения города после изменения границы.','https://www.mojgorod.ru/chechen_r/shelkovsk/index.html','residents cityGrowth'],
  ['Колтуши · 2025','Оценка на начало 2025 года в действовавших на эту дату границах.','https://www.statgorod.ru/region/leningradskaia-oblast/koltusi','residents'],
  ['Колтуши · Перепись','Суммарная численность двух деревень, из которых впоследствии образовался город. Приложение к проекту областного закона.','https://sazd.lenoblzaks.ru/SAZD/%D1%84%D0%B0%D0%B9%D0%BB/2412440/%D0%9F%D1%80%D0%BE%D0%B5%D0%BA%D1%82_%D0%9E%D0%97_2532_1_23_06_0-pdf#page=44','census cityGrowth'],
  ['Росстат · Цены в городах и регионах','Март 2026, таблица Roschart. Для страны, регионов и городов взяты отдельные строки Росстата.','https://roschart.ru/dataset/sred-potreb-cen-06-2026-srednie-potrebitelskie-ceny-tarify-n-2','rent internet ticket hotel bus petrol lunch bread milkPrice eggPrice potato apple'],
  ['Росстат · Занятость','Регионы России. Социально-экономические показатели, выпуск 2025 года. Отрасли, возраст и образование занятых в 2024 году. Таблицы 3.5, 3.6, 3.8 и 3.9.','https://rosstat.gov.ru/storage/mediabank/Region_Pokaz_2025.pdf#page=128','meanAge'],
  ['Перепись 2002 · Занятия','Росстат, том 14, таблица 35. Занятые в частных домохозяйствах в возрасте 15–64 лет. Для Архангельской и Тюменской областей вычтены автономные округа.','https://perepis2002.rosstat.gov.ru/ct/html/TOM_14_35.htm'],
  ['Росстат · Группы занятий','Численность занятых по полу и группам занятий за 2025 год. Таблица 2.40 в Roschart.','https://roschart.ru/dataset/rc-02-2026-2-40-chislennost-zanyatyh-po-polu-i-gruppam-zanya'],
  ['РИА Рейтинг · Зарплаты в 100 городах','Итоги I полугодия 2026 года. Зарплата после НДФЛ в крупных и средних организациях.','https://riarating.ru/infografika/20261012/630304063.html','netPay basket payChange'],
  ['Росстат · Города России','Основные социально-экономические показатели городов. Выпуск 2024 года. Для ряда показателей территорией учёта служит городской округ или район.','https://rosstat.gov.ru/storage/mediabank/Region_Goroda_2024.pdf','employees pay children workAge seniors homeArea pension migration birthRate deathRate'],
  ['Мой Город · Архив','Сводные таблицы показателей городов за отдельные годы. Прямые ссылки приведены в истории каждого города.','https://www.mojgorod.ru/stat/city/','employees pay children workAge seniors homeArea pension migration birthRate deathRate'],
  ['Институт экономики УрО РАН','Крупнейшие города России, 2025 год. Численность работников за 2023 и 2024 годы и структура занятости за 2024 год.','https://uiec.ru/wp-content/uploads/2025/07/Крупнейшие-города_2025-2.pdf#page=16','org24'],
  ['Паспорт Калининграда · 2026','Численность работников крупных и средних организаций и их распределение по отраслям.','https://www.klgd.ru/city/pasport_goroda_2026.pdf#page=21','org24'],
  ['Администрация Калининграда','Оценка рабочей силы, зарегистрированные безработные и заработная плата в городе в 2026 году.','https://www.klgd.ru/activity/economy/planirovaniye/prognoz/otkorrekt_prognoz2026_2031.pdf#page=10'],
  ['City Population · Переписи','Итоги переписей, состав населения по полу и оценки на начало 2025 года. На страницах городов даны ссылки на конкретные таблицы.','https://www.citypopulation.de/en/russia/','pop1979 pop1989 pop2002 pop2010 census residents femalePct cityGrowth'],
  ['Мой Город · Ранние переписи','Численность в 1959 и 1970 годах по материалам переписей. Значения округлены, обычно до сотен человек.','https://www.mojgorod.ru/cities/pop1970_1.html','pop1959 pop1970'],
  ['Мой Город · История населения','Переписи 1979 и 1989 годов. Часть значений округлена до сотен человек.','https://www.mojgorod.ru/cities/pop1989_1.html','pop1979 pop1989'],
  ['City Population · Украина','Исторические результаты переписей. Для семи городов есть только архивные значения.','https://www.citypopulation.de/en/ukraine/cities/','pop1979 pop1989'],
  ['Список городов','Даты и результаты переписи на 1 октября 2021 года. Википедия, CC BY-SA 4.0.','https://ru.wikipedia.org/wiki/Список_городов_России','census'],
  ['Координаты городов','HFLabs и DaData, CC BY-SA 4.0. Дополнено по статьям о городах.','https://github.com/hflabs/city'],
  ['Часовые зоны','Смещения времени в справочнике городов. Для сравнения регионов используются их центры.','https://base.garant.ru/12186461/5633a92d35b966c2ba2f1e859e7bdd69/'],
  ['Контуры регионов','Click That ’Hood, геометрия 2013 года, обновлена и упрощена для векторного отображения.','https://github.com/codeforgermany/click_that_hood/blob/master/public/data/russia.geojson'],
  ['Карта мира','Natural Earth, данные world.geo.json. Контуры стран и Антарктиды.','https://github.com/johan/world.geo.json'],
  ['Северная Америка','Контуры Канады из DataMaps. Точки на общей границе с США согласованы с соседним контуром.','https://github.com/markmarkoh/datamaps/blob/master/src/js/data/world.topo.json'],
  ['Аляска','Детали побережья Аляски и островов Кадьякского архипелага по данным US States GeoJSON.','https://github.com/glynnbird/usstatesgeojson/blob/master/alaska.geojson'],
  ['Острова Тихого океана','Алеутские и Гавайские острова, острова Берингова моря по береговой линии Natural Earth масштаба 1 к 50 млн.','https://github.com/martynafford/natural-earth-geojson/blob/master/50m/physical/ne_50m_coastline.json'],
  ['Побережья и острова','Берега Балтийского моря и острова Карибского бассейна по Natural Earth.','https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson'],
  ['Малые Антильские острова','Гваделупа, Мартиника, Сен-Мартен и Сен-Бартелеми по отдельным территориальным единицам Natural Earth.','https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_map_units.geojson'],
  ['Озёра мира','Natural Earth. Великие озёра, Титикака и другие озёра Америки и Африки.','https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_lakes.geojson'],
  ['Озёра','Natural Earth. Слой озёр масштаба 1 к 50 млн. Для ряда водоёмов контуры дополнительно уточнены.','https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_lakes.geojson'],
  ['Достопримечательности','В том числе объекты из списка ЮНЕСКО.','https://whc.unesco.org/en/statesparties/ru/'],
  ['Морские порты','Перевалка в январе 2026 года. Ассоциация морских торговых портов, данные АО «Морцентр».','https://www.morport.com/rus/news/gruzooborot-morskih-portov-rossii-za-yanvar-2026-goda?height=auto&inline=true&width=550'],
  ['Воздушные линии · Пулково','Пять популярных внутренних направлений аэропорта летом 2026 года.','https://pulkovoairport.ru/about/press_center/news/72602/'],
  ['Воздушные линии · «Аэрофлот»','Пять внутренних направлений «Аэрофлота» и «России» по пассажиропотоку летом 2026 года.','https://www.aviaport.ru/news/aeroflot-podvel-itogi-perevozok-za-leto-samye-populyarnye-rossiyskie-i-zarubezhnye-napravleniya/'],
  ['Транссибирская магистраль','Схематичные маршруты по опорным станциям.','https://transsib.ru/large-st.htm'],
  ['Атлас Калининградской области','Физическая карта области и прилегающих районов. Берега заливов и косы показаны схематично.','https://hgepro.ru/mapgis/subekt/kalinin/physmap_30_31.pdf#page=1'],
  ['Реки Калининградской области','Опорные точки, истоки и устья рек бассейна Преголи.','https://istok39.ru/shema_pregoli'],
  ['USA Civ','Андрей Карпаты, 2026. Часть исходного кода отрисовки использована по лицензии MIT.','https://karpathy.ai/usaciv/']
];

const march='Март 2026',half='I полугодие 2026',start24='1 января 2024',old='2023 год';
const boundaries='Границы и статус некоторых населённых пунктов менялись. Знак ≈ означает округление в источнике.';
const jobs='Крупные и средние организации. Среднее за полугодие по данным РИА Рейтинг.';
const censusRow=y=>['Население · '+y,'чел.','Перепись '+y,'pop','#a9cee7','Численность по переписи соответствующего года. '+boundaries];
export const populationYears={1959:'pop1959',1970:'pop1970',1979:'pop1979',1989:'pop1989',2002:'pop2002',2010:'pop2010',2021:'census',2025:'residents'};
export const populationYear=key=>Number(Object.keys(populationYears).find(year=>populationYears[year]===key))||null;
export const observationYears={children:2024,workAge:2024,seniors:2024,homeArea:2024,pension:2024,employees:2023,pay:2023,migration:2023,birthRate:2023,deathRate:2023};
export const priceKeys=['rent','internet','ticket','hotel','bus','petrol','lunch','bread','milkPrice','eggPrice','potato','apple'];
export const cityGroups=[
  ['Жители',['residents','cityGrowth','femalePct','children','workAge','seniors']],
  ['Работа и доходы',['netPay','basket','payChange','org24','employees','pay','pension']],
  ['Демография и жильё',['migration','birthRate','deathRate','homeArea']],
  ['Переписи населения',['census','pop2010','pop2002','pop1989','pop1979','pop1970','pop1959']],
  ['Средние цены · март 2026',priceKeys]
];
export const cityMetrics={
  residents:['Жителей в городе','чел.',jan,'pop','#93c7e4','Оценка постоянного населения на начало 2025 года. Для Севастополя указан весь город федерального значения, включая сельскую местность.'],
  census:['Жителей по переписи','чел.','1 октября 2021','pop','#a9cee7','Итоги переписи. За прошедшие годы границы и статус некоторых населённых пунктов изменились.'],
  pop2010:censusRow(2010),pop2002:censusRow(2002),pop1989:censusRow(1989),pop1979:censusRow(1979),pop1970:censusRow(1970),pop1959:censusRow(1959),
  cityGrowth:['Изменение с переписи','%','2021 → 2025','g-people','#87d5af','Изменение численности с переписи 2021 года до 1 января 2025 года. В ряде городов изменилась территория учёта. В Наурской, Ойсхаре и Шелковской рост связан в том числе с присоединением населённых пунктов.'],
  femalePct:['Доля женщин','%','Перепись 2021','g-people','#ddadd5','Доля женщин в численности постоянного населения по итогам переписи.'],
  netPay:['Зарплата после НДФЛ','₽/мес.',half,'l-income','#ffd67e','Средняя зарплата после вычета подоходного налога. '+jobs],
  basket:['Покупательная способность','наборов',half,'i-retail','#a9da92','Сколько фиксированных наборов товаров и услуг Росстата можно купить на одну зарплату после НДФЛ. '+jobs],
  payChange:['Изменение зарплаты','%',half,'l-income','#92dbb7','Изменение средней зарплаты к I полугодию 2025 года. '+jobs],
  org24:['Занятость без малого бизнеса','тыс. чел.',year,'g-people','#b4cbe0','Среднесписочная численность работников организаций без малого бизнеса. Для Калининграда учтены крупные и средние организации.'],
  employees:['Работники организаций','тыс. чел.',old,'g-people','#b4cbe0','Среднегодовая численность работников организаций. Охват определяется методикой муниципальной статистики.'],
  pay:['Начисленная зарплата','₽/мес.',old,'l-income','#ffd67e','Среднемесячная номинальная начисленная зарплата работников организаций до удержаний.'],
  pension:['Средняя пенсия','₽/мес.',start24,'l-income','#eac98c','Средний размер назначенной пенсии. В отдельных случаях охват включает муниципальный район.'],
  children:['Моложе трудоспособного возраста','тыс. чел.',start24,'pop','#83cbdc','Жители в возрасте до 16 лет.'],
  workAge:['Трудоспособный возраст','тыс. чел.',start24,'g-people','#a7d69c','Мужчины 16–62 лет и женщины 16–57 лет. В эту группу входят и неработающие жители.'],
  seniors:['Старше трудоспособного возраста','тыс. чел.',start24,'pop','#dbb681','Мужчины от 63 лет и женщины от 58 лет.'],
  homeArea:['Обеспеченность жильём','м²/чел.',year,'l-home','#dacdd6','Общая площадь жилых помещений в расчёте на одного жителя.'],
  birthRate:['Рождаемость','‰',old,'pop','#aad29e','Число родившихся за год на 1 000 жителей.'],
  deathRate:['Смертность','‰',old,'pop','#e6af9b','Число умерших за год на 1 000 жителей.'],
  migration:['Миграционный прирост','чел.',old,'g-people','#8ed8ac','Разница между числом прибывших и выбывших за год. Отрицательное значение означает убыль.'],
  rent:['Аренда однокомнатной квартиры','₽/мес.',march,'l-home','#f3c878','Средняя стоимость аренды однокомнатной квартиры у частных лиц за месяц.'],
  internet:['Домашний интернет','₽/мес.',march,'l-broadband','#81d6eb','Ежемесячная абонентская плата за доступ к сети Интернет.'],
  ticket:['Билет в кино','₽',march,'d-theater-square','#dba0d0','Средняя стоимость одного билета в кинотеатр.'],
  hotel:['Гостиница 3★','₽/сут.',march,'d-commercial-hub','#efcb98','Проживание одного человека в гостинице категории три звезды за сутки.'],
  bus:['Проезд в автобусе','₽',march,'i-transportation','#a8ccda','Одна поездка в городском автобусе.'],
  petrol:['Бензин АИ-92','₽/л',march,'r-oil','#bbd99f','Средняя розничная цена литра автомобильного бензина АИ-92.'],
  lunch:['Обед в кафе или столовой','₽',march,'i-retail','#ffb776','Обед на одного человека в столовой, кафе или закусочной. Столовые при организациях исключены.'],
  bread:['Пшеничный хлеб','₽/кг',march,'y-food','#f5d276','Хлеб и булочные изделия из пшеничной муки различных сортов, за килограмм.'],
  milkPrice:['Пастеризованное молоко','₽/л',march,'y-food','#b8d978','Литр цельного питьевого пастеризованного молока жирностью 2,5–3,2 %.'],
  eggPrice:['Яйца куриные','₽/10 шт.',march,'y-food','#f7dda4','Средняя цена десяти куриных яиц.'],
  potato:['Картофель','₽/кг',march,'y-food','#d1cb98','Розничная цена одного килограмма картофеля.'],
  apple:['Яблоки','₽/кг',march,'y-food','#bfd490','Розничная цена одного килограмма яблок.']
};
Object.assign(metrics,cityMetrics);
export const cityMetric=key=>Object.hasOwn(cityMetrics,key);
// The same products have different coverage and separate official observations
// at the city, regional and national levels.
export const priceMate=Object.create(null);
const regionalPrices=[];
for(const cityKey of priceKeys){
  const regionKey='avg'+cityKey[0].toUpperCase()+cityKey.slice(1);
  metrics[regionKey]=[...metrics[cityKey]];
  priceMate[regionKey]=cityKey;
  priceMate[cityKey]=regionKey;
  regionalPrices.push(regionKey);
}
groups.push(['Средние цены · март 2026',regionalPrices]);
export function metricSources(key){
  const field=cityMetric(key)?key:priceMate[key]||key;
  return sources.filter(row=>row[3]?.split(' ').includes(field));
}
export const months=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь'];
export const periodName=n=>'Январь'+(n>1?'–'+months[n-1]:'')+' 2026';
export function setPeriod(w,month){
  if(!Number.isInteger(month)||month<1||month>months.length)month=months.length;
  for(const key of Object.keys(w.country.series)){
    metrics[key][2]=periodName(month);
    for(const obj of [w.country,...w.regions]){
      if(obj.series)obj[key]=obj.series[key][month-1];
    }
  }
  topValues.industry=num(w.country.industry/1e6)+' трлн ₽';
  return month;
}
export const diverging=key=>['growth','cityGrowth','migration','agri'].includes(key);
export function scaleKind(key,rows){
  if(diverging(key))return 'С отклонением от базы';
  return rows.at(-1)[key]>0&&rows[0][key]>15*rows.at(-1)[key]?'Логарифмическая':'Линейная';
}
export function bandPosition(key,r,rows){
  const max=rows[0][key],min=rows.at(-1)[key];
  if(diverging(key)){
    const mid=key==='agri'?100:0;
    return .5+.5*(r[key]-mid)/Math.max(1,r[key]<mid?mid-min:max-mid);
  }
  if(min===max)return .5;
  if(scaleKind(key,rows)==='Логарифмическая')return Math.log(r[key]/min)/Math.log(max/min);
  return (r[key]-min)/(max-min);
}
