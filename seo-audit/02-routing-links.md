# SEO-аудит. Шаг 2 — роутинг и ссылочная структура

Дата: 2026-12-01. Продолжение [01-страница](01-struktura-i-render.md).

## 1. Что проверено

- Все внутренние ссылки в `Header`, `Footer`, `Hero`, карточках новостей.
- Реализация дропдаунов (десктоп/мобильный), мобильное меню, бургер.
- Якорные ссылки и наличие target-ов (`id=`) в секциях.
- Дубли страниц (`/videos` vs `/videos2`, `/department`), фильтры/пагинация, хлебные крошки.
- Полнота покрытия роутов (`App.tsx`) vs страницы в `src/pages`.

## 2. positif: что работает

| Проверка | Статус | Источник |
| --- | --- | --- |
| Навигация — реальные `<a href>` | ✅ | `Link` из `react-router` рендерит `<a>`: [`src/components/Header.tsx`](../src/components/Header.tsx):101, 121, 154, 174; [`src/components/Footer.tsx`](../src/components/Footer.tsx):66-73; якоря — `<a href>` (Footer:58-64, [`src/components/Hero.tsx`](../src/components/Hero.tsx):31-32) |
| pushState | ✅ | `BrowserRouter` ([`src/App.tsx`](../src/App.tsx):81) — нормальные URL, индексируемы |
| Нет onClick-Only навигации | ✅ | `useNavigate` только в [`FloatingBackButton.tsx`](../src/components/FloatingBackButton.tsx):23 (`navigate(-1)`, не ссылочная) |
| Карточки новостей ссылочные | ✅ | [`src/pages/NewsPage.tsx`](../src/pages/NewsPage.tsx):198 — заголовок обёрнут в `Link`; [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):106 |
| Якорные target-ы существуют | ✅ | `id="about"`, `id="specialties"`, `id="teachers"`, `id="contacts"`, `id="admission"`, `id="hero"`, `id="news"`, `id="graduates"`, `id="achievements"` — все 9 найдены |
| Внешние ссылки | ⚠️ | `rel="noopener noreferrer"` ([`Contacts.tsx`](../src/components/Contacts.tsx):24, 44, [`LibraryPage.tsx`](../src/pages/LibraryPage.tsx):119) ✅; `mailto:` есть (`Contacts.tsx`:38-40), **`tel:`-ссылка закомментирована** (`Contacts.tsx`:30-35) — телефон не кликабелен, хотя номер есть в `collegeInfo.ts:7`. **==Выполнено==** (2026-12-01): `tel:`-блок раскомментирован в [`Contacts.tsx`](../src/components/Contacts.tsx) — номер из `collegeInfo.ts:7`, `href` = `tel:+7(4742)41-41-71` (пробелы срезаны), иконка `📞` с `aria-hidden`; ссылка сайта с `http` → `https` при `rel="noopener noreferrer"`. Проверка кликабельности на живом телефоне — рантайм. |
| Фильтры не плодят индексируемые URL | ✅ | Годовые фильтры — чистый state, без query-параметров ([`YearFilter.tsx`](../src/components/YearFilter.tsx):25, 33); `useSearchParams` в проекте нет. Пагинации с отдельными URL нет → `rel=next/prev` не требуется. Canonical для фильтров не нужен |
| Полное покрытие crawl-путей через footer | ✅ | Footer флаттит дропдауны → все дочерние ссылки (`/orchestra`, `/graduates`, `/achievements`, `/dai`, `/specialties`…) присутствуют в DOM на всех страницах ([`Footer.tsx`](../src/components/Footer.tsx):21-23) |
| A11y бургера | ✅ | `aria-label`, `aria-expanded` ([`Header.tsx`](../src/components/Header.tsx):193-194) |

## 3. Находки

