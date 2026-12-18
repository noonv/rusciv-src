"""Offline regression checks for the 2026 edition."""
import csv
import json
import math
from collections import Counter
import re
import unittest
from pathlib import Path

from pipeline import build

ROOT = Path(__file__).resolve().parents[1]
ATLAS = json.loads((ROOT / "web/data/atlas.json").read_text(encoding="utf-8"))


class DataTest(unittest.TestCase):
    def setUp(self):
        self.regions = ATLAS["regions"]
        self.cities = ATLAS["cities"]
        self.grid = ATLAS["grid"]

    def test_composition(self):
        self.assertEqual(list(range(1, 90)), [r["id"] for r in self.regions])
        self.assertEqual(89, len(set(r["fullName"] for r in self.regions)))
        self.assertEqual(Counter(r["kind"] for r in self.regions), {
            "Республика": 24, "Край": 9, "Область": 48, "Город федерального значения": 3,
            "Автономная область": 1, "Автономный округ": 4,
        })
        self.assertEqual(8, len(set(r["district"] for r in self.regions if "district" in r)))
        self.assertEqual(["Крым", "Севастополь", "ДНР", "ЛНР", "Запорожская область", "Херсонская область"],
                         [r["name"] for r in self.regions if r["id"] >= 84])

    def test_population_and_totals(self):
        self.assertEqual(sum(r.get("pop25", 0) for r in self.regions), 146119928)
        self.assertEqual(sum(r.get("urban", 0) for r in self.regions), 109795800)
        for key, n, total in (("industry", 85, 66115086), ("retail", 85, 15347842.1),
                              ("build", 85, 12740840.1), ("research", 79, 333410),
                              ("milk", 84, 7554.2), ("eggs", 83, 11524.1)):
            values = [r[key] for r in self.regions if key in r]
            self.assertEqual(n, len(values), key)
            self.assertAlmostEqual(total, sum(values), 3, key)
        for r in self.regions:
            for field in ("living", "livingWork", "livingPension", "livingChild"):
                self.assertGreater(r[field], 10000)
            self.assertGreater(r["livingWork"], r["living"])
            self.assertLess(r["livingPension"], r["living"])
            if r["id"] <= 85:
                self.assertTrue(0 < r["urban"] <= r["pop25"])
                self.assertGreater(r["pop24"], 0)
                self.assertGreater(r["area"], 0)
                self.assertTrue(0 <= r["jobless"] <= 100)
            else:
                self.assertGreater(r["grant"], 0)
                self.assertNotIn("pop25", r)
                self.assertNotIn("industry", r)
        self.assertEqual(25342, self.regions[0]["living"])
        self.assertEqual(18371, self.regions[-1]["living"])

    def test_cities_and_price_matching(self):
        self.assertEqual(1133, len(self.cities))
        self.assertEqual(1126, sum("pop25" in c for c in self.cities))
        self.assertEqual(16, sum(c.get("pop25", 0) >= 1e6 for c in self.cities))
        self.assertEqual(Counter(range(1, 90)), Counter(c["region"] for c in self.cities if c["center"]))
        lookup = {}
        for c in self.cities:
            key = (self.regions[c["region"] - 1]["name"], c["name"])
            self.assertNotIn(key, lookup)
            lookup[key] = c
            self.assertEqual([c["x"], c["y"]], build.xy(c["lon"], c["lat"]))
            i = build.around(c["x"], c["y"])[0][1]
            self.assertIn(self.grid["owner"][i], range(1, 90), key)
            if "pop25" in c:
                self.assertGreater(c["pop25"], 0)
                self.assertGreater(c["pop21"], 0)
        prices = build.table("prices")
        self.assertEqual(273, len(prices))
        self.assertEqual(len(prices), len({r["okato"] for r in prices}))
        for r in prices:
            c = lookup[(r["region"], r["name"])]
            for key, value in r.items():
                if key not in {"okato", "name", "region"}:
                    self.assertGreater(value, 0)
                    self.assertEqual(value, c[key])
        self.assertEqual(201, sum("rent" in c for c in self.cities))
        self.assertEqual(254, sum("bus" in c for c in self.cities))
        self.assertEqual(58120.08, lookup[("Москва", "Москва")]["rent"])
        self.assertEqual(488690, lookup[("Калининградская область", "Калининград")]["pop25"])
        self.assertIn("eggPrice", lookup[("Амурская область", "Благовещенск")])
        self.assertNotIn("eggPrice", lookup[("Башкортостан", "Благовещенск")])

    def test_grid(self):
        for key in ("owner", "relief", "cover", "tint"):
            self.assertEqual(self.grid["rows"] * self.grid["cols"], len(self.grid[key]))
        self.assertEqual(set(range(92)), set(self.grid["owner"]))
        self.assertTrue(set(self.grid["relief"]) <= set(range(4)))
        self.assertTrue(set(self.grid["cover"]) <= set(range(12)))
        for r in self.regions:
            self.assertTrue(r["rings"], r["name"])
            for p in r["rings"]:
                self.assertTrue(len(p) >= 6 and len(p) % 2 == 0)
            for cell, owner in enumerate(self.grid["owner"]):
                if owner != r["id"]:
                    continue
                x, y = build.center(cell)
                lon, lat = build.location(cell)
                u, v = build.project(lon, lat)
                self.assertAlmostEqual(x, u, 6)
                self.assertAlmostEqual(y, v, 6)

    def test_monthly_series_and_prices(self):
        country = ATLAS['country']
        self.assertEqual(86, len(build.table('regional_prices')))
        self.assertEqual(172, len(build.table('monthly')))
        self.assertEqual(30224.78, country['avgRent'])
        self.assertEqual(58120.08, self.regions[0]['avgRent'])
        self.assertEqual(85, sum('avgRent' in r for r in self.regions))
        self.assertEqual(84, sum('avgBus' in r for r in self.regions))
        self.assertEqual(84, sum('avgMilkPrice' in r for r in self.regions))
        self.assertEqual(66115087, country['industry'])
        self.assertEqual(12989359.2, country['build'])
        for r in [country, *self.regions[:85]]:
            for key in ('industry', 'build'):
                series = r['series'][key]
                self.assertEqual(9, len(series))
                self.assertEqual(series[-1], r[key])
                self.assertEqual(sorted(series), series)
                self.assertGreater(series[0], 0)
        for r in self.regions[85:]:
            self.assertNotIn('series', r)
            self.assertFalse(any(k.startswith('avg') for k in r))

    def test_city_time_series_and_scopes(self):
        dates = Counter()
        measures = Counter()
        publication_areas = Counter()
        towns = 0
        for c in self.cities:
            history = c["history"]
            towns += len(history) > 1
            self.assertGreaterEqual(len(history["population"]), 2, c["name"])
            for key, points in history.items():
                years = [r[0] for r in points]
                self.assertEqual(years, sorted(set(years)), (c["name"], key))
                measures[key] += len(points)
                for entry in points:
                    self.assertIn(len(entry), (2, 3))
                    year, value = entry[:2]
                    self.assertTrue(math.isfinite(value))
                    if key != "migration":
                        self.assertGreater(value, 0)
                    if key == "population":
                        dates[year] += 1
                        if len(entry) == 3:
                            self.assertEqual(entry[2], "rounded")
                            self.assertEqual(value % 10, 0)
                            if value % 100:
                                self.assertIn((c['name'], year, value), {
                                    ('Богородск', 1959, 29950), ('Мосальск', 1979, 4650),
                                    ('Пугачёв', 1979, 39050)})
                        if year in (2021, 2025):
                            self.assertEqual(c["pop" + str(year)[-2:]], value)
                            self.assertEqual(len(entry), 2)
                    elif len(entry) == 3:
                        self.assertIn(entry[2], {"district", "area", "shared"})
                        publication_areas[entry[2]] += 1
            if "women" in c:
                self.assertEqual(c["men"] + c["women"], c["pop21"])
                self.assertRegex(c["genderSource"], r'^[^ <>"]+$')
            if "pop25" not in c:
                self.assertLessEqual(max(e[0] for e in history["population"]), 2001)
        self.assertEqual(202, towns)
        self.assertEqual(1009, sum("men" in c for c in self.cities))
        self.assertEqual({"district", "area", "shared"}, set(publication_areas))
        extra = {"orgStaff": 35, "payLarge": 5, "payHalf": 2, "registeredJan": 4}
        self.assertEqual(extra, {k: measures[k] for k in extra})
        self.assertEqual(11735, sum(n for k, n in measures.items() if k not in extra and k != "population"))
        self.assertEqual({1959: 1035, 1970: 1065, 1979: 1086, 1989: 1101, 2001: 24,
                          2002: 1087, 2010: 1104, 2014: 16, 2021: 1126, 2025: 1126}, dict(dates))
        kaliningrad = next(c for c in self.cities if c["name"] == "Калининград")
        self.assertEqual([1959, 203600, "rounded"], kaliningrad["history"]["population"][0])
        self.assertEqual([2025, 488690], kaliningrad["history"]["population"][-1])
        self.assertEqual(617264, next(c["pop21"] for c in self.cities if c["name"] == "Иркутск"))

    def test_workforce_and_professions(self):
        country = ATLAS["country"]
        self.assertEqual(74566.9, country["workers"])
        self.assertEqual(76223.5, country["labour"])
        self.assertEqual(85, sum("labour" in r for r in self.regions))
        for r in [country, *self.regions[:85]]:
            self.assertAlmostEqual(r["workers"] + r["unemployed"], r["labour"], delta=.101)
            self.assertAlmostEqual(100*r["unemployed"]/r["labour"], r["jobless"], delta=.15)
            self.assertTrue(0 < r["employedPct"] <= r["participation"] <= 100)
            self.assertTrue(30 < r["meanAge"] < 60)
            for key, size in (("sectors", 14), ("workEdu", 5), ("workAges", 7)):
                items = list(r[key].values()) if key == "sectors" else r[key]
                self.assertEqual(size, len(items))
                self.assertAlmostEqual(100, sum(v for v in items if v is not None), delta=.51)
        self.assertEqual(100, sum("netPay" in c for c in self.cities))
        self.assertEqual(17, sum("org24" in c for c in self.cities))
        for c in self.cities:
            if "sectors" in c:
                self.assertAlmostEqual(sum(c["sectors"].values()), 100, places=2)
                self.assertTrue(all(v > 0 for v in c["sectors"].values()))
                staff = c["history"]["orgStaff"]
                self.assertEqual([2024, c["org24"]], staff[-1])
                self.assertEqual(2023, staff[-2][0])
            if "netPay" in c:
                self.assertGreater(c["netPay"], 0)
                self.assertGreater(c["basket"], 0)
                self.assertTrue(math.isfinite(c["payChange"]))
        k = next(c for c in self.cities if c["name"] == "Калининград")
        self.assertEqual((86300, 3.06, 12.9), (k["netPay"], k["basket"], k["payChange"]))
        self.assertEqual(839, k["localWork"]["registered"])
        self.assertEqual(268.8, k["localWork"]["labour"])
        self.assertEqual([2026, 99228.7], k["history"]["payHalf"][-1])
        self.assertEqual([2025, 94554.8], k["history"]["payLarge"][-1])
        self.assertEqual([2026, 857], k["history"]["registeredJan"][-1])
        self.assertEqual({"orgStaff","payLarge","payHalf","registeredJan"}, set(k["localWork"]["references"]))
        jobs = country["occupations"]
        self.assertEqual(10, len(jobs))
        self.assertEqual(74446, jobs[0]["total"])
        for field in ("men", "women", "total"):
            self.assertAlmostEqual(jobs[0][field], sum(j[field] for j in jobs[1:]), delta=2)
        archive = [r["occupations02"] for r in self.regions if "occupations02" in r]
        self.assertEqual(82, len(archive))
        for field, n in country["occupations02"].items():
            self.assertEqual(n, sum(row[field] for row in archive))

    def test_resident_composition(self):
        country = ATLAS['country']
        self.assertEqual(147182123, sum(country['sex21'].values()))
        self.assertEqual([26845827, 84711523, 34593439], country['ages24'])
        coverage = [r for r in self.regions if 'ages24' in r]
        self.assertEqual(len(coverage), 85)
        for r in coverage:
            self.assertEqual(len(r['ages24']), 3)
            self.assertEqual(sum(r['ages24']), r['pop24'])
        for i, count in enumerate(country['ages24']):
            self.assertEqual(sum(r['ages24'][i] for r in coverage), count)

    def test_job_survey(self):
        labels = {row["occupation"] for row in ATLAS["country"]["occupations"]}
        surveys = {r["name"]: r["survey24"] for r in self.regions if "survey24" in r}
        self.assertEqual(len(surveys), 6)
        for region, entry in surveys.items():
            self.assertRegex(entry["source"], r'^https://\d+\.rosstat\.gov\.ru/storage/mediabank/')
            for key in ("staff", "vacancies"):
                counts = entry[key]
                self.assertEqual(set(counts), labels)
                self.assertTrue(all(isinstance(n,int) and n > 0 for n in counts.values()))
                parts = sum(n for k,n in counts.items() if k != "all")
                self.assertAlmostEqual(counts["all"], parts, delta=1, msg=region)
        self.assertEqual(249353, surveys["Хабаровский край"]["staff"]["all"])
        self.assertEqual(25240, surveys["Хабаровский край"]["vacancies"]["all"])

    def test_background(self):
        countries = {n["iso"] for n in ATLAS["neighbors"]}
        self.assertEqual(204, len(countries))
        self.assertEqual(len(countries), len(ATLAS["neighbors"]))
        self.assertTrue({"POL", "LTU", "ESP", "CHN", "JPN", "MNG", "IND", "IDN", "USA"} <= countries)
        americas = set("CAN USA MEX GTM BLZ HND SLV NIC CRI PAN CUB JAM HTI DOM BHS ATG BRB DMA GRD "
                       "KNA LCA VCT TTO COL VEN GUY SUR BRA ECU PER BOL PRY CHL ARG URY".split())
        self.assertFalse(americas - countries)
        self.assertTrue({"ATA", "AUS", "ZAF", "NZL", "GRL", "GUF"} <= countries)
        self.assertTrue({"GLP", "MTQ", "MAF", "SXM", "BLM"} <= countries)
        self.assertEqual(42, len(ATLAS["lakes"]))
        self.assertTrue({"Онтарио", "Мичиган", "Верхнее озеро", "Эри", "Гурон", "Титикака"}
                        <= {lake["name"] for lake in ATLAS["lakes"]})
        rivers = ATLAS["rivers"]
        self.assertTrue({"Неман", "Преголя", "Инструч", "Анграпа", "Лава", "Дейма"} <= set(rivers))
        for tributary in ("Инструч", "Анграпа"):
            self.assertEqual(rivers[tributary][-1], rivers["Преголя"][0])
        self.assertIn(rivers["Дейма"][0], rivers["Преголя"])
        self.assertIn(rivers["Лава"][-1], rivers["Преголя"])
        self.assertGreater(build.project(180.5, 65)[0], build.project(179.5, 65)[0])
        self.assertEqual(build.project(180.5, 65), build.project(-179.5, 65))
        self.assertEqual(build.project(20, 54)[0], build.project(20, 56)[0])
        self.assertLess(build.project(20, 56)[1], build.project(20, 54)[1])

    def test_world_edges(self):
        west, north = build.project(build.CENTRAL-180, 90)
        east, south = west+2*math.pi*build.K, build.project(0, -90)[1]
        west,east,north,south = (round(10*v) for v in (west,east,north,south))
        for obj in ATLAS["neighbors"] + self.regions + ATLAS["lakes"]:
            for i, ring in enumerate(obj["rings"]):
                points = list(zip(ring[::2],ring[1::2]))
                self.assertGreaterEqual(len(set(points)), 3)
                self.assertTrue(all(north <= y <= south for x,y in points))
                # Each side of Umnak has an unclipped copy on the opposite edge.
                if not all(west <= x <= east for x,y in points):
                    self.assertEqual('USA',obj.get('iso'))
                    dx = east-west if min(x for x,y in points)<west else west-east
                    self.assertIn([v for x,y in points for v in (x+dx,y)],obj['rings'])
                    self.assertTrue(any(west<=x<=east for x,y in points))
                if obj.get("poleRing") == i:
                    self.assertEqual("ATA", obj["iso"])
                    self.assertEqual([(east, south), (west, south)], points[-2:])
                    self.assertEqual((west, points[-3][1]), points[0])
                    self.assertEqual(east, points[-3][0])
                    points = points[:-2]
                else:
                    points.append(points[0])
                self.assertLess(max(abs(x-u) for (x,y),(u,v) in zip(points,points[1:])),6000,
                                obj.get("iso",obj.get("name")))

    def test_continents(self):
        shapes = {o["iso"]:o["rings"] for o in ATLAS["neighbors"]}

        def contains(code, lon, lat):
            x,y = (10*v for v in build.project(lon,lat))
            for r in shapes[code]:
                ps = list(zip(r[::2],r[1::2]))
                hits = sum((b>y) != (d>y) and x < a+(c-a)*(y-b)/(d-b)
                           for (a,b),(c,d) in zip(ps,ps[1:]+ps[:1]))
                if hits%2:
                    return True
            return False

        for code,lon,lat in (("USA",-147.7,64.8),("USA",-105,40),("USA",-155.5,19.5),
                             ("USA",-168.04,65.62),("USA",-152.85,57.4),("GRL",-41.8,73),
                             ("USA",-168.55,53.2),("USA",-168.4,53.2),
                             ("CAN",-114,51),("MEX",-99,19),("CUB",-79.5,22),
                             ("BHS",-77.35,25.04),("BHS",-73.6,21.07),("JAM",-77.3,18.1),
                             ("DOM",-70.3,18.9),("HTI",-72.7,19.1),("PRI",-66.5,18.2),
                             ("TTO",-61.32,10.48),("TTO",-60.68,11.23),
                             ("COL",-74,4.7),("ARG",-64,-32),("BRA",-47.9,-15.8),
                             ("AUS",134,-25),("ZAF",26,-29),("ATA",20,-80)):
            self.assertTrue(contains(code,lon,lat), (code,lon,lat))
        for lon in range(-180,180,5):
            self.assertTrue(contains("ATA",lon,-89), lon)
            self.assertFalse(contains("ATA",lon,-59), lon)
        self.assertFalse(any(contains(iso,lon,lat) for iso in shapes for lon,lat in
                             ((-130,0),(-30,0),(88,-12),(-63,-60),(-168.55,66.1))))

    def test_sites_and_routes(self):
        self.assertEqual(31, len(ATLAS["features"]))
        self.assertEqual(20, len(ATLAS["ports"]))
        self.assertEqual(5, len({p["basin"] for p in ATLAS["ports"]}))
        for item in ATLAS["ports"] + ATLAS["features"]:
            self.assertLessEqual(abs(item["lon"]), 180)
            self.assertTrue(40 < item["lat"] < 85)
        cities = {c["name"].replace(" ", "-"): c for c in sorted(self.cities, key=lambda x: x.get("pop25", 0))}
        for kind in ("rail", "road"):
            for route in ATLAS["routes"][kind]:
                prev = None
                for mark in route.split():
                    if "," in mark:
                        pos = build.project(*map(float, mark.split(",")))
                    else:
                        self.assertIn(mark, cities)
                        pos = (cities[mark]["x"], cities[mark]["y"])
                    if prev:
                        self.assertLess(math.dist(pos, prev), 650, mark)
                    prev = pos
        legs = set()
        for group in ATLAS["air"]:
            self.assertIn(group["from"], cities)
            for name in group["to"]:
                self.assertIn(name, cities)
                legs.add(tuple(sorted((name, group["from"]))))
        self.assertEqual(len(legs), 9)

    def test_offline_file(self):
        page = (ROOT / "RusCiv.html").read_text(encoding="utf-8")
        self.assertIn("Copyright (c) 2026 Andrej Karpathy", page)
        self.assertIn("globalThis.RUSCIV_DATA=", page)
        self.assertRegex(page, r'<svg[^>]*class="arms"')
        self.assertNotRegex(page, r'<script[^>]+src=|href="style.css"|src="emblem.svg"')
        self.assertNotRegex(page, r"(?m)^(import|export) ")
        embedded = page.split("globalThis.RUSCIV_DATA=", 1)[1].split(";\n", 1)[0]
        self.assertEqual(ATLAS, json.loads(embedded))
        self.assertNotIn("eval(", page)


if __name__ == "__main__":
    unittest.main()
