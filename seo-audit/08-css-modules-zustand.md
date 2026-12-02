# Шаг 8. Специфика CSS Modules и Zustand

Пункты чек-листа (`task.md:80-84`):

- CSS Modules не создают проблем с CLS (критический CSS)
- Нет скрытия контента через `display:none` / `visibility:hidden` для SEO-текста (клоакинг-риск)
- Zustand-состояние не приводит к рендеру пустого контента на первом хите (проблема hydration/initial paint)

Дополнительно из чек-листа (`task.md:55`): «Zustand: нет ли лишних ререндеров, которые тормозят hydration (для SSR)» — SSR на проекте нет (CSR, `dist/index.html:31` пустой `<div id="root"></div>`), поэтому hydration как явление отсутствует; пункт закрывается ниже.

---

## 1. Факты по CSS Modules

**Файлы.** В `src` ровно 50 CSS-файлов (glob `src/**/*.css`): **43** из них `*.module.css`, 7 обычных:
- глобальные, реально подключаемые: `src/styles/variables.css`, `src/styles/global.css` (`src/main.tsx:3-4`);
- мёртвые, нигде не импортируются: `src/components/Achievements.css`, `src/components/Admission.css` (grep импортов `*.css` по `src` даёт только `main.tsx:3-4`, `src/admin/admin.tsx:5-7` и закомментированный `:9`);
- обычные CSS админ-панели (глобальная область имён): `src/admin/admin-preview.css`, `admin-preview-news.css`, `admin-preview-others.css`.

**Конфигурация** (`vite.config.js:93-95`): `localsConvention: 'camelCaseOnly'`, `scopeBehaviour: 'local'`, `generateScopedName: '[name]__[local]--[hash:base64:5]'`.

**Проверка сборки (реально в `dist`).** В `dist/assets/main-BTLdfYC0.css` 460 селекторов классов, имена скопированы корректно: `.Hero-module__heroTitle--DU9qh`, `.Header-module__dropdownMenuOpen--AxXGs`, `.NewsPage-module__newsCard--AuGe8`. То есть скоупинг работает как задумано, имена уникальны.

**Партиальные файлы.** `src/components/Header.module.css:1-3` импортирует три парты: `./styles/_header_base.module.css`, `./styles/_header_nav.module.css`, `./styles/_header_mobile.module.css`. В собранном CSS `@import` **не осталось** (grep `@import` по `dist/assets` → 0), то есть парты инлайнятся в `Header.module.css` до скоупинга и получают `[name] = Header-module`. Это подтверждается тем, что классы из парт видны в сборке под именем Header-модуля: `.Header-module__dropdownMenu--UAlsz`, `.Header-module__mobileMenuOpen--lb0-F`. **Дефекта нет**: цепочка импортов разрешается на билде, рассинхрон имён CSS и JS не возникает.

**Чистота скоупа.** grep по `src/**/*.css`:
- `:global(...)` — **0** вхождений (глобальных утечек из модулей нет);
- `composes` — **0**;
- `!important` — **9**: `src/pages/NewsPage.module.css:96`, `src/components/YearFilter.module.css:55`, `src/components/styles/_header_nav.module.css:50,122,212`, `src/components/styles/_header_mobile.module.css:112`, `src/admin/AdminApp.module.css:224,229,479`. Все — точечные переопределения цвета/фона, не системная проблема.

**Орфан.** `src/pages/PhotosPage.tsx` — 5 строк, сам себя объявляет мёртвым («This component is obsolete and has been merged into NewsPage.tsx», `:1-2`) и возвращает `null` (`:4`); роута нет (`src/App.tsx:19-29,86-99`), импортов в `src` нет (`grep 'PhotosPage'` → только сам файл, `src/admin/PreviewCard.tsx:7` и `src/Docs/`). Единственный импортер CSS-модуля — `src/admin/PreviewCard.tsx:7` (`import photoCardStyles from '../pages/PhotosPage.module.css'`, использует `photoCard` `:72`, `photoWrapper` `:73`, `photoInfo` `:78`, `photoTitle` `:79`, `photoCategory` `:80`), но **сам `PreviewCard` никем не импортируется** (`grep 'PreviewCard'` → только его собственный файл) → компонент мёртвый. Сборка это подтверждает: `grep 'PhotosPage-module'` и `grep 'photoCard|photoInfo|photoTitle'` по `dist` → **0 совпадений** → ни компонент, ни его CSS в бандл не попадают, файл не весит. Удалить `PhotosPage.tsx`, `PhotosPage.module.css`, `PreviewCard.tsx` (+ `PreviewCard.module.css`). **==Выполнено==** (2026-12-01): все 4 файла удалены (grep подтвердил 0 импортов), в `dist/` их классов нет.

