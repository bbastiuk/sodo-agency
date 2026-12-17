/* ============================================================
   SODO — ВИДИМІСТЬ

   Уся інтерактивність служить одному: приховане стає видимим.

   Одна ідея веде все: приховане стає видимим.

   1. лінза     — обличчя різкішає там, куди йде курсор
   2. маркер    — рожеве підкреслення під головним словом, один раз
   3. поява     — блоки піднімаються при вході в кадр
   4. послуги   — картка послуги змінюється разом із табом
   5. кейси     — галерея гортається пальцем і стрілками
   6. цикл      — кроки загоряються по одному, лінія йде з ними
   7. кроки     — вертикальний прогрес від «привіт» до запуску
   8. цифри     — статистика набігає від нуля
   9. питання   — відповідь розкривається на дотик
  10. липка дія — зʼявляється після героя, зникає біля форми
  11. форма, мови, тон шапки, меню, дрібниці

   Без бібліотек. Усе, що рухається, знімається одним медіазапитом.
   ============================================================ */

(() => {
'use strict';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const body = document.body;
const RM   = matchMedia('(prefers-reduced-motion: reduce)');

/* Верхня смуга на айфонах фарбується з theme-color. Мета стояла
   статично світлою, тож над чорною формою, FAQ чи відкритим меню
   телефон малював світлу шапку над темним змістом — рівно в зоні
   вирізу камери. Тримаємо її в одному стані з кольором шапки.
   onDark оновлює прокрутка, меню читає його, коли закривається. */
const TOP_META = document.querySelector('meta[name="theme-color"]');
let topTone = null, onDark = false;
function paintTop(on) {
  if (!TOP_META || on === topTone) return;
  topTone = on;
  TOP_META.setAttribute('content', on ? '#161514' : '#F2F1EE');
}
const FINE = matchMedia('(hover: hover) and (pointer: fine)');
const calm = () => RM.matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ────────────────────────────────────────────
   1. ЗАВАНТАЖЕННЯ
   ──────────────────────────────────────────── */

const SEEN = 'sodo:seen';

/* Нижня межа, а не тривалість. Заставка тримається щонайменше
   стільки, щоб слово встигло прочитатись, і йде, щойно все
   завантажене. Основний трафік приходить з Instagram, де кожен
   візит перший, тож кожна зайва секунда тут платна. */
const FLOOR_FULL = 880;
const FLOOR_BACK = 240;   // повторний захід у тій самій вкладці

async function boot(tasks) {
  const word = $('#loadWord');
  const bar  = $('#loadBar');
  const sr   = $('#loadSr');

  let seen = false;
  try {
    seen = sessionStorage.getItem(SEEN) === '1';
    sessionStorage.setItem(SEEN, '1');
  } catch { /* приватний режим — програємо повну версію */ }

  const full  = !seen && !calm();
  const floor = full ? FLOOR_FULL : FLOOR_BACK;
  const ease  = 'cubic-bezier(.16,.84,.26,1)';
  const t0    = performance.now();

  /* Кінцевий трекінг збігається з тим, що в CSS: літери сходяться
     з .08em до .02em і там стоять. */
  word?.animate([
    { opacity: 0, filter: 'blur(22px)', letterSpacing: '.08em' },
    { opacity: 1, filter: 'blur(0px)',  letterSpacing: '.02em' },
  ], { duration: full ? 460 : 200, easing: ease, fill: 'both' });

  /* Смуга внизу показує менше з двох: скільки роботи справді зроблено
     і скільки минуло часу від нижньої межі. Тому на швидкому зʼєднанні
     вона не стрибає в кінець одразу, а на повільному — не бреше, що
     все готово. Раніше вона була декорацією з фіксованою тривалістю. */
  let done = 0;
  const total = Math.max(tasks.length, 1);
  tasks.forEach(t => Promise.resolve(t).then(() => { done++; }, () => { done++; }));

  await new Promise(res => {
    const tick = () => {
      const byWork = done / total;
      const byTime = Math.min((performance.now() - t0) / floor, 1);
      const p = Math.min(byWork, byTime);
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      if (done === total && byTime >= 1) res();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  body.classList.remove('is-loading');
  body.classList.add('is-done');
  if (sr) sr.textContent = '';

  if (calm()) { await wait(140); $('#load')?.remove(); return; }

  /* Вихід розкладений, а не одним рухом: слово йде першим — угору й
     у розмиття, за ним гасне смуга, і аж потім відходить сам шар, а
     під ним уже піднімається перший екран. Вихід мусить бути тут, а
     не в CSS: слово тримає анімація з fill: both, і звичайний перехід
     її не перебʼє. */
  const out = 'cubic-bezier(.4,0,.2,1)';
  word?.animate([
    { opacity: 1, filter: 'blur(0px)',  transform: 'translateY(0)' },
    { opacity: 0, filter: 'blur(12px)', transform: 'translateY(-14px)' },
  ], { duration: 400, easing: out, fill: 'both' });

  bar?.animate([{ opacity: 1 }, { opacity: 0 }],
    { duration: 300, easing: out, fill: 'both' });

  await wait(620);
  $('#load')?.remove();
}

/* ────────────────────────────────────────────
   2. ЛІНЗА

   Три речі водночас, усі підпорядковані одному — «приховане стає
   видимим», коли на нього дивляться:

   а) вікно різкості йде за курсором;
   б) три плани фігури зсуваються з різною амплітудою — глибина;
   в) радіус вікна залежить від того, наскільки курсор близько до
      фігури: дивишся впритул — видно більше, відводиш — вона тоне.

   Усе через CSS-змінні й один rAF: щокадру рухаються лише transform
   і градієнт маски, жоден filter не перераховується.
   ──────────────────────────────────────────── */

function lens() {
  const box = $('#fig');
  if (!box) return;

  const MR_NEAR = 330, MR_FAR = 150, PAR = 46;

  // ціль / поточне: усе лерпимо, щоб рух був важкий, а не смикався
  // стартуємо з нуля: спершу різкого немає, фокус наростає від руху
  let tx = 54, ty = 42, tr = 0, tpx = 0, tpy = 0;
  let cx = 54, cy = 42, cr = 0, cpx = 0, cpy = 0;
  let raf = 0, drift = 0;

  const near = (a, b) => Math.abs(a - b) < 0.04;

  // при зменшеному русі доганяємо майже миттєво: фокус є, інерції немає
  const K = calm() ? 0.55 : 0.12;

  const paint = () => {
    raf = 0;
    cx  += (tx  - cx)  * K;
    cy  += (ty  - cy)  * K;
    cr  += (tr  - cr)  * (calm() ? K : 0.09);
    cpx += (tpx - cpx) * 0.07;
    cpy += (tpy - cpy) * 0.07;

    box.style.setProperty('--mx', cx.toFixed(2) + '%');
    box.style.setProperty('--my', cy.toFixed(2) + '%');
    box.style.setProperty('--mr', cr.toFixed(1) + 'px');
    box.style.setProperty('--pp-x', cpx.toFixed(2) + 'px');
    box.style.setProperty('--pp-y', cpy.toFixed(2) + 'px');

    if (!near(tx, cx) || !near(ty, cy) || Math.abs(tr - cr) > 0.4 ||
        !near(tpx, cpx) || !near(tpy, cpy)) ask();
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };

  /* Сканування працює ЗАВЖДИ, а не тільки на дотику. Перевірка
     на pointer:fine була помилкою: у звуженому десктопному вікні
     вона збігається, і автоматичний рух не вмикався взагалі.
     Тепер курсор просто перехоплює керування, а через паузу
     без руху фігура знову починає скануватись сама. */
  const HANDOVER = 2400;
  let lastMove = -1e9, visible = true;

  addEventListener('pointermove', e => {
    // Скрол пальцем не перехоплює автоматичний обхід фігури.
    if (e.pointerType === 'touch' || !visible || document.hidden) return;
    const r = box.getBoundingClientRect();
    if (!r.width) return;
    lastMove = performance.now();

    tx = clamp(((e.clientX - r.left) / r.width) * 100, -14, 114);
    ty = clamp(((e.clientY - r.top) / r.height) * 100, -14, 114);

    // наскільки курсор далеко від центру фігури, у її власних півширинах
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const d  = clamp(Math.hypot(dx, dy * 0.7), 0, 1.6) / 1.6;
    tr = MR_FAR + (MR_NEAR - MR_FAR) * (1 - d);

    // плани йдуть проти курсора — назустріч погляду.
    // Це просторовий рух, тому при зменшеному русі його немає.
    const par = calm() ? 0 : PAR;
    tpx = clamp(-(e.clientX / innerWidth  - 0.5) * 2, -1, 1) * par;
    tpy = clamp(-(e.clientY / innerHeight - 0.5) * 2, -1, 1) * (par * 0.6);

    ask();
  }, { passive: true });

  /* Автоматичний обхід: вікно фокуса саме ходить по фігурі, як промінь.
     Синус пригальмовує на краях, тому це читається як обхід, а не
     бовтання. Повний прохід ≈ 8.7 с.

     Раніше цей цикл планував себе беззастережно й лише мовчав, коли
     фігура пішла з кадру. Тобто rAF тикав 60 разів на секунду до
     кінця сесії, навіть коли герой був за шість тисяч пікселів
     позаду: сторінка ніколи не засинала. Тепер цикл справді
     спиняється, а спостерігач його будить. */
  if (!calm()) {
    const sweep = t => {
      if (!visible || document.hidden) { drift = 0; return; }
      if (t - lastMove >= HANDOVER) {           // курсор не керує
        const s = t / 1000;
        tx = 50 + Math.sin(s * 0.72) * 33;
        ty = 41 + Math.sin(s * 0.41 + 1.2) * 15;
        tr = 155 + Math.sin(s * 0.5) * 38;
        ask();
      }
      drift = requestAnimationFrame(sweep);
    };
    const wake = () => {
      if (!drift && visible && !document.hidden) drift = requestAnimationFrame(sweep);
    };
    wake();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); },
        { threshold: 0.05 }).observe(box);
    }
    document.addEventListener('visibilitychange', wake);
    addEventListener('pagehide', () => { cancelAnimationFrame(drift); drift = 0; }, { once: true });
  }
}

/* ────────────────────────────────────────────
   3. ПОЯВА ПРИ СКРОЛІ
   ──────────────────────────────────────────── */

function reveals() {
  const items = $$('.rv');
  if (!items.length) return;

  if (calm() || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);   // наводимо один раз, назад не розмиваємо
    });
  }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });

  items.forEach(el => io.observe(el));
}