| Приоритет | Область | Файл/место | Проблема | Как исправить |
| --- | --- | --- | --- | --- |
| 🟠 High | Дубли контента | [`src/pages/VideosPage2.tsx`](../src/pages/VideosPage2.tsx) vs [`src/pages/VideosPage.tsx`](../src/pages/VideosPage.tsx) | Две страницы с одним контентом: обе грузят `loadVideos()` (`/data/videos.json`), `VideosPage2` использует тот же `VideosPage.module.css` (строка 4) и рендерит те же видео. `/videos2` ни на что не ссылается (в `navigation` нет), метаданных нет → в индексе два URL с одним содержимым | 1) Убрать `/videos2` из `Routes` и сделать 301 (`/videos2` → `/videos`) на уровне `.htaccess`; 2) если оставляем — `canonical` на `https://jazzcollege48.ru/videos` + `Helmet` с `title`; 3) не включать в `sitemap.xml` — **==Выполнено==** (2026-12-01): пункт 1 + 3: файл [`VideosPage2.tsx`](../src/pages/VideosPage2.tsx) удалён, роут `/videos2` убран из [`App.tsx`](../src/App.tsx), 301 `/videos2 → /videos` в [`public/.htaccess`](../public/.htaccess), `/videos2` исключён из [`scripts/generate-sitemap.ts`](../scripts/generate-sitemap.ts). |
| 🟠 High | Хлебные крошки | весь проект (`grep breadcrumb` — 0 совпадений) | Нет breadcrumbs нигде: `/news/:slug` — самое глубокое дерево сайта. Нет ни визуальных крошек, ни `BreadcrumbList` JSON-LD (для Яндекса — критичнее) | Компонент `Breadcrumbs` + JSON-LD. См. пример ниже — в `NewsDetailPage` — **==Выполнено==** (2026-12-01): [`src/components/Breadcrumbs.tsx`](../src/components/Breadcrumbs.tsx) (визуальные крошки + `breadcrumbJsonLd()`), 8 роутов; пример адаптирован — крошки в hero каждой страницы, схема в `jsonLd` собственного `Seo`. |
| 🟠 High | Мобильное меню: дочерние ссылки отсутствуют в DOM | [`src/components/Header.tsx`](../src/components/Header.tsx):148-166 | `{dropdownOpen && (...)}` — дочерние ссылки мобильной группы рендерятся только после клика по `<button>`. Googlebot/YandexBot по кнопкам не кликают. Частично компенсировано футером (см. таблица «что работает»), но мобильная навигация для робота — «О нас, Отделение, Афиша…» где «Отделение» — кнопка | Рендерить меню всегда, открывать через CSS (`max-height`/`opacity`), как десктопный дропдаун (`Header.tsx`:96-112). **==Выполнено==** (2026-12-01): мобильное меню рендерится всегда, открытие через CSS (`max-height` + `visibility`) — [`MobileDropdown.tsx`](../src/components/MobileDropdown.tsx) + [`_header_mobile.module.css`](../src/components/styles/_header_mobile.module.css); ссылки всех пунктов раздела лежат в DOM без клика (маркер `mobileDropdownMenuOpen` есть в собранном CSS). |
| 🟠 High | Дропдаун-родитель — `<button>` | [`Header.tsx`](../src/components/Header.tsx):90-95 | «Отделение» — родительская группа, не ссылка: в robots-крауле группа не даёт ссылку, и её label не попадает в краулинг. Плюс нет `aria-expanded`/`aria-controls` на триггере | Оставить `<button>` для раскрытия (это корректно a11y) и добавить `aria-expanded`, `aria-controls`; саму группу сделать ссылкой `Link to="/department"` — тогда она наполняет роут `/department` (сейчас осиротевший, см. ниже). **==Выполнено==** (2026-12-01, часть): `aria-expanded` + `aria-controls` на триггере (десктоп и мобила), у дропдауна «Отделение» появился родной `href` — тип `NavigationDropdown.href` ([`college.ts`](../src/types/college.ts), [`college.d.ts`](../src/types/college.d.ts)) и `href: "/orchestra"` в [`navigation.ts`](../src/data/static/navigation.ts), родитель теперь `Link` (роут `/orchestra`), а `/department` закрыт 301 (строка ниже). |
| 🟡 Medium | Осиротевший thin-контент | [`src/pages/DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx):1-11 | Роут `/department` не упомянут в `navigation.ts` (0 входящих ссылок), контент — 2 строки («будет добавлена здесь»). Для Яндекса — тонкий контент; для Google — page с нулем внутренней перелинковки | 301 → `/orchestra`, либо наполнить контентом и дать ссылку из дропдауна «Отделение» (как предложено выше) — **==Выполнено==** (2026-12-01, часть): файл [`DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx) удалён, роут `/department` убран из [`App.tsx`](../src/App.tsx), 301 `/department → /orchestra` в [`public/.htaccess`](../public/.htaccess). Ссылка из дропдауна «Отделение» — не добавлена (см. строку выше). |
| 🟡 Medium | Anchor-тексты | [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):107, [`NewsPage.tsx`](../src/pages/NewsPage.tsx):200, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):118 | «Подробнее →», «Все новости →» — неинформативные якоря. На главной заголовок карточки (`NewsPreview.tsx`:97) **не** ссылка → единственный краулинг-путь в карусель новостей с неинформативным anchor | 1) Заголовок карточки обёрнуть в `Link` (как в `NewsPage.tsx`:198); 2) anchor-текст с названием события. **==Выполнено==** (2026-12-01, часть): заголовок карточки карусели — `Link` с текстом новости ([`NewsPreview.tsx`](../src/components/NewsPreview.tsx) + `.cardTitleLink` в [`NewsPreview.module.css`](../src/components/NewsPreview.module.css)), кнопка переименована в «Подробнее: {название}» (`clamp()` из [`src/utils/seo.ts`](../src/utils/seo.ts)). Осталось: «Все новости →» оставлен как есть — он ведёт на раздел, якорь понятен из заголовка секции. |
| 🟡 Medium | Страница без роута | [`src/pages/PhotosPage.tsx`](../src/pages/PhotosPage.tsx):1-4 (`// This component is obsolete…`, `return null`) | Компонент существует, но не импортируется в `App.tsx` → не достигим. `public/data/photoalbums.json` генерируется (`generate-static-data.ts`) и не выводится ни на одной странице: **17 альбомов / 74 фото**, у всех `photos[].id` пустой (`grep '"id": ""'` → 74), `photos[].title` у 64 фото = `albumTitle` (`:11,16,21…`) → `alt` всех снимков альбома одинаковый; уникальные подписи только в альбоме `:297` (10 фото: `:305,310,315,320,325,330,335,340,345,350`); `albumId` (`:3,36,59…`) — единственный пригодный slug для маршрута `/photos/<albumId>`, но он с артефактами (`muzykal-noe`/`spetsial-nosti` `:141`, `mel-nikova` `:355`) и хвостами (`-38`, `-1783547754363` `:279`); заголовок-дубль `:229,280`; в альбоме `:355` slug («mikhaila-brucheeva») расходится с title («…и Павла Бручеева» `:363`) и с папкой (`2023-05-24…` против файлов `2024-05-24_…` `:362`) | Либо подключить `/photos` (canonical по `albumId` после нормализации, уникальные подписи фото, id) в `Routes` + `navigation` + `sitemap`, либо удалить `PhotosPage.tsx`, `PhotosPage.module.css`, `PreviewCard.tsx` (+ его `PreviewCard.module.css`) и генерацию `photoalbums.json`, чтобы роботы не видели «сиротский» контент — **==Выполнено==** (2026-12-01, часть): мёртвые файлы удалены (`PhotosPage.tsx`, `PhotosPage.module.css`, `admin/PreviewCard.tsx`, `admin/PreviewCard.module.css` — 0 ссылок по `grep`). `/photos` не подключён, генерация `photoalbums.json` (17 альбомов / 74 фото) и API-эндпоинт `GET /photoalbums` сохранены — решение за пользователем. |
| 🟡 Medium | `Link` vs `<a>` в легаси-заглушке | [`DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx):6 | `<a href="/orchestra">` — полная перезагрузка страницы (выпадает из SPA, лишняя загрузка бандла), при этом `basename` не учитывается | Заменить на `Link to="/orchestra"` — **==Выполнено==** (2026-12-01): не актуально — страница удалена целиком, 301 `/department → /orchestra` ([`public/.htaccess`](../public/.htaccess)) |
| 🟢 Low | A11y дропдауна | [`Header.tsx`](../src/components/Header.tsx):90-95, 141-147 | Нет `aria-expanded`, `aria-controls`, `role="menu"`; дропдаун открывается только по `onMouseEnter` — недоступен с клавиатуры | `onFocus`/`onBlur` + `aria-expanded` на триггере. **==Выполнено==** (2026-12-01): `onFocus`/`onBlur` на обёртке дропдауна (закрывается, только если фокус вышел за пределы пункта), `aria-expanded` + `aria-controls` на триггере, `aria-hidden` на стрелках, обводки `:focus-visible` в [`_header_nav.module.css`](../src/components/styles/_header_nav.module.css) и [`_header_mobile.module.css`](../src/components/styles/_header_mobile.module.css), `aria-label="Основная навигация"` у `<nav>`. `role="menu"` не добавлен (для простого списка ссылок не нужен). Таб-порядок проверить в рантайме. |
| 🟢 Low | Rules of Hooks | [`Header.tsx`](../src/components/Header.tsx):136 | `useState` вызывается внутри `renderMobileItem()` — функции, которую рендерит `navigation.map()` (строка 239). Работает лишь потому, что дропдаун один и порядок стабилен; при добавлении 2-го дропдауна счётчик хуков меняется → рендер падает, и ссылки уходят из DOM (прямой SEO-риск) | Вынести в отдельный компонент `MobileDropdown`, вызывать как JSX `<MobileDropdown item={...}/>`. **==Выполнено==** (2026-12-01): [`MobileDropdown.tsx`](../src/components/MobileDropdown.tsx), `useState` внутри `renderMobileItem()` убран. |

## 4. Пример фикса: хлебные крошки + JSON-LD (TypeScript/React)

```tsx
// src/components/Breadcrumbs.tsx
import { Link } from 'react-router-dom';

type Crumb = { name: string; url: string };

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        {crumbs.map((c, i) => (
          <li key={c.url}>
            {i < crumbs.length - 1 ? <Link to={c.url}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
```

**==Выполнено==** (2026-12-01): реализовано в [`src/components/Breadcrumbs.tsx`](../src/components/Breadcrumbs.tsx) — тот же принцип (`aria-label`, `aria-current="page"`), но `to` вместо `url` (маршруты через `Link`), последний элемент не кликабельный; крошки рендерятся первыми в hero каждой из 8 страниц, `Breadcrumbs` не содержит `Helmet` (иначе два блока спорят за `<title>`).

```tsx
// src/pages/NewsDetailPage.tsx — в существующий <Helmet> (строка 61-79)
<Helmet>
  {/* ... canonical, OG, Twitter уже есть (строки 64-78) ... */}
  <script type="application/ld+json">
    {JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Главная', item: 'https://jazzcollege48.ru/' },
        { '@type': 'ListItem', position: 2, name: 'Новости', item: 'https://jazzcollege48.ru/news' },
        { '@type': 'ListItem', position: 3, name: item.title, item: pageUrl },
      ],
    })}
  </script>
</Helmet>
```

**==Выполнено==** (2026-12-01): схема строится в `breadcrumbJsonLd(crumbs, currentUrl)` ([`src/components/Breadcrumbs.tsx`](../src/components/Breadcrumbs.tsx)) и уходит в `jsonLd` единого `Seo` страницы ([`src/components/Seo.tsx`](../src/components/Seo.tsx)) — `BreadcrumbList` есть на `/news`, `/news/:slug`, `/afisha`, `/videos`, `/graduates`, `/achievements`, `/library`, `/orchestra`.

```tsx
// Anchor-текст с названием: NewsPreview.tsx:97 + 106
<h3 className={styles.newsCardTitle}>
  <Link to={`/news/${item.slug}`}>{item.title}</Link>
</h3>
<Link to={`/news/${item.slug}`} className={styles.expandBtn}>
  Подробнее: {item.title}
</Link>
```

**==Выполнено==** (2026-12-01): шаблон внедрён — заголовок карточки карусели обёрнут в `Link` на `/news/:slug` ([`NewsPreview.tsx`](../src/components/NewsPreview.tsx), класс `.cardTitleLink` в [`NewsPreview.module.css`](../src/components/NewsPreview.module.css)), кнопка ведёт туда же и подписана «Подробнее: {название}» (текст режется `clamp()` из [`src/utils/seo.ts`](../src/utils/seo.ts)). «Все новости →» оставлен как есть — якорь понятен из заголовка секции.

```apache
# public/.htaccess — 301 для дубля /videos2 (и легаси /department)
RewriteEngine On
RewriteRule ^videos2/?$ /videos [R=301,L]
# RewriteRule ^department/?$ /orchestra [R=301,L]  # если наполнять не будем
# затем — фолбэк SPA (текущие строки 3-5), но НЕ для путей, которых нет в сборке
```

**==Выполнено==** (2026-12-01): [`public/.htaccess`](../public/.htaccess) — оба 301 (`/videos2 → /videos`, `/department → /orchestra`, абсолютные URL), плюс HTTPS+non-www → `https://jazzcollege48.ru`, снятие следа на конце, честный 404 для отсутствующих ассетов (`jpg|png|css|js|json|woff2…` → `[R=404,L]`) и SPA-фолбэк только для несуществующих путей; `/videos2` и `/department` исключены из [`scripts/generate-sitemap.ts`](../scripts/generate-sitemap.ts).

## 5. Рантайм-проверки по этому шагу

1. `curl -s https://jazzcollege48.ru/news | grep -c 'href="/news/'` — виден ли краулингу путь в детали (ожидаем 0 = контент приходит только после JS, подтверждение шага 1).
2. Screaming Frog: internal links из `/videos2` (ожидаем: ни входящих, ни исходящих = осиротевший URL) и входящие в `/department` (0).
3. `curl -I https://jazzcollege48.ru/videos2` — код ответа (ожидаем 200, нужен 301).
4. Google «Structured Data Testing»-замена: [validator.schema.org](https://validator.schema.org) — после добавления `BreadcrumbList`.
5. Yandex.Вебмастер: «Дубли» / «Тонкий контент», проверка, сколько URL в индексе.

---

Следующий шаг (по расписанию, через 20 мин): **шаг 3 — head/метаданные** (12 роутов vs 7 страниц с `Helmet`, canonical/OG, пагинация/UTM, `robots` meta для админки, `lang`/hreflang).
