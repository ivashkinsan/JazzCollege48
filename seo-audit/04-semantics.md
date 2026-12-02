# SEO-аудит. Шаг 4 — семантика и структура разметки

Дата: 2026-12-01. Шаги: [01](01-struktura-i-render.md), [02](02-routing-links.md), [03](03-meta-head.md).

## 1. Landmark-разметка (проверено по коду)

| Тег | Где | Статус |
| --- | --- | --- |
| `<header>` | [`src/components/Header.tsx`](../src/components/Header.tsx):187 | ✅ |
| `<nav>` | [`Header.tsx`](../src/components/Header.tsx):217 (десктоп), :238 (мобильный), [`Footer.tsx`](../src/components/Footer.tsx):51 | ✅ три навигационных региона |
| `<main>` | [`src/App.tsx`](../src/App.tsx):85 — оборачивает все 12 роутов | ✅ единственный на страницу |
| `<footer>` | [`Footer.tsx`](../src/components/Footer.tsx):33 + `footer.pageFooter` внутри страниц ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):115, [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx):164, [`VideosPage.tsx`](../src/pages/VideosPage.tsx):89, [`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx):90, [`LibraryPage.tsx`](../src/pages/LibraryPage.tsx):136, [`VideosPage2.tsx`](../src/pages/VideosPage2.tsx):161) | ✅ (футер страницы scoped к секции, не конфликтует с общим) |
| `<article>` | карточки новостей/концертов/преподавателей/видео/достижений: [`NewsPage.tsx`](../src/pages/NewsPage.tsx):181, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):60, [`Concerts.tsx`](../src/components/Concerts.tsx):46, [`Teachers.tsx`](../src/components/Teachers.tsx):18, [`VideoCard.tsx`](../src/components/VideoCard.tsx):22, [`AchievementCard.tsx`](../src/components/AchievementCard.tsx):23, [`Specialties.tsx`](../src/components/Specialties.tsx):19, [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):81 (весь материал статьи) | ✅ корректный выбор тега |
| `<section>` с `id`-якорями | [`Hero.tsx`](../src/components/Hero.tsx):7, [`About.tsx`](../src/components/About.tsx):11, [`Specialties.tsx`](../src/components/Specialties.tsx):12, [`Teachers.tsx`](../src/components/Teachers.tsx):10, [`Admission.tsx`](../src/components/Admission.tsx):10, [`Contacts.tsx`](../src/components/Contacts.tsx):11, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):36, [`Achievements.tsx`](../src/components/Achievements.tsx):34, [`ConcertsPreview.tsx`](../src/components/ConcertsPreview.tsx):49 | ✅ все 9 якорей из меню существуют |
| `<figure>` / `<figcaption>` | — | ❌ нет ни одного (29 картинок без подписей). **==Выполнено==** (2026-12-01, часть): `<figure>`/`<figcaption>` со ссылкой на оригинал — галерея новости ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), `.galleryImageWrapper` + `.galleryCaption`). У логотипов, иконок и портретов выпускников/преподавателей подпись не нужна — `alt` = название/имя. Осталось: фотогалерея. |

## 2. Заголовки: h1 по страницам

| Роут | h1 | Примечание |
| --- | --- | --- |
| `/` | [`Hero.tsx`](../src/components/Hero.tsx):17 «Эстрадное отделение Липецкого областного колледжа искусств им. К.Н. Игумнова» | ✅ один h1, статический (в первой краске) |
| `/news` | [`NewsPage.tsx`](../src/pages/NewsPage.tsx):116 «Новости» | ✅ (дубль `:100` — в ветке `loading`, ветки взаимоисключающие) |
| `/news/:slug` | [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):84 = `item.title` | ✅ |
| `/afisha` | ❌ **h1 нет** — заголовок секции набит как `<h2>` ([`AfishaPage.tsx`](../src/pages/AfishaPage.tsx):57 «Анонсы концертов и мероприятий») | 🟠 |
| `/graduates` | [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx):81 «Выпускники эстрадного отделения» | ✅ |
| `/dai` | [`DaiPage.tsx`](../src/pages/DaiPage.tsx):14 «Детская академия искусств» | ✅ h1, но контент «в разработке» |
| `/department` | [`DepartmentPage.tsx`](../src/pages/DepartmentPage.tsx):4 «Отделение» | ✅ — **==Выполнено==** (2026-12-01): страница удалена целиком, роут `/department` убран из [`src/App.tsx`](../src/App.tsx), 301 `/department → /orchestra` в [`public/.htaccess`](../public/.htaccess) (см. `02` §3) |
| `/videos` | [`VideosPage.tsx`](../src/pages/VideosPage.tsx):60 «Видео» | ✅ |
| `/videos2` | [`VideosPage2.tsx`](../src/pages/VideosPage2.tsx):102 «**Видео (v2)**» | 🟠 технический маркер версии в публичном заголовке — **==Выполнено==** (2026-12-01): страница удалена целиком, роут убран, 301 `/videos2 → /videos` в [`public/.htaccess`](../public/.htaccess) |
| `/library` | [`LibraryPage.tsx`](../src/pages/LibraryPage.tsx):84 «Библиотека» | ✅ |
| `/achievements` | [`AchievementsPage.tsx`](../src/pages/AchievementsPage.tsx):67 «Наши достижения» | ✅ |
| `/orchestra` | [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx):66 = `data.title` | ✅ |

Иерархия главной: h1 (Hero) → h2 секций ([`About.tsx`](../src/components/About.tsx):15, [`Specialties.tsx`](../src/components/Specialties.tsx):16, [`Teachers.tsx`](../src/components/Teachers.tsx):14, [`Admission.tsx`](../src/components/Admission.tsx):14, [`Contacts.tsx`](../src/components/Contacts.tsx):15, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):40, [`AchievementsPreview.tsx`](../src/components/AchievementsPreview.tsx):42, [`ConcertsPreview.tsx`](../src/components/ConcertsPreview.tsx):53, [`Graduates.tsx`](../src/components/Graduates.tsx):17, [`Ensembles.tsx`](../src/components/Ensembles.tsx):14) → h3/h4 внутри карточек — пропусков уровней нет.

Контактный блок: `section#contacts` (`Contacts.tsx:11`) + `h2` (`:15`), адрес со ссылкой на Яндекс.Карты (`:21-28`, `rel="noopener noreferrer"` `:24`), `mailto:` (`:38-40`), сайт колледжа по `http` (`:44`); **`tel:`-блок закомментирован** (`:30-35`) — кликабельного телефона нет. Форма: `<form>` без `action`, отправка через `fetch` ([`ContactForm.tsx`](../src/components/ContactForm.tsx):19-23), свёрнута по умолчанию (`useState(false)` `:9`, рендер при `isOpen` `:43-60`) → в первичном HTML краулер видит только кнопку; семантические типы полей корректны (`text` `:45`, `tel` `:46`, `email` `:47`, `textarea` `:48`, все `required`), honeypot `_gotcha` скрыт (`:51`). Это нормально для SEO (форма — не контент), но цель Метрики строится по клику на `button[type=submit]` (`:53`).

**==Выполнено==** (2026-12-01, часть): `tel:`-блок раскомментирован ([`Contacts.tsx`](../src/components/Contacts.tsx)) — кликабельный номер (`href` = `tel:+7(4742)41-41-71`, пробелы срезаны), иконка `📞` с `aria-hidden`; ссылка сайта с `http` → `https` (`rel="noopener noreferrer"`); `telephone` в схемах (см. [`09`](09-yandex-and-final-report.md) §1.5). Форма свёрнутая — не меняли (кнопка в первичном HTML, UX-задача); цели Метрики — доступы и рантайм.

## 3. Изображения: alt и пути

**Alt есть у всех 29 `<img>`** (`grep '<img\b'` по `src` → 29 совпадений, у каждого `alt`): обложки новостей `alt={item.title}` ([`NewsPage.tsx`](../src/pages/NewsPage.tsx):184, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):68, [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):90), галерея `alt={item.title} - фото N` ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):107), преподаватели `alt={teacher.name}` ([`Teachers.tsx`](../src/components/Teachers.tsx):22), инструменты `alt={instrument.name}` ([`Specialties.tsx`](../src/components/Specialties.tsx):60), выпускники `alt={graduate.name}` ([`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx):117, [`Graduates.tsx`](../src/components/Graduates.tsx):28), orchestra-галерея `alt={photo.alt}` ([`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx):84) — в [`public/data/orchestra.json`](../public/data/orchestra.json):5-9 `alt` заполнен осмысленными текстами, файлы `public/big_band/Big_band_*.jpg` присутствуют.