/* ────────────────────────────────────────────
   4. ШАПКА: ховання + тон

   Сайт світлий, але фінальний екран і підвал — чорні. Темний текст
   шапки над ними зникне, тому дивимось, що зараз лежить під нею.
   ──────────────────────────────────────────── */

function header() {
  const hd = $('#hd');
  /* Темні площини сайту — форма й підвал. Раніше тут стояв клас, якого
     в розмітці вже немає, тому над чорною формою шапка лишалась
     графітовою й зливалась із фоном. */
  const dark = $$('.faq, .form, .ft');
  let ticking = false;


  const step = () => {
    ticking = false;
    const y = scrollY;

    /* Шапка більше не ховається при прокрутці вниз. На айфоні Safari
       робить те саме зі своїм рядком адреси, і дві смуги рухались
       незалежно: то наша поїхала вгору, то Safari повернув свою, то
       вони перекрились. Лишається одна рухома смуга — Safari, — а
       наша просто стоїть. */
    // підкладка під шапкою: щойно під неї заходить зміст, логотип і
    // пункти меню перестають з ним змішуватись
    body.classList.toggle('is-scrolled', y > 12);

    const at = (hd?.offsetHeight || 64) * 0.5;
    const hit = at2 => dark.some(el => {
      const r = el.getBoundingClientRect();
      return r.top <= at2 && r.bottom > at2;
    });
    onDark = hit(at);
    body.classList.toggle('is-ondark', onDark);
    paintTop(onDark || body.classList.contains('is-menu'));

    /* Те саме для низу: липка кнопка чорна, і над темною секцією вона
       зливалася б із фоном. Дивимось, що лежить саме під нею. */
    body.classList.toggle('is-dockdark', hit(innerHeight - 46));
  };

  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(step);
  }, { passive: true });

  step();
}

/* ────────────────────────────────────────────
   5. МЕНЮ
   ──────────────────────────────────────────── */

function menu() {
  const btn = $('#menuBtn');
  const box = $('#menu');
  const lbl = $('.hd__menu-t');
  if (!btn || !box) return;

  let open = false, lastFocus = null, hideTimer = 0;

  function set(state) {
    if (state === open) return;
    clearTimeout(hideTimer);
    open = state;

    btn.setAttribute('aria-expanded', String(open));
    body.classList.toggle('is-locked', open);
    if (lbl) lbl.textContent = open ? lbl.dataset.close : lbl.dataset.open;

    if (open) {
      lastFocus = document.activeElement;
      box.hidden = false;
      // hidden знімає display:none — без рефлоу clip-path не програється
      void box.offsetHeight;
      body.classList.add('is-menu');
      paintTop(true);                       // меню чорне на весь екран
      requestAnimationFrame(() => $('a', box)?.focus({ preventScroll: true }));
    } else {
      body.classList.remove('is-menu');
      paintTop(onDark);                     // повертаємось до того, що під шапкою
      const hide = () => { if (!open) box.hidden = true; };
      calm() ? hide() : (hideTimer = setTimeout(hide, 600));
      lastFocus?.focus({ preventScroll: true });
    }
  }

  btn.addEventListener('click', () => set(!open));
  $$('a', box).forEach(a => a.addEventListener('click', () => set(false)));

  addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) { e.preventDefault(); set(false); }
  });

  matchMedia('(min-width: 901px)').addEventListener?.('change', e => {
    if (e.matches) set(false);
  });
}