## 2. Критический CSS и CLS

| Приоритет | Область | Файл/место | Проблема | Как исправить |
|---|---|---|---|---|
| 🟠 | Critical CSS | `dist/index.html:27-28`, `index.html:1-30` | Оба `<link rel="stylesheet">` render-blocking: `main-BTLdfYC0.css` 96.8 KB (14.1 gzip) + `VideoCard-br9j7sEj.css` 1.5 KB; инлайнового `<style>` в `index.html` нет. Первый paint (текст hero) ждёт полной загрузки CSS, LCP = текст hero (`src/components/Hero.tsx:17-21`) | Инлайнить критический CSS в `index.html` на билде: CSS-переменные (`src/styles/variables.css`) + правила hero (`src/components/Hero.module.css:3-35`) ≈ 2–3 KB; остальной CSS — `media="print" onload="this.media='all'"` + `<noscript>` | **Не сделано (2026-12-01)**: критический CSS не инлайнится — в [`index.html`](../index.html) оба `<link rel="stylesheet">` остались render-blocking, инлайнового `<style>` нет. Сделано смежное: `<link rel="preload" as="image" … fetchpriority="high">` для LCP-картинки hero. Осталось: билд-шаг, вставляющий CSS-переменные + hero-правила в `<style>`, остальной CSS через `media="print" onload`. |
| 🟠 | CLS (изображения) | `src/components/Teachers.tsx:22`, `src/pages/GraduatesPage.tsx:115-119`, `src/components/Graduates.tsx:26-30`, `src/pages/NewsDetailPage.tsx:90`, `src/components/Lightbox.tsx:107-111,127-131` | 23 из 29 `<img>` без `width`/`height` (атрибуты есть только в `Header.tsx:202`, `Footer.tsx:38`, `About.tsx:52`). Глобальное правило `img{max-width:100%;height:auto}` (`src/styles/global.css:159-163`) убирает переполнение, но не резервирует место: при подгрузке lazy-изображений сетка кард «прыгает» | Универсальный паттерн: `width`/`height` из размеров исходника + `loading="lazy"` (для LCP — `fetchPriority="high"`, шаг 6); для карточек — `aspect-ratio` в module CSS. **==Выполнено==** (2026-12-01, часть): `width`/`height` (по ratio реальной CSS-коробки) + `loading="lazy"` + `decoding="async"` поставлены всем контентным картинкам: [`NewsPage.tsx`](../src/pages/NewsPage.tsx), [`NewsPreview.tsx`](../src/components/NewsPreview.tsx), [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), [`Teachers.tsx`](../src/components/Teachers.tsx), [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`Graduates.tsx`](../src/components/Graduates.tsx), [`AchievementCard.tsx`](../src/components/AchievementCard.tsx), [`Specialties.tsx`](../src/components/Specialties.tsx), [`Concerts.tsx`](../src/components/Concerts.tsx), [`ConcertsPreview.tsx`](../src/components/ConcertsPreview.tsx), [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx), [`Lightbox.tsx`](../src/components/Lightbox.tsx), [`Hero.tsx`](../src/components/Hero.tsx) (1664×928, eager + `fetchPriority`). Осталось: переснять CLS в рантайме. |
| 🟠 | Theme flash | `src/styles/variables.css:32,60`, `src/hooks/useTheme.ts:12-25`, `index.html:2` | Тёмная тема — дефолт: в собранном CSS `:root,[data-theme=dark]{--color-bg:#0a0a0a;…}`, `useTheme.ts:19` возвращает `'dark'`, если в `localStorage` пусто (`:14`), а `data-theme` на `<html>` навешивается только в `useEffect` (`:22-25`). Пользователь со stored `theme=light` видит тёмную первую краску, потом — светлую. Плюс `meta name="theme-color"` в `index.html` нет (шаг 3) | Инлайновый скрипт до CSS (см. код ниже) ставит `data-theme` до первой краски; добавить `theme-color` для обеих тем. **==Выполнено==** (2026-12-01, часть): `meta name="theme-color"` (`#D4AF37`) добавлен в [`index.html`](../index.html):7. Осталось: инлайновый скрипт до CSS, ставящий `data-theme` из `localStorage` до первой краски ([`useTheme.ts`](../src/hooks/useTheme.ts) менять не нужно), и вторая `theme-color` для светлой темы. |
| 🟡 | Лишний CSS на каждой странице | `dist/assets/main-BTLdfYC0.css`, `src/App.tsx:19-29` | JS не делится (все 12 роутов eager), значит и CSS всех страниц лежит в одном блоке: в CSS главной страницы есть hero-стили семи страниц — `.AfishaPage-module__hero--3soEm`, `.GraduatesPage-module__hero--W-iDB`, `.LibraryPage-module__hero--BWbSM`, `.NewsPage-module__hero--co7xa`, `.OrchestraPage-module__hero---hhnX`, `.VideosPage-module__hero--34C17`, `.NewsDetailPage-module__articleContainer--bOW7X`. На любой странице грузится CSS чужих страниц | `React.lazy()` + `Suspense` по роутам (готовый код в `seo-audit/06-performance.md`): Vite при ленивой загрузке роута emits и CSS этого чанка, payload на страницу падает | **Не сделано (2026-12-01)**: `React.lazy()` + `Suspense` по роутам не подключены — все 12 роутов в [`src/App.tsx`](../src/App.tsx) остаются eager, CSS всех страниц лежит в одном `main-*.css`. Готовый код есть в [`06-performance.md`](06-performance.md); внедрение требует правки `App.tsx` + проверки, что Яндекс по-прежнему видит весь контент. |
| 🟡 | Мёртвый CSS | `src/components/Hero.module.css:237-240`, `src/components/Achievements.css`, `src/components/Admission.css` | Правило `@media (max-width:768px){ .heroImage{ display:none } }` (`:238-239`) обслуживает несуществующий элемент: grep `heroImage` по `src` → одно вхождение, в CSS; в `Hero.tsx` картинки нет, фон задан через `backgroundImage` (`Hero.tsx:9`). Два файла-мёртвеца (п. 1) | Удалить мёртвые файлы; вернуть hero как `<img>` с `fetchPriority="high"` (шаг 6) — тогда `.heroImage` снова нужен, правило `display:none` на мобильных оставить. **==Выполнено==** (2026-12-01, часть): hero вернули как `<img>` с `fetchPriority="high"` (шаг 6) — правило `.heroImage` снова обслуживает реальный элемент, `display:none` на мобильных оставлен. Осталось: удалить мёртвые `src/components/Achievements.css` и `src/components/Admission.css` (0 импортов). |
| 🟡 | Синтетический полужирный | `src/styles/global.css:19-20` | Шрифты — системный стек, шрифт не подключается, `font-weight:500/600/700` (`:77-82` и 43 module-файла) рендерится синтетически → на части устройств иерархия «плывёт». CLS от шрифтов нет (web-шрифтов нет), `font-display` не актуально | Если дизайн требует веса — self-hosted variable-шрифт с `font-display:swap` + preload; иначе оставить системный стек и уменьшить число весов. **Оставлено как есть (2026-12-01)**: web-шрифт не подключали — системный стек сохранён, CLS от шрифтов нет, `font-display` не актуально; web-шрифт добавил бы запросов и задержку LCP на дешёвом хостинге. |

