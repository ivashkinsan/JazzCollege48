import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, absUrl } from '../constants/site';
import { clamp, pageTitle } from '../utils/seo';

type Props = {
  // Название страницы без суффикса бренда — суффикс добавит pageTitle().
  title: string;
  // Полностью готовый <title> (главная, 404): суффикс не добавляем, только лимит 60.
  titleRaw?: string;
  description: string;
  // Обложка страницы: путь внутри сайта ('/media/…/cover.jpg') или полная ссылка.
  image?: string;
  type?: 'website' | 'article';
  // ISO-дата публикации для article:published_time (новости, события).
  published?: string;
  // Страницы-заглушки и служебные: не индексировать, по ссылкам ходить разрешаем.
  noindex?: boolean;
  // JSON-LD (шаг 7). Массив блоков — Microdata Яндекс читает лучше, чем один общий.
  jsonLd?: Record<string, unknown>[];
};

// Все мета-теги страницы в одном месте: canonical, title, description, OG, Twitter, JSON-LD.
// Рендерить ПЕРВЫМ в возвращаемом JSX — до гарда «Загрузка…», иначе робот,
// дошедший до пустого HTML, не увидит ничего.
export function Seo({ title, titleRaw, description, image, type = 'website', published, noindex, jsonLd }: Props) {
  const { pathname } = useLocation();
  // Canonical — без следа-слэша и без query-параметров (фильтры/годы = тот же контент).
  const url = `${SITE_URL}${pathname.replace(/\/+$/, '') || '/'}`;
  const ogImage = image ? absUrl(image) : DEFAULT_OG_IMAGE;
  const fullTitle = titleRaw ? clamp(titleRaw, 60) : pageTitle(title);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={clamp(description, 160)} />
      {noindex ? <meta name="robots" content="noindex, follow" /> : null}
      <link rel="canonical" href={url} />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="ru_RU" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={clamp(description, 200)} />
      <meta property="og:image" content={ogImage} />
      {published ? <meta property="article:published_time" content={published} /> : null}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={clamp(description, 200)} />
      <meta name="twitter:image" content={ogImage} />

      {jsonLd?.map((block, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(block)}
        </script>
      ))}
    </Helmet>
  );
}

export default Seo;