/* ────────────────────────────────────────────
   ПЕРШИЙ ЕКРАН: ПОСАДКА СИЛУЕТУ

   Перший екран тепер чистий: логотип, візуал, висловлювання, дія.
   Силует займає всю вільну смугу між шапкою і заголовком, і межу цієї
   смуги ми не підбираємо відсотками, а міряємо — кегль заголовка
   плаває від ширини вікна, а висота самого вікна ще й змінюється,
   коли браузер згортає свої панелі. Міряємо через offsetTop —
   ця величина не залежить від transform, тож поява заголовка не
   збиває розрахунок.
   ──────────────────────────────────────────── */

function heroFit() {
  const hero = $('.hero');
  const h1   = $('#heroT');
  if (!hero || !h1) return () => {};

  const phone = matchMedia('(max-width: 620px)');
  let lastTop = -1, lastH = -1;

  const fit = () => {
    if (!phone.matches) {
      hero.style.removeProperty('--fig-top');
      hero.style.removeProperty('--fig-h');
      lastTop = lastH = -1;
      return;
    }
    if (!hero.offsetHeight) return;

    const top  = parseFloat(getComputedStyle(hero).paddingTop) || 0;
    const room = h1.offsetTop - top;
    // невеликий захід під заголовок: композиція лишається шаруватою,
    // але жодна літера не лягає на обличчя
    const over = Math.min(h1.offsetHeight * 0.18, 52);
    const h    = Math.max(room + over, 75);

    // Панелі браузера на телефоні згортаються й розгортаються під час
    // прокрутки і щоразу шлють resize. Висота героя від цього не
    // змінюється (100svh), тож переписуємо змінні лише коли число
    // справді інше — інакше силует смикався б на кожен рух.
    if (Math.abs(top - lastTop) < 1 && Math.abs(h - lastH) < 1) return;
    lastTop = top; lastH = h;
    hero.style.setProperty('--fig-top', top.toFixed(1) + 'px');
    hero.style.setProperty('--fig-h', h.toFixed(1) + 'px');
  };

  fit();
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 140); });
  addEventListener('orientationchange', () => setTimeout(fit, 260));
  phone.addEventListener?.('change', fit);
  return fit;
}

/* ────────────────────────────────────────────
   МАРКЕР ПІД ГОЛОВНИМ СЛОВОМ

   Рожеве підкреслення під «ПОМІЧАТИ» малюється рівно один раз після
   завантаження, за 600 мс, і більше нічого не робить. Сама анімація
   живе в CSS — тут лише вмикач. Рухається тільки transform: ширина,
   кегль і положення слова не змінюються.
   ──────────────────────────────────────────── */

function heroLit() {
  body.classList.add('is-lit');
}

/* ────────────────────────────────────────────
   ЗАГОЛОВОК, ЯКИЙ ЛАМАЄТЬСЯ ТІЛЬКИ МІЖ РЕЧЕННЯМИ

   «Один на нішу. Один на місто.» — дві окремі фрази, і перенос має
   право стояти лише між ними. Кожне речення стає inline-block, тож
   рядок або вміщує обидва, або кладе їх одне під одним; розірвати
   фразу посередині браузер уже не може. Текст не змінюється — ми
   тільки обгортаємо те, що вже стоїть.
   Той самий поділ у заголовку циклу, тільки там кожне речення
   завжди на своєму рядку (див. .cycle .sh__t span у стилях).
   ──────────────────────────────────────────── */

function sentences() {
  $$('.one__t, .cycle .sh__t').forEach(el => {
    const src = el.dataset.src || (el.dataset.src = el.textContent.trim());
    const parts = src.split('. ').map((t, i, all) => i < all.length - 1 ? t + '.' : t);
    el.textContent = '';
    parts.forEach((t, i) => {
      const sp = document.createElement('span');
      sp.textContent = t;
      el.append(sp);
      if (i < parts.length - 1) el.append(' ');
    });
  });
}

/* ────────────────────────────────────────────
   ЦИФРИ ДОСВІДУ: ШВИДКА ЛІЧБА ВІД НУЛЯ

   Шаблонів немає: беремо текст, який уже стоїть, знаходимо в ньому всі
   числа й ведемо кожне від нуля до його ж значення. Тому «30+»,
   «3 роки 2 міс» і «52» оживають однаково, а в кінці повертається
   рівно вихідний рядок.

   Дві речі роблять лічбу швидкою, а не декоративною.

   Перша — рівний крок. Раніше тут стояло 1-(1-t)³: число доходило до
   29 і повзло до 30 чверть усього часу, а «3 роки 2 міс» майже пів
   секунди стояло на «2 роки 1 міс». Будь-яке сповільнення в кінці на
   лічильнику читається як затримка, тому крива тут пряма — саме так
   працює лічильник, а не декоративна анімація. Кроки виходять
   однакові: 19 мс на одиницю в «52», 333 мс у «3 роки 2 міс».

   Друга — округлення вниз. З Math.round число перестрибує через
   значення на початку; з floor воно справді проходить 0, 1, 2, 3…

   Тривалість 0.72 с. До першої появи в кадрі на місці цифри стоїть нуль,
   щоб фінальне значення ніде не блимнуло раніше за лічбу.
   ──────────────────────────────────────────── */

function counts() {
  const items = $$('[data-count]');
  if (!items.length) return;

  const D = 720;
  const zeros = el => el.dataset.src.replace(/\d+/g, '0');

  const run = el => {
    const src = el.dataset.src;
    const nums = (src.match(/\d+/g) || []).map(Number);
    if (!nums.length) { el.textContent = src; return; }

    const t0 = performance.now();
    const frame = now => {
      const k = Math.min((now - t0) / D, 1);
      let i = 0;
      el.textContent = src.replace(/\d+/g, () => String(Math.floor(nums[i++] * k)));
      if (k < 1) { requestAnimationFrame(frame); return; }
      el.textContent = src;                   // повертаємо вихідний рядок дослівно
      // один settle і все: цифра ледь перелітає значення й сідає
      el.animate([{ scale: '1' }, { scale: '1.045' }, { scale: '1' }],
        { duration: 300, easing: 'cubic-bezier(.22,.61,.36,1)' });
    };
    requestAnimationFrame(frame);
  };

  items.forEach(el => { el.dataset.src = el.textContent; });

  if (calm() || !('IntersectionObserver' in window)) return;

  items.forEach(el => { el.textContent = zeros(el); });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    run(e.target);
  }), { threshold: 0.15 });
  items.forEach(el => io.observe(el));
}

/* ────────────────────────────────────────────
   КЕЙСИ: ГОРИЗОНТАЛЬНА ГАЛЕРЕЯ

   Гортання пальцем працює саме собою — це звичайна горизонтальна
   прокрутка зі scroll-snap. Стрілки й лічильник потрібні на великих
   екранах і для клавіатури. Автопрокрутки немає: кейс читають, а не
   дивляться, як він тікає.
   ──────────────────────────────────────────── */

