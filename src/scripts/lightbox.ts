// Lightbox: a click on a photo opens it in a card, with close, previous/next, arrow keys and swipe.
// It walks through all the photos of the same group (.photo-set, or the section of the page).
if (!document.querySelector('dialog.lightbox')) {
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Photo');
  dlg.innerHTML =
    '<figure><img alt="" /><figcaption></figcaption><span class="lb-count"></span></figure>' +
    '<button class="lb-close" type="button" aria-label="Close">×</button>' +
    '<button class="lb-prev" type="button" aria-label="Previous photo">‹</button>' +
    '<button class="lb-next" type="button" aria-label="Next photo">›</button>';
  document.body.appendChild(dlg);
  const LINKS = '.gallery a, a[data-zoom]';
  const img = dlg.querySelector('img')!;
  const cap = dlg.querySelector('figcaption')!;
  const count = dlg.querySelector('.lb-count')!;
  const prev = dlg.querySelector<HTMLButtonElement>('.lb-prev')!;
  const next = dlg.querySelector<HTMLButtonElement>('.lb-next')!;
  let items: HTMLAnchorElement[] = [];
  let k = 0;
  const show = (i: number) => {
    k = (i + items.length) % items.length;
    const alt = items[k].querySelector('img')?.alt || '';
    img.src = items[k].href;
    img.alt = alt;
    cap.textContent = alt;
    count.textContent = items.length > 1 ? k + 1 + ' / ' + items.length : '';
    prev.hidden = next.hidden = items.length < 2;
  };
  document.addEventListener('click', (ev) => {
    const a = (ev.target as HTMLElement).closest<HTMLAnchorElement>(LINKS);
    if (!a || ev.metaKey || ev.ctrlKey) return;
    ev.preventDefault();
    const scope = a.closest('.photo-set') || a.closest('section') || document;
    items = Array.from(scope.querySelectorAll<HTMLAnchorElement>(LINKS));
    show(items.indexOf(a));
    dlg.showModal();
  });
  dlg.querySelector('.lb-close')!.addEventListener('click', () => dlg.close());
  prev.addEventListener('click', () => show(k - 1));
  next.addEventListener('click', () => show(k + 1));
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') show(k - 1);
    if (ev.key === 'ArrowRight') show(k + 1);
  });
  let x0 = 0;
  let swipe = false; // one finger, photo not enlarged
  dlg.addEventListener('touchstart', (ev) => { swipe = ev.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05; x0 = ev.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', (ev) => {
    if (!swipe) return;
    const dx = ev.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) show(k + (dx < 0 ? 1 : -1));
  });
}
