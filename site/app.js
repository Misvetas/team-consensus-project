/* Serialo — вся логика на ванильном JS. */
(function () {
  'use strict';

  /* ======================= утилиты ======================= */

  const byId = (id) => SERIES.find((s) => s.id === id);

  const esc = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));

  function plural(n, forms) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function firstSentence(text) {
    const match = text.match(/^.*?[.!?](?=\s|$)/);
    return match ? match[0] : text;
  }

  const ICONS = {
    cross:
      '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6 18 18M18 6 6 18"/></svg>',
    heart: (filled) =>
      `<svg viewBox="0 0 24 24" width="21" height="21" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20.2s-7.3-4.5-7.3-9.6A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.3 3.5c0 5.1-7.3 9.6-7.3 9.6Z"/></svg>`,
    bookmark: (filled) =>
      `<svg viewBox="0 0 24 24" width="20" height="20" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6.5 4h11v16l-5.5-3.8L6.5 20V4Z"/></svg>`,
    plus:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>',
    chevron:
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6.5 9.5 5.5 5.5 5.5-5.5"/></svg>',
    chevronRight:
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    kebab:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="12" cy="5" r="1.55"/><circle cx="12" cy="12" r="1.55"/><circle cx="12" cy="19" r="1.55"/></svg>',
    back:
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5.5 8.5 12l6.5 6.5"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.4 4.4L19 7"/></svg>',
    chart:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20h16"/><path d="M7 20v-6M12 20V8M17 20v-9"/></svg>',
    blank: '<span class="menu__blank"></span>',
  };

  /* ======================= хранилище ======================= */

  const STORAGE_KEY = 'serialo.v1';
  const DEFAULT_LISTS = [
    { id: 'watch', name: 'Буду смотреть' },
    { id: 'watching', name: 'Смотрю' },
    { id: 'watched', name: 'Просмотрено' },
  ];

  function seed() {
    return {
      lists: [
        { id: 'watch', name: 'Буду смотреть', items: ['very-strange-things', 'loki', 'last-of-us', 'severance'] },
        { id: 'watching', name: 'Смотрю', items: ['shogun', 'slow-horses'] },
        { id: 'watched', name: 'Просмотрено', items: ['breaking-bad', 'chernobyl', 'true-detective', 'queens-gambit'] },
      ],
      likes: ['very-strange-things', 'wednesday', 'breaking-bad', 'true-detective'],
      disliked: [],
      prefs: ['Фантастика', 'Драма', 'Детектив'],
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return seed();
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.lists)) return seed();

      data.lists.forEach((l) => {
        if (!Array.isArray(l.items)) l.items = [];
        l.items = l.items.filter((id) => byId(id));
      });
      data.likes = (Array.isArray(data.likes) ? data.likes : []).filter((id) => byId(id));
      data.disliked = (Array.isArray(data.disliked) ? data.disliked : []).filter((id) => byId(id));
      data.prefs = Array.isArray(data.prefs) ? data.prefs.filter((g) => typeof g === 'string') : [];

      for (const d of DEFAULT_LISTS) {
        const existing = data.lists.find((l) => l.id === d.id);
        if (existing) existing.name = d.name;
      }
      for (let i = DEFAULT_LISTS.length - 1; i >= 0; i -= 1) {
        const d = DEFAULT_LISTS[i];
        if (!data.lists.some((l) => l.id === d.id)) {
          data.lists.unshift({ id: d.id, name: d.name, items: [] });
        }
      }
      return data;
    } catch (err) {
      return seed();
    }
  }

  let db = load();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      /* приватный режим — живём без сохранения */
    }
  }

  save();

  const listsWith = (id) => db.lists.filter((l) => l.items.includes(id));
  const inAnyList = (id) => listsWith(id).length > 0;

  function addToList(listId, id) {
    const list = db.lists.find((l) => l.id === listId);
    if (!list) return false;
    if (!list.items.includes(id)) {
      list.items.push(id);
      save();
    }
    return true;
  }

  function removeFromList(listId, id) {
    const list = db.lists.find((l) => l.id === listId);
    if (!list) return false;
    list.items = list.items.filter((x) => x !== id);
    save();
    return true;
  }

  function toggleInList(listId, id) {
    const list = db.lists.find((l) => l.id === listId);
    if (!list) return false;
    const has = list.items.includes(id);
    if (has) removeFromList(listId, id);
    else addToList(listId, id);
    return !has;
  }

  function toggleLike(id) {
    const i = db.likes.indexOf(id);
    if (i >= 0) {
      db.likes.splice(i, 1);
      save();
      return false;
    }
    db.likes.push(id);
    save();
    return true;
  }

  function allGenres() {
    const set = new Set();
    SERIES.forEach((s) => s.genres.forEach((g) => set.add(g)));
    return [...set].sort((a, b) => a.localeCompare(b, 'ru'));
  }

  /* ======================= состояние ======================= */

  const homeEl = document.getElementById('screen-home');
  const feedEl = document.getElementById('screen-feed');
  const detailEl = document.getElementById('screen-detail');
  const pickEl = document.getElementById('screen-pick');
  const listsEl = document.getElementById('screen-lists');
  const favoritesEl = document.getElementById('screen-favorites');
  const searchInput = document.getElementById('search');
  const profileBtn = document.getElementById('profile-btn');
  const sideProfileBtn = document.getElementById('side-profile');
  const prefsModal = document.getElementById('prefs-modal');
  const toastEl = document.getElementById('toast');

  const ALL_SCREENS = ['home', 'feed', 'detail', 'pick', 'lists', 'favorites'];

  let query = '';
  let feedQuery = null;

  const feed = { order: [], visible: 6 };

  let detailId = null;
  let detailTab = 'about';

  const pick = { left: 60, timer: null, id: null, done: false, saved: 0 };

  const deck = { ids: [], i: 0 };

  let prefsDraft = [];

  let lastHash = location.hash || '#home';
  let prevHash = null;
  let lastScreenName = null;

  let menuEl = null;
  let toastTimer = null;

  /* ======================= мелкие рендеры ======================= */

  function posterArt(s) {
    const idx = SERIES.findIndex((x) => x.id === s.id);
    const stroke = 'rgba(21,21,21,.24)';
    const fill = 'rgba(21,21,21,.06)';
    const patterns = [
      `<circle cx="74" cy="30" r="30" fill="none" stroke="${stroke}" stroke-width="1.4"/>
       <path d="M-6 86 106 4" stroke="${stroke}" stroke-width="1.2"/>`,
      `<path d="M8 72Q50 26 92 72" fill="none" stroke="${stroke}" stroke-width="1.4"/>
       <circle cx="30" cy="28" r="11" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`,
      `<rect x="24" y="24" width="52" height="52" fill="none" stroke="${stroke}" stroke-width="1.3" transform="rotate(13 50 50)"/>
       <path d="M50 8v84" stroke="${stroke}" stroke-width="1.2"/>`,
      `<circle cx="50" cy="50" r="34" fill="none" stroke="${stroke}" stroke-width="1.3"/>
       <circle cx="50" cy="50" r="19" fill="none" stroke="${stroke}" stroke-width="1.2"/>
       <circle cx="50" cy="50" r="4" fill="${stroke}"/>`,
    ];
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${patterns[idx % patterns.length]}</svg>`;
  }

  function poster(s, kind) {
    return `<div class="poster poster--${kind}" style="--tone:${s.tone}">
      ${posterArt(s)}
      <span class="poster__mark" aria-hidden="true">${esc(s.monogram)}</span>
    </div>`;
  }

  const metaShort = (s) =>
    `<span class="star">★</span> ${s.rating} <span class="dot">·</span> ${s.year}`;

  const metaFull = (s) =>
    `<span class="star">★</span> ${s.rating} <span class="dot">·</span> ${s.year} <span class="dot">·</span> ${s.eps.length} ${plural(s.eps.length, ['сезон', 'сезона', 'сезонов'])}`;

  const chipsHTML = (s) =>
    `<div class="chips">${s.genres.map((g) => `<span class="chip">${esc(g)}</span>`).join('')}</div>`;

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function ratingsFor(s) {
    const idx = SERIES.findIndex((x) => x.id === s.id);
    const variants = [
      [0.2, 0.2, -0.2, -0.3],
      [0.3, 0.0, -0.4, -0.1],
      [-0.2, 0.3, 0.1, -0.3],
    ][idx % 3];
    const cap = (v) => Math.min(10, Math.max(1, round1(v)));
    return {
      story: cap(s.rating + variants[0]),
      acting: cap(s.rating + variants[1]),
      visual: cap(s.rating + variants[2]),
      music: cap(s.rating + variants[3]),
    };
  }

  function prefsScore(s) {
    const hits = s.genres.filter((g) => db.prefs.includes(g)).length;
    return s.rating + hits * 0.35;
  }

  function genreAffinity() {
    const map = {};
    db.likes.forEach((id) => {
      const s = byId(id);
      if (!s) return;
      s.genres.forEach((g) => {
        map[g] = (map[g] || 0) + 1;
      });
    });
    return map;
  }

  function rank(list) {
    const affinity = genreAffinity();
    const score = (s) => {
      const tasteHits = s.genres.reduce((sum, g) => sum + (affinity[g] || 0), 0);
      const likedPenalty = db.likes.includes(s.id) ? 1.5 : 0;
      return prefsScore(s) + tasteHits * 0.5 - likedPenalty;
    };
    return list
      .slice()
      .sort((a, b) => score(b) - score(a) || b.rating - a.rating || a.title.localeCompare(b.title, 'ru'));
  }

  function recommendationPool() {
    return SERIES.filter((s) => !db.disliked.includes(s.id));
  }

  /* ======================= тост ======================= */

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  /* ======================= меню ======================= */

  function onDocPointerDown(event) {
    if (!menuEl) return;
    if (menuEl.contains(event.target)) return;
    if (menuEl._anchor && menuEl._anchor.contains(event.target)) return;
    closeMenu();
  }

  function buildMenu(html, anchor) {
    closeMenu();
    const el = document.createElement('div');
    el.className = 'menu';
    el.innerHTML = html;
    el._anchor = anchor;
    document.body.appendChild(el);

    const rect = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = Math.max(12, Math.min(rect.right - w, window.innerWidth - w - 12));
    let top = rect.bottom + 8;
    if (top + h > window.innerHeight - 12) top = Math.max(12, rect.top - h - 8);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;

    menuEl = el;
    setTimeout(() => document.addEventListener('pointerdown', onDocPointerDown, true), 0);
    return el;
  }

  function closeMenu() {
    if (menuEl) {
      menuEl.remove();
      menuEl = null;
    }
    document.removeEventListener('pointerdown', onDocPointerDown, true);
  }

  function openListMenu(anchor, seriesId) {
    const menu = buildMenu(`
      <div class="menu__title">Добавить в список</div>
      ${db.lists
        .map(
          (l) => `<button type="button" data-toggle="${esc(l.id)}">
            ${l.items.includes(seriesId) ? ICONS.check : ICONS.blank}
            <span>${esc(l.name)}</span>
          </button>`
        )
        .join('')}
      <div class="menu__sep"></div>
      <button type="button" data-new-list>${ICONS.plus}<span>Новый список</span></button>
    `, anchor);

    menu.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-toggle]');
      if (toggle) {
        const listId = toggle.dataset.toggle;
        const list = db.lists.find((l) => l.id === listId);
        const on = toggleInList(listId, seriesId);
        closeMenu();
        rerender();
        toast(on ? `Добавлено в «${list.name}»` : `Убрано из «${list.name}»`);
        return;
      }

      if (event.target.closest('[data-new-list]')) {
        closeMenu();
        const name = (window.prompt('Название нового списка') || '').trim().slice(0, 28);
        if (!name) return;
        const id = `l_${Math.random().toString(36).slice(2, 8)}`;
        db.lists.push({ id, name, items: [seriesId] });
        save();
        rerender();
        toast(`Создан список «${name}»`);
      }
    });
  }

  function openSeriesMenu(anchor, seriesId) {
    const s = byId(seriesId);
    if (!s) return;

    const menu = buildMenu(`
      <div class="menu__title">${esc(s.title)}</div>
      ${db.lists
        .map(
          (l) => `<button type="button" data-toggle="${esc(l.id)}">
            ${l.items.includes(seriesId) ? ICONS.check : ICONS.blank}
            <span>${esc(l.name)}</span>
          </button>`
        )
        .join('')}
      <div class="menu__sep"></div>
      <a class="menu__link" href="#detail/${encodeURIComponent(seriesId)}">Открыть карточку</a>
    `, anchor);

    menu.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-toggle]');
      if (!toggle) return;
      const list = db.lists.find((l) => l.id === toggle.dataset.toggle);
      const on = toggleInList(toggle.dataset.toggle, seriesId);
      closeMenu();
      rerender();
      toast(on ? `Добавлено в «${list.name}»` : `Убрано из «${list.name}»`);
    });
  }

  function openProfileMenu(anchor = profileBtn) {
    const total = new Set(db.lists.flatMap((l) => l.items)).size;

    const menu = buildMenu(`
      <div class="menu__title">Гость · локальный профиль</div>
      <div class="menu__stat"><span>Сериалов в списках</span><b>${total}</b></div>
      <div class="menu__stat"><span>В избранном</span><b>${db.likes.length}</b></div>
      <div class="menu__stat"><span>Жанров выбрано</span><b>${db.prefs.length}</b></div>
      <div class="menu__stat"><span>Скрыто в ленте</span><b>${db.disliked.length}</b></div>
      <div class="menu__sep"></div>
      <a class="menu__link" href="#lists/watch">Мои списки</a>
      <a class="menu__link" href="#favorites">Избранное</a>
      <button type="button" data-reset>Сбросить данные</button>
    `, anchor);

    menu.addEventListener('click', (event) => {
      if (!event.target.closest('[data-reset]')) return;
      closeMenu();
      if (!window.confirm('Сбросить списки, избранное, предпочтения и скрытые сериалы?')) return;
      localStorage.removeItem(STORAGE_KEY);
      db = seed();
      save();
      query = '';
      feedQuery = null;
      searchInput.value = '';
      deck.ids = [];
      deck.i = 0;
      render();
      toast('Данные сброшены');
    });
  }

  /* ======================= главная ======================= */

  function resetDeck() {
    deck.ids = rank(recommendationPool()).map((s) => s.id);
    deck.i = 0;
  }

  function deckCardHTML(s) {
    const liked = db.likes.includes(s.id);
    return `<article class="deck__card" data-id="${esc(s.id)}">
      <span class="deck__stamp deck__stamp--no" aria-hidden="true">Не моё</span>
      <span class="deck__stamp deck__stamp--yes" aria-hidden="true">В избранное</span>
      <a class="deck__poster" href="#detail/${encodeURIComponent(s.id)}" aria-label="${esc(s.title)}">
        ${poster(s, 'wide')}
      </a>
      <div class="deck__body">
        <a class="deck__title" href="#detail/${encodeURIComponent(s.id)}">${esc(s.title)}</a>
        <div class="meta">${metaShort(s)}</div>
        ${chipsHTML(s)}
        <p class="deck__desc">${esc(firstSentence(s.description))}</p>
        <div class="deck__actions">
          <button class="icon-btn" type="button" data-deck="skip" data-id="${esc(s.id)}" title="Не моё" aria-label="Не моё">${ICONS.cross}</button>
          <button class="icon-btn ${liked ? 'icon-btn--fill' : ''}" type="button" data-deck="like" data-id="${esc(s.id)}" aria-pressed="${liked}" title="В избранное" aria-label="В избранное">${ICONS.heart(liked)}</button>
        </div>
      </div>
    </article>`;
  }

  function miniCardHTML(s) {
    return `<a class="mini-card" href="#detail/${encodeURIComponent(s.id)}">
      ${poster(s, 'square')}
      <span class="mini-card__title">${esc(s.title)}</span>
      <span class="meta">${metaShort(s)}</span>
    </a>`;
  }

  function listsPanelHTML() {
    const rows = db.lists
      .slice(0, 3)
      .map((l) => {
        const first = byId(l.items[0]);
        return `<a class="mini-row" href="#lists/${encodeURIComponent(l.id)}">
          ${first ? poster(first, 'thumb') : '<span class="mini-row__empty" aria-hidden="true"></span>'}
          <span class="mini-row__text">
            <b>${esc(l.name)}</b>
            <span>${l.items.length} ${plural(l.items.length, ['сериал', 'сериала', 'сериалов'])}</span>
          </span>
          ${ICONS.chevronRight}
        </a>`;
      })
      .join('');

    return `<section class="panel">
      <h2 class="panel__title">Твои списки</h2>
      <div class="mini-rows">${rows}</div>
      <a class="panel__foot" href="#lists/watch">Все списки →</a>
    </section>`;
  }

  function prefsPanelHTML() {
    const chips = db.prefs.map((g) => `<span class="chip">${esc(g)}</span>`).join('');

    return `<section class="panel">
      <div class="panel__head">
        <h2 class="panel__title">Твои предпочтения</h2>
        <button class="link-btn link-btn--sm" type="button" data-open-prefs>Редактировать →</button>
      </div>
      ${db.prefs.length ? `<div class="chips">${chips}</div>` : '<p class="panel__empty">Жанры пока не выбраны.</p>'}
      <p class="prefs-note">${ICONS.chart}<span>На основе этих предпочтений мы подбираем рекомендации</span></p>
    </section>`;
  }

  function renderHome() {
    if (!deck.ids.length) resetDeck();
    while (deck.i < deck.ids.length && db.disliked.includes(deck.ids[deck.i])) deck.i += 1;
    const current = deck.i < deck.ids.length ? byId(deck.ids[deck.i]) : null;

    const popular = SERIES.slice().sort((a, b) => b.rating - a.rating).slice(0, 4);

    homeEl.innerHTML = `
      <div class="home">
        <div class="home__main">
          <div class="home__head">
            <div>
              <h1 class="h1 h1--xl">Найди свой сериал</h1>
              <p class="home__lead">Листай, выбирай, получай рекомендации!</p>
            </div>
            <a class="quick-cta" href="#pick">
              <span class="quick-cta__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
                  <path d="M13.5 3 5.5 13.5H10l-1 7.5 8-10.5h-4.5l1-7.5Z"></path>
                </svg>
              </span>
              <span>Быстрый подбор<br>за 1 минуту <span class="quick-cta__arrow">→</span></span>
            </a>
          </div>

          <div class="deck">
            <div class="deck__ghost deck__ghost--2" aria-hidden="true"></div>
            <div class="deck__ghost deck__ghost--1" aria-hidden="true"></div>
            ${current
              ? deckCardHTML(current)
              : `<div class="deck__empty">
                  <h2>Пока всё</h2>
                  <p>Вы пересмотрели все рекомендации. Загляните в «Рекомендации» — там можно загрузить ещё.</p>
                  <a class="pill" href="#feed">К рекомендациям</a>
                </div>`}
          </div>

          <p class="deck__tip">Можно свайпнуть карточку: вправо — в избранное, влево — не моё.</p>

          <section class="popular">
            <div class="section-head">
              <h2 class="h2">Популярное</h2>
              <a class="link-btn link-btn--sm" href="#feed">Смотреть все →</a>
            </div>
            <div class="popular__grid">${popular.map(miniCardHTML).join('')}</div>
          </section>
        </div>

        <aside class="home__side">
          ${listsPanelHTML()}
          ${prefsPanelHTML()}
        </aside>
      </div>
    `;
  }

  function deckAction(kind, id) {
    if (kind === 'skip') {
      if (!db.disliked.includes(id)) {
        db.disliked.push(id);
        save();
      }
      deck.i += 1;
      renderHome();
      toast('Больше не покажем');
      return;
    }

    const wasLiked = db.likes.includes(id);
    toggleLike(id);
    if (!wasLiked) deck.i += 1;
    renderHome();
    toast(wasLiked ? 'Убрали из избранного' : 'Добавили в избранное');
  }

  homeEl.addEventListener('click', (event) => {
    if (event.target.closest('[data-open-prefs]')) {
      openPrefs();
      return;
    }

    const action = event.target.closest('[data-deck]');
    if (action) {
      deckAction(action.dataset.deck, action.dataset.id);
    }
  });

  /* ---------- свайп колоды ---------- */

  let deckDrag = null;
  let deckDragMoved = false;

  function endDeckDrag(event) {
    const drag = deckDrag;
    if (!drag) return;
    if (event && event.pointerId !== drag.pointerId) return;
    deckDrag = null;
    if (!drag.active) return;

    const { card, id, dx } = drag;

    if (Math.abs(dx) >= 90) {
      const toRight = dx > 0;
      deckDragMoved = true;
      setTimeout(() => { deckDragMoved = false; }, 350);
      card.classList.add('is-flying');
      card.style.transform = `translateX(${toRight ? 130 : -130}%) rotate(${toRight ? 14 : -14}deg)`;
      card.style.opacity = '0';
      setTimeout(() => deckAction(toRight ? 'like' : 'skip', id), 220);
      return;
    }

    card.classList.add('is-snap');
    card.style.transform = '';
    card.style.opacity = '';
    card.querySelectorAll('.deck__stamp').forEach((el) => { el.style.opacity = ''; });
    setTimeout(() => card.classList.remove('is-snap', 'is-dragging'), 260);
  }

  homeEl.addEventListener('click', (event) => {
    if (!deckDragMoved) return;
    deckDragMoved = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  homeEl.addEventListener('pointerdown', (event) => {
    const card = event.target.closest('.deck__card');
    if (!card) return;
    if (event.target.closest('button')) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    deckDrag = {
      card,
      id: card.dataset.id,
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      active: false,
      pointerId: event.pointerId,
    };
    try {
      card.setPointerCapture(event.pointerId);
    } catch (err) {
      /* синтетические события в тестах — захват не нужен */
    }
  });

  homeEl.addEventListener('pointermove', (event) => {
    const drag = deckDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      drag.active = true;
      drag.card.classList.add('is-dragging');
    }

    drag.dx = dx;
    drag.card.style.transform = `translateX(${dx}px) rotate(${dx / 45}deg)`;

    const yes = drag.card.querySelector('.deck__stamp--yes');
    const no = drag.card.querySelector('.deck__stamp--no');
    if (yes) yes.style.opacity = String(Math.max(0, Math.min(1, dx / 90)));
    if (no) no.style.opacity = String(Math.max(0, Math.min(1, -dx / 90)));
  });

  homeEl.addEventListener('pointerup', endDeckDrag);
  homeEl.addEventListener('pointercancel', endDeckDrag);

  /* ======================= рекомендации ======================= */

  function matches(s, q) {
    if (!q) return true;
    const hay = `${s.title} ${s.genres.join(' ')} ${s.description} ${s.year}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  }

  function pool() {
    return SERIES.filter((s) => !db.disliked.includes(s.id) && matches(s, query));
  }

  function cardHTML(s) {
    const liked = db.likes.includes(s.id);
    const saved = inAnyList(s.id);

    return `<article class="card" data-id="${esc(s.id)}">
      <a class="card__poster" href="#detail/${encodeURIComponent(s.id)}" aria-label="${esc(s.title)}">
        ${poster(s, 'wide')}
      </a>
      <div>
        <a class="card__title" href="#detail/${encodeURIComponent(s.id)}">${esc(s.title)}</a>
        <div class="meta">${metaFull(s)}</div>
      </div>
      ${chipsHTML(s)}
      <p class="card__desc">${esc(firstSentence(s.description))}</p>
      <div class="card__actions">
        <button class="icon-btn" type="button" data-act="skip" data-id="${esc(s.id)}" title="Не моё" aria-label="Скрыть сериал">${ICONS.cross}</button>
        <button class="icon-btn ${liked ? 'icon-btn--fill' : ''}" type="button" data-act="like" data-id="${esc(s.id)}" aria-pressed="${liked}" title="Нравится" aria-label="Нравится">${ICONS.heart(liked)}</button>
        <button class="icon-btn" type="button" data-act="save" data-id="${esc(s.id)}" title="В список" aria-label="Добавить в список">${ICONS.bookmark(saved)}</button>
      </div>
    </article>`;
  }

  function feedEmptyHTML() {
    if (query) {
      return `<div class="empty">
        <h2>Ничего не нашлось</h2>
        <p>Попробуйте другое название или жанр: драма, детектив, фантастика.</p>
        <button class="pill" type="button" data-clear>Сбросить поиск</button>
      </div>`;
    }
    return `<div class="empty">
      <h2>Рекомендации закончились</h2>
      <p>Вы скрыли все карточки. Сбросьте скрытые сериалы в профиле — и лента начнётся заново.</p>
      <a class="pill" href="#home">На главную</a>
    </div>`;
  }

  function renderFeed() {
    if (feedQuery !== query) {
      feedQuery = query;
      feed.order = rank(pool()).map((s) => s.id);
      feed.visible = 6;
    }

    const visibleIds = feed.order.slice(0, feed.visible);
    const cards = visibleIds.map(byId).filter(Boolean);
    const remaining = Math.max(0, feed.order.length - visibleIds.length);
    const canLoadMore = !query || remaining > 0;

    feedEl.innerHTML = `
      <div class="screen-head">
        <div>
          <h1 class="h1">${query ? 'Результаты поиска' : 'Рекомендации'}</h1>
          <p class="sub">${query
            ? `По запросу «${esc(query)}» — ${feed.order.length} ${plural(feed.order.length, ['сериал', 'сериала', 'сериалов'])}`
            : db.likes.length
              ? `Подборка на основе избранного (${db.likes.length}) и ваших предпочтений`
              : 'Подборка с учётом ваших предпочтений'}</p>
        </div>
        <button class="round-btn" type="button" id="shuffle" title="Перемешать подборку" aria-label="Перемешать подборку">∞</button>
      </div>
      ${cards.length ? `<div class="grid">${cards.map(cardHTML).join('')}</div>` : feedEmptyHTML()}
      ${cards.length && canLoadMore
        ? '<div id="feed-sentinel" class="feed-sentinel" aria-hidden="true"><i></i><i></i><i></i></div>'
        : ''}
      ${cards.length && !canLoadMore
        ? '<p class="feed-end">Это все результаты по запросу. Попробуйте другое название.</p>'
        : ''}
    `;

    setupFeedObserver();
  }

  /* ---------- бесконечная лента ---------- */

  let feedObserver = null;

  function loadMoreFeed() {
    if (query) {
      if (feed.visible >= feed.order.length) return;
      feed.visible = Math.min(feed.order.length, feed.visible + 6);
      renderFeed();
      return;
    }

    if (feed.visible + 6 > feed.order.length) {
      const extra = shuffle(feed.order.filter((id) => !db.disliked.includes(id))).slice(0, 12);
      feed.order = feed.order.concat(extra.length ? extra : shuffle(feed.order).slice(0, 12));
    }
    feed.visible += 6;
    renderFeed();
  }

  function setupFeedObserver() {
    if (feedObserver) {
      feedObserver.disconnect();
      feedObserver = null;
    }
    const sentinel = document.getElementById('feed-sentinel');
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    feedObserver = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      feedObserver.disconnect();
      feedObserver = null;
      loadMoreFeed();
    }, { rootMargin: '360px 0px' });

    feedObserver.observe(sentinel);
  }

  function dislikeSeries(id, card) {
    if (card) card.classList.add('is-out');
    setTimeout(() => {
      if (!db.disliked.includes(id)) db.disliked.push(id);
      save();
      feed.order = feed.order.filter((x) => x !== id);
      renderFeed();
      toast('Больше не покажем');
    }, 190);
  }

  feedEl.addEventListener('click', (event) => {
    const shuffleBtn = event.target.closest('#shuffle');
    if (shuffleBtn) {
      feed.order = shuffle(feed.order);
      feed.visible = 6;
      renderFeed();
      toast('Перемешали подборку');
      return;
    }

    const clear = event.target.closest('[data-clear]');
    if (clear) {
      searchInput.value = '';
      query = '';
      feedQuery = null;
      renderFeed();
      return;
    }

    const act = event.target.closest('[data-act]');
    if (!act) return;
    const id = act.dataset.id;

    if (act.dataset.act === 'skip') {
      dislikeSeries(id, act.closest('.card'));
      return;
    }

    if (act.dataset.act === 'like') {
      const on = toggleLike(id);
      renderFeed();
      toast(on ? 'Запомнили: вам нравится' : 'Убрали из избранного');
      return;
    }

    if (act.dataset.act === 'save') {
      openListMenu(act, id);
    }
  });

  /* ======================= карточка сериала ======================= */

  function aboutPanel(s) {
    const totalEpisodes = s.eps.reduce((a, b) => a + b, 0);
    const yearRange = s.eps.length > 1 ? `${s.year}–${s.year + s.eps.length - 1}` : String(s.year);

    return `
      <p class="detail-desc" style="margin-top:0">${esc(s.description)}</p>
      <dl class="facts">
        <div><dt>Платформа</dt><dd>${esc(s.platform)}</dd></div>
        <div><dt>Страна</dt><dd>${esc(s.country)}</dd></div>
        <div><dt>Годы</dt><dd>${yearRange}</dd></div>
        <div><dt>Сезоны</dt><dd>${s.eps.length}</dd></div>
        <div><dt>Серии</dt><dd>${totalEpisodes} × ${esc(s.duration)}</dd></div>
        <div><dt>Статус</dt><dd>${esc(s.status)}</dd></div>
      </dl>
      <p class="cast"><span>В ролях:</span> ${s.cast.map(esc).join(', ')}</p>
    `;
  }

  function seasonsPanel(s) {
    return s.eps
      .map((eps, i) => {
        const shown = Math.min(eps, 12);
        return `<div class="season">
          <div class="season__head">
            <h3>Сезон ${i + 1}</h3>
            <span class="meta">${s.year + i} · ${eps} ${plural(eps, ['серия', 'серии', 'серий'])}</span>
          </div>
          <div class="episodes">
            ${Array.from({ length: shown }, (_, k) => `<span class="ep" title="Серия ${k + 1}">${k + 1}</span>`).join('')}
            ${eps > shown ? `<span class="ep ep--more" title="Всего ${eps} серий">+${eps - shown}</span>` : ''}
          </div>
        </div>`;
      })
      .join('');
  }

  function ratingsPanel(s) {
    const votes = Math.round(s.rating * 4123);
    const ratings = ratingsFor(s);
    const rows = [
      ['story', 'Сюжет'],
      ['acting', 'Актёры'],
      ['visual', 'Визуал'],
      ['music', 'Музыка'],
    ];

    return `<div class="rating-summary">
        <span class="rating-big">${s.rating}</span>
        <span class="meta">средняя оценка · ${votes.toLocaleString('ru-RU')} оценок</span>
      </div>
      ${rows
        .map(
          ([key, label]) => `<div class="rateline">
            <span>${label}</span>
            <span class="bar"><i style="width:${Math.min(100, ratings[key] * 10)}%"></i></span>
            <b>${ratings[key]}</b>
          </div>`
        )
        .join('')}`;
  }

  function renderDetail(id) {
    const s = byId(id);
    if (!s) {
      detailEl.innerHTML = `<div class="empty">
        <h2>Сериал не найден</h2>
        <p>Возможно, ссылка устарела.</p>
        <a class="pill" href="#home">На главную</a>
      </div>`;
      return;
    }

    if (detailId !== id) {
      detailId = id;
      detailTab = 'about';
    }

    const liked = db.likes.includes(s.id);
    const inLists = listsWith(s.id);
    const addLabel = inLists.length
      ? `В списке: «${esc(inLists[0].name)}»${inLists.length > 1 ? ` +${inLists.length - 1}` : ''}`
      : 'Добавить в список';

    detailEl.innerHTML = `
      <div class="detail-top">
        <button class="back" type="button" id="back">${ICONS.back}<span>Назад</span></button>
        <div class="detail-top__actions">
          <button class="icon-btn ${liked ? 'icon-btn--fill' : ''}" type="button" data-act="like" aria-pressed="${liked}" aria-label="Нравится">${ICONS.heart(liked)}</button>
          <button class="icon-btn" type="button" data-act="save" aria-label="Добавить в список">${ICONS.bookmark(inLists.length > 0)}</button>
        </div>
      </div>

      <div class="detail-hero">
        ${poster(s, 'portrait')}
        <div class="detail-info">
          <h1 class="h1">${esc(s.title)}</h1>
          <div class="meta meta--lg">${metaFull(s)}</div>
          ${chipsHTML(s)}
          <p class="detail-desc detail-desc--short">${esc(firstSentence(s.description))}</p>
          <button class="pill pill--wide" type="button" id="add-list">
            <span>${addLabel}</span>${ICONS.chevron}
          </button>
        </div>
      </div>

      <div class="tabs" role="tablist">
        ${[['about', 'Описание'], ['seasons', 'Сезоны'], ['ratings', 'Рейтинги']]
          .map(
            ([key, label]) =>
              `<button class="tab ${detailTab === key ? 'is-active' : ''}" type="button" role="tab" aria-selected="${detailTab === key}" data-tab="${key}">${label}</button>`
          )
          .join('')}
      </div>

      <div class="tab-panel">
        ${detailTab === 'about' ? aboutPanel(s) : ''}
        ${detailTab === 'seasons' ? seasonsPanel(s) : ''}
        ${detailTab === 'ratings' ? ratingsPanel(s) : ''}
      </div>
    `;
  }

  detailEl.addEventListener('click', (event) => {
    if (event.target.closest('#back')) {
      const target = prevHash && prevHash.startsWith('#') && prevHash !== lastHash ? prevHash : '#home';
      location.hash = target;
      return;
    }

    const tab = event.target.closest('[data-tab]');
    if (tab) {
      detailTab = tab.dataset.tab;
      renderDetail(detailId);
      return;
    }

    const addBtn = event.target.closest('#add-list');
    if (addBtn) {
      openListMenu(addBtn, detailId);
      return;
    }

    const act = event.target.closest('[data-act]');
    if (!act) return;

    if (act.dataset.act === 'like') {
      const on = toggleLike(detailId);
      renderDetail(detailId);
      toast(on ? 'Добавили в избранное' : 'Убрали из избранного');
    }
    if (act.dataset.act === 'save') {
      openListMenu(act, detailId);
    }
  });

  /* ======================= мои списки ======================= */

  function rowHTML(s) {
    return `<div class="row" data-id="${esc(s.id)}">
      <a class="row__poster" href="#detail/${encodeURIComponent(s.id)}" aria-label="${esc(s.title)}">${poster(s, 'thumb')}</a>
      <div class="row__body">
        <a class="row__title" href="#detail/${encodeURIComponent(s.id)}">${esc(s.title)}</a>
        <div class="meta">${metaShort(s)}</div>
      </div>
      <button class="icon-btn" type="button" data-row-menu="${esc(s.id)}" aria-label="Действия с сериалом" aria-haspopup="menu">${ICONS.kebab}</button>
    </div>`;
  }

  function renderLists(listId) {
    const active = db.lists.find((l) => l.id === listId) || db.lists[0];
    if (!active) return;

    const items = active.items.map(byId).filter(Boolean);
    const total = new Set(db.lists.flatMap((l) => l.items)).size;

    listsEl.innerHTML = `
      <div class="screen-head">
        <h1 class="h1">Мои списки</h1>
        <span class="meta">${total} ${plural(total, ['сериал', 'сериала', 'сериалов'])}</span>
      </div>

      <div class="tabs tabs--lists">
        ${db.lists
          .map(
            (l) => `<a class="tab ${l.id === active.id ? 'is-active' : ''}" href="#lists/${encodeURIComponent(l.id)}">${esc(l.name)}<span class="tab__count">${l.items.length}</span></a>`
          )
          .join('')}
      </div>

      ${DEFAULT_LISTS.some((d) => d.id === active.id) ? '' : `<div class="list-tools"><button class="link-btn" type="button" data-del-list="${esc(active.id)}">Удалить список</button></div>`}

      <div class="rows">
        ${items.length
          ? items.map(rowHTML).join('')
          : `<div class="empty">
              <h2>Здесь пока пусто</h2>
              <p>Добавляйте сериалы закладкой в ленте или кнопкой в карточке сериала.</p>
              <a class="pill" href="#feed">Перейти к рекомендациям</a>
            </div>`}
      </div>

      <form class="new-list" id="new-list" hidden>
        <input name="name" maxlength="28" placeholder="Название списка" autocomplete="off" required aria-label="Название списка">
        <button class="pill" type="submit">Создать</button>
      </form>

      <button class="pill pill--wide" type="button" id="add-list-btn">Добавить список ${ICONS.plus}</button>
    `;
  }

  listsEl.addEventListener('click', (event) => {
    const menuBtn = event.target.closest('[data-row-menu]');
    if (menuBtn) {
      openSeriesMenu(menuBtn, menuBtn.dataset.rowMenu);
      return;
    }

    const del = event.target.closest('[data-del-list]');
    if (del) {
      const list = db.lists.find((l) => l.id === del.dataset.delList);
      if (!list || !window.confirm(`Удалить список «${list.name}»?`)) return;
      db.lists = db.lists.filter((l) => l.id !== list.id);
      save();
      location.hash = `#lists/${encodeURIComponent(db.lists[0].id)}`;
      toast('Список удалён');
      return;
    }

    const add = event.target.closest('#add-list-btn');
    if (add) {
      const form = document.getElementById('new-list');
      if (!form) return;
      form.hidden = !form.hidden;
      if (!form.hidden) form.querySelector('input').focus();
    }
  });

  listsEl.addEventListener('submit', (event) => {
    if (event.target.id !== 'new-list') return;
    event.preventDefault();
    const input = event.target.querySelector('input');
    const name = (input.value || '').trim().slice(0, 28);
    if (!name) return;
    const id = `l_${Math.random().toString(36).slice(2, 8)}`;
    db.lists.push({ id, name, items: [] });
    save();
    location.hash = `#lists/${encodeURIComponent(id)}`;
    toast(`Список «${name}» создан`);
  });

  /* ======================= избранное ======================= */

  function favCardHTML(s) {
    const saved = inAnyList(s.id);
    return `<article class="card" data-id="${esc(s.id)}">
      <a class="card__poster" href="#detail/${encodeURIComponent(s.id)}" aria-label="${esc(s.title)}">
        ${poster(s, 'wide')}
      </a>
      <div>
        <a class="card__title" href="#detail/${encodeURIComponent(s.id)}">${esc(s.title)}</a>
        <div class="meta">${metaShort(s)}</div>
      </div>
      ${chipsHTML(s)}
      <p class="card__desc">${esc(firstSentence(s.description))}</p>
      <div class="card__actions">
        <button class="icon-btn icon-btn--fill" type="button" data-unfav="${esc(s.id)}" title="Убрать из избранного" aria-label="Убрать из избранного">${ICONS.heart(true)}</button>
        <button class="icon-btn" type="button" data-act="save" data-id="${esc(s.id)}" title="В список" aria-label="Добавить в список">${ICONS.bookmark(saved)}</button>
      </div>
    </article>`;
  }

  function renderFavorites() {
    const items = db.likes.map(byId).filter(Boolean);

    favoritesEl.innerHTML = `
      <div class="screen-head">
        <div>
          <h1 class="h1">Избранное</h1>
          <p class="sub">${items.length
            ? `${items.length} ${plural(items.length, ['сериал', 'сериала', 'сериалов'])} — то, что вам понравилось`
            : 'Здесь появятся сериалы, которым вы поставите ♥'}</p>
        </div>
      </div>
      ${items.length
        ? `<div class="grid">${items.map(favCardHTML).join('')}</div>`
        : `<div class="empty">
            <h2>В избранном пусто</h2>
            <p>Ставьте ♥ в рекомендациях, на главной или в карточке сериала — всё соберётся здесь.</p>
            <a class="pill" href="#feed">К рекомендациям</a>
          </div>`}
    `;
  }

  favoritesEl.addEventListener('click', (event) => {
    const unfav = event.target.closest('[data-unfav]');
    if (unfav) {
      toggleLike(unfav.dataset.unfav);
      renderFavorites();
      toast('Убрали из избранного');
      return;
    }

    const saveBtn = event.target.closest('[data-act="save"]');
    if (saveBtn) {
      openListMenu(saveBtn, saveBtn.dataset.id);
    }
  });

  /* ======================= предпочтения ======================= */

  function paintPrefsChips() {
    const host = document.getElementById('prefs-chips');
    if (!host) return;
    host.innerHTML = allGenres()
      .map(
        (g) => `<button class="chip chip--toggle ${prefsDraft.includes(g) ? 'is-on' : ''}" type="button" data-genre="${esc(g)}" aria-pressed="${prefsDraft.includes(g)}">${esc(g)}</button>`
      )
      .join('');
  }

  function openPrefs() {
    prefsDraft = db.prefs.slice();
    paintPrefsChips();
    prefsModal.hidden = false;
    document.body.classList.add('is-locked');
  }

  function closePrefs() {
    prefsModal.hidden = true;
    document.body.classList.remove('is-locked');
  }

  function savePrefs() {
    db.prefs = prefsDraft.slice();
    save();
    closePrefs();
    feedQuery = null;
    resetDeck();
    render();
    toast('Предпочтения сохранены');
  }

  prefsModal.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) {
      closePrefs();
      return;
    }

    const genre = event.target.closest('[data-genre]');
    if (genre) {
      const name = genre.dataset.genre;
      if (prefsDraft.includes(name)) prefsDraft = prefsDraft.filter((g) => g !== name);
      else prefsDraft.push(name);
      genre.classList.toggle('is-on', prefsDraft.includes(name));
      genre.setAttribute('aria-pressed', String(prefsDraft.includes(name)));
      return;
    }

    if (event.target.closest('[data-save]')) savePrefs();
  });

  document.querySelectorAll('.sidebar [data-open-prefs]').forEach((btn) => {
    btn.addEventListener('click', openPrefs);
  });

  /* ======================= подбор за минуту ======================= */

  function nextPickId() {
    const taken = new Set(db.lists.flatMap((l) => l.items));
    const candidates = SERIES.filter(
      (s) => !db.disliked.includes(s.id) && !taken.has(s.id) && s.id !== pick.id
    );
    if (!candidates.length) return null;
    return candidates[Math.floor(Math.random() * candidates.length)].id;
  }

  function startPickSession() {
    stopPickTimer();
    pick.left = 60;
    pick.done = false;
    pick.saved = 0;
    pick.id = nextPickId();
  }

  function stopPickTimer() {
    if (pick.timer) {
      clearInterval(pick.timer);
      pick.timer = null;
    }
  }

  function paintTimer() {
    const timer = document.getElementById('timer');
    const text = document.getElementById('timer-text');
    const prog = document.getElementById('timer-prog');
    if (!timer || !text || !prog) return;

    const m = Math.floor(pick.left / 60);
    const sec = pick.left % 60;
    text.textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;

    const c = 2 * Math.PI * 46;
    prog.style.strokeDasharray = String(c);
    prog.style.strokeDashoffset = String(c * (1 - pick.left / 60));
    timer.classList.toggle('is-low', pick.left <= 10 && pick.left > 0);
  }

  function startPickTimer() {
    if (pick.timer || pick.done) return;
    pick.timer = setInterval(() => {
      pick.left = Math.max(0, pick.left - 1);
      paintTimer();
      if (pick.left === 0) {
        stopPickTimer();
        pick.done = true;
        paintPickDone();
      }
    }, 1000);
  }

  function paintPickCard() {
    const host = document.getElementById('pick-card');
    if (!host) return;

    const s = pick.id ? byId(pick.id) : null;
    if (!s) {
      host.innerHTML = `<div class="pick-done">
        <h2>Подборка закончилась</h2>
        <p>Все сериалы уже сохранены или скрыты. Загляните в свои списки.</p>
        <div class="pick-done__actions"><a class="pill" href="#lists/watch">Мои списки</a></div>
      </div>`;
      return;
    }

    host.innerHTML = `<article class="pick-card">
      ${poster(s, 'wide')}
      <div class="pick-card__body">
        <h2 class="pick-card__title">${esc(s.title)}</h2>
        <div class="meta">${metaShort(s)}</div>
        <p class="pick-card__desc">${esc(s.description)}</p>
        ${chipsHTML(s)}
      </div>
    </article>`;
  }

  function paintPickDone() {
    const host = document.getElementById('pick-card');
    if (!host) return;

    const actions = document.querySelector('.pick-actions');
    if (actions) actions.hidden = true;

    host.innerHTML = `<div class="pick-done">
      <h2>Время вышло</h2>
      <p>${pick.saved
        ? `Вы сохранили ${pick.saved} ${plural(pick.saved, ['сериал', 'сериала', 'сериалов'])} в «Буду смотреть».`
        : 'В этот раз ничего не сохранили. Можно попробовать ещё раз — иногда нужно просто полистать.'}</p>
      <div class="pick-done__actions">
        <button class="pill" type="button" data-pick-restart>Ещё минуту</button>
        <a class="pill" href="#lists/watch">К списку</a>
      </div>
    </div>`;
  }

  function pickNext() {
    pick.id = nextPickId();
    paintPickCard();
  }

  function pickLike() {
    if (!pick.id) return;
    addToList('watch', pick.id);
    pick.saved += 1;
    toast('Добавили в «Буду смотреть»');
    pickNext();
  }

  function renderPick() {
    pickEl.innerHTML = `
      <div class="pick-head">
        <div>
          <h1 class="h1">Найдем сериал<br>за 1 минуту!</h1>
          <p class="pick-hint">Жмите ♥, если сериал нравится — он сразу попадёт в «Буду смотреть». Крестик просто показывает следующий вариант.</p>
        </div>
        <div class="timer" id="timer" aria-label="Осталось времени">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="timer__track" cx="50" cy="50" r="46"></circle>
            <circle class="timer__prog" id="timer-prog" cx="50" cy="50" r="46"></circle>
          </svg>
          <span id="timer-text">01:00</span>
        </div>
      </div>

      <div id="pick-card"></div>
      <div class="pick-actions">
        <button class="icon-btn icon-btn--lg" type="button" data-pick="skip" aria-label="Пропустить">${ICONS.cross}</button>
        <button class="icon-btn icon-btn--fill icon-btn--lg" type="button" data-pick="like" aria-label="Нравится">${ICONS.heart(true)}</button>
      </div>
      <div class="pick-foot"><a class="link-btn" href="#home">Пропустить подбор →</a></div>
    `;

    paintPickCard();
    paintTimer();
    startPickTimer();
  }

  pickEl.addEventListener('click', (event) => {
    if (event.target.closest('[data-pick-restart]')) {
      startPickSession();
      renderPick();
      return;
    }

    const btn = event.target.closest('[data-pick]');
    if (!btn || pick.done) return;

    if (btn.dataset.pick === 'like') pickLike();
    else pickNext();
  });

  /* ======================= роутер ======================= */

  function parseHash() {
    const raw = (location.hash || '#home').replace(/^#\/?/, '');
    const [name, ...rest] = raw.split('/');
    return {
      name: ALL_SCREENS.includes(name) ? name : 'home',
      arg: rest.length ? safeDecode(rest.join('/')) : '',
    };
  }

  function safeDecode(str) {
    try {
      return decodeURIComponent(str);
    } catch (err) {
      return str;
    }
  }

  function rerender() {
    render(false);
  }

  function render(scroll) {
    closeMenu();
    const { name, arg } = parseHash();

    if (name !== 'feed' && feedObserver) {
      feedObserver.disconnect();
      feedObserver = null;
    }
    if (name === 'feed' && lastScreenName !== 'feed') feedQuery = null;

    if (name !== 'pick') stopPickTimer();
    if (name === 'pick') startPickSession();

    ALL_SCREENS.forEach((n) => {
      const el = document.getElementById(`screen-${n}`);
      if (el) el.classList.toggle('is-active', n === name);
    });
    document.body.dataset.screen = name;

    if (name === 'home') renderHome();
    else if (name === 'feed') renderFeed();
    else if (name === 'detail') renderDetail(arg || SERIES[0].id);
    else if (name === 'pick') renderPick();
    else if (name === 'favorites') renderFavorites();
    else renderLists(arg);

    document.querySelectorAll('[data-nav]').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.nav === name);
    });
    document.querySelectorAll('[data-side]').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.side === name);
    });

    lastScreenName = name;

    if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function onHashChange() {
    prevHash = lastHash;
    lastHash = location.hash || '#home';
    render(true);
  }

  /* ======================= тема ======================= */
  const THEME_KEY = 'serialo.theme';
  const themeBtn = document.getElementById('theme-btn');

  function themeName() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function paintThemeButton() {
    if (!themeBtn) return;
    const dark = themeName() === 'dark';
    themeBtn.setAttribute('aria-label', dark ? 'Светлая тема' : 'Тёмная тема');
    themeBtn.setAttribute('aria-pressed', String(dark));
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (err) { /* приватный режим */ }
    paintThemeButton();
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      setTheme(themeName() === 'dark' ? 'light' : 'dark');
    });
  }

  /* ======================= запуск ======================= */

  function init() {
    paintThemeButton();
    if (!location.hash) history.replaceState(null, '', '#home');
    lastHash = location.hash || '#home';

    const applySearch = () => {
      query = searchInput.value.trim();
      feedQuery = null;
      if (parseHash().name !== 'feed') {
        location.hash = '#feed';
      } else {
        renderFeed();
      }
    };

    searchInput.addEventListener('input', applySearch);
    searchInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      searchInput.value = '';
      applySearch();
    });

    profileBtn.addEventListener('click', () => openProfileMenu(profileBtn));
    sideProfileBtn.addEventListener('click', () => openProfileMenu(sideProfileBtn));

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!prefsModal.hidden) {
        closePrefs();
        return;
      }
      closeMenu();
    });

    window.addEventListener('resize', closeMenu);
    window.addEventListener('hashchange', onHashChange);

    render(true);
  }

  init();
})();
