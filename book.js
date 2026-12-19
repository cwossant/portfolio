function createPortfolioBook({ main, previous, next, locationLabel, nav, closeMenu }) {
  const root = document.documentElement;
  const navLinks = [...nav.querySelectorAll('a')];
  const brand = document.querySelector('.brand');
  const brandText = brand.querySelector('.brand-text');
  const brandIndex = brand.querySelector('.brand-index');
  const chapterIndex = document.querySelector('#chapterIndex');
  const hero = main.querySelector('#hero');
  const heroCopy = hero.querySelector('.hero-copy');
  const heroVisual = hero.querySelector('.hero-visual');
  const metrics = hero.querySelector('.hero-metrics');
  const introduction = { id: 'top', title: 'Introduction' };

  const chapters = navLinks.map((link) => {
    const section = main.querySelector(link.hash);
    const heading = section.querySelector('.section-heading');
    const content = heading.nextElementSibling;
    const items = section.id === 'profile'
      ? [...content.querySelector('.profile-copy-stack').children, content.querySelector('.profile-visual')]
      : [...content.children, ...Array.from(section.children).slice(2)];

    return {
      id: section.id,
      title: link.textContent.trim(),
      heading,
      list: content.tagName === 'OL',
      items,
    };
  });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const singlePage = matchMedia('(max-width: 760px), (max-height: 510px)');
  let pages = [];
  let current = 0;
  let animation = null;
  let pendingNavigation = null;
  let touchStart = null;

  root.classList.add('book-ready');
  const stage = document.createElement('div');
  stage.className = 'book-stage';
  const probe = document.createElement('div');
  probe.className = 'book-probe';
  probe.setAttribute('aria-hidden', 'true');
  probe.inert = true;
  main.replaceChildren(stage, probe);

  function leaf(side, chapter) {
    const element = document.createElement('div');
    element.className = `book-leaf book-leaf-${side} book-leaf-${chapter.id}`;
    return element;
  }

  function createSpread(page, clone = false) {
    const spread = document.createElement('div');
    spread.className = 'book-spread';
    spread.classList.toggle('book-dense', Boolean(page.dense));
    const left = leaf('left', page.chapter);
    const right = leaf('right', page.chapter);
    const use = (element) => clone ? element.cloneNode(true) : element;
    const onePage = singlePage.matches;
    spread.append(left);
    if (!onePage) spread.append(right);

    if (page.chapter === introduction) {
      const copy = use(heroCopy);
      copy.querySelector('.hero-metrics')?.remove();
      left.classList.add('book-cover-leaf');
      left.append(copy);

      if (onePage) {
        left.classList.add('book-index-cover');
        left.append(use(heroVisual), chapterIndex.content.cloneNode(true));
      } else {
        copy.append(use(metrics));
        right.classList.add('book-cover-leaf');
        right.append(use(heroVisual));
      }
      return spread;
    }

    const heading = page.chapter.heading.cloneNode(true);
    if (page.continued) heading.classList.add('book-continuation');
    left.append(heading);
    if (!page.items.length) return spread;

    function appendItems(column, items, start) {
      if (!items.length) return;

      const list = document.createElement(page.chapter.list ? 'ol' : 'div');
      list.className = `book-content book-content-${page.chapter.id}`;
      if (page.chapter.list) list.start = start + 1;
      list.append(...items.map(use));
      column.append(list);
    }

    if (onePage) {
      appendItems(left, page.items, page.start);
    } else {
      const split = page.split ?? 0;
      appendItems(left, page.items.slice(0, split), page.start);
      appendItems(right, page.items.slice(split), page.start + split);
    }
    return spread;
  }

  function fits(page) {
    const spread = createSpread(page, true);
    spread.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    probe.replaceChildren(spread);
    return [...spread.children].every((column) => column.scrollHeight <= column.clientHeight + 1);
  }

  function arrange(page) {
    if (singlePage.matches || page.chapter.id !== 'experience') return fits(page);

    const preferred = Math.floor(page.items.length / 2);
    const splits = Array.from({ length: page.items.length + 1 }, (_, index) => index);
    splits.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));

    const split = splits.find((index) => fits({ ...page, split: index }));
    if (split === undefined) return false;

    page.split = split;
    return true;
  }

  function compactExperience() {
    const chapter = chapters.find(item => item.id === 'experience');
    for (const item of chapter.items) {
      const card = item.querySelector('.timeline-card');
      const existing = card.querySelector('details');
      if (!singlePage.matches) {
        if (existing) existing.replaceWith(...Array.from(existing.children).slice(1));
      } else if (!existing) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Details';
        details.append(summary, ...Array.from(card.children).slice(1));
        card.append(details);
      }
    }
  }

  function paginate() {
    compactExperience();
    const last = pages[current];
    const lastHash = last && pageHash(current);
    stopTurn();
    pages = [{ chapter: introduction, start: 0, items: [] }];

    for (const chapter of chapters) {
      let page = { chapter, start: 0, continued: false, items: [] };
      if (singlePage.matches && !fits({ ...page, items: chapter.items.slice(0, 1) })) {
        pages.push({ ...page, start: -1, items: [] });
        page.continued = true;
      }

      for (const item of chapter.items) {
        page.items.push(item);
        if (arrange(page)) continue;

        if (page.items.length > 1) {
          page.items.pop();
          pages.push(page);
          page = { chapter, start: page.start + page.items.length, continued: true, items: [item] };
          if (arrange(page)) continue;
        }
        page.dense = true;
        arrange(page);
      }
      pages.push(page);
    }

    const point = last
      ? pages.findLastIndex((page) => page.chapter === last.chapter && page.start <= last.start)
      : findLocation();
    const firstInChapter = pages.findIndex((page) => page.chapter === last?.chapter);
    current = point >= 0 ? point : Math.max(firstInChapter, 0);
    probe.replaceChildren();
    render();
    if (last) stage.firstElementChild.classList.add("settled");
    if (lastHash === window.location.hash && lastHash !== pageHash(current)) {
      history.replaceState(null, '', pageHash(current));
    }
  }

  function pageHash(index) {
    const { chapter } = pages[index];
    const first = pages.findIndex((page) => page.chapter === chapter);
    return `#${chapter.id}${first === index ? '' : `/${index - first + 1}`}`;
  }

  function findLocation(hash = window.location.hash) {
    if (!hash || hash === '#main' || hash === '#hero') return 0;

    const [id, pageNumber] = hash.slice(1).split('/');
    const matching = pages.flatMap((page, index) => (
      page.chapter.id === id ||
      page.items.some((item) => item.id === id || [...item.querySelectorAll('[id]')].some((node) => node.id === id))
    ) ? [index] : []);

    return matching[(Number(pageNumber) || 1) - 1] ?? matching[0] ?? -1;
  }

  function render() {
    const page = pages[current];
    stage.replaceChildren(createSpread(page));
    const mobile = singlePage.matches;
    const indexOpen = mobile && page.chapter === introduction;
    const chapterStart = mobile ? pages.findIndex((entry) => entry.chapter === page.chapter) : 0;
    const chapterEnd = mobile ? pages.findLastIndex((entry) => entry.chapter === page.chapter) : pages.length - 1;
    const chapterPage = current - chapterStart + 1;
    const chapterLength = chapterEnd - chapterStart + 1;

    root.classList.toggle('book-on-index', indexOpen);
    brandIndex.hidden = !mobile || indexOpen;
    brandText.hidden = !brandIndex.hidden;
    brand.setAttribute('aria-label', brandIndex.hidden ? 'Mark Dwayne Dela Cruz — home' : 'Back to chapter index');
    previous.setAttribute('aria-disabled', String(current === 0));
    next.setAttribute('aria-disabled', String(current === pages.length - 1));
    locationLabel.textContent = indexOpen ? 'Swipe left to read  ←' : `${page.chapter.title} · ${chapterPage} / ${chapterLength}`;
    locationLabel.style.setProperty('--book-progress', `${(chapterPage / chapterLength) * 100}%`);

    for (const link of navLinks) {
      if (link.hash === `#${page.chapter.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function stopTurn() {
    touchStart = null;
    stage.querySelector(".drag-preview")?.remove();
    pendingNavigation = null;
    animation?.cancel();
    animation = null;
    stage.querySelector('.book-turn')?.remove();
  }

  function animateTurn(outgoing, forward) {
    const incoming = stage.querySelector('.book-spread');
    const layer = document.createElement('div');
    layer.className = `book-turn ${forward ? 'book-turn-forward' : 'book-turn-backward'}`;
    layer.inert = true;
    layer.setAttribute('aria-hidden', 'true');
    const sheet = document.createElement('div');
    sheet.className = 'book-turn-sheet';

    const onePage = singlePage.matches;
    const turning = onePage || !forward ? 'left' : 'right';
    const other = turning === 'left' ? 'right' : 'left';

    function face(spread, side, className) {
      const copy = spread.querySelector(`.book-leaf-${side}`).cloneNode(true);
      copy.classList.add(className);
      if (spread.classList.contains('book-dense')) copy.classList.add('book-dense');
      copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
      return copy;
    }

    const stationaryPage = !onePage || !forward ? face(outgoing, onePage ? 'left' : other, 'book-turn-still') : null;
    if (stationaryPage) layer.append(stationaryPage);

    if (onePage) {
      sheet.append(face(forward ? outgoing : incoming, 'left', 'book-turn-front'));
    } else {
      sheet.append(face(outgoing, turning, 'book-turn-front'), face(incoming, other, 'book-turn-back'));
    }

    const shadow = document.createElement('div');
    shadow.className = 'book-turn-shadow';
    layer.append(shadow, sheet);
    stage.append(layer);

    const rotation = onePage
      ? forward ? ['0deg', '-94deg'] : ['-94deg', '0deg']
      : ['0deg', forward ? '-180deg' : '180deg'];
    const duration = onePage ? 540 : 790;
    const turn = sheet.animate(rotation.map((value) => ({ transform: `rotateY(${value})` })), {
      duration,
      easing: 'cubic-bezier(.4, 0, .25, 1)',
      fill: 'both',
    });
    shadow.animate([{ opacity: 0 }, { opacity: 1, offset: .36 }, { opacity: 0 }], { duration, fill: 'both' });
    stationaryPage?.animate([{ opacity: 1 }, { opacity: 1, offset: .66 }, { opacity: 0 }], { duration, fill: 'both' });

    animation = turn;
    turn.onfinish = () => {
      layer.remove();
      if (animation !== turn) return;

      animation = null;
      const pending = pendingNavigation;
      pendingNavigation = null;
      if (pending) go(pending.index, pending.options);
    };
  }

  function go(index, { hash = pageHash(index), updateHistory = true, focus = false } = {}) {
    if (animation && !reducedMotion.matches) {
      pendingNavigation = { index, options: { hash, updateHistory, focus } };
      return;
    }

    const old = current;
    stopTurn();
    current = index;
    if (old !== current) {
      const outgoing = reducedMotion.matches ? null : stage.firstElementChild.cloneNode(true);
      render();
      if (outgoing) animateTurn(outgoing, current > old);
    }
    if (updateHistory && hash !== window.location.hash) history.pushState(null, '', hash);
    if (focus) {
      const heading = stage.querySelector('h1, h2') ?? stage.firstElementChild;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function turn(direction) {
    const from = pendingNavigation?.index ?? current;
    const index = from + direction;
    if (!pages[index]) return;


    go(index);
  }

  previous.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (link.hash === '#main') {
      event.preventDefault();
      main.focus({ preventScroll: true });
      return;
    }

    const index = findLocation(link.hash);
    if (index < 0) return;

    event.preventDefault();
    closeMenu();
    go(index, { hash: link.hash, focus: true });
  });

  document.addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]') || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey ||
        event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      turn(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  // Only commit history and move the real content once the gesture settles.
  stage.addEventListener('pointerdown', (event) => {
    if (animation || touchStart || event.pointerType !== 'touch' || !event.isPrimary ||
        event.target.closest('a, button, summary')) return;
    touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  });

  stage.addEventListener('pointermove', (event) => {
    const drag = touchStart;
    if (drag?.id !== event.pointerId || reducedMotion.matches || !singlePage.matches) return;
    const dx = event.clientX - drag.x;
    if (!drag.layer) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(event.clientY - drag.y) * 1.4) return;
      drag.direction = dx < 0 ? 1 : -1;
      const target = pages[current + drag.direction];
      if (!target) return;
      stage.setPointerCapture(event.pointerId);
      const forward = drag.direction > 0;
      const layer = document.createElement('div');
      layer.className = 'book-turn drag-preview';
      layer.inert = true;
      const preview = createSpread(target, true);
      const sheet = forward ? stage.firstElementChild.cloneNode(true) : preview;
      if (forward) layer.append(preview);
      layer.append(sheet);
      layer.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      stage.append(layer);
      drag.layer = layer;
      drag.sheet = sheet;
    }
    drag.progress = Math.max(0, Math.min(1, -dx * drag.direction / stage.clientWidth));
    const visible = drag.direction > 0 ? 1 - drag.progress : drag.progress;
    drag.sheet.style.transform = `rotateY(-${Math.acos(visible)}rad)`;
    drag.sheet.style.setProperty('--fold', Math.sin(Math.PI * visible));
  });

  function release(event) {
    const drag = touchStart;
    if (drag?.id !== event.pointerId) return;
    touchStart = null;
    const dx = drag.x - event.clientX;
    const distance = Math.abs(dx);
    const commit = event.type === 'pointerup' && distance > Math.abs(event.clientY - drag.y) * 1.4 &&
      (distance > Math.min(80, stage.clientWidth * .2) ||
       (distance > 30 && distance / Math.max(1, event.timeStamp - drag.time) > .4));
    if (!drag.layer) {
      if (commit) turn(Math.sign(dx));
      return;
    }
    const finish = commit && Math.sign(dx) === drag.direction;
    const end = finish === (drag.direction > 0) ? -92 : 0;
    const settle = drag.sheet.animate([
      { transform: drag.sheet.style.transform }, { transform: `rotateY(${end}deg)` },
    ], { duration: reducedMotion.matches ? 0 : 230, easing: 'cubic-bezier(.2,.75,.24,1)', fill: 'both' });
    animation = settle;
    settle.onfinish = () => {
      if (animation !== settle) return;
      animation = null;
      drag.layer.remove();
      const pending = pendingNavigation;
      pendingNavigation = null;
      if (pending) go(pending.index, pending.options);
      else if (finish) {
        current += drag.direction;
        render();
        stage.firstElementChild.classList.add("settled");
        history.pushState(null, '', pageHash(current));
      }
    };
  }
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('pointerup', release);

  function restoreLocation() {
    const index = findLocation();
    if (index === current) pendingNavigation = null;
    if (index >= 0 && index !== current) go(index, { hash: window.location.hash, updateHistory: false });
  }

  window.addEventListener('popstate', restoreLocation);
  window.addEventListener('hashchange', restoreLocation);
  paginate();
  document.fonts?.ready.then(paginate);
  let pageWidth = main.clientWidth;
  let pageHeight = main.clientHeight;
  new ResizeObserver(() => {
    const width = main.clientWidth;
    const height = main.clientHeight;
    if (width === pageWidth && height === pageHeight) return;

    pageWidth = width;
    pageHeight = height;
    paginate();
  }).observe(main);
}
