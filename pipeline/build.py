"""RusCiv. Сборка автономного атласа из локальных таблиц и контуров."""
import csv
import json
from pathlib import Path
from math import asinh, atan, ceil, cos, exp, floor, hypot, pi, sin, sinh, sqrt, tan
from collections import Counter
import random

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'pipeline/data'
WEB = ROOT / 'web'
RAD = pi / 180
R = 30
WIDTH, HEIGHT = sqrt(3) * R, 1.5 * R
COLS, ROWS = 275, 175
SIZE = COLS * ROWS
# North-up Miller cylindrical projection with a true scale near 55° N.
# Split the globe in the Bering Strait, between the Chukchi Peninsula
# and mainland Alaska. Existing city coordinates stay in the same frame.
X0, Y0 = -1200, -10500
K = 60 / RAD
CENTRAL = 11.5
MILLER = .8
STRETCH = 1.25

def project(lon, lat):
    unwrapped = ((lon + 180 - CENTRAL) % 360 - 180) + CENTRAL
    return K*unwrapped*RAD-X0, -K*(STRETCH/MILLER)*asinh(tan(MILLER*lat*RAD))-Y0

def projected_rings(ring):
    """Keep small polygons crossing the cut continuous, e.g. Umnak Island.

    Draw one copy at each edge. The viewport clips them so the map edge
    doesn't become a new coastline across the island.
    """
    points = [project(*p) for p in ring]
    span = 2*pi*K
    xs = [p[0] for p in points]
    if max(xs)-min(xs) < span/2:
        yield points
        return
    mid = project(CENTRAL, 0)[0]
    right = [(x+span if x<mid else x, y) for x,y in points]
    yield right
    yield [(x-span,y) for x,y in right]

def south_polar_ring(ring):
    """Unroll Antarctica from west to east and close the fill at the pole.

    The source follows a coastline winding once around the globe. Connecting
    the two sides directly would leave a spurious line across the continent.
    """
    points = [project(*p) for p in ring]
    if points[0] == points[-1]:
        points.pop()
    span = 2*pi*K
    left = project(CENTRAL-180, 0)[0]
    right = left + span
    bottom = project(0, -90)[1]
    cuts = [i for i, (x, _) in enumerate(points) if points[i-1][0]-x > span/2]
    if len(cuts) != 1:
        raise ValueError('Проверьте пересечение края карты с побережьем Антарктиды')
    start = cuts[0]
    coast = points[start:] + points[:start]
    x1, y1 = coast[-1]
    x2, y2 = coast[0]
    seam = y1 + (y2-y1)*(right-x1)/(x2+span-x1)
    return [(left, seam), *coast, (right, seam), (right, bottom), (left, bottom)]

def center(i):
    row, col = divmod(i, COLS)
    return (col + 0.5 * (row % 2)) * WIDTH, row * HEIGHT

def location(i):
    x, y = center(i)
    x, y = x + X0, y + Y0
    return x / (K * RAD), atan(sinh(-y*MILLER / (K*STRETCH))) / (MILLER*RAD)

def around(x, y, d=1):
    r, c = round(y / HEIGHT), round(x / WIDTH)
    return sorted((hypot(px - x, py - y), i) for row in range(r - d, r + d + 1)
                  for i in range(row * COLS + c - d, row * COLS + c + d + 1)
                  for px, py in [center(i)] if 0 <= i < SIZE)

def raster(ring):
    """Scan conversion of each ring at the staggered hex centres."""
    for points in projected_rings(ring):
        yield from scan(points)

def scan(points):
    lines = {}
    for (x1,y1),(x2,y2) in zip(points, points[1:] + points[:1]):
        if y2 < y1:
            y1, y2, x1, x2 = y2, y1, x2, x1
        for r in range(max(0, ceil(y1 / HEIGHT)), min(ROWS, ceil(y2 / HEIGHT))):
            lines.setdefault(r, []).append(x1 + (x2-x1)*(r*HEIGHT-y1)/(y2-y1))
    for row, xs in lines.items():
        cols = [ceil(x / WIDTH - (row%2)*.5) for x in sorted(xs)]
        for a,b in zip(cols[::2],cols[1::2]):
            for col in range(max(0,a), min(b,COLS)):
                yield row*COLS + col

