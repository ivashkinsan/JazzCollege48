import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE, absUrl } from '../constants/site';
import { clamp, plainText } from './seo';
import { collegeInfo } from '../data/static';
import { getEmbedUrl } from './videoUtils';
import type { ExtendedNewsItem, AfishaItem, Video, Achievement, Graduate } from '../types/college';

// В данных time/venue бывают строкой "null" (afisha.json:28-29), description — с <br/>
// (orchestra.json:4). Один cleanText на всё: убирает псевдо-значение и разметку.
function clean(value?: string | null): string | undefined {
  const text = plainText(value?.replace(/<br\s*\/?>/gi, ' '));
  if (!text || text.toLowerCase() === 'null') return undefined;
  return text;
}

// Ссылка на организацию — переиспользуется внутри NewsArticle, CollectionPage.
const orgRef = { '@type': 'EducationalOrganization', name: collegeInfo.name, url: SITE_URL };

// Организация + сайт. Лежит на главной; Yandex строит по нему карточку организации.
export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: collegeInfo.name,
    alternateName: collegeInfo.shortName,
    url: SITE_URL,
    logo: absUrl('/Logo/jazzcollege48_icon_512x512.png'),
    image: absUrl('/og-image.png'),
    email: collegeInfo.email,
    telephone: collegeInfo.phone,
    // Официальный сайт колледжа — внешняя подпись идентичности организации.
    sameAs: [`https://${collegeInfo.website}`],
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Липецк',
      addressRegion: 'Липецкая область',
      addressCountry: 'RU',
      streetAddress: 'ул. Студенческий Городок, д. 6',
    },
  };
}

export function webSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'ru',
    publisher: orgRef,
  };
}

// Хлебные крошки: путь от главной до текущей страницы. url — абсолютный.
export function breadcrumbSchema(crumbs: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };
}

export function newsArticleSchema(item: ExtendedNewsItem, slug: string) {
  const url = `${SITE_URL}/news/${slug}`;
  const images = [item.cover?.src, ...(item.gallery?.map(p => p.src) ?? [])]
    .filter((src): src is string => Boolean(src))
    .map(absUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: clamp(item.title, 110),
    description: clamp(item.description || clean(item.content) || item.title, 200),
    // articleBody — обычный текст, не markdown (clean() вырезает разметку).
    ...(clean(item.content) ? { articleBody: clean(item.content) } : {}),
    image: images.length ? images : [DEFAULT_OG_IMAGE],
    datePublished: item.date,
    dateModified: item.date,
    inLanguage: 'ru',
    articleSection: clean(item.category) ?? 'Новости',
    author: { '@type': 'Organization', name: collegeInfo.name },
    publisher: { '@type': 'Organization', name: collegeInfo.name, url: SITE_URL, logo: absUrl('/Logo/jazzcollege48_icon_192x192.png') },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    isPartOf: webSiteSchema(),
  };
}

// Афиша: у 2 событий venue/time = "null" → место подставляем адрес отделения,
// иначе Яндекс не может построить событие.
export function eventSchema(item: AfishaItem, slug?: string) {
  const venue = clean(item.venue);
  const images = [item.cover?.src, ...(item.gallery?.map(p => p.src) ?? [])]
    .filter((src): src is string => Boolean(src))
    .map(absUrl);
  const start = item.time && /^\d{2}:\d{2}$/.test(item.time) ? `${item.date}T${item.time}` : item.date;
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: clamp(item.title, 110),
    description: clamp(clean(item.content) ?? item.title, 200),
    startDate: start,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: venue ?? 'Эстрадное отделение ЛОКИ им. К.Н. Игумнова',
      address: collegeInfo.address,
    },
    image: images.length ? images : [DEFAULT_OG_IMAGE],
    organizer: organizationSchema(),
    ...(slug ? { url: `${SITE_URL}/afisha/${slug}` } : {}),
  };
}

// Видео: 10 rutube + 7 vk, embedUrl уже строит getEmbedUrl(); thumbnail в данных нет →
// подставляем общуюbrand-картинку, без thumbnail VideoObject не проходит валидацию.
export function videoSchema(item: Video) {
  const embed = getEmbedUrl(item);
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: clamp(item.title, 110),
    description: clamp(clean(item.description) ?? item.title, 200),
    uploadDate: item.date,
    embedUrl: embed || absUrl(item.videoUrl),
    contentUrl: absUrl(item.videoUrl),
    thumbnailUrl: item.thumbnail ? [absUrl(item.thumbnail)] : [DEFAULT_OG_IMAGE],
    inLanguage: 'ru',
  };
}

// Страницы-каталоги: CollectionPage + mainEntity из карточек раздела.
export function collectionPageSchema(
  name: string,
  description: string,
  path: string,
  mainEntity: Record<string, unknown>[],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description: clamp(description, 200),
    url: SITE_URL + path,
    inLanguage: 'ru',
    isPartOf: webSiteSchema(),
    mainEntity,
  };
}

export function achievementSchema(item: Achievement) {
  return {
    '@type': 'Achievement',
    name: clamp(item.title, 110),
    description: clamp([clean(item.competition), clean(item.place), clean(item.city)].filter(Boolean).join(', '), 200),
    startDate: item.date,
    performer: item.studentName
      ? { '@type': 'Person', name: clamp(item.studentName, 60) }
      : organizationSchema(),
    ...(item.image ? { image: absUrl(item.image) } : {}),
  };
}

export function graduateSchema(item: Graduate) {
  return {
    '@type': 'Person',
    name: clamp(item.name, 60),
    jobTitle: clean(item.position),
    alumniOf: organizationSchema(),
    ...(item.instrument ? { knowsAbout: [clean(item.instrument)!] } : {}),
    ...(item.image ? { image: absUrl(item.image) } : {}),
  };
}
