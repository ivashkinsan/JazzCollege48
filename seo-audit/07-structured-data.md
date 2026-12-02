# Шаг 7. Структурированные данные (JSON-LD Schema.org)

## 1. Что есть сейчас

- `grep 'ld+json|schema.org|jsonld'` по всему репозиторию → **0 совпадений в `src/` и `index.html`**. Микроразметки нет ни на одной из 12 страниц, ни статической, ни генерируемой.
- Open Graph есть только на `/news/:slug` (`src/pages/NewsDetailPage.tsx`:61-79, шаг 3); `index.html`:13-24 — статические OG, не специфичные для страницы.
- `alt` есть у всех `<img>`: grep `<img\b` по `src` → **29 тегов**, `alt` у каждого (шаг 4; спорные — generic `alt` лайтбокса `:109,130`, см. `04` §6) → база для поля `image` готов. Даты в данных ISO (`news.json` — 42 поля `"date":`, `afisha.json:6` `2026-03-31`, `:27` `2026-03-06`, `videos.json` и `photoalbums.json` — `albumDate` ISO), но в разметке они обычный текст: `NewsDetailPage.tsx:85`, `VideoCard.tsx:38-42` (`toLocaleDateString('ru-RU')`, fallback «Дата не указана» `:42`); нет `<time>`, `datePublished`, `dateModified`, `startDate` → генератор схем должен читать ISO-поле, а не отформатированную строку.
- Всё, что нужно разметить, уже лежит в `public/data/*.json` с ISO-датами → маппинг в Schema.org тривиален:

| Сущность | Источник | Ключевые поля | Количество |
|---|---|---|---|
| Организация | `src/data/static/collegeInfo.ts`:4-9 | `name`, `shortName`, `address`, `phone`, `email`, `website` | 1 |
| Новости | `public/data/news.json` | `id`, `slug`, `title`, `description`, `date`, `cover`, `gallery`, `content` | 42 |
| Афиша | `public/data/afisha.json` | `id`, `slug`, `title`, `date`, `time`, `venue`, `cover` | 15 |
| Видео | `public/data/videos.json` | `id`, `title`, `description` (`null` у 5), `video_url`, `videoUrl` (дубль ключей: сервер отдаёт `video_url`, генератор маппит `videoUrl: item.video_url` — `src/server/utils/generate-static-data.ts`:101), `date` (ISO), `source` (10 `rutube`, 7 `vk`), `legacy_id`; `thumbnail` нет | 17 |
| Достижения | `public/data/achievements.json` | `title`, `student_name`, `competition`, `date`, `place`, `city`, `image` | 42 |
| Выпускники | `public/data/graduates.json` | `name`, `graduation_year`, `instrument`, `image`, `bio` | 41 |
| Оркестр | `public/data/orchestra.json`:2-11 | `title`, `description` (с `<br/>`), `gallery` (5, `alt` ✓) | 1 |
| Библиотека | `public/data/library.json`:2-30 | `links` → `title`, `description`, `url`, `category`, `city`, `details` | 445 строк |
| Фотоальбомы | `public/data/photoalbums.json` (свойства альбома: `albumId`, `albumTitle`, `albumDate` (ISO), `albumCategory`, `photos`; свойства фото: `id`, `src`, `title`) | `albumId` — единственный слаг (поля `slug`/`albumSlug` нет: grep `"slug"|"albumSlug"` → 0 совпадений); у **74 из 74** `photos[].id` = `""`; `photos[].title` в 64 из 74 совпадает с `albumTitle` | 17 альбомов / 74 фото |

## 2. Находки