def load(file):
    return json.loads((DATA / (file+'.json')).read_text(encoding='utf-8'))

def table(file):
    def value(z):
        if not z: return None
        try: return int(z)
        except ValueError:
            try: return float(z)
            except ValueError: return z
    with (DATA / (file+'.csv')).open(encoding='utf-8') as f:
        return [{k:value(z) for k,z in row.items() if z} for row in csv.DictReader(f)]

def xy(lon,lat):
    return [round(x,2) for x in project(lon,lat)]

def borders(regions,cities):
    # 0 — море, 1..89 — регион, 90 — соседняя страна, 91 — озеро
    land=[0]*SIZE
    for iso,geom in load('neighbors').items():
        if iso == 'ATA':  # Entirely south of the Russian terrain grid.
            continue
        polygons=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
        for p in polygons:
            for i in raster(p[0]): land[i]=90
    ids={r['name']:i for i,r in enumerate(regions,1)}
    for name,p in load('supplement').items():
        for i in raster(p): land[i]=ids[name]
    for name,rings in load('contours').items():
        for p in rings:
            for i in raster(p): land[i]=ids[name]
    islands=load('lake_islands')
    for name,p in load('lakes').items():
        dry={i for ring in islands.get(name,[]) for i in raster(ring)}
        for i in raster(p):
            if i not in dry: land[i]=91
    # Close seams where neighbouring countries use a different shoreline scale.
    for i,original in enumerate(land.copy()):
        if original: continue
        nb=Counter(land[j] for d,j in around(*center(i)) if 10<d<WIDTH+1)
        if sum(v for k,v in nb.items() if 0<k<=90)>=5:
            nb.pop(0,None)
            land[i]=nb.most_common(1)[0][0]
    # Give tiny federal cities at least one selectable cell. Keep true city coordinates.
    for c in sorted(cities,key=lambda c:(c.get('center',0),c.get('pop21',0))):
        x,y=xy(c['lon'],c['lat'])
        id=ids[c['region']]
        c['region']=id
        near=around(x,y,2)
        i=near[0][1]
        if (id in [1,4,85] or land[i] in (0,90,91) or
                (c.get('center') and id not in [land[j] for d,j in near if d<WIDTH])):
            land[i]=id
        c.update(x=x,y=y)
    for id,r in enumerate(regions,1):
        centres=[center(i) for i in range(SIZE) if land[i]==id]
        if not centres:
            raise ValueError(f'На карте отсутствует {r["name"]}')
        xs,ys=zip(*centres)
        r['bounds']=[round(v) for v in (min(xs),min(ys),max(xs),max(ys))]
        r['id']=id
    return land