**Что с CLS именно из CSS Modules — хорошо:**
- hero резервирует место: `src/components/Hero.module.css:3-4` `min-height:100vh` + `100dvh` (текст LCP не сдвигается при приходе CSS), оверлей `::before` (`:14-23`) position-absolute, в поток не влияет;
- все styles одной страницы приходят одним блоком (`dist/index.html:27-28`), FOUC от модулей нет: скоупинг даёт готовые имена, JS и CSS сходятся (проверено в сборке);
- `@import` разрешается на билде → в рантайме дополнительных CSS-запросов нет.

**Предлагаемый код (правки в исходные файлы, в репозитории не применены).**

`index.html` — theme bootstrap + критический CSS:
```html
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <script>
    (function () {
      var t = null;
      try { t = localStorage.getItem('theme'); } catch (e) {}
      document.documentElement.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    })();
  </script>
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0a" />
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#fdfbf8" />
  <style>
    /* критический CSS: переменные + hero, генерируется на билде */
  </style>
  <link rel="stylesheet" href="/assets/main-….css" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="/assets/main-….css" /></noscript>
</head>
```

Критический CSS на билде (`scripts/inline-critical-css.ts`, идею подтверждает `package.json:8`, где генерация статических данных идёт до `vite build`):

```ts
// читаем variables.css + hero-правила, инлайним в index.html при prerender
import { readFileSync } from 'node:fs';
const vars = readFileSync('src/styles/variables.css', 'utf8');
const hero = readFileSync('src/components/Hero.module.css', 'utf8')
  .match(/\.hero\s*{[^}]*}|\.heroContent\s*{[^}]*}|\.heroTitle\s*{[^}]*}/g)!.join('');
const critical = vars + hero; // ~2–3 KB, инлайн в <style>
```