| Приоритет | Область | Файл/место | Проблема | Как исправить |
|---|---|---|---|---|
| 🔴 | Организация | `index.html`:1-29, `App.tsx`:37-77 (`HomePage` без `Helmet`), `collegeInfo.ts`:4-9 | Нет `EducationalOrganization`/`WebSite`: бренд, адрес `ул. Студенческий Городок, д. 6`, телефон `+7 (4742) 41-41-71`, e-mail не передаются ни в одном канале → Яндекс не может построить карточку организации и «сущность бренда» | Статический JSON-LD в `index.html` (код 3.1) + генератор на сборке для prerender (шаг 1) — **==Выполнено==** (2026-12-01): статический `@graph` (`EducationalOrganization` + `WebSite`, `@id`-связи) вставлен в [`index.html`:31-65](../index.html) и читается без JS; данные — из [`collegeInfo.ts`](../src/data/static/collegeInfo.ts). Prerender — отдельная задача. |
| 🔴 | Новости | `NewsDetailPage.tsx`:61-79; `news.json` (`date`, `cover`) | 42 URL `/news/:slug` без `NewsArticle`: `datePublished` не передаётся, `author`/`publisher` нет, `image` (cover) не привязан. Данные чистые: измерено `ConvertFrom-Json` — 42 запись, `cover.src` есть у **42 из 42**, `gallery` непустая у 42 из 42, `cover` пустых нет → генератор может читать `item.cover.src` напрямую; страница для OG делает фолбэк `coverImage = item.cover?.src ? getVersionedAssetUrl(item.cover.src) : allImages[0]` (`:54`, галерея дедуплицирована `:53`), а `og:image` при отсутствии cover уходит на отсутствующий `/og-image.png` (`:57`, см. `03` §2) — файла нет, работает только `public/Logo/jazzcollege48_icon_192x192.png` | `NewsArticle` через `JsonLd` (код 3.3): `image` = `item.cover.src`, фолбэк на первую миниатюру галереи (та же логика, что на странице), logo-файл как резерв `og:image` — **==Выполнено==** (2026-12-01): `newsArticleSchema()` в [`src/utils/schema.ts`](../src/utils/schema.ts), 44 схемы рендерятся на `/news/:slug` ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx): `type="article"`, `published={item.date}`, `image={coverImage}`, `mainEntityOfPage`, `isPartOf`); резерв `og:image` теперь реальный файл — `public/og-image.png` генерируется на сборке ([`scripts/generate-og-image.ts`](../scripts/generate-og-image.ts)). Проверить `datePublished` валидатором (событие ≠ публикация). |
| 🔴 | Хлебные крошки | `App.tsx`:86-99 (маршруты), `NewsPage.tsx`:110-113 | Нет `BreadcrumbList` нигде; `/news/:slug` — самая глубокая страница (шаг 2) | `BreadcrumbList` (код 3.4) + визуальные крошки — **==Выполнено==** (2026-12-01): [`src/components/Breadcrumbs.tsx`](../src/components/Breadcrumbs.tsx) (визуальные крошки + `breadcrumbJsonLd()`), подключён на `/news`, `/news/:slug`, `/afisha`, `/videos`, `/graduates`, `/achievements`, `/library`, `/orchestra`; крошки рендерятся первыми внутри hero, схема уходит в `jsonLd` собственного `Seo` страницы. |
| 🟠 | Афиша | `afisha.json`:6-8, `:28-29`, `:49-50`; `Concerts.tsx`:78-79, `ConcertsPreview.tsx`:103-104 | 15 событий без `Event`. `date` ISO есть, но `venue`/`time` = `null` у 2 событий и строка `"null"` (id 14 и др.) → карточка печатает «📍 null», `location` недоступен. Отдельной страницы события нет (`App.tsx`:86-99) → `url` для Event нечем закрыть | Очистить `"null"` → `null` (админ/генерация), `Event`-массив на `/afisha` + страница `/afisha/:slug` (код 3.5) — **==Выполнено==** (часть, 2026-12-01): 16 событий рендерятся как `Event` на `/afisha` (`eventSchema()` в [`src/utils/schema.ts`](../src/utils/schema.ts), вызов в [`AfishaPage.tsx`](../src/pages/AfishaPage.tsx)); строка `"null"` гасится `clean()` → `location` = адрес отделения, `startDate` = `date` + `T`+`HH:MM` только при валидном `time`. Осталось: страница `/afisha/:slug` (роута нет), чистка `"null"` при сохранении в админе (БД). Печать «📍 null»/«🕐 null» убрана (2026-12-01) — guard `real()` в [`Concerts.tsx`](../src/components/Concerts.tsx) и [`ConcertsPreview.tsx`](../src/components/ConcertsPreview.tsx). |
| 🟠 | Видео | `videos.json`:3-11; `src/utils/videoUtils.ts`:10-12, :33; `VideoCard.tsx`:24-31 | 17 видео без `VideoObject`. `getEmbedUrl()` уже строит `embedUrl` для обоих источников: `https://rutube.ru/play/embed/<id>` (`:12`) и `https://vk.com/video_ext.php?oid=…&id=…` (`:33`); `contentUrl` = `videoUrl` (`videos.json`:10), `uploadDate` = `date` (:8). `thumbnail` в данных нет; `description: null` у 5 записей → нужен фолбэк; 3 приватные rutube-ссылки (`/video/private/<id>/?p=<token>`, `videos.json`:40,120,130) — воспроизведение embed без токена **требует проверки в рантайме** | `VideoObject` на `/videos` и `/videos2` (код 3.6) + превью-файлы при сборке (sharp, шаг 6) — **==Выполнено==** (2026-12-01): 17 объектов как `mainEntity` `CollectionPage` на `/videos` (`videoSchema()` в [`src/utils/schema.ts`](../src/utils/schema.ts), вызов в [`VideosPage.tsx`](../src/pages/VideosPage.tsx)); `embedUrl` из `getEmbedUrl()`, `contentUrl` = `videoUrl`, `uploadDate` = `date`, `description: null` → заголовок, `thumbnail` → `og-image.png`. `/videos2` удалён из кода (301 в [`public/.htaccess`](../public/.htaccess), из sitemap исключён). Осталось: проверка приватных rutube-embed в рантайме, превью при сборке. |
| 🟡 | Видео: дубли ключей и мёртвые ветки | `videos.json` (свойства: `date`, `description`, `id`, `legacy_id`, `source`, `title`, `video_url`, `videoUrl`; первый элемент `:4`, `:7`, `:10`); `src/server/utils/generate-static-data.ts`:101; `src/admin/components/AdminFormFields.tsx`:184; `src/admin/components/PreviewPane.tsx`:108; `src/admin/store.ts`:62; `scripts/db-create-videos-table.ts`:17,20; `src/utils/videoUtils.ts`:14-23, :38-42; `src/pages/VideosPage2.tsx`:10,25,61 | Каждый элемент хранит **оба ключа**: `video_url` (канонический из БД) и `videoUrl` (фронтенд) — сервер маппит `videoUrl: item.video_url` (`generate-static-data.ts:101`), форма админа пишет snake (`AdminFormFields.tsx:184` `name="video_url"`), превью маппит (`PreviewPane.tsx:108`), дефолт стора snake (`store.ts:62`), схема БД snake (`db-create-videos-table.ts:20` `video_url TEXT NOT NULL`), а фронтенд читает **только** `video.videoUrl` (`VideosPage2.tsx:10,25,61`) → лишний ключ в публичном JSON, риск расхождения при правке одного из них; `legacy_id` публичными страницами не используется. `getEmbedUrl` при неудачном `new URL()` возвращает `''` (`videoUtils.ts:38-42`) → `<iframe src="">` (`VideoCard.tsx:24-31`) без `VideoObject`. Ветки `youtube` (`:14-17`) и `yandex` (`:18-23`) в этих данных не встречаются (источники: 10 `rutube`, 7 `vk`) → мёртвый код; ветки `yandex` нет вообще в `VideosPage2.tsx:10-21` | Один ключ (`video_url` в БД/генераторе, `videoUrl` на выходе) или нормализация в генераторе; генератор `VideoObject` читает тот же ключ, что и страница; `id` из JSON — стабильный ключ `@id` схемы; фолбэк `description: null` (в коде 3.6 `videoSchema` уже принимает `description: string | null` и подставляет `v.title`); приватные токены `?p=` (`videos.json:40,120,130`) в публичном файле — индексируется ли приватный embed без токена, **требует проверки в рантайме** | **==Выполнено==** (2026-12-01, часть): генератор нормализует ключ на выходе (`videoUrl: item.video_url` в [`src/server/utils/generate-static-data.ts`](../src/server/utils/generate-static-data.ts)), `videoSchema()` читает тот же ключ, что и страница; пустой `embedUrl` больше не даёт `<iframe src="">` — в [`src/components/VideoCard.tsx`](../src/components/VideoCard.tsx) есть ветка «Не удалось загрузить видео» (стиль в CSS-модуле). `VideosPage2.tsx` удалён (301), его `legacy_id`/дубли не используются. Осталось: привести к одному ключу (`video_url` в БД), приватные rutube-embed — runtime. |
| 🟡 | Библиотека | `library.json`:2-11; `LibraryPage.tsx`:119 (`url: ""` у id 48) | Нет `CollectionPage`/`ItemList`; часть ссылок без `url` → `<a href="">` | `CollectionPage` + `ItemList`, пропускать записи с пустым `url` — **==Выполнено==** (часть, 2026-12-01): BreadcrumbList на `/library` ([`LibraryPage.tsx`](../src/pages/LibraryPage.tsx)); `CollectionPage`/`ItemList` и фильтр пустых `url` — не сделано. |
| 🟠 | Фотоальбомы | `photoalbums.json`:3,36,59,92,105,123,141,174,192,205,228,261,279,297,355,378,401 (`"albumId"`); `src/server/content/content.service.ts`:197 (`insertGalleryImageStmt.run(id, imageSrc, title)`) | 17 альбомов / 74 фото без `ImageGallery`/`ImageObject`. `photos[].id` = `""` у **74 из 74** → нет идентификатора снимка, deep-link (`/photos/<albumId>#photo-…`) невозможен; `photos[].title` в 64 из 74 = название альбома (причина видна в коде: при вставке фото подставляется `title` альбома/новости, `content.service.ts:197`) → `alt` и `ImageObject.name` не уникальны; поля `slug`/`albumSlug` в JSON нет, единственный слаг — `albumId` (с артефактами: `:141` `…-spetsial-nosti-muzykal-noe-…`, `:355` `…mel-nikova…-46`); дубль альбома `:228` vs `:279` (`albumTitle` «Детский триумф джаза» — grep → 2 совпадения, `:229`, `:280`); роута фотоальбомов нет (`App.tsx`:86-99) → `url` для схемы нечем закрыть | Страница `/photos/<albumId>` c canonical + `BreadcrumbList`, `ImageGallery` + `ImageObject` (`name`/`caption` из уникального `photos[].title`); в данных: непустые `photos[].id`, уникальные подписи, нормализация `albumId`, удаление дубля `:279` (подробно в `02` §2, `08` §4) | **Не сделано (2026-12-01)**: роута `/photos/<albumId>` нет, `ImageGallery`/`ImageObject` не добавлены, `photos[].id` пустые, дубль альбома и артефакты в `albumId` не чистили. Смежное сделано: галерея новости — `<a href>` + `<figcaption>` + `alt` с нумерацией ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), шаг 4), эмодзи из подписей срезаны ([`scripts/strip-emoji-manifest.mjs`](../scripts/strip-emoji-manifest.mjs)); `public/data/photoalbums.json` перегенерировать — эмодзи в `albumTitle`/`title` остаётся. |
| 🟡 | Достижения / выпускники | `achievements.json`:3-13; `graduates.json`:3-14 | Нет `Achievement`/`Person` (Google поддерживает слабо, Яндекс — нейтрально): `competition`, `place`, `city`, `graduation_year` не размечены | `ItemList` + `Achievement` (`/achievements`), `ItemList` + `Person` (`/graduates`) — **==Выполнено==** (2026-12-01): `achievementSchema()` и `graduateSchema()` ([`src/utils/schema.ts`](../src/utils/schema.ts)) как `mainEntity` `CollectionPage` на `/achievements` ([`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx)) и `/graduates` ([`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx)); `alumniOf` → ссылка на организацию. |
| 🟡 | Оркестр | `orchestra.json`:2-3 | Нет `PerformingGroup`; `description` содержит HTML `<br/>` → в `description` схемы попадут теги | `PerformingGroup` с очищенным текстом (функция `cleanText`, код 3.2) — **==Выполнено==** (часть, 2026-12-01): meta/OG чистятся `sanitize()`/`clamp()` ([`src/utils/seo.ts`](../src/utils/seo.ts)), `<br/>` вырезается и в `clean()` ([`src/utils/schema.ts`](../src/utils/schema.ts)); страница получила единый `Seo` + крошки ([`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx)), loading-гард после meta. `PerformingGroup` — не добавлено. |
| 🟡 | sameAs / logo | `collegeInfo.ts`:9, `Contacts.tsx`:44 (`http://lokiigumnova.gosuslugi.ru`); `public/Logo/Logo_var_1.png` (1249.2 KB) | `website` без схемы (http вместо https), logo-файлы 1.2 MB → `sameAs` и `logo` в схеме будут битыми/тяжёлыми | `sameAs` = `https://lokiigumnova.gosuslugi.ru`, `logo` = `Logo/jazzcollege48_icon_192x192.png` — **==Выполнено==** (часть, 2026-12-01): `logo` 192 px — publisher в `newsArticleSchema()`, 512 px — `logo` организации в [`index.html`:43](../index.html); тяжёлый `Logo_var_1.png` в схемах не используется. `sameAs` — **==Выполнено==** (2026-12-01): `sameAs: ["https://lokiigumnova.gosuslugi.ru"]` в `organizationSchema()` ([`src/utils/schema.ts`](../src/utils/schema.ts)) и в статическом `@graph` ([`index.html`](../index.html)), значение из `collegeInfo.ts`; ссылка в [`Contacts.tsx`:44](../src/components/Contacts.tsx) — https + `rel="noopener noreferrer"`. Социальных сетей в `collegeInfo.ts` нет, поэтому значение одно. Проверка валидатором — runtime. |
| 🟡 | SearchAction | `AfishaPage.tsx`:63-69 (поиск = state); `useSearchParams` в проекте нет (`grep useSearchParams` → 0; `VideosPage2.tsx`:17 — это `url.searchParams.get('v')`, не роутер) | `WebSite.potentialAction` = `SearchAction` невозможна: нет URL-параметра запроса | Ввести `?q=` на `/news` и `/afisha`, потом `SearchAction` (код 3.2) | **Не сделано (2026-12-01)**: поиск на `/news` и `/afisha` остался локальным state, `useSearchParams`/`?q=` не введены (правка меняет URL и поведение фильтров); `SearchAction` без URL-параметра невозможна. |
| 🟡 | CSR-разметка | `dist/index.html`:31 (пустой `#root`), loading-guard перед `Helmet` (шаг 3) | JSON-LD через `react-helmet-async` появляется только после `fetch` → в начальном HTML её нет. Яндекс (исполняет JS) прочитает, Google — медленнее, часть ботов (изображения/кэш-агрегаторы) — нет | Статический блок в `index.html` + prerender/SSG (шаг 1), генератор читает `public/data/*.json` синхронно — **==Выполнено==** (часть, 2026-12-01): статический `@graph` в [`index.html`:31-65](../index.html); на всех 9 страницах один `Seo`, meta рендерится до loading-гарда (`const seo = …` поднят над `if (loading)`). Prerender — не сделано. |
| 🟡 | articleBody | `NewsDetailPage.tsx`:97 (`<ReactMarkdown>{item.content}</ReactMarkdown>`) | Для `articleBody` нужен plain text, а не markdown | Strip markdown перед сериализацией (код 3.2) — **==Выполнено==** (2026-12-01): `plainText()` в [`src/utils/seo.ts`](../src/utils/seo.ts) (картинки убираем, ссылки → текст, разметку вырезаем), `clean()` в [`src/utils/schema.ts`](../src/utils/schema.ts) на нём; `articleBody` добавлен в `newsArticleSchema()`, тот же текст — для пустых `description` в [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx). |
| 🟢 | Положительное | ISO-даты во всех 8 JSON (шаг 1), `alt` в `orchestra.json`:5-9, `cover.src` + `gallery` (42 новости), `place`/`competition`/`city` в `achievements.json`, `getEmbedUrl` готов | Все значения для схем уже в данных — разметка = чистый маппинг, без «додумывания» | Сохранить: генератор читает JSON, не выдумывает поля — **==Выполнено==** (2026-12-01): все схемы в [`src/utils/schema.ts`](../src/utils/schema.ts) собираются только из `public/data/*.json`; ISO-даты идут как есть, `startDate` события = `date` + `time` только если `time` формата `ЧЧ:ММ`, `venue`/`time` строка `"null"` не попадает в схему, пустые поля пропускаются, `image` — из `cover`/`gallery`. Валидатор ([validator.schema.org](https://validator.schema.org)) — прогнать в рантайме. |

## 3. Код

### 3.1. Статический JSON-LD организации (главная)

`index.html` — единственный способ попасть в HTML без JS. Вставить перед `</head>`:

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": "https://jazzcollege48.ru/#org",
      "name": "Липецкий областной колледж искусств им. К.Н. Игумнова",
      "alternateName": "ЛОКИ им. К.Н. Игумнова",
      "url": "https://jazzcollege48.ru/",
      "logo": "https://jazzcollege48.ru/Logo/jazzcollege48_icon_192x192.png",
      "telephone": "+7 (4742) 41-41-71",
      "email": "jazzcollege48@yandex.ru",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Липецк",
        "addressRegion": "Липецкая область",
        "streetAddress": "ул. Студенческий Городок, д. 6",
        "addressCountry": "RU"
      },
      "sameAs": ["https://lokiigumnova.gosuslugi.ru"]
    },
    {
      "@type": "WebSite",
      "@id": "https://jazzcollege48.ru/#website",
      "url": "https://jazzcollege48.ru/",
      "name": "Эстрадное отделение ЛОКИ им. К.Н. Игумнова",
      "inLanguage": "ru",
      "publisher": { "@id": "https://jazzcollege48.ru/#org" }
    }
  ]
}
</script>
```

Поля `openingHours` и `foundingDate` в репозитории отсутствуют (`collegeInfo.ts`:4-9) — их нужно добавить вручную из документов колледжа, это не «выводится из кода».

### 3.2. Генератор схем (TypeScript)

`src/utils/schema.ts`:

```ts
const SITE = "https://jazzcollege48.ru";