# Схематичные оси горных систем, полуширина в единицах проекции, интенсивность рисунка.
RANGES = [
 (80,3.8,[(39,44),(40.8,43.7),(42.5,43.35),(45.2,42.7),(47.6,41.4)]),
 (69,2.4,[(57,51),(58.6,54.1),(59.2,55.4),(59.6,57.7),(59.1,59.7),(59.4,61.3),(60.1,63.4),(62,65),(66,67.1),(67.5,68)]),
 (68,2.1,[(56.1,52),(57,54.7),(58.1,56.2)]),
 (65,2.2,[(33.5,67.7),(34.5,67.9)]),
 (140,3.6,[(82,50.7),(86,50.5),(87.2,49.8),(89,50),(91,49.7),(94,50.2),(98,50)]),
 (105,2.8,[(85.3,52.8),(88.3,51.8),(91.7,51.95),(94,52.7),(96.8,53.8),(99.7,52.5),(102.8,51.6)]),
 (67,2.45,[(88.2,52.1),(88.9,54.9),(89.4,55.3)]),
 (94,2.8,[(95,55.6),(97,54.5),(99.6,53.3),(101.5,51.6),(105,51.2)]),
 (90,2.5,[(97.4,51.5),(95,53.3),(95.9,54.1)]),
 (84,2.4,[(104,53.4),(107.6,54.8),(109.1,56),(112,56.8),(117.2,56.6)]),
 (85,2.5,[(107,51.3),(110.2,53.9),(111,55.2),(113.8,55.9),(117,56.3),(120.4,56.4),(123.9,56.1),(126.5,55.8)]),
 (108,1.9,[(110,50.4),(112,51.9),(115.8,53.8),(120.4,54.7)]),
 (135,1.8,[(118,57.6),(124,57.7),(127.5,57.1),(131.2,55.9),(135.5,54.3)]),
 (100,2.2,[(131.4,55.2),(133.5,56.4),(137.2,58.4),(140,60.9)]),
 (94,2.4,[(132,42.9),(134,44.1),(135.6,45.6),(137.5,47.9),(138.5,49.8),(139.6,51.7)]),
 (100,2.25,[(126,67.8),(128.7,66.3),(130.7,65.3),(133.4,64.5),(137,63.9),(140,63.1),(143,62.2)]),
 (88,3.1,[(140,62.9),(141.6,62.6),(143.3,62.1)]),
 (91,2.8,[(136,68.6),(139,67.4),(142,66.7),(146.5,65.4),(148.3,64.4),(150,62.7)]),
 (115,2.1,[(148,61.4),(151,60.6),(154,60.7),(157.4,62.2),(160.5,63.2),(164.8,64.9),(168,66.6),(171,67.3)]),
 (80,2.6,[(162,60.7),(165,61.8),(170,63.1),(175,64.3)]),
 (83,3.5,[(156.4,51.2),(157.7,53.2),(158,55.2),(159.9,57.1),(162.7,58.5)]),
 (47,3.9,[(158.8,53.1),(160.6,56.1)]),
 (56,1.95,[(142.1,47),(142.8,50),(142.4,53.4)]),
 (102,1.75,[(87,68.4),(91,69.5),(97,69.8),(102,68.7)]),
 (100,1.75,[(87,58.1),(91,60.6),(97.2,61.2),(101,63.3),(107,63.4)]),
 (68,2.5,[(52,71.5),(57,74),(66.9,76.4)])
]

def relief_field():
    heights=[0.0]*SIZE
    for width,power,points in RANGES:
        path=[project(*point) for point in points]
        for (x,y),(a,b) in zip(path,path[1:]):
            dx,dy=a-x,b-y
            norm=dx*dx+dy*dy
            for r in range(max(0,floor((min(y,b)-2*width)/HEIGHT)),min(ROWS,ceil((max(y,b)+2*width)/HEIGHT))):
                for c in range(max(0,floor((min(x,a)-2*width)/WIDTH)-1),min(COLS,ceil((max(x,a)+2*width)/WIDTH))):
                    i=r*COLS+c
                    px,py=center(i)
                    t=max(0,min(1,((px-x)*dx+(py-y)*dy)/norm))
                    dsq=(px-x-t*dx)**2 + (py-y-t*dy)**2
                    heights[i]=max(heights[i],power*exp(-dsq/width**2))
    return heights

def biome(x,y,i,rd):
    # Границы зон намеренно размыты. Это рисунок, не классификация спутниковых снимков.
    u,v=center(i)
    variation=.54*sin(u*.009+v*.019)+.32*sin(u*.024+v*.01)+rd.uniform(-.6,.6)
    y+=variation
    north=66.2+5.25*exp(-((x-105)/40)**2)-3.4*exp(-((x-178)/22)**2)
    if y>74.5 or (y>70 and x<67):return 11
    if y>north+1.6:return 10
    if y>north-.15:return 6 if rd.random()<.58 else 8
    if y>north-1.6:return rd.choice([8,2,2,6,6])
    if 44<x<49 and y<48.8:return 4
    if x<59:
        if y<54.5+sin(x*.3)*.65:return 7 if rd.random()<.69 else 5
        if y<57.3:return rd.choice([7,3,1,1,3,7])
        if y<60:return rd.choice([1,3,2,3])
    if 58<=x<90 and y<55.7-.035*(x-70):return rd.choice([7,7,5,7,6])
    if 64<x<86 and 57.8<y<63 and sin(u*.009+v*.007)>.08:return 8
    if (91<x<115 and y<52.6):return rd.choice([5,6,3])
    if x>126 and y<50.4:return rd.choice([3,1,1,7,3])
    if 119<x<132 and 60<y<64:return rd.choice([2,3,6,2])
    if x>155 and y<60:return rd.choice([2,3,8,6])
    return 3 if sin(.013*u+.006*v)+cos(.018*v-.004*u)+rd.random()>.99 else 2