## 4. Находки

| Приоритет | Область | Файл/место | Проблема | Как исправить |
| --- | --- | --- | --- | --- |
| 🟠 High | h1 | [`src/pages/AfishaPage.tsx`](../src/pages/AfishaPage.tsx):57 | Страница афиши — единственная без `h1`: заголовок набит `<h2>`. Яндекс/Google считают `h1` основным сигналом темы страницы | `h2` → `h1`, стили через класс, не через тег. **==Выполнено==** (2026-12-01): `h2` → `h1` тем же классом `styles.title` в [`src/pages/AfishaPage.tsx`](../src/pages/AfishaPage.tsx) — единственная страница без `h1` закрыта. |
| 🟠 High | заголовок дубля | [`src/pages/VideosPage2.tsx`](../src/pages/VideosPage2.tsx):102 | `h1` = «Видео (v2)» — техническая маркировка в публичном заголовке, индексируется | Удалить маршрут и дать 301 `/videos2` → `/videos` (шаг 2, [`public/.htaccess`](../public/.htaccess)); если оставлять — `h1` = «Видео» + `noindex`. **==Выполнено==** (2026-12-01): страница и маршрут удалены (`src/pages/VideosPage2.tsx` удалён, роут убран из `App.tsx`), 301 `/videos2` → `/videos` в [`public/.htaccess`](../public/.htaccess). |
| 🟠 High | битые пути картинок | [`src/data/static/graduates.ts`](../src/data/static/graduates.ts):91, :100, :109 | Пути с кириллицей и пробелом: `asset("/vipuskniki/2026 Шишкина Варвара.jpg")`, а на диске — `2026 Shishkina Varvara.jpg`, `2026 Filatova Sofia.jpg`, `2026 Baranova Valeria.jpg` (glob `public/vipuskniki/*`). [`src/utils/asset.ts`](../src/utils/asset.ts):12 не кодирует URL → браузер запросит `%20Шишкина%20Варвара.jpg` → 404, фото выпускников не отображаются и не индексируются | Переименовать файлы в транслит (как остальные 30 в папке) и поправить 3 строки; единое правило: имена файлов — latin + дефис, без пробелов. **==Выполнено==** (2026-12-01): 3 строки переведены на фактические имена файлов — [`src/data/static/graduates.ts`](../src/data/static/graduates.ts):91, :100, :109 (`2026 Shishkina Varvara.jpg`, `2026 Filatova Sofia.jpg`, `2026 Baranova Valeria.jpg`). |
| 🟠 High | контент, которого нет в первой краске | [`src/App.tsx`](../src/App.tsx):42-61, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx), [`AchievementsPreview.tsx`](../src/components/AchievementsPreview.tsx), [`Graduates.tsx`](../src/components/Graduates.tsx) | На главной `h1` и заголовки секций статические ✅, но карточки новостей/достижений/выпускников рендерятся только после `fetch` → в HTML без JS пусто. Яндекс с вертикалью «виртуализация» такой HTML плохо индексирует | Синхронная статика при сборке (пререндер/SSG) — данные уже лежат в `public/data/*.json` на момент сборки (`src/server/utils/generate-static-data.ts` запускается до `vite build`). **Не сделано (2026-12-01)**: пререндер не подключён — `dist/index.html` по-прежнему `<div id="root">` (проверено скриптом `scripts/verify-dist.mjs`), контент появляется только после `fetch`. Сделаны обходные пути: `<noscript>` со ссылками на 8 разделов в [`index.html`](../index.html), статические `h1`/описания, JSON-LD в `index.html` + `articleBody`/`BreadcrumbList` на страницах. Осталось: пререндер 12 роутов через `react-dom/server` (главная, `/news`, `/afisha`, `/achievements`, `/graduates`, `/videos`, `/library`, `/orchestra`, `/news/:slug`) — данные для него доступны синхронно при сборке. |
| 🟡 Medium | CLS от картинок | 20+ контентных `<img>`: [`NewsPage.tsx`](../src/pages/NewsPage.tsx):184, [`NewsPreview.tsx`](../src/components/NewsPreview.tsx):68, [`Teachers.tsx`](../src/components/Teachers.tsx):22, [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx):115, [`AchievementCard.tsx`](../src/components/AchievementCard.tsx):29, [`Specialties.tsx`](../src/components/Specialties.tsx):60, [`Concerts.tsx`](../src/components/Concerts.tsx):53, [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):90, :107, [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx):84 | У всех ширину/высоту задал только логотип ([`Header.tsx`](../src/components/Header.tsx):202 `width="52" height="52"`, [`Footer.tsx`](../src/components/Footer.tsx):38 `50`, [`About.tsx`](../src/components/About.tsx):56 `120`) — контентные картинки без `width`/`height` → скачок макета при догрузке | `width`/`height` (или `aspect-ratio` в CSS-модуле) для каждой контентной картинки. **==Выполнено==** (2026-12-01): `width`/`height` + `decoding="async"` у всех контентных картинок — [`NewsPage.tsx`](../src/pages/NewsPage.tsx), [`NewsPreview.tsx`](../src/components/NewsPreview.tsx), [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx), [`Teachers.tsx`](../src/components/Teachers.tsx), [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`Graduates.tsx`](../src/components/Graduates.tsx), [`AchievementCard.tsx`](../src/components/AchievementCard.tsx), [`Specialties.tsx`](../src/components/Specialties.tsx), [`Concerts.tsx`](../src/components/Concerts.tsx), [`ConcertsPreview.tsx`](../src/components/ConcertsPreview.tsx), [`OrchestraPage.tsx`](../src/pages/OrchestraPage.tsx), [`Lightbox.tsx`](../src/components/Lightbox.tsx). Пары размеров взяты из реальных размеров файлов и пропорций CSS-коробок (`.newsCardCover` 1:1 → 800×800, 16:10 → 1280×800, `.instrumentCardImage` 16:9 → 1280×720 и т. д.), отображаемый размер не менялся. |
| 🟡 Medium | ленивая загрузка | [`Teachers.tsx`](../src/components/Teachers.tsx):22, [`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx):115, [`Graduates.tsx`](../src/components/Graduates.tsx):26, [`Lightbox.tsx`](../src/components/Lightbox.tsx):107, :127, [`VideoCard.tsx`](../src/components/VideoCard.tsx):24-31 | `loading="lazy"` есть у карточек новостей/концертов/инструментов/галереи, но нет у преподавателей, выпускников, лайтбокса и всех iframe-видео → все видео грузятся сразу | `loading="lazy"` на всё, что ниже первого экрана (обложку статьи оставить eager — она LCP). **==Выполнено==** (2026-12-01): lazy добавлен преподавателям ([`Teachers.tsx`](../src/components/Teachers.tsx)), выпускникам ([`GraduatesPage.tsx`](../src/pages/GraduatesPage.tsx), [`Graduates.tsx`](../src/components/Graduates.tsx)), лайтбоксу — большой кадр и миниатюры ([`Lightbox.tsx`](../src/components/Lightbox.tsx)), и iframe-видео ([`VideoCard.tsx`](../src/components/VideoCard.tsx)); обложка статьи осталась eager. |
| 🟡 Medium | LCP без alt | [`src/components/Hero.tsx`](../src/components/Hero.tsx):9 | Фон главной — CSS `backgroundImage` (`/foto/Full.png`), не `<img>`: нет `alt`, нет размеров, LCP считается по тексту, изображение не попадает в Яндекс.Картинки | `<img>` с `alt`, `width`/`height`, `fetchpriority="high"`; фон — через `<img>` внутри hero-контейнера. **==Выполнено==** (2026-12-01): фон заменён на `<img>` с `alt`, `width="1664" height="928"`, `fetchPriority="high"` в [`Hero.tsx`](../src/components/Hero.tsx); в [`index.html`](../index.html) — `<link rel="preload" as="image" href="/foto/Full.png" fetchpriority="high" />`. LCP переснять в рантайме. |
| 🟡 Medium | image SEO галерей | [`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):106, [`AchievementCard.tsx`](../src/components/AchievementCard.tsx):25-27 | Полноразмерные фото открываются `div onClick` → лайтбокс. Ссылки `<a href="/media/…jpg">` нет: Яндекс.Картинки видит только уменьшенные `src`, полноформатные страницы недоступны роботу | Обернуть галерею в `<a href={src}>` (или `<a>` + `figure`), лайтбокс — как усиление, не замена. **==Выполнено==** (2026-12-01, часть): галерея новости — `<a href={src}>` + `<figure>`/`<figcaption>` ([`NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx)), карточка достижения — ссылка на оригинал ([`AchievementCard.tsx`](../src/components/AchievementCard.tsx)); лайтбокс сохранён. Осталось: фотогалерея — её фронтенд-потребители удалены, данные `public/data/photoalbums.json` не перегенерируются. |
| 🟡 Medium | будущие markdown-заголовки | [`src/pages/NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx):97 `<ReactMarkdown>{item.content}</ReactMarkdown>` | Markdown из админ-панели рендерится без маппинга: `#` → `<h1>` (дубль h1 в статье), `![](url)` → `<img>` с пустым `alt`. Сейчас данных нет (`grep '\\n# \|!\['` по `public/data` → 0), риск латентный | Маппинг заголовков (h1/h2 → h3) и обязательный `alt` (см. код). **==Выполнено==** (2026-12-01): маппинг через `components` у `<ReactMarkdown>` — `h1`/`h2` → `h3`, картинкам гарантируется `alt` + `width`/`height` + lazy, [`src/pages/NewsDetailPage.tsx`](../src/pages/NewsDetailPage.tsx). |
| 🟢 Low | emoji в заголовках | [`src/components/Admission.tsx`](../src/components/Admission.tsx):70, :80, :90 (`h4` «🎤…», «🎸…», «🎵…»), [`public/data/news.json`](../public/data/news.json):38 | Эмодзи в `h4`/title: Яндекс обрезает и может отобразить квадраты в сниппете | Эмодзи — в `og:title`, в `h*`/`<title>` — текст. **==Выполнено==** (2026-12-01): эмодзи убраны из `h4` ([`Admission.tsx`](../src/components/Admission.tsx):70, :80, :90)) и из текстов, которые попадают в `h1`/meta/схемы: `stripEmoji()` и `cleanNull()` в [`src/server/utils/generate-static-data.ts`](../src/server/utils/generate-static-data.ts) (title, description, подписи галереи, строки `"null"`); после перегенерации эмодзи в заголовках/описаниях/подписях `public/data/*.json` = 0. Осталось: эмодзи в заголовках/подписях `public/data/photoalbums.json` (файл не перегенерируется, его фронтенд-потребители удалены). Эмодзи из [`src/data/media-manifest.json`](../src/data/media-manifest.json) убраны скриптом `scripts/strip-emoji-manifest.mjs` (10 полей). |
| 🟢 Low | alt лайтбокса | [`src/components/Lightbox.tsx`](../src/components/Lightbox.tsx):109, :130 | «Фото 1», «Миниатюра 1» — не описательный alt | `alt` из заголовка новости/альбома. **==Выполнено==** (2026-12-01, часть): alt большого кадра = `${title} — фото N из M` (`title` приходит из новости), миниатюры `alt=""` + `aria-label` кнопки, размеры `width`/`height` + lazy, [`Lightbox.tsx`](../src/components/Lightbox.tsx). Осталось: уникальные подписи в данных (см. строку ниже). |
| 🟢 Low | `key` вне списка | [`src/components/VideoCard.tsx`](../src/components/VideoCard.tsx):22 | `<article key={video.id}>` — `key` на корне компонента (не в `.map`) → React-предупреждение, семантически лишнее | Убрать `key` из компонента. **==Выполнено==** (2026-12-01): `key` убран, корень карточки — `styles.videoCard` без ключа ([`VideoCard.tsx`](../src/components/VideoCard.tsx):21-22). |

