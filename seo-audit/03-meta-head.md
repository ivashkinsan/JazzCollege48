# SEO-аудит. Шаг 3 — head и метаданные

Дата: 2026-12-01. Шаги: [01](01-struktura-i-render.md), [02](02-routing-links.md).

## 1. Что в `<head>` сейчас

[`index.html`](../index.html):

| Тег | Значение | Статус |
| --- | --- | --- |
| `<html lang="ru">` (`index.html`:2) | ✅ | единственный корректный атрибут языка |
| `charset` / `viewport` (`index.html`:4, 6) | ✅ | |
| `<title>` (`index.html`:7) | статический: «Липецкий областной колледж искусств им. К.Н. Игумнова» | ✅ для главной, ❌ для остальных 11 роутов — **==Выполнено==** (2026-12-01): свой `<title>` теперь у каждой страницы: `Seo` + `pageTitle()` с суффиксом бренда ([`src/components/Seo.tsx`](../src/components/Seo.tsx), [`src/utils/seo.ts`](../src/utils/seo.ts)); `titleRaw` для главной/404/Dai |
| `meta description` (`index.html`:10) | статическая, одна на весь сайт | ✅ для главной, ❌ для остальных — **==Выполнено==** (2026-12-01): постраничные описания в `Seo`, `clamp()` режет до 160 символов |
| Open Graph (`index.html`:13-17) | `og:type=website`, `og:url=https://jazzcollege48.ru/`, `og:title=«Эстрадное отделение ЛОКИ им. К.Н. Игумнова»`, `og:image=https://jazzcollege48.ru/og-image.png` | ⚠️ статические, указывают на главную; `og:site_name`/`og:locale` нет; **файл `og-image.png` в проекте отсутствует** (glob `public/{favicon*,og-image*,*.svg}` → только `public/logo_JazzCollege48.svg`) — **==Выполнено==** (2026-12-01): `og:site_name`/`og:locale` заданы (статика в [`index.html`:17-18](../index.html) + на всех страницах через `Seo`); `og-image.png` генерируется на сборке ([`scripts/generate-og-image.ts`](../scripts/generate-og-image.ts), `dist/og-image.png` ≈ 30 kB). Замечание: на og-image чёрные полосы по краям — правка |
| Twitter Card | `summary_large_image` (`index.html`:20) + `twitter:url`/`title`/`description`/`image` (:21-24) | ⚠️ то же: статика, все поля — главная; `twitter:creator`/`twitter:domain` нет — **==Выполнено==** (2026-12-01): полный Twitter-блок рендерится на каждой странице через `Seo`; `twitter:creator`/`twitter:domain` не добавлены (нет аккаунта-автора) |
| favicon (`index.html`:5) | `/favicon.svg` | ❌ файл отсутствует → 404; `public/logo_JazzCollege48.svg` лежит без ссылки — **==Выполнено==** (2026-12-01): favicon и apple-touch-icon → `Logo/jazzcollege48_icon_192x192.png` ([`index.html`:5-6](../index.html), [`admin.html`](../admin.html)) |
| `link rel="manifest"` | инжектит `vite-plugin-pwa` ([vite.config.js](../vite.config.js):22-68, `dist/index.html`:29) | ✅; `theme_color`/`icons` в манифесте есть, `jazzcollege48_icon_192x192.png`/`512` присутствуют в `public/Logo/` |
| canonical | — | ❌ нет — **==Выполнено==** (2026-12-01): `<link rel="canonical">` из `useLocation().pathname` + `SITE_URL` ([`src/components/Seo.tsx`](../src/components/Seo.tsx), [`src/constants/site.ts`](../src/constants/site.ts)) на всех 9 страницах; статический — [`index.html`:10](../index.html); на 404/Dai canonical не отдаётся (`noindex`) |
| `meta name="robots"` | — | ❌ нет нигде (`grep name="robots"` по `src` + `index.html` → 0) — **==Выполнено==** (2026-12-01): `noindex, nofollow, noarchive, nosnippet` в [`admin.html`](../admin.html); `noindex, follow` — на 404 ([`NotFoundPage.tsx`](../src/pages/NotFoundPage.tsx)), Dai ([`DaiPage.tsx`](../src/pages/DaiPage.tsx)), «новость не найдена» ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx)) и оркестр при ошибке загрузки ([`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx)); `X-Robots-Tag` для `sw.js`/`workbox-*.js` в [`public/.htaccess`](../public/.htaccess) |
| `meta theme-color`, `apple-touch-icon` | — | ❌ нет (в манифесте `theme_color: "#D4AF37"` есть, в HTML нет) — **==Выполнено==** (2026-12-01): добавлены в [`index.html`:6-7](../index.html) |
| JSON-LD | — | ❌ нет (шаг 7) — **==Выполнено==** (2026-12-01): статический `@graph` в [`index.html`:31-65](../index.html) + постраничные схемы (`NewsArticle` 44, `Event` 16, `VideoObject` 17, `BreadcrumbList` 8 роутов, `CollectionPage`/`Achievement`/`Person`) — отметки в [`07-structured-data.md`](07-structured-data.md) |
| `preload`/`preconnect` | — | ❌ нет — **==Выполнено==** (2026-12-01, часть): `<link rel="preload" as="image" href="/foto/Full.png" fetchpriority="high">` для LCP-картинки hero в [`index.html`:12-13](../index.html). `preconnect` не добавляли: внешние embed-домены (`rutube.ru`, `www.youtube.com`, `vk.com`, `disk.yandex.ru`) грузятся лениво (`loading="lazy"` на iframe), пред-соединение поднимает запросы на легковесном хостинге. Осталось: решить по Lighthouse, нужны ли `preconnect` под видео-домены. |
| hreflang | — | ➕ не нужен — одна языковая версия, `lang="ru"` задан. Не добавлять |

[`admin.html`](../admin.html): `title` «Админ-панель | JazzCollege48», favicon `/logo_minimalist.svg` (файл отсутствует → 404), **`noindex` нет** — админка индексируется (SPA-фолбэк даёт ей 200). — **==Выполнено==** (2026-12-01, часть): `noindex, nofollow, noarchive, nosnippet` + `google notranslate`, canonical на `/admin.html`, favicon → `jazzcollege48_icon_192x192.png` ([`admin.html`](../admin.html)); `/admin.html` и `/admin` закрыты в [`public/robots.txt`](../public/robots.txt), SPA-фолбэк отдаёт им 404 ([`public/.htaccess`](../public/.htaccess)). Осталось в рантайме: пароль/защита; API-база `http://localhost:4000` в проде мёртва.

**Хуков для метаданных в проекте нет:** в `src/hooks/` лежит только `useTheme.ts` (glob `src/hooks/*` → 1 файл); `useSeo`, `useFilterState`, `useYearParam` не встречаются (`grep 'useSeo|useFilterState|useYearParam|useSearchParams'` по `src` → 0 совпадений). `canonical` собирается вручную только в `NewsDetailPage.tsx` (`pageUrl` `:56`, `link rel="canonical"` `:64`); `NewsPage.tsx:110-113` — только `title` + `description`, canonical нет.

## 2. Матрица метаданных по роутам

12 роутов ([`src/App.tsx`](../src/App.tsx):86-99) vs страницы с `Helmet`:

| Роут | Файл | `Helmet` | canonical | OG/ Twitter |
| --- | --- | --- | --- | --- |
| `/` | HomePage (в `App.tsx`:37-77) | ❌ | ❌ | статика index.html — **==Выполнено==** (2026-12-01): `Seo` (`titleRaw`) рендерится первым в [`App.tsx`](../src/App.tsx); canonical/OG/JSON-LD — [`index.html`](../index.html) |
| `/news` | [`NewsPage.tsx`](../src/pages/NewsPage.tsx):110-113 | ✅ title+desc | ❌ | ❌ — **==Выполнено==** (2026-12-01): единый `Seo` (canonical + OG/Twitter) + `CollectionPage` + `BreadcrumbList`, крошки в hero |
| `/news/:slug` | [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):61-79 | ✅ | ✅ (:64) | ✅ (:67-78) — **==Выполнено==** (2026-12-01): canonical из `SITE_URL`, OG/Twitter + `published` + `image` через `Seo`, `NewsArticle`; `noindex` при «новость не найдена» |
| `/afisha` | [`AfishaPage.tsx`](../src/pages/AfishaPage.tsx):49-52 | ✅ | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` поднят над loading-гардом, canonical + OG/Twitter, `CollectionPage` c 16 `Event`, крошки, `h2` → `h1` |
| `/graduates` | [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx) | ❌ | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` + крошки + `CollectionPage` с 42 `Person` (`graduateSchema`) |
| `/dai` | [`DaiPage.tsx`](../src/pages/DaiPage.tsx):8-11 | ✅ («в разработке») | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` + `noindex` (заглушка, canonical не отдаётся) |
| `/department` | [`DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx) | ❌ | ❌ | ❌ — **==Выполнено==** (2026-12-01): страница удалена (файл + роут), 301 `/department → /orchestra` в [`public/.htaccess`](../public/.htaccess) |
| `/videos` | [`VideosPage.tsx`](../src/pages/VideosPage.tsx) | ❌ | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` + крошки + `CollectionPage` с 17 `VideoObject` |
| `/videos2` | [`VideosPage2.tsx`](../src/pages/VideosPage2.tsx) | ❌ | ❌ | ❌ — **==Выполнено==** (2026-12-01): страница удалена (файл + роут), 301 `/videos2 → /videos` в [`public/.htaccess`](../public/.htaccess), из sitemap исключён |
| `/library` | [`LibraryPage.tsx`](../src/pages/LibraryPage.tsx):77-80 | ✅ | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` (canonical + OG/Twitter) + крошки + `BreadcrumbList` |
| `/achievements` | [`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx):60-63 | ✅ | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` + крошки + `CollectionPage` с 42 `Achievement` |
| `/orchestra` | [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx):59-62 | ✅ | ❌ | ❌ — **==Выполнено==** (2026-12-01): `Seo` поднят над loading-гардом (`noindex` при ошибке загрузки), canonical + OG/Twitter, крошки; `<br/>` в описании срезается `sanitize()` |

Итог: 7/12 страниц с уникальным `title`+`description`, 5 страниц наследуют title/description главной; canonical — 1 из 12; пер-page OG — 1 из 12.

## 3. Находки

| Приоритет | Область | Файл/место | Проблема | Как исправить |
| --- | --- | --- | --- | --- |
| 🔴 Critical | canonical | 11 из 12 страниц (есть только в [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):64) | Нет канонического URL ни на главной, ни на разделах. Любая вариация (`/news/`, `/news?utm=…`, `/index.html`) — отдельный индексируемый URL. Для Яндекса это главный источник дублей | Канонический URL через общий компонент + `BASE_URL` (см. код ниже) | **==Выполнено==** (2026-12-01): [`src/components/Seo.tsx`](../src/components/Seo.tsx) отдаёт `<link rel="canonical">` из `SITE_URL` + `useLocation().pathname` (срезает хвостовые слэши) на всех 9 публичных страницах; статический каноник — [`index.html`:10](../index.html), отдельный — [`admin.html`](../admin.html). `SITE_URL` — [`src/constants/site.ts`](../src/constants/site.ts). Хвостовой слэш снят и редиректом в [`public/.htaccess`](../public/.htaccess); `noindex`-страницы (404, `/dai`, оркестр при ошибке) каноник не отдают. |
| 🟠 High | 5 страниц без метаданных | [`HomePage`](../src/App.tsx):37-77, [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`VideosPage.tsx`](../src/pages/VideosPage.tsx), [`VideosPage2.tsx`](../src/pages/VideosPage2.tsx), [`DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx) | title/description главной на 5 URL → дубли в выдаче; у `/videos` h1 «Видео», а title — название колледжа | **==Выполнено==** (2026-12-01): единый `Seo` с уникальными `title`/`description` на всех страницах — [`NewsPage.tsx`](../src/pages/NewsPage.tsx), [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), [`AfishaPage.tsx`](../src/pages/AfishaPage.tsx), [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`VideosPage.tsx`](../src/pages/VideosPage.tsx), [`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx), [`LibraryPage.tsx`](../src/pages/LibraryPage.tsx), [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx), [`DaiPage.tsx`](../src/pages/DaiPage.tsx), [`HomePage`](../src/App.tsx) (`titleRaw`). Title клемпится до 60 символов с суффиксом « | ЛОКИ им. К.Н. Игумнова» (`pageTitle` в [`src/utils/seo.ts`](../src/utils/seo.ts)). `/videos2` и `/department` удалены (301). | `Seo`-компонент с уникальными `title`/`description` на каждой странице (пример ниже) |
| 🟠 High | OG/Twitter — статика, всегда на главную | [`index.html`](../index.html) (OG-блок) + `NewsDetailPage.tsx`:67-78 | Расшаривание `/afisha`, `/news` в VK/Telegram/WhatsApp даёт `og:title` и `og:url` главной, картинка `og-image.png` отсутствует → превью битое | Пер-page OG на всех страницах; `og:image` — обложка, фолбэк — реальный файл (`/Logo/Logo_var_1.png`), а не несуществующий `og-image.png` | **==Выполнено==** (2026-12-01): OG/Twitter стали постраничными в [`Seo.tsx`](../src/components/Seo.tsx) — `og:url` из текущего pathname, `og:title` = клемпенный title страницы, `og:description` (клемп 200), `og:image` — обложка новости через `absUrl()`, фолбэк — `https://jazzcollege48.ru/og-image.png` (файл теперь существует, генерируется при сборке), `og:site_name` = бренд, `og:type` (`article` для новостей), `article:published_time`. Тот же блок в [`index.html`](../index.html) для главной. |
| 🟠 High | `Helmet` за `loading`-гардом | [`NewsPage.tsx`](../src/pages/NewsPage.tsx):95-106, [`AfishaPage.tsx`](../src/pages/AfishaPage.tsx):43-45, [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx):47-53, [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):45-51 | Мета устанавливается только после `fetch` → в первоначальном HTML (то, что видят роботы без JS) — title главной. Это же ломает будущий пререндер, если данные грузить через `fetch` | Поднять `Helmet` над гардом (рендерить безусловно, с фолбэком). Для пререндера — читать `public/data/*.json` синхронно при сборке (`import` / `fs.readFileSync`) | **==Выполнено==** (2026-12-01, часть): `Seo` рендерится безусловно, над loading-гардом — в [`NewsPage.tsx`](../src/pages/NewsPage.tsx), [`AfishaPage.tsx`](../src/pages/AfishaPage.tsx), [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx), [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx) (описание строится из `content` через `plainText`, не из загруженных данных), в [`App.tsx`](../src/App.tsx) `Seo` главной стоит первым до секций. Осталось: синхронное чтение `public/data/*.json` при сборке для пререндера (строка 52 отчёта `01`). |
| 🟠 High | 404 в head-ресурсах | [`index.html`](../index.html) (`/favicon.svg`), `admin.html` (`/logo_minimalist.svg`), `og:image` (`/og-image.png`); [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):57 | Все три файла отсутствуют в `public/` → 404. Фавикон — сигнал бренда в выдаче Яндекса; `og:image` — превью. `NewsDetailPage.tsx:57` при отсутствии обложки подставляет `https://jazzcollege48.ru/og-image.png` → для новостей без `cover` `og:image` (и `twitter:image`) всегда 404 | Создать/положить файлы и поправить пути; favicon → `public/logo_JazzCollege48.svg` (существует); фолбэк `og:image` — на реально существующий файл. **==Выполнено==** (2026-12-01): favicon + apple-touch-icon в [`index.html`](../index.html) и [`admin.html`](../admin.html) → `/Logo/jazzcollege48_icon_192x192.png` (реальный файл, 41 КБ); создан `public/og-image.png` 1200×630 (29.8 КБ) генератором [`scripts/generate-og-image.ts`](../scripts/generate-og-image.ts), вызывается из `npm run build`/`npm run dev`; проверено — лежит в `dist/`. Осталось: фолбэк `og:image` в `NewsDetailPage.tsx:57` (см. задачу «Seo-компонент»). |
| 🟡 Medium | Индексация мусора | [`admin.html`](../admin.html), [`DaiPage.tsx`](../src/pages/DaiPage.tsx):10, [`DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx) | `admin.html` без `noindex`; `/dai` — meta «находится в разработке»; `/department` — 2 строки контента. Всё индексируется (SPA-фолбэк = 200) | `noindex, nofollow` на `/admin.html` (meta + `X-Robots-Tag` для `/admin`), `noindex` на `/dai` и `/department` до наполнения | **==Выполнено==** (2026-12-01): `noindex, nofollow, noarchive, nosnippet` в [`admin.html`](../admin.html), `noindex, follow` на [`DaiPage.tsx`](../src/pages/DaiPage.tsx) (заглушка, canonical не отдаётся); `/department` и `/videos2` удалены вместе с роутами и закрыты 301 в [`public/.htaccess`](../public/.htaccess); `/admin.html`, `/admin`, `/data/`, service-worker-файлы закрыты в [`public/robots.txt`](../public/robots.txt). |
| 🟡 Medium | description без нормализации | [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):63 `content={item.description}` (без фолбэка и климпина); генерация `description = body.slice(0, 250)` ([`src/server/utils/generate-static-data.ts`](../src/server/utils/generate-static-data.ts)) | Измерено по `public/data/news.json` (42 записи): длина `description` 0–466, медиана 448; **2 записи с пустым `description`** (`slug=detskiy-triumf-dzhaza`, `slug=detskiy-triumf-dzhaza-1783547754363`) → `meta description` пустая; **32 записи длиннее 160 символов** → поисковик обрезает ~160; обрезка по словоместу (`news.json`:40 кончается на «…своей эне», `:385` «…творч», `:406` «…госуда», `:435` «…П. П. С»); в `description` попадаются `\r\n` и эмодзи (`news.json`:40, `:543` начинается на `\n\n\n\n`) | Обрезать по границе слова до 150–160, убрать `\r\n` и эмодзи, фолбэк на `title` при пустом. Клерк уже есть в [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx):61 (`substring(0, 160)`) — унифицировать | **==Выполнено==** (2026-12-01): нормализация на стороне источника — генератор [`src/server/utils/generate-static-data.ts`](../src/server/utils/generate-static-data.ts) срезает эмодзи и `\r\n`-хвосты (`stripEmoji`) и превращает строку `"null"` в `null`; `description` формируется из `body` и больше не пустой: [`src/utils/seo.ts`](../src/utils/seo.ts) даёт `plainText()` (срезает markdown) и `clamp()` (обрезка по границе слова), а [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx) использует фолбэк на `content` и на текст-описатель. `meta description` клемпится до 160, `og:description` до 200; климпин `OrchestraPage.tsx` заменён общим `Seo`. |
| 🟡 Medium | title без климпина и с эмодзи | [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):62; [`public/data/news.json`](../public/data/news.json):38 («🎷✨ Мы вернулись!…🔥») | `{title} - Новости - JazzCollege48` без ограничения длины; эмодзи в `title` в выдаче | Клемпить title до ~60 символов; эмодзи — только в `og:title`, в `<title>` чистить | **==Выполнено==** (2026-12-01): эмодзи срезаны при генерации статики ([`generate-static-data.ts`](../src/server/utils/generate-static-data.ts) `stripEmoji` — заголовки новостей/афиши/видео, заголовки фотоальбомов; после перегенерации 0 эмодзи в `public/data/*.json`) и в [`src/data/media-manifest.json`](../src/data/media-manifest.json) — 10 полей исправлены скриптом [`scripts/strip-emoji-manifest.mjs`](../scripts/strip-emoji-manifest.mjs). `<title>` клемпится до 60 символов (`pageTitle`), тот же клемпенный текст идёт в `og:title`/`twitter:title`. Осталось: `public/data/photoalbums.json` перегенерировать (в нём эмодзи в `albumTitle`/`title` остаётся). |
| 🟡 Medium | brand-конфигурация | [`index.html`](../index.html) (`og:title`), [`vite.config.js`](../vite.config.js):42-44 | `og:title` ≠ `title`; PWA `name: "Музыкальное искусство эстрады"`, `short_name: "МИЭ"` — при установке на телефон приложение называется «МИЭ» | Один бренд-строковый набор: `site_name`, единый суффикс; `short_name` — узнаваемый |
| 🟡 Medium | домен хардкод | [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):56; [`index.html`](../index.html) (`og:url`) | Домен прописан вручную в двух местах; canonical, OG и manifest живут независимо | Общая константа `SITE_URL` (`import.meta.env.VITE_SITE_URL`), canonical из `BASE_URL + pathname` |
| 🟢 Low | `theme-color` / apple-touch-icon | [`index.html`](../index.html), [`vite.config.js`](../vite.config.js):45 | `theme-color` только в манифесте; в HTML нет → адресная строка мобильных браузеров не красится; `apple-touch-icon` нет | Добавить `<meta name="theme-color" content="#D4AF37">` и `apple-touch-icon`. **==Выполнено==** (2026-12-01): [`index.html`](../index.html):8-6 — `theme-color #D4AF37` + `apple-touch-icon` + `canonical` главной. |
| 🟢 Low | сиротские медиа-папки | `public/media/2026/2026-06-13-…-mjf2026-1783541696602/`, `2026-07-11-test*`, `2026-07-10-testovyy-dzhazovyy-ko-tsert/` | В `public/data/*.json` тестовых записей нет (`grep '"slug": ".*(test'` → 0), но файлы заливаются на сервер; при включённом `Indexes` Apache листинг директории индексируется | Удалить тестовые папки; проверить в рантайме листинг `/media/` |

## 4. Код: единый `Seo`-компонент (TypeScript/React)

```tsx
// src/constants/site.ts
export const SITE_URL = (import.meta.env.VITE_SITE_URL ?? 'https://jazzcollege48.ru').replace(/\/$/, '');

// src/utils/seo.ts
export function clamp(s: string, max: number) {
  const clean = s.replace(/\r?\n/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max).split(' ');
  return (cut.slice(0, -1).join(' ') + '…');
}

// src/components/Seo.tsx
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { SITE_URL } from '../constants/site';
import { clamp } from '../utils/seo';

type Props = { title: string; description: string; image?: string; type?: 'website' | 'article'; noindex?: boolean };

export function Seo({ title, description, image, type = 'website', noindex }: Props) {
  const { pathname } = useLocation();
  const url = `${SITE_URL}${pathname.replace(/\/$/, '') || '/'}`;
  const ogImage = image ? `https://jazzcollege48.ru${image}` : `${SITE_URL}/Logo/Logo_var_1.png`;

  return (
    <Helmet>
      <title>{clamp(title, 60)}</title>
      <meta name="description" content={clamp(description, 160)} />
      {noindex ? <meta name="robots" content="noindex, nofollow" /> : null}
      <link rel="canonical" href={url} />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="Эстрадное отделение ЛОКИ им. К.Н. Игумнова" />
      <meta property="og:locale" content="ru_RU" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={clamp(description, 200)} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={clamp(description, 200)} />
      <meta name="twitter:image" content={ogImage} />
    </Helmet>
  );
}
```

Пример для страницы без метаданных:

```tsx
// src/pages/VideosPage.tsx
import { Seo } from '../components/Seo';

// …
return (
  <div className={styles.page}>
    <Seo
      title="Видео выступлений оркестра — JazzCollege48"
      description="Концерты, фестивали и студийные записи эстрадного оркестра Липецкого областного колледжа искусств."
    />
    {/* Hero и карточки ниже — Helmet НЕ за loading-гардом */}
  </div>
);
```

**==Выполнено==** (2026-12-01, часть): шаблон применён на **всех** страницах — `Seo` рендерится первым, до loading-гарда (`const seo = …` поднят над `if (loading)` и отдаётся в обеих ветках): [`NewsPage.tsx`](../src/pages/NewsPage.tsx), [`AfishaPage.tsx`](../src/pages/AfishaPage.tsx), [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx), [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), [`VideosPage.tsx`](../src/pages/VideosPage.tsx), [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx), [`LibraryPage.tsx`](../src/pages/LibraryPage.tsx), [`DaiPage.tsx`](../src/pages/DaiPage.tsx), [`NotFoundPage.tsx`](../src/pages/NotFoundPage.tsx); для главной — в [`App.tsx`](../src/App.tsx). Мёртвые импорты `Helmet` удалены (`noUnusedLocals`, [`tsconfig.json`:15-16](../tsconfig.json)). Суффикс бренда — « | ЛОКИ им. К.Н. Игумнова», а не «— JazzCollege48» ([`src/utils/seo.ts`](../src/utils/seo.ts)).

```html
<!-- index.html: добавить -->
<meta name="theme-color" content="#D4AF37" />
<link rel="icon" href="/logo_JazzCollege48.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/Logo/jazzcollege48_icon_192x192.png" />
```

**==Выполнено==** (2026-12-01, часть): `theme-color` и `apple-touch-icon` добавлены ([`index.html`:6-7](../index.html)); favicon — `Logo/jazzcollege48_icon_192x192.png` (существующий файл). `logo_JazzCollege48.svg` (1.5 MB) из кода не подключён и удалён из `public/` и `dist/` (шаг 6 сделан), `logo_type_1.png`/`logo_type_2.png` тоже удалены. SVG-фавикон не создавался.

```html
<!-- admin.html: добавить -->
<meta name="robots" content="noindex, nofollow" />
```

**==Выполнено==** (2026-12-01): добавлено шире — `noindex, nofollow, noarchive, nosnippet` + `google notranslate` ([`admin.html`](../admin.html)).

## 5. Рантайм-проверки по этому шагу

1. `curl -s https://jazzcollege48.ru/afisha | grep -o '<title>[^<]*'` — ожидаем title главной (подтверждение: мета только после JS).
2. `curl -sI https://jazzcollege48.ru/og-image.png`, `/favicon.svg`, `/logo_minimalist.svg` — ожидаем 404.
3. `curl -s https://jazzcollege48.ru/news | grep -c canonical` → 0.
4. Превью ссылки в VK/Telegram: share `/afisha` — смотрим, какая карточка.
5. Search Console: «Дубликаты страниц», «Page indexed, content not indexed»; Яндекс.Вебмастер: «Дубли» + «Тонкий контент».
6. Screaming Frog: заголовки/описания по всем 12 URL (ищем 5 одинаковых).

---

Следующий заход — **шаг 4: семантика** (h1 по страницам, `header/nav/main/footer`, `alt` у `img`, anchor-тексты, `article`/`section`).
