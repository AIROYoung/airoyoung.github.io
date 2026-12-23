// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import yaml from 'js-yaml';

// Address of the site. To try it somewhere else: SITE_URL=https://… npm run build
const site = (process.env.SITE_URL || 'https://airoyoung.airo.org').replace(/^http:\/\/(?!localhost)/, 'https://');

// ---------------------------------------------------------------- old addresses
// The pages of the old WordPress site moved: their addresses keep working, with redirect pages.
/** @type {Record<string, string>} */
const redirects = {
  '/our-story': '/about/',
  '/initiatives': '/workshops/',
  '/initiatives/airoyoung-workshops': '/workshops/',
  '/initiatives/airoyoung-dissertation-award': '/award/',
  '/opportunities/academic-opportunities': '/opportunities/',
  '/opportunities/industrial-opportunities': '/opportunities/?type=industry',
  '/privacy-policy': '/privacy/',
  '/feed': '/news/',
  '/2026/04/13/andrea-brilli-wins-the-ayda-2025': '/award/#ayda-2025',
  '/2024/10/17/alice-calamita-wins-the-ayda-2024': '/award/#ayda-2024',
  '/2024/02/06/riccardo-giusti-wins-the-ayda-2023': '/award/#ayda-2023',
  '/2024/02/06/serena-fugaro-wins-the-ayda-2022': '/award/#ayda-2022',
  '/2023/11/17/julia-and-optimization-days-2023': '/conferences/',
  '/2023/11/17/mip-2024-mixed-integer-programming-workshop-2024': '/conferences/',
  '/2023/11/17/ods-2023-optimization-and-decision-scienceread-description': '/conferences/',
  '/2024/01/15/vinepa-2024-international-workshop-on-variational-inequalities-nash-equilibrium-problems-and-applications': '/conferences/',
  '/2024/01/30/ods-2024-optimization-and-decision-science': '/conferences/',
  '/2024/01/30/sea-2024': '/conferences/',
  // Lists of posts by category and by tag.
  '/category/about': '/about/our-story/',
  '/category/events': '/conferences/',
  '/category/initiatives': '/award/',
  '/category/interviews': '/interviews/',
  '/category/opportunities': '/opportunities/',
  '/tag/academia': '/opportunities/',
  '/tag/industry': '/opportunities/?type=industry',
  '/tag/ayda': '/award/',
  '/tag/activity': '/award/',
  '/tag/talents': '/award/',
  '/tag/interviews': '/interviews/',
  '/tag/companies': '/interviews/',
  '/tag/conferences': '/conferences/',
  '/tag/schools': '/conferences/',
  '/tag/community': '/about/our-story/',
  '/tag/inclusion': '/about/our-story/',
  '/tag/story': '/about/our-story/',
  '/tag/workshop': '/about/our-story/',
};
// Opportunities, interviews and stories say in their own file (old_urls) where they were before.
const pages = [
  { dir: 'opportunities', to: (/** @type {string} */ name) => `/opportunities/${name.replace(/^\d{4}-\d{2}-\d{2}-/, '')}/` },
  { dir: 'interviews', to: (/** @type {string} */ name) => `/interviews/${name}/` },
  { dir: 'stories', to: (/** @type {string} */ name) => `/about/${name}/` },
];
for (const { dir, to } of pages) {
  const folder = fileURLToPath(new URL(`./src/content/${dir}/`, import.meta.url));
  for (const file of fs.readdirSync(folder).filter((f) => !f.startsWith('_') && !f.startsWith('.'))) {
    if (!file.endsWith('.md')) throw new Error(`src/content/${dir}/${file}: the name of the file must end in .md`);
    const text = fs.readFileSync(path.join(folder, file), 'utf8').replace(/^\uFEFF/, '');
    const head = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    /** @type {{ old_urls?: string[] }} */
    let data = {};
    try {
      if (head) data = /** @type {any} */ (yaml.load('\n' + head[1])); // the first line of the file is ---
    } catch (/** @type {any} */ e) {
      throw new Error(`src/content/${dir}/${file}, line ${e.mark ? e.mark.line + 1 : '?'}: ${e.reason || e.message}. Every line must start with the name of the field, without spaces or tabs; put a text that contains a colon or quotes between quotes.\n${e.mark?.snippet || ''}`);
    }
    for (const old of data?.old_urls || []) redirects[old.replace(/\/$/, '')] = to(file.replace(/\.md$/, ''));
  }
}
// Documents of the old site that calls and mailing lists link directly.
const oldFiles = {
  'wp-content/uploads/2026/06/11thAYWCallEvaluation-criteriaSubmissionTemplate.docx': '11AYW-call-evaluation-criteria-submission-template.docx',
  'wp-content/uploads/2025/05/10AYWCallEvaluation-criteria.pdf': '10AYW-call-evaluation-criteria.pdf',
  'wp-content/uploads/2025/05/10AYWSubmissionTemplate.docx': '10AYW-submission-template.docx',
  'wp-content/uploads/2026/03/AIROYoung-Dissertation-Award-2026.pdf': 'AYDA-2026-call.pdf',
  'wp-content/uploads/2025/04/AIROYoung-Dissertation-Award-2025.pdf': 'AYDA-2025-call.pdf',
  'wp-content/uploads/2026/04/ODS2025_SpecialSession_AYDA2025.pdf': 'AYDA-2025-report.pdf',
  'wp-content/uploads/2024/10/ODS2024_SpecialSession_AYDA2024.pdf': 'AYDA-2024-report.pdf',
  'wp-content/uploads/2024/02/ODS2023_SpecialSession_AYDA2023.pdf': 'AYDA-2023-report.pdf',
  'wp-content/uploads/2024/02/ODS2022_SpecialSession_AYDA2022.pdf': 'AYDA-2022-report.pdf',
  'wp-content/uploads/2024/01/Fiche_CRCN_2024_en.pdf': 'Fiche_CRCN_2024_en.pdf',
};
/** @type {import('astro').AstroIntegration} */
const keepOldFiles = {
  name: 'keep-old-files',
  hooks: {
    'astro:build:done': ({ dir }) => {
      for (const [old, now] of Object.entries(oldFiles)) {
        const to = new URL(old, dir);
        fs.mkdirSync(new URL('.', to), { recursive: true });
        fs.copyFileSync(new URL(`assets/files/${now}`, dir), to);
      }
    },
  },
};

export default defineConfig({
  site,
  trailingSlash: 'ignore',
  // Styles are written inside every page: after a deploy, a cached page never asks for a
  // stylesheet that no longer exists.
  build: { inlineStylesheets: 'always' },
  redirects,
  integrations: [
    keepOldFiles,
    sitemap({ filter: (page) => !(page.replace(site, '').replace(/\/$/, '') in redirects) }),
  ],
});