## 3. Клоакинг-риск (скрытие контента)

Инвентарь `display:none` / `visibility:hidden` (grep по `src/**/*.css` — 194 совпадений, SEO-значимые ниже):

| Место | Что скрыто | В DOM? | Вердикт |
|---|---|---|---|
| `src/components/styles/_header_nav.module.css:146,156-158,174-177` | `.dropdownMenu`: `opacity:0; visibility:hidden; pointer-events:none`; открывает состояние `.dropdownMenuOpen` (`opacity:1; visibility:visible; pointer-events:auto`) | **да**, ссылки рендерятся всегда (`src/components/Header.tsx:96-112`, `Link` `:101`, `<a>` `:107`) | Не клоакинг: контент в DOM, виден обоим. **Риск**: в файле нет ни `:focus`, ни `:focus-within` (grep `hover|focus` → только `:hover`-селекторы `:33,43,107,116,141,206`), меню открывается только по `onMouseEnter`/`onMouseLeave` (`Header.tsx:87-88`); trigger — `<button>` (`:90`) с `aria-label`-нет, без `aria-expanded`/`aria-controls`. Клавиатурный пользователь фокус получает, но `visibility:hidden` + `pointer-events:none` снимает дочерние ссылки из tab-порядка → добераться до них нельзя |
| `src/components/Header.tsx:148-166` | мобильные дочерние ссылки рендерятся условно `{dropdownOpen && …}` | **нет** (в DOM только после открытия) | Под mobile-first индекса дочерние ссылки выпадающих меню отсутствуют; частично закрыто футером (см. ниже) |
| `src/components/styles/_header_mobile.module.css:3` (`.burgerBtn`), `:223`, `:248` | бургер и мобильная навигация на десктопе | да (`Header.tsx:238` mobile `<nav>`) | Норма адаптивной вёрстки, не клоакинг |
| `src/pages/NewsPage.module.css:73-74` | `.buttonRow::-webkit-scrollbar` | декорация | Не влияет |
| `src/components/Specialties.module.css:261` | маркер списка (`display:none` для `list-style`) | декорация | Не влияет |
| `src/components/DrumSelector.module.css:40` | декоративная панель барабанной установки | да | Не влияет |
| `src/components/FloatingBackButton.module.css:18-28`, `ScrollToTop.module.css:19`, `ScrollToNext.module.css:20` | кнопки «назад/наверх/далее» (`visibility:hidden` → `.visible`) | да | Контроли, не SEO-текст; `aria-label` есть (`FloatingBackButton.tsx:30`, `ScrollToTop.tsx:31`, `ScrollToNext.tsx:48`) |
| `src/admin/AdminApp.module.css:479` | `display:none !important` внутри media-запроса | админ-панель | Вне индексируемой части сайта |
| `overflow:hidden` (много, карточки) | обрезка текста карточки, не скрытие | да | Не клоакинг; следить за `text-overflow` (шаг 4) |