def world(regions,cities):
    owner=borders(regions,cities)
    relief,cover,tint=[0]*SIZE,[0]*SIZE,[0]*SIZE
    rd=random.Random(826)
    for i,h in enumerate(relief_field()):
        if not 0<owner[i]<90: continue
        x,y=location(i)
        cover[i]=biome(x,y,i,rd)
        h+=rd.uniform(-.28,.45)
        if h<.62 and 88<x<170 and 54<y<70:
            h+=.24+.28*sin(x*.93)*cos(y*1.72)
        relief[i]=3 if h>2.32 else 2 if h>1.47 else 1 if h>.6 else 0
        tint[i]=round(8+5*sin(x*.93)*cos(y*.7)+rd.uniform(-3,3))
    return dict(radius=R,cols=COLS,rows=ROWS,x0=X0,y0=Y0,central=CENTRAL,k=K,miller=MILLER,stretch=STRETCH,
                owner=owner,relief=relief,cover=cover,tint=tint)

def profiles(cities,regions):
    """Attach observations by place and territory, never by a name alone."""
    def town(row):
        return cities[row.pop('region'),row.pop('name')]

    for row in table('census'):
        c=town(row)
        approximations=str(row.pop('roundedYears','')).split()
        for year in (1959,1970,1979,1989,2001,2002,2010,2014):
            value=row.pop('p'+str(year),None)
            if value is not None:
                entry=[year,value]
                if str(year) in approximations: entry.append('rounded')
                c.setdefault('history',{}).setdefault('population',[]).append(entry)
        if 'men' in row and row['men']+row['women']!=c['pop21']:
            raise ValueError(f"{c['name']}: пол и население переписи не согласованы")
        c.update(row)
    for c in cities.values():
        points=c.setdefault('history',{}).setdefault('population',[])
        if c.get('pop21'): points.append([2021,c['pop21']])
        if c.get('pop25'): points.append([2025,c['pop25']]+(['rounded'] if c.get('rounded') else []))
    for row in table('municipal'):
        c=town(row)
        item=[row['year'],row['value']]
        if row.get('scope'): item.append(row['scope'])
        c['history'].setdefault(row['metric'],[]).append(item)
    for row in table('income2026'):
        row.pop('place')
        town(row).update(row)
    for row in table('city_sectors'):
        c=town(row)
        c['org24']=row.pop('org24')
        c['history']['orgStaff']=[[2023,row.pop('org23')],[2024,c['org24']]]
        c['sectors']={**row,'other':round(100-sum(row.values()),2)}
    for row in load('local_work'):
        c=town(row)
        for key,points in row.pop('history').items():
            c['history'].setdefault(key,[]).extend(points)
        c['localWork']=row
    for c in cities.values():
        for key,points in c['history'].items():
            points.sort()
            if len({v[0] for v in points})!=len(points):
                raise ValueError(f"{c['name']}: повтор года для {key}")
    for row in table('workforce'):
        regions[row.pop('region')].update(row)
    for row in table('age_population2024'):
        name=row.pop('region')
        area=regions[name]
        total=row.pop('pop24')
        if sum(row.values())!=total or area.get('pop24',total)!=total:
            raise ValueError(f"{name}: возрастные группы не совпадают с населением на 01.01.2024")
        area['pop24']=total
        area['ages24']=[row[key] for key in ('under16','workingAge','older')]
    regions['Россия']['sex21']=load('sex_population2021')
    for row in table('work_profile'):
        r=regions[row.pop('region')]
        r['meanAge']=row.pop('meanAge')
        r['workAges']=[row.pop(k) for k in ['a15','a20','a30','a40','a50','a60','a70']]
        r['workEdu']=[row.get(k) for k in ['higher','vocational','secondary','basic','primary']]
    for row in table('sector_shares'):
        regions[row.pop('region')]['sectors']=row
    regions['Россия']['occupations']=table('occupations')
    job_groups={job['occupation'] for job in regions['Россия']['occupations']}
    for row in load('job_survey2024'):
        name=row.pop('region')
        for key in ('staff','vacancies'):
            counts=row[key]
            if set(counts)!=job_groups or abs(sum(counts.values())-2*counts['all'])>1:
                raise ValueError(f"{name}: проверьте итог {key} по форме 1-Т (проф)")
        regions[name]['survey24']=row
    history=table('occupations2002')
    for row in history:
        name=row.pop('region')
        if row['all']<sum(n for key,n in row.items() if key!='all'):
            raise ValueError(f"{name}: сумма групп превышает итог переписи")
        regions[name]['occupations02']=row
    for key,total in regions['Россия']['occupations02'].items():
        if sum(r['occupations02'][key] for n,r in regions.items() if n!='Россия' and 'occupations02' in r)!=total:
            raise ValueError(f"Группы занятий 2002: несовпадение общего итога для {key}")