function gallery() {
  const track = $('#galTrack');
  if (!track) return;
  const items = $$('.case', track);
  if (!items.length) return;

  const nEl = $('#galN'), tEl = $('#galT');
  const prev = $('#galPrev'), next = $('#galNext');
  if (tEl) tEl.textContent = String(items.length);

  const pad = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;

  const tail = () => track.scrollWidth - track.clientWidth;

  /* Куди веде стрілка: перший кейс від лівого краю. */
  const cur = () => {
    const base = track.getBoundingClientRect().left + pad();
    let best = 0, d = Infinity;
    items.forEach((el, i) => {
      const dx = Math.abs(el.getBoundingClientRect().left - base);
      if (dx < d - 1) { d = dx; best = i; }
    });
    return best;
  };

  /* Лічильник показує те, що справді в кадрі. На широкому екрані там
     два кейси, і колись лічильник писав то лівий, то (в кінці) правий:
     виходило 1 → 2 → 4, і третій кейс ніби зникав. Тепер це пара —
     «1–2», «2–3», «3–4»; на телефоні, де кейс один, просто «2». */
  const shown = () => {
    const box = track.getBoundingClientRect();
    const lo = box.left + pad() - 2;
    const hi = box.right - (parseFloat(getComputedStyle(track).paddingRight) || 0) + 2;
    const vis = [];
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (r.left >= lo && r.right <= hi) vis.push(i);
    });
    if (!vis.length) return String(cur() + 1);
    const a = vis[0] + 1, b = vis[vis.length - 1] + 1;
    return a === b ? String(a) : `${a}–${b}`;
  };

  const sync = () => {
    if (nEl) nEl.textContent = shown();
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= tail() - 2;
  };

  const go = d => {
    const i = clamp(cur() + d, 0, items.length - 1);
    const base = track.getBoundingClientRect().left + pad();
    const dx = items[i].getBoundingClientRect().left - base;
    track.scrollBy({ left: dx, behavior: calm() ? 'auto' : 'smooth' });
  };

  prev?.addEventListener('click', () => go(-1));
  next?.addEventListener('click', () => go(1));

  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; sync(); });
  }, { passive: true });
  addEventListener('resize', sync);
  sync();
}

/* ────────────────────────────────────────────
   7. ПОСЛУГИ: СЦЕНА З ПЕРЕМИКАННЯМ

   Шість назв доступні одразу, сцена змінюється в контейнері сталого
   розміру. Дія одна й та сама на всіх пристроях — натискання;
   наведення лишається тільки підсвіткою в CSS, щоб курсор, який
   просто проходить повз список, нічого не перемикав.
   ──────────────────────────────────────────── */

function tabs() {
  const box = $('#sw');
  if (!box) return;
  const btns  = $$('.sw__tab', box);
  const cards = $$('.svc', box);
  const wrap  = $('#swBox');
  if (btns.length !== cards.length || !btns.length) return;

  /* -1 означає «людина ще нічого не вибрала». Раніше тут стояв 0, і
     сайт вирішував за неї, що їй потрібен SMM: плитка вже рожева,
     чорна картка вже розкрита. Тепер секція починається з шести
     нейтральних плиток, а блок зʼявляється тільки після вибору. */
  let cur = -1;

  /* Картки лежать стосом в одній комірці сітки, тож сама по собі
     висота блоку дорівнювала б найвищій — під короткою послугою
     лишалась би порожнеча. Тому висоту веде активна картка. */
  const fit = () => {
    if (!wrap) return;
    wrap.style.setProperty('--box', cur < 0 ? '0px' : cards[cur].offsetHeight + 'px');
  };

  /* Мʼяко доводимо картку в кадр після КОЖНОГО вибору, не лише
     першого: на телефоні сітка висока, і натиснувши нижню плитку,
     людина не бачить, що під сіткою щось зʼявилось чи змінилось.
     block:'nearest' зсуває рівно настільки, наскільки треба, тож
     коли картка вже в кадрі — не відбувається нічого.

     Нижню межу рахуємо з урахуванням липкої дії: вона накриває
     близько 70px, і без цього «в кадрі» означало б «під кнопкою».
     Чекаємо, поки доїде висота блоку: до того низ картки ще не
     там, де буде. */
  let nudgeTimer = 0;
  const cancelNudge = () => clearTimeout(nudgeTimer);
  // Ручне гортання має пріоритет над доведенням картки в кадр.
  addEventListener('touchmove', cancelNudge, { passive: true });
  addEventListener('wheel', cancelNudge, { passive: true });
  const nudge = () => {
    cancelNudge();
    if (cur < 0) return;
    nudgeTimer = setTimeout(() => {
      const el = cards[cur];
      const dock = $('.dock');
      const under = dock && !dock.hidden && body.classList.contains('dock-on')
        ? dock.getBoundingClientRect().height : 0;
      const r = el.getBoundingClientRect();
      const top = ($('#hd')?.offsetHeight || 64) + 12;
      const bottom = innerHeight - under - 12;
      // Довгий опис показуємо від заголовка, короткий уміщуємо повністю.
      const dy = r.height > bottom - top || r.top < top
        ? r.top - top : Math.max(0, r.bottom - bottom);
      if (Math.abs(dy) > 1) scrollBy({ top: dy, behavior: calm() ? 'auto' : 'smooth' });
    }, calm() ? 0 : 300);
  };

  const show = i => {
    if (i === cur) return;
    cur = i;
    box.classList.add('is-picked');
    btns.forEach((b, k) => {
      const on = k === i;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    // Старий опис ховається відразу; новий входить одним рухом.
    cards.forEach((el, k) => el.classList.toggle('is-on', k === i));
    fit();
    nudge();
  };

  btns.forEach((b, i) => b.addEventListener('click', () => show(i)));

  fit();
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fit, 140); });
  document.fonts?.ready.then(fit).catch(() => {});

  // стрілки водять по списку, як і належить вкладкам
  box.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = cur < 0 ? (d > 0 ? 0 : btns.length - 1)
                      : (cur + d + btns.length) % btns.length;
    show(n);
    btns[n].focus();
  });
}

/* ────────────────────────────────────────────
   ЦИКЛ SODO: ПРОГРЕС ЗА ПРОКРУТКОЮ

   Тут був таймер: кроки загорялись по одному з паузою 0.9 с. На
   папері добре, на телефоні — ні. Заміряно на живому сайті, скільки
   кроків встигає загорітись, поки секція взагалі в кадрі:

     350 px/с (людина читає)  — 2 з 4
     800 px/с (звичайно)      — 1 з 4
     1600 px/с (флік)         — 1 з 4

   При 800 px/с секція живе в кадрі 644 мс, тож ніяка тривалість
   таймера не встигла б: проблема була не в довжині, а в тому, що
   таймер змагався зі скролом замість того, щоб від нього залежати.

   Тепер цикл говорить тією самою мовою, що й «5 кроків» нижче:
   лінія росте рівно стільки, скільки людина прогорнула, і точка
   загоряється в мить, коли лінія її дістала. Назад лінія не
   відкочується — інакше при скролі в обидва боки все смикалось би.
   ──────────────────────────────────────────── */