## 5. Код

```tsx
// 1) AfishaPage.tsx — h1 вместо h2 (:57), стили тем же классом
<section className={styles.hero}>
  <div className="container">
    <p className={styles.subtitle}>Афиша</p>
    <h1 className={styles.title}>Анонсы концертов и мероприятий</h1>
  </div>
</section>
```

```tsx
// 2) ReactMarkdown: заголовки контента не создают h1, картинкам гарантируем alt
// src/pages/NewsDetailPage.tsx
import type { Components } from 'react-markdown';

const mdComponents: Components = {
  h1: (p) => <h3 className={styles.mdHeading} {...p} />,
  h2: (p) => <h3 className={styles.mdHeading} {...p} />,
  h3: (p) => <h4 className={styles.mdSubheading} {...p} />,
  img: ({ node, ...props }) => (
    <img
      {...props}
      alt={props.alt || item.title}
      loading="lazy"
      width={props.width ?? 640}
      height={props.height ?? 480}
    />
  ),
  a: ({ node, ...props }) => (
    <a {...props} rel={/^https?:/.test(props.href ?? '') ? 'external' : undefined} />
  ),
};

<ReactMarkdown components={mdComponents}>{item.content}</ReactMarkdown>
```

```tsx
// 3) Галерея: crawlable ссылка на оригинал + figure с подписью
// src/pages/NewsDetailPage.tsx (:105-109)
{allImages.map((src, index) => (
  <figure key={src} className={styles.galleryItem}>
    <a href={src} className={styles.galleryLink} onClick={(e) => { e.preventDefault(); openLightbox(allImages, index); }}>
      <img src={src} alt={`${item.title} — фото ${index + 1}`}
           width={640} height={480} loading="lazy" />
    </a>
    <figcaption className={styles.galleryCaption}>{item.title}</figcaption>
  </figure>
))}
```

