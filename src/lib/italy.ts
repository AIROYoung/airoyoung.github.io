// Build-time geometry for the animated map on the home page.
//
// Projects Italy with a conic conformal projection into a fixed box and returns:
// - abroad:   the neighbouring countries, drawn very faintly around Italy;
// - regions:  one SVG path per region, with the workshop editions it has hosted;
// - people:   random points inside the regions, the "young researchers" that the animation
//             connects to each other and to the workshop cities;
// - editions: the workshops in chronological order, each with the index of its place;
// - places:   the host cities. Editions held in the same spot (Rome 2017, 2019, 2022, or
//             Cosenza and Rende, a few km apart) share one marker.
// Everything is computed once at build time, so the browser only receives numbers and paths.
import { feature } from 'topojson-client';
import { presimplify, simplify, filter, filterWeight } from 'topojson-simplify';
import { geoConicConformal, geoPath, geoContains, geoArea, geoBounds, geoCentroid } from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import world from 'world-atlas/countries-10m.json';
import italy from '../data/italy-regions.json';
import { workshops, ordinal } from './data';

export const W = 1000;
export const H = 1000;
// The neighbouring countries continue beyond the box, up to the edges of the hero.
const BLEED = { x0: -900, y0: -120, x1: 1700, y1: 1120 };
const ITALY = '380';
// Markers closer than this (in map units, about 80 per degree) become a single place.
const SAME_PLACE = 16;

// Small deterministic random generator, so every build draws the same map.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Region = Feature<Geometry, { name: string }>;

let cache: ReturnType<typeof compute> | undefined;
/** The map is the same on every page: it is computed once per build. */
export const italyMap = () => (cache ??= compute());

function compute() {
  const regions = (feature(italy as any, (italy as any).objects.regions) as any).features as Region[];

  const projection = geoConicConformal()
    .rotate([-12.4, 0])
    .parallels([38, 46])
    .fitExtent([[26, 26], [W - 26, H - 26]], { type: 'FeatureCollection', features: regions } as any);
  const P = (lon: number, lat: number) => {
    const p = projection([lon, lat])!;
    return { x: Math.round(p[0] * 10) / 10, y: Math.round(p[1] * 10) / 10 };
  };

  // Neighbours: Natural Earth 1:10m, simplified, without the smallest islands.
  let topo = simplify(presimplify(structuredClone(world as any)), 0.0025);
  topo = filter(topo, filterWeight(topo, 0.01));
  const abroadPath = geoPath(geoConicConformal().rotate([-12.4, 0]).parallels([38, 46])
    .scale(projection.scale()).translate(projection.translate())
    .clipExtent([[BLEED.x0, BLEED.y0], [BLEED.x1, BLEED.y1]])).digits(0);
  const abroad = ((feature(topo, topo.objects.countries) as any).features as (Region & { id?: string })[])
    .filter((f) => {
      if (String(f.id) === ITALY) return false;
      const [[w, s], [e, n]] = geoBounds(f as any);
      return e > -12 && w < 36 && n > 30 && s < 54;
    })
    .map((f) => abroadPath(f as any) || '')
    .filter(Boolean);

  const editions = workshops.map((w) => ({
    id: w.id,
    city: w.city,
    region: w.region,
    number: w.number,
    label: `${ordinal(w.number)} workshop`,
    year: Number(w.start.slice(0, 4)),
    upcoming: Boolean(w.upcoming),
    end: w.end,
    place: -1,
    ...P(w.lon, w.lat),
  }));
  const places: { x: number; y: number; editions: number[] }[] = [];
  editions.forEach((e, i) => {
    let k = places.findIndex((p) => Math.hypot(p.x - e.x, p.y - e.y) < SAME_PLACE);
    if (k < 0) k = places.push({ x: e.x, y: e.y, editions: [] }) - 1;
    places[k].editions.push(i);
    Object.assign(e, { place: k, x: places[k].x, y: places[k].y });
  });

  const path = geoPath(projection).digits(1);
  const shapes = regions
    .map((f) => {
      const [lon, lat] = geoCentroid(f as any);
      return {
        name: f.properties.name,
        d: path(f as any) || '',
        editions: editions.flatMap((e, i) => (e.region === f.properties.name ? [i] : [])),
        ...P(lon, lat),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const unknown = editions.filter((e) => !shapes.some((s) => s.name === e.region));
  if (unknown.length) throw new Error(`workshops.yaml: unknown region for ${unknown.map((e) => e.id).join(', ')}`);

  // Young researchers: more points in larger regions (square root of the area), at least three each.
  const rand = rng(2017);
  const people: { x: number; y: number; r: number }[] = [];
  regions.forEach((f, r) => {
    const [[w, s], [e, n]] = geoBounds(f as any);
    const count = Math.max(3, Math.round(Math.sqrt(geoArea(f as any)) * 380));
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 80; tries++) {
      const lon = w + (e - w) * rand();
      const lat = s + (n - s) * rand();
      if (!geoContains(f as any, [lon, lat])) continue;
      const p = P(lon, lat);
      if (people.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 11)) continue;
      people.push({ ...p, r });
      placed++;
    }
  });

  return { width: W, height: H, abroad, regions: shapes, people, editions, places };
}
