// Loads the YAML files in src/data and offers small helpers used by the pages.
// Files are imported with ?raw so the dev server reloads the page when they change.
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import siteSrc from '../data/site.yaml?raw';
import workshopsSrc from '../data/workshops.yaml?raw';
import awardSrc from '../data/award.yaml?raw';
import boardSrc from '../data/board.yaml?raw';
import newsSrc from '../data/news.yaml?raw';
import conferencesSrc from '../data/conferences.yaml?raw';
import resourcesSrc from '../data/resources.yaml?raw';
import webinarsSrc from '../data/webinars.yaml?raw';
import { todayInRome, formatDate, formatRange } from './dates';

export { formatDate, formatRange };

/** Today in Italy, at build time (TODAY=2027-01-20 npm run build simulates another day). */
export const today = todayInRome(process.env.TODAY);

export interface Person {
  name: string;
  affiliation?: string;
  photo?: string;
  url?: string;
  website?: string;
  title?: string;
  abstract?: string[];
  bio?: string[];
  slides?: { label: string; href: string }[];
  note?: string;
  role?: string;
  scholar?: string; // address of the Google Scholar profile (board)
}
export interface Logo {
  src: string;
  alt: string;
  url?: string;
  dark?: boolean; // white logo, shown on a dark tile
}
export interface Workshop {
  id: string;
  number: number;
  title: string;
  theme: string;
  city: string;
  region: string; // English name of the region, as in src/data/italy-regions.json
  lat: number;
  lon: number;
  start: string;
  end: string;
  mode?: string;
  host?: string; // the university
  venue?: string; // the building or room, for the page of the workshop
  logo: string;
  logo_bg?: string; // background behind the logo, when it is not white
  logo_full?: boolean; // the logo is a picture that fills the whole cover
  cover?: string; // picture for the cards, when the logo itself does not work well there
  summary: string;
  website?: string;
  website_label?: string;
  facts?: string[];
  actions?: { label: string; href: string; until?: string }[]; // buttons of the next edition, hidden after `until`
  joint?: { title: string; short?: string; start?: string; end?: string; topic?: string; lecturers?: Person[]; tutorials?: Person[] };
  plenaries?: Person[];
  plenaries_label?: string;
  key_dates?: { when: string; title: string; iso?: string; closes?: boolean; main?: boolean }[]; // closes: it is a deadline; main: the workshop itself
  practical?: { icon: string; title: string; text: string }[];
  committees?: { name: string; members: { name: string; affiliation?: string; role?: string }[] }[];
  photos?: { src: string; alt: string }[];
  documents?: { label: string; href: string }[];
  proceedings?: { title: string; series?: string; year?: number | string; editors?: string; url: string };
  sponsors?: string[];
  upcoming: boolean; // computed: true until the last day of the workshop
}
export interface AwardEdition {
  year: number;
  edition: number;
  winner: string;
  thesis: string;
  thesis_url?: string;
  affiliation?: string;
  supervisors?: string;
  photo?: string;
  photo_alt?: string;
  group_photo?: string;
  group_alt?: string;
  final?: string;
  finalists_label?: string; // instead of “The other finalists”
  finalists?: { name: string; affiliation?: string; thesis?: string; thesis_url?: string; supervisors?: string }[];
  committee?: { name: string; affiliation?: string }[];
  text?: string[];
  report?: string;
}
export interface Conference {
  title: string;
  start: string;
  end: string;
  city?: string;
  country: string;
  venue?: string;
  url?: string;
  text?: string;
  more?: string; // longer details, shown closed among the past conferences
  airo?: boolean; // the annual conference of AIRO, which hosts the final of the Dissertation Award
  upcoming: boolean; // computed
}
export interface NewsItem {
  date: string;
  title: string;
  text: string;
  link?: string;
  link_label?: string;
}

/** Reads a data file. Dates stay as they are written, with or without quotes; the message of a
 *  mistake says the file and the line. */
function read(src: string, file: string): unknown {
  try {
    return yaml.load(src.replace(/^\uFEFF/, ''), { schema: yaml.CORE_SCHEMA });
  } catch (e: any) {
    throw new Error(`src/data/${file}${e.mark ? `, line ${e.mark.line + 1}` : ''}: ${e.reason || e.message}. Check the spaces at the beginning of the line (no tabs), and put a text that contains a colon in quotes.\n${e.mark?.snippet || ''}`);
  }
}
/** Stops the build when a field is missing or a date is not a date. */
function check(file: string, label: unknown, item: Record<string, any>, need: string[], dates: string[] = []) {
  for (const k of need) if (item[k] === undefined || item[k] === null || item[k] === '') throw new Error(`src/data/${file}: "${k}" is missing in "${label}"`);
  for (const k of dates) {
    const d = item[k];
    if (d === undefined || d === null) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)) || new Date(d).toISOString().slice(0, 10) !== d) throw new Error(`src/data/${file}: "${k}" of "${label}" must be a date like 2027-01-14, not "${d}"`);
  }
}

export const site = read(siteSrc, 'site.yaml') as {
  name: string;
  tagline: string;
  description: string;
  email?: string;
  mailing_list: string;
  opportunity_form: string;
  conference_form: string;
  airo_url: string;
  airo_member_url: string;
  links: Record<string, string>;
  membership: string[];
  partners: Logo[];
  reports: { label: string; text?: string; url: string }[];
  hosting_calls: { label: string; href: string }[];
};