def main():
    regions=table('regions')
    cities=table('cities')
    lookup={(c['region'],c['name']):c for c in cities}
    for observation in table('prices'):
        key=observation.pop('region'),observation.pop('name')
        observation.pop('okato')
        lookup[key].update(observation)
    # National rows are published separately. In particular, average prices
    # cannot be reconstructed by taking an unweighted mean of the cities.
    country={}
    by_name={r['name']:r for r in regions}
    by_name['Россия']=country
    profiles(lookup,by_name)
    for row in table('regional_prices'):
        scope=by_name[row.pop('region')]
        row.pop('okato')
        scope.update({'avg'+k[0].upper()+k[1:]:v for k,v in row.items()})
    for row in table('monthly'):
        scope=by_name[row['region']]
        key=row['metric']
        series=[row[str(i)] for i in range(1,10)]
        if scope is not country and scope[key]!=series[-1]:
            raise ValueError(f"{row['region']}: проверить ряд {key}")
        scope.setdefault('series',{})[key]=series
        scope[key]=series[-1]
    data=dict(country=country,regions=regions,cities=cities,grid=world(regions,cities),rivers=load('rivers'),
              features=table('features'),routes=load('routes'),ports=table('ports'),air=load('air'))
    # Quantise geographic contours to tenths of a projected unit for the renderer.
    contours=load('contours')
    contours.update({name:[ring] for name,ring in load('supplement').items()})
    def paths(rings):
        return [[round(10*v) for point in projected for v in point]
                for ring in rings for projected in projected_rings(ring)]
    for region in regions:
        region['rings']=paths(contours[region['name']])
    data['neighbors']=[]
    for iso,geom in load('neighbors').items():
        polys=geom['coordinates'] if geom['type']=='MultiPolygon' else [geom['coordinates']]
        rings=[p[0] for p in polys]
        shape=dict(iso=iso)
        if iso=='ATA':
            mainland=max(rings,key=len)
            rings.remove(mainland)
            shape['poleRing']=len(rings)
            shape['rings']=paths(rings)+[[round(10*v) for xy in south_polar_ring(mainland) for v in xy]]
        else:
            shape['rings']=paths(rings)
        data['neighbors'].append(shape)
    islands=load('lake_islands')
    data['lakes']=[dict(name=name,rings=paths([ring,*islands.get(name,[])]))
                   for name,ring in load('lakes').items()]
    (WEB/'data/atlas.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(len(regions),'регионов,',len(cities),'городов,',sum(0<a<90 for a in data['grid']['owner']),'гексов суши')

if __name__=='__main__':main()