/** HTML и markdown -> plain text (description/articleBody) */
export function cleanText(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/[#*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "null" из JSON (строка) -> null: afisha.json:28-29, :49-50 */
function real(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === "" || s.toLowerCase() === "null" ? null : s;
}

export const orgSchema = {
  "@type": "EducationalOrganization",
  "@id": `${SITE}/#org`,
  "name": "Липецкий областной колледж искусств им. К.Н. Игумнова",
  "url": `${SITE}/`,
  "telephone": "+7 (4742) 41-41-71",
  "email": "jazzcollege48@yandex.ru",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Липецк",
    "addressRegion": "Липецкая область",
    "streetAddress": "ул. Студенческий Городок, д. 6",
    "addressCountry": "RU",
  },
  "sameAs": ["https://lokiigumnova.gosuslugi.ru"],
};

export function newsArticle(item: { slug: string; title: string; description: string; date: string; content: string; cover: { src: string } }) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${SITE}/news/${item.slug}#article`,
    "url": `${SITE}/news/${item.slug}`,
    "headline": item.title.slice(0, 110),
    "description": cleanText(item.description).slice(0, 200),
    "image": [`${SITE}${item.cover.src}`],
    "datePublished": item.date,
    "dateModified": item.date,
    "articleSection": "Новости",
    "inLanguage": "ru",
    "author": { "@id": `${SITE}/#org` },
    "publisher": {
      "@id": `${SITE}/#org`,
      "@type": "EducationalOrganization",
      "name": "ЛОКИ им. К.Н. Игумнова",
      "logo": { "@type": "ImageObject", "url": `${SITE}/Logo/jazzcollege48_icon_192x192.png` },
    },
    "mainEntityOfPage": { "@type": "WebPage", "@id": `${SITE}/news/${item.slug}` },
    "articleBody": cleanText(item.content),
  };
}

