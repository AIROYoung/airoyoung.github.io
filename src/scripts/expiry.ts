// Runs in the browser of every visitor: anything with a last day (data-last="2027-01-14") is
// checked against today's date in Italy, so that expired calls and past events are never shown
// as open, even if the site has not been rebuilt since.
import { todayInRome, countdown } from '../lib/dates';

const today = todayInRome(new URLSearchParams(window.location.search).get('today'));

document.querySelectorAll<HTMLElement>('[data-last]').forEach((el) => {
  const last = el.dataset.last!;
  const closed = today > last;
  el.classList.toggle('is-closed', closed);
  if (closed) el.classList.remove('is-next');
  const c = el.querySelector<HTMLElement>('[data-countdown]');
  if (c && c.closest('[data-last]') === el) {
    c.textContent = closed ? '' : countdown(today, last);
    c.hidden = !c.textContent;
  }
});

// Numbers that change when the next workshop is over (editions, universities, speakers).
document.querySelectorAll<HTMLElement>('[data-after]').forEach((el) => {
  if (today > el.dataset.after!) el.textContent = el.dataset.count = el.dataset.value!;
});
// Conferences page: the ones that are over go on top of the past ones.
const pastConferences = document.querySelector<HTMLElement>('.conf-list.past');
if (pastConferences) document.querySelectorAll('.conf-list:not(.past) > .conf.is-closed').forEach((el) => pastConferences.prepend(el));

// Opportunities page: expired calls move from "Open now" to the archive of their year.
const openList = document.querySelector<HTMLElement>('[data-opp-open]');
const archive = document.querySelector<HTMLElement>('[data-opp-archive]');
if (openList && archive) {
  const expired = Array.from(openList.querySelectorAll<HTMLElement>('.opp.is-closed')).sort((a, b) => a.dataset.last!.localeCompare(b.dataset.last!));
  for (const el of expired) {
    const y = el.dataset.last!.slice(0, 4);
    let group = archive.querySelector<HTMLDetailsElement>(`details[data-year="${y}"]`);
    if (!group) {
      const tpl = document.querySelector<HTMLTemplateElement>('#archive-year')!;
      group = tpl.content.firstElementChild!.cloneNode(true) as HTMLDetailsElement;
      group.dataset.year = y;
      group.querySelector('[data-year-label]')!.textContent = y;
      const after = Array.from(archive.querySelectorAll<HTMLElement>('details[data-year]')).find((d) => d.dataset.year! < y);
      archive.insertBefore(group, after || null);
    }
    group.querySelector('.opp-list')!.prepend(el);
    const w = el.querySelector<HTMLElement>('[data-when]');
    if (w) w.textContent = w.dataset.when!;
  }
}
// Lists of open calls (home page, opportunities page): hide what expired, and say so if nothing is left.
document.querySelectorAll<HTMLElement>('[data-open-list]').forEach((list) => {
  const left = Array.from(list.querySelectorAll<HTMLElement>('[data-last]')).filter((el) => {
    const closed = el.classList.contains('is-closed');
    el.hidden = closed;
    return !closed;
  });
  const max = Number(list.dataset.max || 0); // home page: the first ones only
  if (max) left.forEach((el, i) => { el.hidden = i >= (left.length > max ? max - 1 : max); });
  const empty = document.getElementById(list.dataset.openList!);
  if (empty) empty.hidden = left.length > 0;
  list.hidden = left.length === 0;
});
document.dispatchEvent(new CustomEvent('expiry:done'));