const ids = new Set<string>();
export const workshops = (read(workshopsSrc, 'workshops.yaml') as Omit<Workshop, 'upcoming'>[])
  .map((w) => {
    check('workshops.yaml', w.id || w.title, w, ['id', 'number', 'title', 'city', 'region', 'lat', 'lon', 'start', 'end', 'host'], ['start', 'end']);
    if (typeof w.lat !== 'number' || typeof w.lon !== 'number') throw new Error(`src/data/workshops.yaml: "lat" and "lon" of "${w.id}" must be numbers with a point, like 41.12`);
    if (ids.has(w.id)) throw new Error(`src/data/workshops.yaml: two workshops have the same id, "${w.id}"`);
    ids.add(w.id);
    return w;
  })
  .map((w) => ({ ...w, logo: w.logo || '/assets/images/brand/airoyoung-logo.svg', upcoming: w.end >= today })) // our logo until the workshop has its own
  .sort((a, b) => a.start.localeCompare(b.start)) as Workshop[];
export const pastWorkshops = workshops.filter((w) => !w.upcoming);
export const nextWorkshop = workshops.find((w) => w.upcoming);
/** Label of an edition that is still to come: only the first one is the next. */
export const comingLabel = (w: Workshop) => (w.id === nextWorkshop?.id ? 'Next' : 'Upcoming');
/** Attributes for a number that changes when the next workshop is over, even without a new build. */
export const after = (value: number) => (nextWorkshop ? { 'data-after': nextWorkshop.end, 'data-value': value } : {});

export const award = read(awardSrc, 'award.yaml') as {
  intro: string[];
  steps: { title: string; text: string }[];
  contact?: string;
  calls?: { label: string; href: string }[];
  call: { year: number; title: string; deadline?: string; text: string[]; document?: string; image?: string };
  editions: AwardEdition[];
};
check('award.yaml', award.call.title, award.call, ['year', 'title'], ['deadline']);
award.editions.forEach((e) => check('award.yaml', e.year, e, ['year', 'edition', 'winner', 'thesis']));
award.editions.sort((a, b) => b.year - a.year);

export const board = read(boardSrc, 'board.yaml') as {
  intro: string;
  boards: { years: string; members: Person[] }[];
  founders: Person[];
};
for (const p of [...board.boards.flatMap((b) => b.members), ...board.founders]) {
  check('board.yaml', p.name, p, ['name']);
  if (p.scholar && !/^https:\/\/scholar\.google\.[a-z.]+\/citations\?(.*&)?user=[\w-]{12}(&|$)/.test(p.scholar)) throw new Error(`src/data/board.yaml: "scholar" of "${p.name}" must be the address of the profile, like https://scholar.google.com/citations?user=yb3uVecAAAAJ, not "${p.scholar}"`);
}
export const news = (read(newsSrc, 'news.yaml') as NewsItem[]).map((n) => { check('news.yaml', n.title, n, ['date', 'title', 'text'], ['date']); return n; }).sort((a, b) => b.date.localeCompare(a.date));
/** Upcoming conferences first (the next one on top), then the past ones, most recent first. */
export const conferences = (read(conferencesSrc, 'conferences.yaml') as Omit<Conference, 'upcoming'>[])
  .map((c) => { check('conferences.yaml', c.title, c, ['title', 'start', 'country'], ['start', 'end']); return { ...c, end: c.end || c.start }; }) // a single day needs no end
  .map((c) => ({ ...c, upcoming: c.end >= today }))
  .sort((a, b) => Number(b.upcoming) - Number(a.upcoming) || (a.upcoming ? 1 : -1) * a.start.localeCompare(b.start)) as Conference[];
export const webinars = read(webinarsSrc, 'webinars.yaml') as {
  intro: string;
  items: { date: string; title: string; speaker: string; note?: string; video?: string }[];
};
export const resources = read(resourcesSrc, 'resources.yaml') as {
  title: string;
  icon: string;
  items: { name: string; url: string; text?: string }[];
}[];

export function url(p: string = ''): string {
  if (/^(https?:|mailto:|#)/.test(p)) return p;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${p.replace(/^\//, '')}`;
}

export const isExternal = (href?: string) => !!href && /^https?:/.test(href);

// Very small inline Markdown: [label](url), **bold**, *italic*, plus HTML escaping.
export function inlineMd(s: string = ''): string {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
      const ext = /^https?:/.test(href);
      return `<a href="${url(href)}"${ext ? ' rel="noopener"' : ''}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

export const workshopWhen = (w: Workshop) => formatRange(w.start, w.end);
export const workshopYear = (w: Workshop) => w.start.slice(0, 4);

export const initials = (name: string) =>
  name
    .replace(/^(M\.|Prof\.|Dr\.)\s*/, '')
    .split(/\s+/)
    .filter((p) => /^[A-ZÀ-Ý]/.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join('');

export const ordinal = (n: number) => {
  const t = n % 100;
  return `${n}${t >= 11 && t <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
};

/** Width and height of an image in public/, so that pages do not jump while images load. */
export function publicFile(p: string): string {
  return path.join(process.cwd(), 'public', p.replace(/^\//, ''));
}
export const fileExists = (p: string) => fs.existsSync(publicFile(p));
