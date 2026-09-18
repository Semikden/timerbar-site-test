// Таймер-бар — тестовая версия v1
// Темы через data-theme + localStorage, табы меню с горизонтальным свайпом.

(function () {
  'use strict';

  // ---------- Тема ----------
  const root = document.documentElement;
  const THEME_KEY = 'timerbar-theme';

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const btn = document.querySelector('.theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀' : '☾';
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved === 'light' || saved === 'dark') {
      applyTheme(saved);
    } else {
      // По умолчанию — тёмная (бар = вечер)
      applyTheme('dark');
    }
    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      });
    }
  }

  // ---------- Меню ----------
  async function initMenu() {
    const tabsEl = document.getElementById('menu-tabs');
    const gridEl = document.getElementById('menu-grid');
    if (!tabsEl || !gridEl) return;

    let data;
    try {
      const res = await fetch('./data/menu.json', { cache: 'no-store' });
      data = await res.json();
    } catch (err) {
      gridEl.innerHTML = '<div class="menu-empty">Меню временно недоступно</div>';
      return;
    }

    const cats = data.categories || [];
    if (!cats.length) return;

    // Рендер табов
    tabsEl.innerHTML = cats
      .map((c, i) => `<button class="menu__tab ${i === 0 ? 'is-active' : ''}" data-cat="${c.id}">${c.title}</button>`)
      .join('');

    function renderCards(catId) {
      const cat = cats.find(c => c.id === catId);
      const items = cat && cat.items ? cat.items : [];
      if (!items.length) {
        gridEl.innerHTML = '<div class="menu-empty">Категория обновляется — скоро здесь будут блюда</div>';
        return;
      }
      gridEl.innerHTML = items
        .map(it => `
          <article class="menu-card">
            <div class="menu-card__name">${it.name}</div>
            <div class="menu-card__desc">${it.desc || ''}</div>
            <div class="menu-card__meta">
              <span class="menu-card__weight">${it.weight || ''}</span>
              <span class="menu-card__price">${it.price} ₽</span>
            </div>
          </article>
        `).join('');
    }

    // Клик по табу
    tabsEl.addEventListener('click', e => {
      const t = e.target.closest('.menu__tab');
      if (!t) return;
      tabsEl.querySelectorAll('.menu__tab').forEach(x => x.classList.remove('is-active'));
      t.classList.add('is-active');
      renderCards(t.dataset.cat);
    });

    renderCards(cats[0].id);
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initMenu();
  });
})();