export function eventSchema(e: { slug: string; title: string; date: string; time: unknown; venue: unknown; cover: { src: string } }) {
  const venue = real(e.venue);
  return {
    "@type": "Event",
    "@id": `${SITE}/afisha/${e.slug}`,
    "name": e.title,
    "startDate": e.date + (real(e.time) ? `T${real(e.time)}` : ""),
    "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
    "eventStatus": "https://schema.org/EventScheduled",
    "image": [`${SITE}${e.cover.src}`],
    "location": venue
      ? { "@type": "Place", "name": venue, "address": { "@type": "PostalAddress", "addressLocality": "Липецк", "addressCountry": "RU" } }
      : { "@type": "Place", "name": "Липецкий областной колледж искусств им. К.Н. Игумнова", "address": { "@type": "PostalAddress", "streetAddress": "ул. Студенческий Городок, д. 6", "addressLocality": "Липецк", "addressCountry": "RU" } },
    "organizer": { "@id": `${SITE}/#org` },
    "offers": { "@type": "Offer", "url": `${SITE}/afisha/${e.slug}`, "price": "0", "priceCurrency": "RUB", "availability": "https://schema.org/InStock" },
  };
}

export function videoSchema(v: { id: number | string; title: string; description: string | null; videoUrl: string; date: string }, embedUrl: string) {
  return {
    "@type": "VideoObject",
    "@id": `${SITE}/videos/${v.id}`,
    "name": v.title,
    "description": v.description ? cleanText(v.description) : v.title,
    "thumbnailUrl": `${SITE}/Logo/jazzcollege48_icon_512x512.png`,
    "embedUrl": embedUrl,
    "contentUrl": v.videoUrl,
    "uploadDate": v.date,
  };
}