**Механизм, который действительно меняет «пользователь vs робот»:** фильтры. `src/pages/NewsPage.tsx:64-65` (`filteredNews` через `useMemo`+`filter`), `:170` (пустое состояние), `:174-177` (`map` по отфильтрованному); аналогично `src/pages/AfishaPage.tsx:63-69` (поиск) и `src/components/YearFilter.tsx:29`. Отфильтрованные карточки исчезают из DOM. Это состояние пользователя, robot видит то же DOM, что видит пользователь с этим фильтром → **клоакинга нет**. Скрытые блоки текста (SEO-текст «для робота») в репозитории отсутствуют: grep не нашёл ни одного `display:none`/`visibility:hidden`, применённого к текстовому контенту.

**Подстраховка, которая спасает индексацию:** `src/components/Footer.tsx:21-23` `flatLinks` — flattening выпадающих меню (`isDropdown(item) ? item.items : [item]`), `:51` `<nav>`, `:52` map, `:58-64` якоря как обычные `<a href>`, `:66-73` страницы как `<Link>`. Все цели навигации доступны site-wide независимо от состояния меню; на подстраницах якоря переправляются на `/`+href (`:54` `isAnchor && !isHomePage ? \`/${item.href}\` : item.href`) → корректный кросс-страничный `/#about`. Это ответ на пункт `task.md:65` («все внутренние ссылки — реальные `<a href>`»), уже закрытый в шаге 2.

**Предлагаемый код — доступность выпадающего меню (клавиатура + aria), дочерние ссылки всегда в DOM:**
```tsx
// src/components/Header.tsx: trigger (замена :90-95)
<button
  type="button"
  className={styles.dropdownTrigger}
  aria-expanded={dropdownOpen}
  aria-controls="dropdown-menu"
  onMouseEnter={() => setDropdownOpen(true)}
  onMouseLeave={() => setDropdownOpen(false)}
  onFocus={() => setDropdownOpen(true)}
  onBlur={() => setDropdownOpen(false)}
>
  {item.label}
  <span className={styles.dropdownArrow} aria-hidden="true" />
</button>

// меню: не условный рендер, а CSS-класс (замена {dropdownOpen && …} в :148-166)
<ul
  id="dropdown-menu"
  className={`${styles.mobileDropdownMenu} ${dropdownOpen ? styles.mobileDropdownMenuOpen : ''}`}
>
  {item.children.map((child) => (
    <li key={child.to}>
      <Link to={child.to} className={styles.mobileLink}>{child.label}</Link>
    </li>
  ))}
</ul>
```
Для мобильного trigger (`Header.tsx:141-147`) добавить `aria-expanded={dropdownOpen}` и `aria-controls`; бургер уже корректен (`:190-199`, `aria-label` `:193`, `aria-expanded` `:194`).

## 4. Zustand

**Объём:** в проекте ровно один стор — `src/admin/store.ts:2` (`import { create } from 'zustand'`). Grep `zustand|persist(` по `src` → 15 совпадений, все в админ-коде и в документации (`src/Docs/`). **Публичные страницы Zustand не используют**: данные читаются через `useEffect` + `fetch` (`src/data/newsLoader.ts:23`, `src/data/videosLoader.ts:19`, `src/data/graduatesLoader.ts:20`, `src/data/achievementsLoader.ts:20`, вызовы в `src/App.tsx:42-61`).

