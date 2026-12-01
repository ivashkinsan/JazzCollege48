import { BRAND_SHORT } from '../constants/site';

// Убираем переносы строк и эмодзи: их не должно быть в meta description и og:*.
// Диапазон грубо покрывает эмодзи (U+1F300–U+1FAFF) и декоративные символы (U+2600–U+27BF).
export function sanitize(text: string): string {
  return text
    .replace(/\r?\n/g, ' ')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Markdown → обычный текст: картинки убираем, ссылки оставляем как текст, разметку вырезаем.
// Нужно для description, когда поле пустое, и для description в схемах.
export function plainText(text?: string | null): string {
  if (!text) return '';
  return sanitize(
    text
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^[#>]+[ \t]*/gm, '')
      .replace(/[*_`|]/g, ' '),
  );
}

// Сокращаем до лимита по границе слова, без «…».
export function clamp(text: string, max: number): string {
  const clean = sanitize(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastWord = cut.lastIndexOf(' ');
  return (lastWord > max * 0.6 ? cut.slice(0, lastWord) : cut).trim();
}

// <title> = «Название страницы | ЛОКИ им. К.Н. Игумнова», максимум 60 символов.
// Сначала режем саму название, суффикс бренда всегда остаётся целым.
export function pageTitle(base: string, max = 60): string {
  const suffix = ` | ${BRAND_SHORT}`;
  const clean = sanitize(base);
  const full = clean + suffix;
  if (full.length <= max) return full;
  return clamp(clean, max - suffix.length) + suffix;
}