```tsx
// 4) Hero: img вместо CSS-фона (Hero.tsx:9)
<section id="hero" className={styles.hero}>
  <img className={styles.heroBg} src={asset('/foto/Full.png')}
       alt="Эстрадное отделение ЛОКИ им. К.Н. Игумнова — сцена"
       width={1920} height={1080}
       fetchPriority="high" decoding="async" />
  {/* heroContent поверх через CSS: position:absolute; inset:0 */}
</section>
```

```tsx
// 5) Контентные картинки с фиксированными размерами (пример: NewsPage.tsx:184)
<img src={coverImage} alt={item.title} width={400} height={300} loading="lazy" />
```

## 6. Доступность интерактивных контролов (проверено по коду)

**Что есть (grep `aria-` по `src`, без `.svg`): 8 атрибутов на 6 контролах** — `aria-label`: `src/components/Header.tsx:193` (бургер, меняет текст «Открыть/Закрыть меню»), `src/components/Header.tsx:224` (переключатель темы), `src/components/FloatingBackButton.tsx:30`, `src/components/ScrollToNext.tsx:48`, `src/components/ScrollToTop.tsx:31`; `aria-expanded`: `src/components/Header.tsx:194`; `aria-hidden`: `src/components/DrumSelector.tsx:95,104`. Бургер сделан корректно: `<button>` `:190-199` + `aria-label` `:193` + `aria-expanded` `:194`.