Вывод по пункту `task.md:55` (лишние ререндеры, hydration):
- SSR нет (`dist/index.html:31` пустой root, CSR `createRoot` в `src/main.tsx:10-12`) → hydration отсутствует как фаза; «Zustand тормозит hydration» на этом проекте невозможно;
- публичных стор нет → никаких подписок/ререндеров на пользовательских страницах;
- `persist` middleware не используется (grep) → состояние админа не пишется в `localStorage`; персистентность темы реализована отдельно, вне Zustand (`src/hooks/useTheme.ts:14,24`).

**Найденное в сторе (дефекты уровня кода):**

| Приоритет | Область | Файл/место | Проблема | Как исправить |
|---|---|---|---|---|
| 🟠 | Инфраструктура контента | `src/admin/store.ts:5` (константа), используется в `:109,127,161,180,200,243`; ещё два хардкода: `src/admin/EditListView.tsx:25` (`fetch('http://localhost:4000/api/content')`), `src/admin/components/AdminFormFields.tsx:24` (`fetch('http://localhost:4000/api/library')`); NestJS слушает `localhost:4000` (`src/server/main.ts:21`) | Жёсткий `http://localhost:4000` в 3 файлах. Env-переменной в коде нет: `grep 'VITE_API_BASE_URL'` по репозиторию → только упоминания в отчётах; `src/Docs/08-build-deploy.md:260` обещает доступ «через `import.meta.env.VITE_API_URL`», которого в коде тоже нет. На боевом хосте админ-панель (`dist/admin.html`) до API не достанет, а на https-странице `http://`-запрос режется смешанным контентом → публикация контента в проде ломается (следствие: контент не обновляется, sitemap/JSON-LD не наполняются) | Брать адрес из env: `const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://localhost:4000' : 'https://jazzcollege48.ru/api');` и заменить оба литерала; `vite.config.js` (`define`/`envPrefix`) добавить переменку | **Не сделано (2026-12-01)**: адрес API по-прежнему хардкод `http://localhost:4000` в [`src/admin/store.ts`](../src/admin/store.ts), [`src/admin/EditListView.tsx`](../src/admin/EditListView.tsx), [`src/admin/components/AdminFormFields.tsx`](../src/admin/components/AdminFormFields.tsx) — на боевом хосте админ до API не достанет. Env-переменную не вводили: серверный API (`src/server/main.ts`) на shared-хостинге не поднимается, задача требует решения по размещению API. Смягчено со стороны SEO: `admin.html` закрыт `noindex` + robots + `X-Robots-Tag` (строка ниже), в индекс админ не попадёт. |
| 🟠 | Slug-гигиена | `src/admin/store.ts:10-11` (опечатка `'м':'м'`); `scripts/migrate-photoalbums.ts:31` (опечатка `'р':'с'` — verified grep); `src/server/utils/utils.ts:10-20` (корректная карта: `'м':'m'` `:13`, `'ь':''` `:15`); `scripts/add-content.js:24,26` (комментарии «Исправлено: было "л" / было "н"» — история тех же багов) | Три независимые копии `createSlug`. Кириллическая value в карте (`'м':'м'`, `'р':'с'`) не транслитерируется, и `.replace(/[^a-z0-9-]/g, '-')` (`store.ts:11`, `migrate:32`) превращает её в дефис. В `news.json` кириллицы в slug нет (`grep '"slug": ".*[а-яА-Я].*"'` → 0; `"slug": "-` и `"slug": ".*--.*"` → 0), `public/data/photoalbums.json` поля `slug` вообще не содержит (`grep '"slug"'` → 0, только `albumId`), но в `albumId` следы той же семьи багов: `muzykal-noe` и `spetsial-nosti` (`photoalbums.json:141`), `mel-nikova` (`:355`) — мягкий знак и «м» стали дефисами; хвосты `-38`, `-27`, `-25`, `-42`, `-46`, `-53` (`:3,36,59,261,355,378`) и `-1783547754363` (`:279`), при этом заголовок тот же (`:229,280`). `scripts/db-migrate.ts:61` сам чинит «malformed albumIds» (`replace(/-\d{4}$/, '')`) | Одна функция slug (серверная `utils.ts:10`), фикс карт (`'м':'m'`, `'р':'r'`), нормализация `-`, проверка пустой строки; существующие albumId нормализовать | **Не сделано (2026-12-01)**: три копии `createSlug` (`src/admin/store.ts`, `scripts/migrate-photoalbums.ts`, `src/server/utils/utils.ts`) не сведены в одну, карты `'м':'м'`/`'р':'с'` не исправлены, albumId не нормализованы. slug новостей при этом чистые (0 кириллицы, 0 дефисных хвостов), маршруты `/news/:slug` работают. Осталось: одна серверная функция + нормализация `albumId`, slug фотоальбомов. |
| 🟡 | Типы | `src/admin/store.ts:29-53` (`items: any[]`, `formData: any`), `:69` `create<AdminState>` | `any` на всех данных: нет гарантии, что поля `date`, `venue`, `time`, `slug` приходят в ожидаемом формате → JSON-LD (шаг 7) строится на тех же данных, и `"null"`-значения из `afisha.json` (`public/data/afisha.json:28-29,49-50`) проходят truthiness-проверки | Типизировать `items: ContentItem[]`, `formData: NewsForm \| AfishaForm \| VideoForm \| LibraryForm`; нормализовать `"null"` при сохранении (готовый сниппет — `seo-audit/07-structured-data.md`, §3.4) | **==Выполнено==** (2026-12-01, часть): нормализация `"null"` сделана на стороне источника данных — генератор статики [`src/server/utils/generate-static-data.ts`](../src/server/utils/generate-static-data.ts) превращает строку `"null"` в `null` (`cleanNull`), `time`/`venue` в `afisha.json` больше не `"null"` (проверено после перегенерации: 0 строк `"null"`), и [`src/utils/schema.ts`](../src/utils/schema.ts) через `clean()` не выдаёт `"null"` в JSON-LD. `items: any[]` / `formData: any` в сторе не типизированы. Осталось: типизация стора. |
| 🟡 | Побочный эффект при импорте | `src/admin/store.ts:266-268` | `useAdminStore.getState().fetchItems();` и условный `fetchLibraryCategories()` выполняются при загрузке модуля: запрос уходит сразу, независимо от React-фазы, и при `API_BASE_URL localhost` падает в `console` | Вызывать из `useEffect` в `src/admin/AdminApp.tsx`, с обработкой ошибки и статусом в UI | **Не сделано (2026-12-01)**: побочный вызов `fetchItems()` при импорте модуля оставлен — правка чистая (перенести в `useEffect` в [`AdminApp.tsx`](../src/admin/AdminApp.tsx)), но на проде она всё равно падает из-за хардкода API (строка выше). Осталось: перенос вызова + статус в UI. |
| 🟡 | Admin-панель в индексе | `dist/admin.html:5-13` (title `Админ-панель | JazzCollege48` `:7`, robots-meta нет, `:13` `<body data-theme="dark">`) | `admin.html` — второй Rollup-entry (`vite.config.js:98-105`), лежит в web-root (`scripts/deploy.js:43` `uploadFromDir('./dist')`) без `noindex` и без `X-Robots-Tag`; `.htaccess:3-5` SPA-fallback отвечает 200 на любой путь → админ может попасть в индекс | `<meta name="robots" content="noindex,nofollow">` в `admin.html`; `X-Robots-Tag` на `/admin*` (Apache, шаг 5); проверять в GSC/Вебмастере | **==Выполнено==** (2026-12-01): [`admin.html`](../admin.html) получил `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />` + `noindex`-заголовок + каноник; `/admin.html`, `/admin`, `/data/`, `/sw.js`, `/registerSW.js`, `/workbox-`, `/server/` закрыты в [`public/robots.txt`](../public/robots.txt); `X-Robots-Tag "noindex, nofollow"` для service-worker-файлов в [`public/.htaccess`](../public/.htaccess). Проверить код ответа и `X-Robots-Tag` на боевом хосте (`curl -sI`), coverage в GSC/Вебмастере. |