export function breadcrumb(crumbs: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": crumbs.map((c, i) => ({ "@type": "ListItem", "position": i + 1, "name": c.name, "item": `${SITE}${c.url}` })),
  };
}

export function collectionPage(title: string, description: string, items: Array<{ name: string; url?: string; description?: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE}/library`,
    "url": `${SITE}/library`,
    "name": title,
    "description": cleanText(description),
    "isPartOf": { "@id": `${SITE}/#website` },
    "mainEntity": {
      "@type": "ItemList",
      "itemListElement": items
        .filter(i => i.url)
        .map((i, idx) => ({ "@type": "ListItem", "position": idx + 1, "item": { "@type": "WebPage", "name": i.name, "url": i.url } })),
    },
  };
}
```

### 3.3. Компонент вставки (react-helmet-async + `dangerouslySetInnerHTML`)

`src/components/JsonLd.tsx`:

```tsx
import { Helmet } from "react-helmet-async";

interface JsonLdProps { data: Record<string, unknown> | Record<string, unknown>[] }

export function JsonLd({ data }: JsonLdProps) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <Helmet>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
    </Helmet>
  );
}
```

`src/pages/NewsDetailPage.tsx` (рядом с `Helmet` из :61-79, `breadcrumb` — из шага 2):

```tsx
import { JsonLd } from "../components/JsonLd";
import { newsArticle, breadcrumb } from "../utils/schema";