**==Выполнено==** (2026-12-01): Lightbox получил `role="dialog"` + `aria-modal="true"` + `aria-label` + `tabIndex={-1}` (`:103-111`), `aria-label` на кнопках `✕` `:114`, `‹` `:143`, `›` `:164`, миниатюры — `<button>` с `aria-label` + `aria-current` (`:146-161`), фокус в окно при открытии и возврат фокуса при закрытии (`:37-56`). После этого grep `tabIndex|onKeyDown|onKeyUp|role=` по `src` (`.tsx`) → **2 совпадения: `Lightbox.tsx:106` (`role="dialog"`) и `Lightbox.tsx:109` (`tabIndex={-1}`)**; собственной клавиатурной логики у контролов на страницах по-прежнему нет — вся она в Lightbox на уровне `document` (`:40-44`). Осталось: dropdown (`Header.tsx`) и DrumSelector.

**==Выполнено==** (2026-12-01, остаток закрыт): dropdown — `aria-expanded` + `aria-controls` на обоих trigger, открытие по `onFocus`/`onBlur` (закрытие, только когда фокус вышел за пределы пункта), `aria-label="Основная навигация"` у `<nav>`, `aria-controls="mobile-menu"` у бургера, `:focus-visible`-обводки ([`Header.tsx`](../src/components/Header.tsx), [`MobileDropdown.tsx`](../src/components/MobileDropdown.tsx), [`_header_nav.module.css`](../src/components/styles/_header_nav.module.css), [`_header_mobile.module.css`](../src/components/styles/_header_mobile.module.css)); DrumSelector — `role="listbox"` + `tabIndex={0}` + `onKeyDown` (↑/↓/Home/End) + `aria-selected` ([`DrumSelector.tsx`](../src/components/DrumSelector.tsx)). Tab-порядок и screen reader — замеры в рантайме (пикер в prod-бандле не грузится, `import.meta.env.DEV`).