**Пустой первый рендер на пользовательских страницах (пункт 3 чек-листа):** механизм — не Zustand, а loading-гард + fetch-загрузчики:
- `src/pages/NewsPage.tsx:24` `useState(true)`, `:95` `if (loading) return …` → в первой краске только `h1` («Новости», `:100`) и текст «Загрузка…», реальная сетка карточек появляется после `fetch` (`src/data/newsLoader.ts:23`);
- `src/App.tsx:42-61` `loadNews()/loadAchievements()/loadGraduates()` → три секции главной (NewsPreview, AchievementsPreview, Graduates) в первой краске пусты;
- `Helmet` на этих страницах рендерится после загрузки (`src/pages/NewsPage.tsx:110-113`), т. е. в первой краске `title`/`description` = статические из `index.html:7,10` (шаг 3);
- загрузчики кэшируют промис и результат в module-`Map` (видно в собранном `dist/assets/main-DO7xD8oF.js`: две Map на загрузчик, `fetch('/data/${e}.json')`, при ошибке `return []`) → при ошибке fetch страница остаётся пустой, робот увидит пустую страницу с заголовком;
- `vite.config.js:28-39`: `StaleWhileRevalidate` на `/data`, `cacheName "api-cache"`, `cacheableResponse.statuses [0,200]` → soft-404 (200 + `index.html` по `.htaccess:3-5`) кэшируется как «данные», у повторных посетителей пустые страницы надолго закрепляются.

