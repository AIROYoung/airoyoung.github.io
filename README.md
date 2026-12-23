# AIROYoung website

Website of AIROYoung, the Young Researchers Chapter of [AIRO](https://www.airo.org), the Italian
Operational Research Society. Built with [Astro](https://astro.build), with the same structure as the
[EUROYoung website](https://github.com/EUROYoung/euroyoung.github.io): almost everything you may want
to change is a text file, which you can edit directly on GitHub.

## Where things are

| What | File |
| --- | --- |
| Positions (PhD, postdoc, faculty, industry) | one file each in `src/content/opportunities/` |
| Workshops: dates, venue, speakers, committees, documents, sponsors, photos | `src/data/workshops.yaml` |
| Dissertation Award: call, winners, finalists, reports | `src/data/award.yaml` |
| Boards and founders | `src/data/board.yaml` |
| Conferences | `src/data/conferences.yaml` |
| News (home page, News page, RSS feed) | `src/data/news.yaml` |
| Useful resources, webinars | `src/data/resources.yaml`, `src/data/webinars.yaml` |
| Email, social links, forms, who can join, reports, partners, documents of the call to host the workshop | `src/data/site.yaml` |
| Our story, interviews | `src/content/stories/`, `src/content/interviews/` |
| Images and documents | `public/assets/` (served at `/assets/...`) |
| Look and feel | `src/styles/global.css`, `src/styles/airoyoung.css` |

## Everyday tasks

### Add a position

Copy `src/content/opportunities/_template.md`, call the copy `date-short-name.md`, for example
`2027-01-08-postdoc-routing-padua.md`, and fill it in: the template explains every line.

**Nobody has to archive the old ones.** A position is open until the end of its deadline (time in
Italy); the day after, it moves by itself to the archive of its year. A position without a deadline
is archived 180 days after it was posted: to keep it longer, add `checked:` with the last day in which
you verified that it is still open.

### Add a workshop

Copy the first block of `src/data/workshops.yaml` (the latest edition), paste it above and change it. `lat` and `lon`
place the city on the map of Italy; `region` lights up its region. The site knows by itself which
edition is the next one: it goes to the home page, and becomes a past edition the day after its end.
Buttons and deadlines disappear by themselves too. After the workshop, update its `summary` and add `facts`,
`photos` and `proceedings`.

### Other updates

- **News, conferences**: add a block at the top of the file. Conferences move to the past ones by themselves.
- **Dissertation Award**: change `call`, and after the final add a block at the top of `editions`.
- **New board**: copy the first block of `src/data/board.yaml`, change it, leave the old one below.

If something is wrong in a file, for example a date that does not exist, the site is not published and
the Actions tab says which file and which line to fix. The old version stays online in the meantime.

## Run it on your computer

Node.js 22 or later:

```sh
npm install
npm run dev      # http://localhost:4321, reloads when you edit a file
npm run build    # the site in dist/
```

To see how the site will look on another day, add `?today=2027-01-20` to the address of any page, or
build it with `TODAY=2027-01-20 npm run build` (in the Windows PowerShell:
`$env:TODAY='2027-01-20'; npm run build`).

## Publishing

`.github/workflows/deploy.yml` builds the site and publishes it on GitHub Pages at every push to `main`
and once a day, shortly after midnight, so that what has expired is archived even if nobody touches the
site. In the repository, Settings → Pages → Source must be "GitHub Actions".

GitHub stops the nightly run when the repository has had no commits for 60 days, and warns only the person
who last changed the `cron` line. To start it again: Actions tab → Deploy to GitHub Pages → Enable workflow.

- Call the repository `<organisation>.github.io`, as for EUROYoung: the site has to be at the root of its
  address, not in a folder.
- The address of the site is `site` in `astro.config.mjs`. For a custom domain, set it in Settings →
  Pages too.
- `PREVIEW=1 npm run build` makes a draft: search engines ignore it and every page says that it is not
  the live site. For now `deploy.yml` publishes a draft at https://airoyoung.github.io: to go live, delete the
  `env:` lines under `npm run build`.

## The old website

This is the new version of the WordPress site at airoyoung.airo.org. When it takes over that address, the
old links still work: pages, positions and documents redirect to the new ones. The list is in
`astro.config.mjs`; the positions, the interviews and the story have the old address in their own file
(`old_urls`).