<JsonLd data={newsArticle(item)} />
<JsonLd data={breadcrumb([
  { name: "Главная", url: "/" },
  { name: "Новости", url: "/news" },
  { name: item.title, url: `/news/${item.slug}` },
])} />
```

### 3.4. Афиша: список событий и страница события

`src/pages/AfishaPage.tsx` (рядом с `Helmet` из :49-52, `Concerts` из :78, :85):

```tsx
<JsonLd data={{
  "@context": "https://schema.org",
  "@type": "ItemList",
  "itemListElement": afisha.map((e, i) => ({ "@type": "ListItem", "position": i + 1, "item": eventSchema(e) })),
}} />
```

Добавить маршрут `/afisha/:slug` (`App.tsx`:86-99) и страницу `AfishaDetailPage.tsx`, где `eventSchema` + `BreadcrumbList` (Главная → Афиша → название). Иначе `url`/`offers.url` события ведут на список.

**Не сделано (2026-12-01)**: роут `/afisha/:slug` и `AfishaDetailPage.tsx` не создавались — `eventSchema(item)` вызывается **без** `slug`, поэтому `url` события указывает на `/afisha` (список) осознанно: ссылка на несуществующий роут была бы битой. `AfishaItem` в [`src/types/college.ts`](../src/types/college.ts) поля `slug` не имеет, хотя `slug` в `afisha.json` есть — страница события = отдельная задача (поле + роут + link на карточке).

Очистка данных (иначе 2 события дают «📍 null» — `Concerts.tsx`:78, :79):

```ts
// src/server/afisha/afisha.service.ts — при сохранении формы
const time = String(formData.time ?? "").trim().toLowerCase() === "null" ? null : formData.time;
const venue = String(formData.venue ?? "").trim().toLowerCase() === "null" ? null : formData.venue;
```

**==Выполнено==** (2026-12-01, часть): строка `"null"` гасится на генерации — `cleanNull()` и `item.venue === 'null' ? null : item.venue` / `item.time === 'null' ? null : item.time` в [`src/server/utils/generate-static-data.ts`](../src/server/utils/generate-static-data.ts); после перегенерации `afisha.json` строк `"null"` нет (проверено). `clean()` в [`src/utils/schema.ts`](../src/utils/schema.ts) на всякий случай вырезает и разметку, и `"null"`. Осталось: правка при сохранении формы в сервисе, печать «📍 null» в [`src/components/Concerts.tsx`](../src/components/Concerts.tsx).

### 3.5. Видео

`src/pages/VideosPage.tsx` (рядом с `h1` :60):

```tsx
<JsonLd data={{
  "@context": "https://schema.org",
  "@type": "ItemList",
  "itemListElement": videos.map((v, i) => ({
    "@type": "ListItem", "position": i + 1,
    "item": videoSchema(v, getEmbedUrl(v)),   // getEmbedUrl из src/utils/videoUtils.ts:12
  })),
}} />
```

`thumbnailUrl` в `videoSchema` (код 3.2) ссылается на иконку манифеста — в `videos.json` превью нет. Правильнее генерировать `public/videos/preview/<id>.webp` при сборке (sharp, шаг 6) и брать её; `interactionStatistic` не добавляем — счётчиков просмотра в данных нет.

**==Выполнено==** (2026-12-01, часть): `videoSchema()` берёт `thumbnailUrl` из `item.thumbnail` (в данных превью нет) и уходит на `DEFAULT_OG_IMAGE` = `https://jazzcollege48.ru/og-image.png` (файл генерируется на сборке). Превью-файлы при сборке не генерируются (WebP-конвейер, шаг 6 не сделан); `interactionStatistic` не добавлен.