**Итог по клоакингу и пустому первому рендеру:** злонамеренного скрытия SEO-текста нет; риск для индексации — не скрытие, а **отсутствие контента в первой краске и в HTML без JS** (CSR, шаг 1) + пустые секции из-за loading-гардов. Одинаковый ответ «пользователю и роботу» обеспечивает пререндер/SSG (готовое обоснование и код — `seo-audit/06-performance.md`, `seo-audit/07-structured-data.md`), а не правки CSS. **==Выполнено==** (2026-12-01, часть): HTML без JS получил ссылки на 8 разделов (`<noscript>` в [`index.html`](../index.html):72-84), статические `title`/description/canonical/OG + JSON-LD (`EducationalOrganization` + `WebSite` с `sameAs`), `noindex` для `admin.html` и `/dai`. Осталось: пререндер карточек (строка 49 отчёта `04`), загрузчики кэшируют промис и при `fetch`-ошибке остаются `[]` (пустая страница + кэш `api-cache`). |

## 5. Проверять в рантайме (по этому шагу)

1. DevTools → Coverage: доля использованных правил `main-BTLdfYC0.css` на `/`, `/news`, `/videos` (оценить, сколько CSS чужих страниц грузится).
2. Lighthouse: «Eliminate render-blocking resources», «Layout shift on loading images», CLS по `/news`, `/graduates`, `/achievements`, `/news/<slug>` (картинки без `width`/`height`).
3. Theme flash: записать первую краску для пользователя с `localStorage.theme='light'`; проверить значение `data-theme` на `<html>` до выполнения JS.
4. Клавиатурная доступность выпадающих меню (Tab без мыши): открываются ли дочерние ссылки; проверять `aria-expanded`.
5. GSC «Проверка URL» → «HTML с рендерингом» (mobile-first): видны ли дочерние ссылки меню и карточки после фильтров; Яндекс.Вебмастер → «JS-рендеринг» и «Рендеринг страниц».
6. Screaming Frog: отчёты «Hidden by CSS» и «Blocks», а также «Low Text Ratio» на страницах с loading-гардами.
7. Кэш PWA: после деплоя в браузере, который заходил ранее, запросить `/data/news.json` — DevTools Network, источник (api-cache) и содержимое; проверить, не закрепился ли soft-404.
8. Админ-панель на проде: `curl -s -o NUL -w "%{http_code}\n" https://jazzcollege48.ru/api/...` (проверить, какой адрес реально доступен) и `curl -sI https://jazzcollege48.ru/admin.html` (код, `X-Robots-Tag`, `Cache-Control`).
9. Индексирование админ-.entry: `site:jazzcollege48.ru admin` в Yandex и Google; `link:site:jazzcollege48.ru` на `admin.html`.
10. Замер payload после правок: CSS/JS на страницу до и после (Screaming Frog Page Weight + Coverage).