/* Спільний механізм для циклу й «5 кроків».

   На екрані є «лінія читання» — 72% висоти від верху. Кінчик рожевої
   лінії стоїть рівно на ній, і номер загоряється в ту мить, коли його
   центр її перетинає. Раніше прогрес рахувався від висоти всього
   списку (від 82% до 34% екрана), тож останній номер чекав, поки під
   третину екрана підніметься ще й текст під ним: на телефоні «05»
   стояв сірим посеред екрана.

   На ПК кроки в ряд, і номери на одній висоті. Там лінія росте, поки
   ряд номерів іде від 88% до 50% екрана, а номери спалахують, коли
   лінія дістала їх по горизонталі. */
const READ = 0.72;

function rail(list, items, dots, prop) {
  let at = [];
  const isRow = () => list.classList.contains('is-row');
  const measure = () => {
    /* Зі зменшеним рухом усі переходи тривають .01 мс — і відступ ряду
       теж. Мірка в ту ж мить бачила відступ ще нульовим, і рейка лягала
       на 53px вище номерів. На час мірки переходів немає зовсім. */
    const was = list.style.transition;
    list.style.transition = 'none';
    list.classList.toggle('is-row', matchMedia('(min-width:1024px)').matches);
    const row = isRow();
    const box = list.getBoundingClientRect();
    const a = dots[0].getBoundingClientRect();
    const b = dots[dots.length - 1].getBoundingClientRect();

    // Рейка існує лише між бейджами: запас враховує scale 1.09.
    const start = row ? a.left + a.width / 2 : a.top + a.height / 2;
    const finish = row ? b.left + b.width / 2 : b.top + b.height / 2;
    const length = Math.max(1, finish - start);
    const stops = ['transparent 0%'];
    dots.forEach((dot, i) => {
      const r = dot.getBoundingClientRect();
      const center = (row ? r.left + r.width / 2 : r.top + r.height / 2) - start;
      const half = (row ? dot.offsetWidth : dot.offsetHeight) * 1.09 / 2 + 4;
      const lo = (clamp((center - half) / length, 0, 1) * 100).toFixed(3) + '%';
      const hi = (clamp((center + half) / length, 0, 1) * 100).toFixed(3) + '%';
      if (i) stops.push('#000 ' + lo, 'transparent ' + lo);
      stops.push('transparent ' + hi);
      if (i < dots.length - 1) stops.push('#000 ' + hi);
    });
    list.style.setProperty('--rail-mask', 'linear-gradient(to ' + (row ? 'right' : 'bottom') + ',' + stops.join(',') + ')');

    if (row) {
      list.style.setProperty('--rail-x', (a.left - box.left + a.width / 2 - 1).toFixed(1) + 'px');
      list.style.setProperty('--rail-y', (a.top - box.top + a.height / 2 - 1).toFixed(1) + 'px');
      list.style.setProperty('--rail-w', (b.left - a.left).toFixed(1) + 'px');
      const span = b.left - a.left;
      at = dots.map(d => (span > 0 ? (d.getBoundingClientRect().left - a.left) / span : 1));
    } else {
      list.style.setProperty('--rail-top', (a.top - box.top + a.height / 2 - 1).toFixed(1) + 'px');
      list.style.setProperty('--rail', (b.top - a.top).toFixed(1) + 'px');
    }
    list.style.transition = was;
  };
  measure();

  if (calm()) {
    items.forEach(el => el.classList.add('is-on'));
    list.style.setProperty(prop, '1');
    /* Руху немає, а розкладка є: повернули планшет через 1024 — ряд
       і список мають помінятись і тут, інакше кроки лишаються в ряд
       на вузькому екрані. */
    let rzc;
    addEventListener('resize', () => { clearTimeout(rzc); rzc = setTimeout(measure, 160); });
    return;
  }

  let go = 0, ticking = false, visible = true;
  const mid = d => { const r = d.getBoundingClientRect(); return r.top + r.height / 2; };

  const step = () => {
    ticking = false;
    if (!visible) return;
    const vh = innerHeight;
    let p, lit;
    if (isRow()) {
      p = clamp((vh * 0.88 - mid(dots[0])) / (vh * 0.38), 0, 1);
      lit = i => p > 0 && p >= at[i] - 0.004;
    } else {
      const line = vh * READ, a = mid(dots[0]), b = mid(dots[dots.length - 1]);
      p = clamp((line - a) / Math.max(b - a, 1), 0, 1);
      lit = i => mid(dots[i]) <= line + 1;
    }
    if (p < go) return;
    go = p;
    list.style.setProperty(prop, go.toFixed(3));
    items.forEach((el, i) => { if (lit(i)) el.classList.add('is-on'); });
  };
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(step); } };

  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); ask(); }, 160); });
  document.fonts?.ready.then(() => { measure(); ask(); }).catch(() => {});

  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) ask(); },
      { rootMargin: '25% 0px' }).observe(list);
  }
  step();
}

function road() {
  const list = $('#road');
  if (!list) return;
  const items = Array.from(list.children);
  const controls = document.createElement('div');
  const notes = document.createElement('div');
  controls.className = 'loop__controls';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-labelledby','cycleT');
  notes.className = 'loop__notes';
  notes.setAttribute('aria-live','polite');
  function select(index) {
    Array.from(controls.children).forEach((button,i) => {
      button.setAttribute('aria-pressed',String(i===index));
      notes.children[i].setAttribute('aria-hidden',String(i!==index));
    });
  }
  items.forEach((item,i) => {
    const button = document.createElement('button');
    const note = item.querySelector('p');
    note.id = 'loop-note-' + i;
    button.type = 'button';
    button.setAttribute('aria-controls',note.id);
    const number = document.createElement('i');
    number.textContent = String(i+1).padStart(2,'0');
    const label = document.createElement('span');
    label.textContent = item.querySelector('h3').textContent;
    button.append(number,label);
    button.addEventListener('click',()=>select(i));
    controls.append(button);
    notes.append(note);
  });
  select(0);
  const loop = document.createElement('div');
  loop.className = 'loop';
  loop.append(controls,notes);
  list.replaceWith(loop);
}

/* ────────────────────────────────────────────
   ПʼЯТЬ КРОКІВ: ПРОГРЕС ЗА ПРОКРУТКОЮ

   Тут веде не таймер, а сама сторінка: рожева лінія росте рівно
   стільки, скільки людина прогорнула, і кожен бейдж загоряється в
   мить, коли лінія його дістала.

   Одне свідоме обмеження: назад лінія не відкочується. Інакше
   прокрутка в обидва боки перетворюється на смикання — бейджі то
   гаснуть, то спалахують. Пройдене лишається пройденим.
   ──────────────────────────────────────────── */

function steps() {
  const list = $('#steps');
  if (!list) return;
  const tags = $$('.step__n', list);
  if (tags.length) rail(list, $$('.step', list), tags, '--go');
}

/* ────────────────────────────────────────────
   ЛИПКА ДІЯ НА ТЕЛЕФОНІ

   Зʼявляється, коли перший екран із кнопкою вже пішов, і ховається,
   щойно в кадрі сама форма або підвал: дві однакові дії поруч тільки
   заважають. На широкому екрані її немає взагалі — це CSS.
   ──────────────────────────────────────────── */

