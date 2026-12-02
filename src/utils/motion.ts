// Пользователь просит меньше движения (системная настройка) — прокрутка должна быть мгновенной.
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// behavior для scrollIntoView / scrollTo: 'auto' вместо 'smooth', если движения сокращены.
export const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth');