`/videos2` (`VideosPage2.tsx`:102 — `h1` «Видео (v2)») — дубль `/videos` (шаг 2): схему туда не класть, только 301 + `noindex`.

### 3.6. Collection-страницы

```tsx
// LibraryPage.tsx
<JsonLd data={collectionPage("Библиотека материалов", "Ссылки на джазовые ресурсы, школы, конкурсы и фестивали", links)} />
// GraduatesPage.tsx
<JsonLd data={{
  "@context": "https://schema.org", "@type": "CollectionPage", "url": `${SITE}/graduates`,
  "name": "Выпускники эстрадного отделения",
  "mainEntity": { "@type": "ItemList", "itemListElement": graduates.map((g, i) => ({ "@type": "ListItem", "position": i + 1, "item": { "@type": "Person", "name": g.name, "image": `${SITE}${g.image}`, "description": `${g.instrument}, выпуск ${g.graduationYear}` } })) },
}} />
```

**==Выполнено==** (2026-12-01, часть): шаблон CollectionPage внедрён как `collectionPageSchema(name, description, path, mainEntity)` в [`src/utils/schema.ts`](../src/utils/schema.ts) — `/graduates` (42 `Person`), `/achievements` (42 `Achievement`), `/videos` (17 `VideoObject`); вызовы в [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx), [`VideosPage.tsx`](../src/pages/VideosPage.tsx). `/library` схемы не получил: ссылки внешние, `url: ""` у id 48 не фильтруется (строка 32).