function dock() {
  const el = $('#dock');
  const hero = $('.hero');
  if (!el || !hero || !('IntersectionObserver' in window)) return;
  el.hidden = false;

  let past = false;
  const near = new Set();
  const sync = () => body.classList.toggle('dock-on', past && !near.size);

  new IntersectionObserver(([e]) => { past = !e.isIntersecting; sync(); },
    { threshold: 0 }).observe(hero);

  const watch = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target));
    sync();
  }, { threshold: 0 });
  [$('#form'), $('.ft')].forEach(t => t && watch.observe(t));
}

/* ────────────────────────────────────────────
   9. ПИТАННЯ Й ВІДПОВІДІ

   Акордеон. Перші десять видно одразу, решта — під кнопкою.
   Висота анімується від реальної висоти вмісту, а не від max-height
   «на око»: інакше довгі відповіді або обрізаються, або відкриваються
   ривком після невидимого запасу.
   ──────────────────────────────────────────── */

function faq() {
  const list = $('#qaList');
  if (!list) return;

  $$('.qa', list).forEach(item => {
    const btn = $('.qa__q', item);
    const box = $('.qa__a', item);
    if (!btn || !box) return;

    let cleanup = () => {};
    btn.addEventListener('click', () => {
      cleanup();
      const opening = btn.getAttribute('aria-expanded') !== 'true';
      const from = box.hidden ? 0 : box.getBoundingClientRect().height;
      btn.setAttribute('aria-expanded', String(opening));
      box.hidden = false;
      box.style.height = from + 'px';
      void box.offsetHeight;

      let frame = 0, timer = 0;
      const finish = () => {
        cleanup();
        box.hidden = !opening;
        box.style.height = opening ? 'auto' : '';
      };
      const end = e => {
        if (e.target === box && e.propertyName === 'height') finish();
      };
      cleanup = () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        box.removeEventListener('transitionend', end);
      };
      if (calm()) { finish(); return; }
      box.addEventListener('transitionend', end);
      frame = requestAnimationFrame(() => {
        box.style.height = (opening ? box.scrollHeight : 0) + 'px';
        // Завершуємо й коли висота не змінилась або transition скасовано.
        timer = setTimeout(finish, 340);
      });
    });
  });

  const more = $('#qaMore');
  if (!more) return;
  const label = $('span', more);
  more.addEventListener('click', () => {
    const open = list.classList.toggle('is-open');
    more.setAttribute('aria-expanded', String(open));
    label.textContent = open ? more.dataset.less : more.dataset.more;
    if (!open) list.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  });
}

/* ────────────────────────────────────────────
   12. ФОРМА

   Кожна помилка стоїть під своїм полем і називає, що саме не так —
   одного рядка «заповніть обовʼязкові» замало, коли полів шість.

   Заявка йде на власну функцію (api/lead.js), а вона вже з боку
   сервера перекладає її в Telegram. Токен бота живе там у змінній
   середовища: сайт статичний, тож усе, що лежить у ньому, видно всім.

   Якщо приймач колись відпаде, лишається запасний шлях — текст полів
   у буфер і відкритий Telegram. Але «дякуємо» в цьому разі показуємо
   тільки тоді, коли вкладка справді відкрилась: інакше людина йде
   впевнена, що написала, а заявки немає.
   ──────────────────────────────────────────── */

const FORM_ENDPOINT = '/api/lead';
const FORM_TG = 'https://t.me/sodoagency';

/* Підказки форми живуть лише в скрипті, тож перекладаємо їх тут.
   Мову знає сама сторінка: <html lang> ставить збірка. */
const MSG = {
  uk: {
    needTg: 'Впишіть свій нік, щоб ми могли вам написати',
    phTg: '@нік у Telegram',
    phIg: '@нік в Instagram',
    need: 'Заповніть, будь ласка, це поле',
    contact: 'Напишіть @нік або посилання на профіль',
    phone: 'Перевірте номер: лише цифри, можна з «+» на початку',
    send: 'Не вдалось надіслати. Напишіть нам у Telegram: t.me/sodoagency',
    tg: 'Не вдалось відкрити Telegram. Заявку скопійовано — напишіть нам: t.me/sodoagency',
  },
  pl: {
    needTg: 'Wpiszcie swój nick, żebyśmy mogli do was napisać',
    phTg: '@nick na Telegramie',
    phIg: '@nick na Instagramie',
    need: 'Uzupełnijcie, proszę, to pole',
    contact: 'Wpiszcie @nick albo link do profilu',
    phone: 'Sprawdźcie numer: tylko cyfry, można z «+» na początku',
    send: 'Nie udało się wysłać. Napiszcie do nas na Telegramie: t.me/sodoagency',
    tg: 'Nie udało się otworzyć Telegrama. Zgłoszenie skopiowane — napiszcie do nas: t.me/sodoagency',
  },
  en: {
    needTg: 'Enter your username so we can message you',
    phTg: '@username on Telegram',
    phIg: '@username on Instagram',
    need: 'Please fill in this field',
    contact: 'Enter a @username or a link to your profile',
    phone: 'Check the number: digits only, a leading «+» is fine',
    send: 'Could not send. Message us on Telegram: t.me/sodoagency',
    tg: 'Could not open Telegram. Your request is copied — message us: t.me/sodoagency',
  },
};
const tx = k => (MSG[document.documentElement.lang] || MSG.uk)[k];

/* Контакт приймаємо в будь-якому вигляді, у якому його пишуть:
   @нік, голий нік або повне посилання на Telegram чи Instagram. */
const okContact = v => {
  const t = v.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  if (/^(t\.me|telegram\.me|instagram\.com)\/[\w.]{2,}\/?$/i.test(t)) return true;
  return /^@?[a-zA-Z0-9._]{3,32}$/.test(t);
};

/* Польські, українські й міжнародні номери однаково: цифри та
   необовʼязковий «+». 7 цифр — найкоротший місцевий, 15 — стеля
   E.164; пробіли, дужки й дефіси людина ставить як хоче. */
const okPhone = v => {
  const t = v.trim();
  if (!/^\+?[\d\s()\-.]+$/.test(t)) return false;
  const d = t.replace(/\D/g, '');
  return d.length >= 7 && d.length <= 15;
};

