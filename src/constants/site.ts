// Единые константы сайта для мета-тегов, JSON-LD и sitemap.
// Все абсолютные URL строим от SITE_URL (canonical/OG/sitemap должны совпадать).
export const SITE_URL = 'https://jazzcollege48.ru';

// Полное имя — для JSON-LD, заголовков документов.
export const COLLEGE_FULL_NAME = 'Липецкий областной колледж искусств им. К.Н. Игумнова';

// Короткое имя — суффикс <title> и og:site_name (полное имя съедает весь лимит).
export const BRAND_SHORT = 'ЛОКИ им. К.Н. Игумнова';

export const SITE_NAME = 'Эстрадное отделение ЛОКИ им. К.Н. Игумнова';

// Единая картинка для шаринга страниц без своей обложки (генерируется при сборке).
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

// Абсолютный URL из пути внутри сайта ('/media/…/cover.jpg' → полная ссылка).
export function absUrl(path: string): string {
  if (!path) return DEFAULT_OG_IMAGE;
  if (/^https?:\/\//.test(path)) return path;
  return SITE_URL + (path.startsWith('/') ? path : `/${path}`);
}
