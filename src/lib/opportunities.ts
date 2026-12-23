// Job and study opportunities: one Markdown file each in src/content/opportunities/.
//
// Nobody has to archive them by hand. An opportunity is open until the end of its last day:
//   1. `deadline`, when there is one;
//   2. otherwise NO_DEADLINE_DAYS after `checked` (the last time somebody verified that it is
//      still open) or, if it was never checked again, after `posted`.
// The day after, it moves to the archive: at the next build (the site rebuilds itself every
// night, see .github/workflows/deploy.yml) and, in any case, in the browser of the visitor
// (src/scripts/expiry.ts), so an expired call is never shown as open.
import { addDays } from './dates';
import { today } from './data';

export const NO_DEADLINE_DAYS = 180;
export const TYPES = ['PhD', 'Postdoc', 'Faculty', 'Research', 'Industry', 'Internship'] as const;
const FIELDS = ['title', 'institution', 'place', 'type', 'posted', 'deadline', 'deadline_note', 'checked', 'apply', 'contract', 'lang', 'old_urls'];
export type OpportunityType = (typeof TYPES)[number];

/** The filters of the opportunities page. */
export const GROUPS: { id: string; label: string; types: OpportunityType[] }[] = [
  { id: 'phd', label: 'PhD', types: ['PhD'] },
  { id: 'postdoc', label: 'Postdoc', types: ['Postdoc'] },
  { id: 'faculty', label: 'Faculty & research', types: ['Faculty', 'Research'] },
  { id: 'industry', label: 'Industry & internships', types: ['Industry', 'Internship'] },
];

export interface Opportunity {
  slug: string;
  title: string;
  institution: string;
  place?: string;
  type: OpportunityType;
  group: string; // id of its filter
  posted: string;
  deadline?: string;
  deadline_note?: string; // e.g. "14:00 (CEST)"
  checked?: string;
  apply?: string;
  contract?: string;
  lang?: string; // language of the text when it is not English: it
  old_urls: string[]; // addresses on the old website, redirected here (see astro.config.mjs)
  last: string; // last day it is shown as open
  open: boolean;
  Content: any;
}

const files = import.meta.glob<{ frontmatter: Record<string, any>; Content: any }>('../content/opportunities/*.md', { eager: true });
const sources = import.meta.glob<string>('../content/opportunities/*.md', { eager: true, query: '?raw', import: 'default' });

/** The date as it is written in the file (YAML would silently read 2027-02-30 as 2 March), with an
 *  explanation of what is wrong if it is not a date. */
function day(path: string, field: string): string | undefined {
  const file = path.split('/').pop()!;
  const head = sources[path].replace(/^\uFEFF/, '').split(/^---\s*$/m)[1] || '';
  const s = head.match(new RegExp(`^${field}[ \\t]*:[ \\t]*(.*)$`, 'm'))?.[1].replace(/\s+#.*$/, '').replace(/^["']|["']$/g, '').trim();
  if (!s || s.startsWith('#')) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) {
    throw new Error(`${file}: "${field}" must be a date like 2027-01-14, not "${s}"`);
  }
  return s;
}

export const opportunities: Opportunity[] = Object.entries(files)
  .filter(([p]) => !/\/_/.test(p)) // files starting with _ (the template) are skipped
  .map(([p, m]) => {
    const file = p.split('/').pop()!;
    const f = m.frontmatter;
    for (const k of Object.keys(f)) {
      if (!FIELDS.includes(k)) throw new Error(`${file}: there is no field called "${k}". The fields are ${FIELDS.join(', ')}`);
    }
    // In these files " #" starts a comment: a title without quotes would silently lose what follows.
    const cut = (sources[p].split(/^---\s*$/m)[1] || '').match(/^(title|institution|place):[ \t]*[^"'\s][^\n]*?\s#/m);
    if (cut) throw new Error(`${file}: put the ${cut[1]} between quotes, because it contains a #`);
    for (const k of ['title', 'institution', 'type', 'posted']) {
      if (!f[k]) throw new Error(`${file}: "${k}" is missing`);
    }
    if (!TYPES.includes(f.type)) throw new Error(`${file}: "type" must be one of ${TYPES.join(', ')}, not "${f.type}"`);
    if (f.apply && !/^(https?:|mailto:)/.test(f.apply)) throw new Error(`${file}: "apply" must be a full address (https://… or mailto:…), not "${f.apply}"`);
    const posted = day(p, 'posted')!;
    const deadline = day(p, 'deadline');
    const checked = day(p, 'checked');
    if (deadline && deadline < posted) throw new Error(`${file}: the deadline (${deadline}) is before the day it was posted (${posted})`);
    const last = deadline || addDays(checked && checked > posted ? checked : posted, NO_DEADLINE_DAYS);
    return {
      ...f,
      slug: file.replace(/^\d{4}-\d{2}-\d{2}-|\.md$/g, ''),
      group: GROUPS.find((g) => g.types.includes(f.type))!.id,
      old_urls: f.old_urls || [],
      posted,
      deadline,
      checked,
      last,
      open: today <= last,
      Content: m.Content,
    } as Opportunity;
  });

const slugs = new Set<string>();
for (const o of opportunities) {
  if (slugs.has(o.slug)) throw new Error(`opportunities: two files end with "${o.slug}.md", rename one of them`);
  slugs.add(o.slug);
}

/** Open calls: the ones that close first come first; the ones without a deadline come last.
 *  Then the archive, most recent first. */
export const openOpportunities = opportunities
  .filter((o) => o.open)
  .sort((a, b) => Number(!a.deadline) - Number(!b.deadline) || a.last.localeCompare(b.last) || b.posted.localeCompare(a.posted));
export const closedOpportunities = opportunities
  .filter((o) => !o.open)
  .sort((a, b) => b.last.localeCompare(a.last) || b.posted.localeCompare(a.posted));