function form() {
  const fm = $('#fm');
  if (!fm) return;
  const ok = $('#fmOk');
  const err = $('#fmErr');
  // скільки людина була на сторінці до відправки: бот вкладається в мить
  const t0 = Date.now();

  const say = msg => { err.textContent = msg; err.hidden = !msg; };

  // поля, які людина заповнює; радіо «де писати» сюди не входять
  const FLD = 'input:not([type=radio]),textarea';

  /* Обрали Instagram — і підказка в полі вже про Instagram. Без JS
     лишається загальне «@нік», і форма так само працює. */
  const nick = $('#f_tg');
  const via = () => $('input[name=via]:checked', fm)?.value || 'telegram';
  const ph = () => { if (nick) nick.placeholder = tx(via() === 'instagram' ? 'phIg' : 'phTg'); };
  ph();
  fm.addEventListener('change', e => {
    if (e.target.name !== 'via') return;
    ph();
    if (nick && !nick.value.trim()) nick.focus();
  });

  // кожна підказка сама озвучує себе, щойно зʼявляється
  $$('.fld__e', fm).forEach(el => el.setAttribute('role', 'alert'));

  const mark = (el, msg) => {
    const fld = el.closest('.fld');
    if (!fld) return;
    const box = $('.fld__e', fld);
    fld.classList.toggle('is-bad', !!msg);
    if (box) { box.textContent = msg || ''; box.hidden = !msg; }
  };

  const check = el => {
    const v = el.value.trim();
    if (el.required && !v) {
      return el.id === 'f_tg'
        ? tx('needTg')
        : tx('need');
    }
    if (el.dataset.check === 'contact' && v && !okContact(v))
      return tx('contact');
    if (el.dataset.check === 'phone' && v && !okPhone(v))
      return tx('phone');
    return '';
  };

  // поки людина друкує, ми мовчимо: підказка знімається одразу
  fm.addEventListener('input', e => {
    if (!e.target.matches(FLD)) return;
    mark(e.target, '');
    say('');
  });

  // а коли поле лишили заповненим — перевіряємо формат на місці
  fm.addEventListener('focusout', e => {
    const el = e.target;
    if (el.matches(FLD) && el.value.trim()) mark(el, check(el));
  });

  /* На телефоні клавіатура зʼїдає нижню половину екрана. Якщо поле
     після її появи лишилось під нею — піднімаємо його до середини
     видимої частини, а не до середини вікна. */
  const vv = window.visualViewport;
  if (vv) {
    fm.addEventListener('focusin', e => {
      const el = e.target;
      if (!el.matches(FLD)) return;
      setTimeout(() => {
        const r = el.getBoundingClientRect();
        if (r.bottom > vv.offsetTop + vv.height - 16) {
          el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        }
      }, 320);
    });
  }

  fm.addEventListener('submit', async e => {
    e.preventDefault();

    let bad = null;
    $$(FLD, fm).forEach(el => {
      const msg = check(el);
      mark(el, msg);
      if (msg && !bad) bad = el;
    });
    if (bad) {
      say('');
      bad.focus();
      bad.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
      return;
    }

    const data = Object.fromEntries(new FormData(fm).entries());
    data.lang = document.documentElement.lang || 'uk';
    data.t = Date.now() - t0;

    /* Поки лист іде, кнопка вимкнена: на повільному звʼязку людина
       встигає натиснути тричі, і в Telegram падають три однакові
       заявки. Вмикаємо назад у будь-якому кінці, навіть у помилці. */
    const btn = $('button[type=submit]', fm);
    const busy = on => {
      if (!btn) return;
      btn.disabled = on;
      btn.setAttribute('aria-busy', on ? 'true' : 'false');
    };

    const done = () => {
      fbq('track', 'Lead', { content_name: 'form', lang: data.lang });
      fm.hidden = true;
      ok.hidden = false;
      ok.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    };

    if (FORM_ENDPOINT) {
      say('');
      busy(true);
      try {
        const r = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          /* Сервер завис — людина не має дивитись на сіру кнопку вічно:
             за 15 с здаємось і показуємо, куди написати напряму. */
          signal: AbortSignal.timeout?.(15000),
        });
        if (!r.ok) throw new Error(r.status);
        done();
      } catch {
        say(tx('send'));
      } finally {
        busy(false);
      }
      return;
    }

    // запасний шлях: кожне поле йде окремим підписаним рядком
    const text = $$('.fld', fm).map(fld => {
      const el = $(FLD, fld);
      const lab = el === nick
        ? (via() === 'instagram' ? 'Instagram' : 'Telegram')
        : $('label span', fld)?.textContent.trim();
      return el && el.value.trim() ? `${lab}: ${el.value.trim()}` : null;
    }).filter(Boolean).join('\n');

    try { await navigator.clipboard.writeText(text); } catch { /* буфер закритий — не біда */ }
    /* Перевіряємо результат: після await Safari вважає жест витраченим
       і глушить open(). Мовчазне «дякуємо» тут коштує заявки. */
    const win = open(FORM_TG, '_blank', 'noopener');
    if (win) done();
    else say(tx('tg'));
  });
}

/* ────────────────────────────────────────────
   13. МОВИ

   Кожна мова — окрема сторінка з власною адресою: / українська,
   /en/ англійська, /pl/ польська. Текст у них уже стоїть у розмітці
   (en і pl збирає scripts/build-lang.mjs з index.html і lang/*.json),
   тож посилання, пошук і прев'ю в месенджерах одразу бачать потрібну
   мову, а скрипту нічого підставляти не треба.

   Тут лишається одне: перемикач. Він несе з собою решту адреси (ті ж
   utm) і запамʼятовує вибір — тоді корінь більше не відводить людину
   деінде (див. #langGo в index.html). Автовизначення там навмисно не
   зберігається: інакше людина, яка один раз прийшла з польського
   оголошення, назавжди лишилась би на польській.
   ──────────────────────────────────────────── */

const LANG_KEY = 'sodo:lang';
const LANG_PATH = { uk: '/', en: '/en/', pl: '/pl/' };

function langs() {
  const code = document.documentElement.lang || 'uk';
  const box = $('#lang');
  if (!box) return;

  const q = new URLSearchParams(location.search);
  q.delete('lang');
  const rest = q.toString() ? '?' + q : '';

  // ?lang= зі старого посилання вже зробив своє — з адреси його прибираємо,
  // щоб скопійоване посилання було чистим
  if (/[?&]lang=/.test(location.search)) history.replaceState(history.state, '', location.pathname + rest + location.hash);

  $$('.hd__lang-b', box).forEach(a => {
    const c = a.dataset.lang;
    const on = c === code;
    a.classList.toggle('is-on', on);
    a.setAttribute('aria-current', on ? 'true' : 'false');
    a.href = (LANG_PATH[c] || '/') + rest;
    a.addEventListener('click', () => {
      try { localStorage.setItem(LANG_KEY, c); } catch { /* приватний режим */ }
    });
  });
}

/* ────────────────────────────────────────────
   14. ПІКСЕЛЬ

   Кожен клік по кнопці чи посиланню йде в Meta окремою подією,
   і з назви одразу видно, що натиснули: Click_<блок>_<кнопка>,
   напр. Click_Hero_DiscussProject, Click_Service_SMM,
   Click_Footer_Telegram. Назви англійською й однакові в UA, EN і PL —
   Meta приймає в назвах лише латиницю, цифри й «_».
   Підпис кнопки, адреса й мова лежать у параметрах.
   Telegram та Instagram — ще й Contact, надіслана заявка — Lead
   (ставиться у формі). Без пікселя (блокувальник) — мовчки далі.
   ──────────────────────────────────────────── */

const fbq = (...a) => { try { window.fbq?.(...a); } catch { /* без пікселя */ } };