| Приоритет | Область | Файл/место | Проблема | Как исправить | Пример кода |
|---|---|---|---|---|---|
| 🟡 Medium | Выпадающие меню | `src/components/Header.tsx:90`, `:141-147` | Десктопный trigger — `<button>` `:90` (фокусируется Tab), открывается только по `onMouseEnter`/`onMouseLeave` (`:87-88`); `aria-expanded`/`aria-controls` нет. Мобильный trigger — `<button>` `:141-147` c `onClick` `:143`, aria нет. В `_header_nav.module.css` нет `:focus`/`:focus-within` (grep → только `:hover` `:33,43,107,116,141,206`) | `aria-expanded` + `aria-controls` + `onFocus`/`onBlur`; открывать CSS-классом, а `visibility:hidden` снимает ссылки из tab-порядка (`_header_nav.module.css:156-158`) | код в `08` §3. **==Выполнено==** (2026-12-01): `aria-expanded` + `aria-controls` на десктопном и мобильном trigger, открытие по `onFocus`/`onBlur` (закрытие, только если фокус вышел за пределы пункта), `aria-hidden` на стрелках, `aria-label="Основная навигация"` у `<nav>` (десктоп и мобила), `aria-controls="mobile-menu"` у бургера; мобильный аккордеон вынесен в [`MobileDropdown.tsx`](../src/components/MobileDropdown.tsx) — ссылки всегда в DOM (закрытое меню скрыто `visibility`), ссылки родного пункта ведут на страницу (`href` у `NavigationDropdown` в [`navigation.ts`](../src/data/static/navigation.ts), [`college.ts`](../src/types/college.ts), [`college.d.ts`](../src/types/college.d.ts)); `:focus-visible`-обводки добавлены в [`_header_nav.module.css`](../src/components/styles/_header_nav.module.css) и [`_header_mobile.module.css`](../src/components/styles/_header_mobile.module.css). Таб-порядок проверить в рантайме. |
| 🟡 Medium | Lightbox: закрытие и стрелки | `src/components/Lightbox.tsx:94,97,124,136` | Контейнер — `<div onClick={onClose}>` `:94` без `role="dialog"`/`aria-modal`/`aria-label`; кнопки `✕` `:97`, `‹` `:124`, `›` `:136` — доступное имя из символа («знак умножения»), `aria-label` нет | `role="dialog"` + `aria-modal="true"` + `aria-label="Просмотр альбома"`, `aria-label="Закрыть"`/`"Предыдущее фото"`/`"Следующее фото"` | код ниже. **==Выполнено==** (2026-12-01): `role="dialog"` + `aria-modal` + `aria-label` (`title`-проп → «Галерея: <название>», fallback «Галерея фотографий») на контейнере `Lightbox.tsx:103-111` + `tabIndex={-1}` `:109`, фокус в окно при открытии и возврат фокуса при закрытии (`:37-56`); `aria-label` на `✕` `:114`, `‹` `:143`, `›` `:164`. Escape/←/→ уже были (`:40-44`). |
| 🟡 Medium | Lightbox: миниатюры | `src/components/Lightbox.tsx:127-133` | Миниатюры — `<img>` с `onClick` `:132`: не фокусируются (нет `tabindex`), клавиатурой перебрать нельзя; `alt` = `Миниатюра ${idx+1}` `:130` — не описание снимка; `alt` большого кадра = `Фото ${currentIndex+1}` `:109` | Обернуть в `<button>` (или `role="button"` + `tabIndex={0}` + обработчик Enter/Space), `aria-label` из `title` фото | код ниже. **==Выполнено==** (2026-12-01): миниатюры — `<button type="button" className={styles.thumbBtn} aria-label={`Фото N из M`} aria-current>` `Lightbox.tsx:146-161` (aria-label `:151`, aria-current `:152`) + внутренний `<img alt="" width={56} height={56}>` `:154-160`; Enter/Space работают нативно; `.thumbBtn` (reset) + `.thumbBtn:focus-visible` (accent-обводка) добавлены в `Lightbox.module.css` после `.thumbnailActive`. |
| 🟢 Low | Lightbox: alt | `src/components/Lightbox.tsx:109,130` | Generic `alt` («Фото 3») вместо подписи из данных; в `public/data/photoalbums.json` 64 из 74 `photos[].title` равны названию альбома → даже `title` не даёт уникальной подписи (см. `02` §2, `08` §4) | Уникальные подписи в данных + `alt={photo.title}`, `<figure>`/`<figcaption>` | код в `07` §3.4. **==Выполнено==** (2026-12-01, часть): alt большого кадра = `${title} — фото N из M` (`title` передан из `NewsDetailPage.tsx:148` = `item.title`), миниатюры `alt=""` + `aria-label` кнопки. Осталось: уникальные подписи в данных + `<figure>`/`<figcaption>`. |
| 🟡 Medium | Барабанный пикер (выбор значения) | `src/components/DrumSelector.tsx:89-105` (`<ul onWheel={handleWheel}` `:92`, `onScroll` `:93`) | Значение меняется только колесом/свайпом: у `<ul>` нет `tabIndex`, нет `onKeyDown`, нет `role="listbox"`/`option`, нет кнопок «+/−»; `aria-hidden="true"` стоит на пустых `<li>`‑пространствах `:95,104` (они не фокусируются, но пикер в целом недоступен клавиатуре и screen reader'у). Grep `tabIndex|onKeyDown|onKeyUp|role=` по всему `src` → 2 совпадения, оба в `Lightbox.tsx` (`:106` `role="dialog"`, `:109` `tabIndex={-1}`); у пикера — ни одного, то есть собственной клавиатурной поддержки у него нет | `<ul role="listbox" tabIndex={0} aria-label={label}>` + `onKeyDown` (стрелки ↑/↓, Enter), `<li role="option" aria-selected>`; или нативный `<select>` — доступность и клавиатура бесплатно | код ниже (после Lightbox). **==Выполнено==** (2026-12-01): `<ul role="listbox" tabIndex={0} aria-label={label} aria-live="polite" onKeyDown>` (↑/↓/Home/End) + `<li role="option" aria-selected>` в [`DrumSelector.tsx`](../src/components/DrumSelector.tsx); обводка `.drumList:focus-visible` в [`DrumSelector.module.css`](../src/components/DrumSelector.module.css). Клавиатуру и screen reader проверить в рантайме (в том числе пикер на телефоне). ПикерLazy и грузится только в dev (`import.meta.env.DEV`) — в prod-бандле его нет, проверять в dev-режиме. |

```tsx
// src/components/Lightbox.tsx — доступные контролы (фрагмент)
<div
  className={styles.lightbox}
  role="dialog"
  aria-modal="true"
  aria-label="Просмотр фотоальбома"
  onClick={onClose}
>
  <button className={styles.closeBtn} onClick={onClose} aria-label="Закрыть">✕</button>

  <img
    src={images[currentIndex]}
    alt={captions[currentIndex] ?? `Фото ${currentIndex + 1}`}
    width={900}
    height={600}
  />

  {images.map((img, idx) => (
    <button
      key={idx}
      className={`${styles.thumbnail} ${idx === currentIndex ? styles.thumbnailActive : ''}`}
      onClick={() => setCurrentIndex(idx)}
      aria-label={captions[idx] ?? `Фото ${idx + 1}`}
      aria-current={idx === currentIndex}
    >
      <img src={img} alt="" width={80} height={60} />
    </button>
  ))}

  <button className={styles.navBtn} onClick={goPrev} aria-label="Предыдущее фото">‹</button>
  <button className={styles.navBtn} onClick={goNext} aria-label="Следующее фото">›</button>
</div>
```

```tsx
// src/components/DrumSelector.tsx — клавиатурная доступность пикера (фрагмент)
const onKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
  if (e.key === 'ArrowUp')   { e.preventDefault(); move(-1); }   // move = существующая логика highlightedIndex
  if (e.key === 'ArrowDown') { e.preventDefault(); move(+1); }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(options[highlightedIndex]); }
};

<ul
  ref={listRef}
  className={styles.drumList}
  role="listbox"
  aria-label={label}
  tabIndex={0}
  onKeyDown={onKeyDown}
  onWheel={handleWheel}
  onScroll={handleScroll}
>
  {options.map((option, index) => (
    <li
      key={`${label}-${option}`}
      role="option"
      aria-selected={index === highlightedIndex}
      className={`${styles.drumItem} ${index === highlightedIndex ? styles.isCentered : ''}`}
    >
      {option}
    </li>
  ))}
</ul>
```

Самый простой вариант — нативный `<select>` с `<option>`: клавиатура, screen reader и мобильный пикер работают из коробки, `aria-label={label}` достаточно.

## 7. Проверить в рантайме

1. `curl -sI "https://jazzcollege48.ru/vipuskniki/2026%20%D0%A8%D0%B8%D1%88%D0%BA%D0%B8%D0%BD%D0%B0%20%D0%92%D0%B0%D1%80%D0%B2%D0%B0%D1%80%D0%B0.jpg"` → ожидаем 404; `curl -sI .../2026%20Shishkina%20Varvara.jpg` → 200.
2. Screaming Frog (с включённым rendering) → отчёт «H1» по 12 URL: `/afisha` без h1, `/videos2` с «Видео (v2)».
3. Lighthouse → «Heading elements», «Image elements do not have `[alt]`», «Images do not have explicit width and height», LCP/CLS.
4. Яндекс.Вебмастер → «Индексирование изображений», битые `/media/` и `/vipuskniki/` URL; Яндекс.Картинки по `site:jazzcollege48.ru`.
5. Lighthouse/DevTools → LCP главной (CSS-фон hero не считается картинкой).
6. «Fetch as Yandex» / «Проверка HTML-кода» для `/news/:slug` — виден ли текст статьи (markdown) без JS-рендеринга.
7. Клавиатура без мыши (DevTools → Tab по главной и `/news/:slug`): открывается ли десктопный dropdown при фокусе trigger'а (`Header.tsx:90` — `aria-expanded` нет, `onFocus` нет, в `_header_nav.module.css` нет `:focus-within`). **==Выполнено==** (2026-12-01) для Lightbox: контейнер — `role="dialog"`+`aria-modal`+`aria-label`+`tabIndex={-1}`, при открытии фокус уходит в окно и возвращается на открывший элемент (`:33-48`), миниатюры — `<button>` (Tab + Enter/Space), `aria-label="Закрыть"`/`"Предыдущее фото"`/`"Следующее фото"`. Проверить в рантайме: Tab-порядок внутри окна, обводка `.thumbBtn:focus-visible`, возврат фокуса, чтение имени окна screen reader'ом.
8. Lighthouse → «Accessibility»: `role="dialog"` у Lightbox, имена кнопок из символов, `aria-label` у миниатюр — **==Выполнено==** по коду, ждёт рантайм-замера; `role="listbox"`/`tabIndex` у `DrumSelector` (`:89-105`) — **==Выполнено==** (2026-12-01) по коду: `role="listbox"`, `tabIndex={0}`, ↑/↓/Home/End, `aria-selected` в [`DrumSelector.tsx`](../src/components/DrumSelector.tsx); компонент ленивый (dev-only), Tab-порядок и чтение screen reader'ом — рантайм.
9. Клавиатура на `DrumSelector` (Tab + стрелки ↑/↓ + Enter): меняется ли значение без колеса мыши; проверить тот же пикер на телефоне свайпом и screen reader'ом (VoiceOver/TalkBack).

---

Следующий заход — **шаг 5: robots.txt + sitemap.xml + HTTP-коды/редиректы** (в репозитории `robots.txt`/`sitemap.xml` отсутствуют, `.htaccess` даёт SPA-фолбэк = soft 404).