## 4. Валидация

1. [validator.schema.org](https://validator.schema.org) — JSON-LD организации и одной новости.
2. [Rich Results Test](https://search.google.com/test/rich-results) — `/news/:slug` (NewsArticle), `/afisha` (Event), `/videos` (VideoObject).
3. GSC → «Расширенные результаты», «Новости», «Видео».
4. Яндекс.Вебмастер → «Структура данных»/валидатор микроразметки; «JS-рендеринг» — проверить, что Яндекс исполняет JS на `/news/:slug` (иначе JSON-LD через helmet не дойдёт).

## 5. Проверить в рантайме (по коду не доказать)

1. `curl -s https://jazzcollege48.ru/ | findstr ld+json` → сейчас 0; после правки `index.html` — блок организации должен быть в HTML без JS.
2. Счётчик событий: 15 записей `afisha.json` (`grep '^    "id":'`), из них 2 с `"time": "null"`/`"venue": "null"` (`:28-29`, `:49-50`) — реальное число «грязных» записей может измениться через админку.
3. Доступность `contentUrl` (10 rutube-ссылок и 7 vk-ссылок, `videos.json`:7; vk-якоря `:69,79,89,99,139,149,159`) и `image`-путей (`cover.src`) по HTTP — 42 новости, 15 событий.
4. Есть ли у событий `time` в формате `HH:MM` (для `startDate`) — поля `time` в данных сейчас пустые/`"null"`.
5. GSC/Вебмастер: появились ли расширенные результаты после внедрения; тип «Организация» в Knowledge Panel.
6. `NewsArticle.datePublished` vs фактическая дата публикации (в `news.json` `date` — дата события, не дата публикации на сайте: `generate-static-data.ts` не хранит `created_at`).

Итог шага: микроразметки нет вообще, при этом все нужные значения уже лежат в `public/data/*.json` с ISO-датами, `alt`, `cover` и готовым `embedUrl`. Дешёвый путь: статический `EducationalOrganization`+`WebSite` в `index.html`, `NewsArticle` на 42 новостях, `BreadcrumbList`, `Event` на афише (с очисткой `"null"`), `VideoObject` на 17 видео (10 `source: "rutube"`, 7 `source: "vk"`); Collection/Person/Achievement — второй приоритет.

**==Выполнено==** (2026-12-01, часть): «дешёвый путь» пройден — статический `@graph` (`EducationalOrganization` + `WebSite`, `sameAs`, адрес, телефон, e-mail) в [`index.html`](../index.html); `NewsArticle` + `BreadcrumbList` на 44 новостях, `Event` на 16 событиях `/afisha`, `VideoObject` на 17 видео, `CollectionPage` + `Achievement`/`Person` на `/achievements` и `/graduates`. Единая точка — [`src/components/Seo.tsx`](../src/components/Seo.tsx) + [`src/utils/schema.ts`](../src/utils/schema.ts), схемы собираются только из `public/data/*.json`. Осталось: `/afisha/:slug`, `PerformingGroup`, `SearchAction` (нужен `?q=`), превью видео, валидатор schema.org — runtime.