const PX_AREA = [
  ['#menu', 'Menu'], ['#hd', 'Header'], ['.ft', 'Footer'], ['#dock', 'Sticky'],
  ['.hero', 'Hero'], ['#serv', 'Services'], ['#cases', 'Cases'],
  ['#form', 'Form'], ['#faq', 'FAQ'],
];
const PX_KEY = {
  'hero.cta': 'DiscussProject', 'serv.cta': 'NotSureAsk', 'skip': 'SkipToContent',
  'menu.serv': 'Services', 'menu.how': 'HowWeWork', 'menu.cases': 'Cases', 'menu.form': 'Contacts',
};
const PX_TAB = ['SMM', 'TikTok', 'Target', 'Websites', 'Chatbots', 'Consulting'];

function pxName(el) {
  const href = el.getAttribute('href') || '';
  const key = el.dataset.i18n || $('[data-i18n]', el)?.dataset.i18n;
  const open = el.getAttribute('aria-expanded') === 'true';   // стан до кліку
  const n = (el.id.match(/\d+$/) || el.getAttribute('aria-controls')?.match(/\d+$/) || [])[0];

  if (/t\.me/.test(href)) return 'Telegram';
  if (/instagram\.com/.test(href)) return 'Instagram';
  if (el.matches('.hd__lang-b')) return 'Lang_' + el.textContent.trim();   // UA / EN / PL, як на кнопці
  if (el.matches('.hd__brand')) return 'Logo';
  if (el.id === 'menuBtn') return open ? 'MenuClose' : 'MenuOpen';
  if (el.matches('.sw__tab')) return 'Service_' + (PX_TAB[n] || n);
  if (el.id === 'galPrev') return 'Prev';
  if (el.id === 'galNext') return 'Next';
  if (el.matches('.qa__q')) return 'Q' + String(+n + 1).padStart(2, '0') + (open ? '_Close' : '');
  if (el.id === 'qaMore') return open ? 'ShowLess' : 'ShowMore';
  if (el.type === 'submit') return 'SendRequest';
  if (PX_KEY[key]) return PX_KEY[key];
  return (el.id || key || 'Link').replace(/\W+/g, '_');
}

function pixel() {
  document.addEventListener('click', e => {
    const el = e.target.closest('a, button');
    if (!el) return;

    const area = PX_AREA.find(([s]) => el.closest(s))?.[1] || 'Page';
    const what = pxName(el);
    // таби послуг уже несуть слово Service — без «Services_Service_SMM»
    const name = ('Click_' + (/^Service_/.test(what) ? '' : area + '_') + what).slice(0, 50);

    const text = (el.getAttribute('aria-label') || el.textContent).replace(/\s+/g, ' ').trim();
    const href = el.getAttribute('href') || '';
    const p = { button: name, place: area, text: text.slice(0, 100), lang: document.documentElement.lang || 'uk' };
    if (href) p.href = href;

    fbq('trackCustom', name, p);
    if (/t\.me|instagram\.com/.test(href)) {
      fbq('track', 'Contact', { content_name: /t\.me/.test(href) ? 'telegram' : 'instagram', place: area });
    }
  }, { capture: true, passive: true });
}

/* ────────────────────────────────────────────
   СТАРТ
   ──────────────────────────────────────────── */

/* ────────────────────────────────────────────
   ЗГОДА НА ПІКСЕЛЬ

   Піксель Meta вмикається тільки після «Погоджуюсь» (RODO). Сам
   вмикач — window.sodoPixel у <head>, бо повторний захід зі згодою
   має рахуватись одразу, ще до цього скрипта. Тут лише банер: він
   висить, поки людина не обрала, а «Налаштування cookie» в підвалі
   відкриває його знову, щоб згоду можна було забрати.
   ──────────────────────────────────────────── */

const CONSENT = 'sodo:consent';

function consent() {
  const box = $('#ck');
  if (!box) return;

  let saved = null;
  try { saved = localStorage.getItem(CONSENT); } catch { /* приватний режим */ }

  const syncNotice = () => {
    if (!box.hidden) body.style.setProperty('--notice-h', box.offsetHeight + 'px');
    refit?.();
  };
  if ('ResizeObserver' in window) new ResizeObserver(syncNotice).observe(box);
  const show = on => { box.hidden = !on; syncNotice(); };
  if (saved !== 'yes' && saved !== 'no') show(true);

  box.addEventListener('click', e => {
    const b = e.target.closest('[data-ck]');
    if (!b) return;
    const yes = b.dataset.ck === 'yes';
    try { localStorage.setItem(CONSENT, yes ? 'yes' : 'no'); } catch { /* тоді спитаємо знову */ }
    show(false);
    if (yes) { window.sodoPixel?.(); return; }
    /* Забрали згоду, а піксель уже стоїть: кажемо йому замовкнути
       до кінця візиту; з наступного заходу його просто не буде. */
    try { window.fbq?.('consent', 'revoke'); } catch { /* без пікселя */ }
  });

  $('#ckOpen')?.addEventListener('click', () => {
    show(true);
    $('[data-ck="yes"]', box)?.focus();
  });
}

let refit = null;

function start() {
  reveals();
  header();
  menu();
  lens();
  tabs();
  refit = heroFit();
  road();
  steps();
  gallery();
  dock();
  sentences();
  counts();
  faq();
  form();
  pixel();
  consent();

  /* Посилання для клавіатури не має лишатись у фокусі після переходу:
     інакше воно висить угорі весь час, поки людина читає сторінку. */
  const skip = $('.skip');
  skip?.addEventListener('click', () => setTimeout(() => skip.blur(), 0));

  const yr = $('#yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
}

/* Три речі, на які заставка справді чекає. Жодна з них не має права
   підвісити сайт, тому в кожної є стеля й кожна ловить свою помилку:
   найгірше, що станеться, — ми покажемо сторінку трохи раніше, ніж
   усе дозавантажилось. */
const fonts = document.fonts?.ready
  ? Promise.race([document.fonts.ready, wait(2500)]).catch(() => {})
  : Promise.resolve();

/* Текст уже потрібною мовою в розмітці, лишилось налаштувати
   перемикач. Обгортка в проміс — щоб заставка чекала на те саме, що й
   раніше, і помилка тут нічого не зупинила. */
const lang = Promise.resolve().then(langs).catch(() => {});

/* Силует — єдина важка картинка на сторінці, і вона ж перше, що
   людина побачить. Чекати на неї чесно. */
const figure = (() => {
  const img = $('.fig__sharp');
  if (!img) return Promise.resolve();
  if (img.complete) return Promise.resolve();
  return (img.decode ? img.decode() : Promise.resolve())
    .catch(() => {})
    .then(() => {});
})();

const ready = lang
  .then(() => { start(); return fonts; })
  .then(() => { refit?.(); });   // шрифт став на місце — міряємо смугу під силует

boot([fonts, lang, figure])
  .then(() => ready)
  .then(() => {
    refit?.();
    heroLit();          // маркер під словом малюється один раз
  })
  .catch(() => {
    body.classList.remove('is-loading');
    body.classList.add('is-done');
    $('#load')?.remove();
  });

})();
