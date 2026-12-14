// Таймер-бар — v2
// Тема (localStorage + системная), бургер-меню, табы меню из data/menu.json
// со свайпом на мобильном, клиентская валидация формы брони (без отправки).

(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Экранирование текста из JSON перед вставкой в разметку
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Тема ----------
  const root = document.documentElement;
  const THEME_KEY = 'timerbar-theme';
  const lightMql = window.matchMedia('(prefers-color-scheme: light)');

  function readSavedTheme() {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch (e) {
      return null;
    }
  }

  // Сохранённый выбор → системная тема → тёмная («бар = вечер»)
  function resolveTheme() {
    return readSavedTheme() || (lightMql.matches ? 'light' : 'dark');
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
  }

  function initTheme() {
    applyTheme(resolveTheme());

    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      });
    }

    // Если пользователь ещё не выбирал тему вручную — следуем системной
    const onSystemChange = function (e) {
      if (!readSavedTheme()) applyTheme(e.matches ? 'light' : 'dark');
    };
    if (lightMql.addEventListener) lightMql.addEventListener('change', onSystemChange);
    else if (lightMql.addListener) lightMql.addListener(onSystemChange);
  }

  // ---------- Мобильное меню (бургер) ----------
  function initMobileNav() {
    const burger = document.querySelector('.burger');
    const panel = document.getElementById('mobile-nav');
    if (!burger || !panel) return;

    function setOpen(open) {
      panel.hidden = !open;
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }

    burger.addEventListener('click', function () {
      setOpen(panel.hidden);
    });

    // Клик по пункту — закрыть панель
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    // Esc закрывает панель и возвращает фокус на бургер
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) {
        setOpen(false);
        burger.focus();
      }
    });

    // На планшете и десктопе панель не нужна
    const desktopMql = window.matchMedia('(min-width: 768px)');
    const onDesktop = function (e) { if (e.matches) setOpen(false); };
    if (desktopMql.addEventListener) desktopMql.addEventListener('change', onDesktop);
    else if (desktopMql.addListener) desktopMql.addListener(onDesktop);
  }

  // ---------- Меню: табы + карточки + свайп ----------
  async function initMenu() {
    const tabsEl = document.getElementById('menu-tabs');
    const gridEl = document.getElementById('menu-grid');
    if (!tabsEl || !gridEl) return;

    let data;
    try {
      const res = await fetch('./data/menu.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      data = await res.json();
    } catch (err) {
      gridEl.innerHTML = '<p class="menu-empty">Меню временно недоступно</p>';
      return;
    }

    const cats = Array.isArray(data.categories) ? data.categories : [];

    // По макету и docs/CONTENT.md в табах — только заполненные категории.
    // Пустые 12 категорий закрыты плейсхолдером под сеткой (текст из CONTENT.md).
    const visibleCats = cats.filter(function (c) {
      return Array.isArray(c.items) && c.items.length > 0;
    });

    if (!visibleCats.length) {
      gridEl.innerHTML = '<p class="menu-empty">Категория обновляется — скоро здесь будут блюда</p>';
      return;
    }

    tabsEl.innerHTML = visibleCats.map(function (c, i) {
      return '<button class="tab" type="button" role="tab" id="menu-tab-' + esc(c.id) + '"' +
        ' data-cat="' + esc(c.id) + '"' +
        ' aria-controls="menu-grid"' +
        ' aria-selected="' + (i === 0 ? 'true' : 'false') + '"' +
        ' tabindex="' + (i === 0 ? '0' : '-1') + '">' + esc(c.title) + '</button>';
    }).join('');

    let activeId = visibleCats[0].id;

    function renderCards(catId) {
      const cat = cats.find(function (c) { return c.id === catId; });
      const items = cat && Array.isArray(cat.items) ? cat.items : [];

      // Честный плейсхолдер для категории без позиций
      if (!items.length) {
        gridEl.innerHTML = '<p class="menu-empty">Категория обновляется — скоро здесь будут блюда</p>';
        return;
      }

      gridEl.innerHTML = items.map(function (it) {
        return '<article class="menu-card">' +
          '<h3 class="menu-card__name">' + esc(it.name) + '</h3>' +
          '<p class="menu-card__desc">' + esc(it.desc || '') + '</p>' +
          '<div class="menu-card__meta">' +
            '<span class="menu-card__weight">' + esc(it.weight || '') + '</span>' +
            '<span class="menu-card__price">' + esc(it.price) + ' ₽</span>' +
          '</div>' +
        '</article>';
      }).join('');
    }

    function selectCategory(catId, focusTab) {
      activeId = catId;
      tabsEl.querySelectorAll('.tab').forEach(function (tab) {
        const on = tab.dataset.cat === catId;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        if (on) {
          gridEl.setAttribute('aria-labelledby', tab.id);
          if (focusTab) {
            tab.focus();
            tab.scrollIntoView({
              behavior: reduceMotion.matches ? 'auto' : 'smooth',
              inline: 'nearest',
              block: 'nearest'
            });
          }
        }
      });
      renderCards(catId);
    }

    // Клик по табу
    tabsEl.addEventListener('click', function (e) {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      selectCategory(tab.dataset.cat, false);
    });

    // Клавиатура: стрелки, Home, End
    tabsEl.addEventListener('keydown', function (e) {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      const idx = visibleCats.findIndex(function (c) { return c.id === tab.dataset.cat; });
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % visibleCats.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + visibleCats.length) % visibleCats.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = visibleCats.length - 1;
      if (next < 0) return;
      e.preventDefault();
      selectCategory(visibleCats[next].id, true);
    });

    // Свайп по сетке на мобильном: влево — следующая категория, вправо — предыдущая
    const mobileMql = window.matchMedia('(max-width: 767px)');
    let touchX = 0;
    let touchY = 0;

    gridEl.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });

    gridEl.addEventListener('touchend', function (e) {
      if (!mobileMql.matches) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchX;
      const dy = t.clientY - touchY;
      // Только явный горизонтальный свайп, вертикальный скролл не трогаем
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const idx = visibleCats.findIndex(function (c) { return c.id === activeId; });
      const nextIdx = dx < 0 ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= visibleCats.length) return;
      selectCategory(visibleCats[nextIdx].id, true);
    }, { passive: true });

    selectCategory(visibleCats[0].id, false);
  }

  // ---------- Форма брони: маски и валидация телефона ----------
  // Реальной отправки нет: api/contact.php, CSRF и r_keeper отложены.
  function initBooking() {
    const form = document.getElementById('booking-form');
    if (!form) return;

    const phone = document.getElementById('bf-phone');
    const phoneField = document.getElementById('bf-phone-field');
    const phoneError = document.getElementById('bf-phone-error');
    const date = document.getElementById('bf-date');
    const guests = document.getElementById('bf-guests');
    const statusEl = document.getElementById('booking-status');
    if (!phone || !phoneField || !phoneError) return;

    const initialStatus = statusEl ? statusEl.textContent : '';

    function onlyDigits(v) { return v.replace(/\D/g, ''); }

    function formatPhone(raw) {
      let d = onlyDigits(raw);
      if (!d) return '';
      if (d[0] === '8') d = '7' + d.slice(1);
      if (d[0] !== '7') d = '7' + d;
      d = d.slice(0, 11);
      const p = d.slice(1);
      let out = '+7';
      if (p.length) out += ' ' + p.slice(0, 3);
      if (p.length > 3) out += ' ' + p.slice(3, 6);
      if (p.length > 6) out += '-' + p.slice(6, 8);
      if (p.length > 8) out += '-' + p.slice(8, 10);
      return out;
    }

    function isValidPhone(v) {
      const d = onlyDigits(v);
      return d.length === 11 && d[0] === '7';
    }

    function setPhoneInvalid(invalid) {
      phoneField.classList.toggle('is-invalid', invalid);
      phoneError.hidden = !invalid;
      phone.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    }

    phone.addEventListener('input', function () {
      phone.value = formatPhone(phone.value);
      if (isValidPhone(phone.value)) setPhoneInvalid(false);
    });

    phone.addEventListener('blur', function () {
      if (phone.value.trim() && !isValidPhone(phone.value)) setPhoneInvalid(true);
    });

    // Маска даты: дд.мм.гггг
    date.addEventListener('input', function () {
      const d = onlyDigits(date.value).slice(0, 8);
      let out = d.slice(0, 2);
      if (d.length > 2) out += '.' + d.slice(2, 4);
      if (d.length > 4) out += '.' + d.slice(4, 8);
      date.value = out;
    });

    // Гости: только цифры
    guests.addEventListener('input', function () {
      guests.value = onlyDigits(guests.value).slice(0, 3);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault(); // отправки нет — данные никуда не уходят

      const ok = isValidPhone(phone.value);
      setPhoneInvalid(!ok);

      if (statusEl) {
        statusEl.classList.remove('is-alert');
        statusEl.textContent = initialStatus;
      }

      if (!ok) {
        phone.focus();
        return;
      }

      // Честно сообщаем: отправка временно недоступна
      if (statusEl) {
        statusEl.textContent = 'Заявка не отправлена: отправка формы временно недоступна. Позвоните +7 (86133) 3-99-99 или напишите в Telegram @timerbar_anapa.';
        statusEl.classList.add('is-alert');
      }
    });
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initMobileNav();
    initMenu();
    initBooking();
  });
})();
