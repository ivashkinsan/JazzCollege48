import { Link } from 'react-router-dom';
import { SITE_URL } from '../constants/site';
import { breadcrumbSchema } from '../utils/schema';
import styles from './Breadcrumbs.module.css';

export type Crumb = { name: string; to?: string };

// Хлебные крошки: визуальные (навигация и «глубина» страницы) + BreadcrumbList в JSON-LD.
// Последнему элементу `to` не задаём: это текущая страница, ссылка на себя
// создала бы цикл canonical.
//
// Крошки описываем в странице один раз и используем дважды:
//   <Breadcrumbs crumbs={crumbs} />
//   <Seo … jsonLd={[breadcrumbJsonLd(crumbs, `https://jazzcollege48.ru/news/${slug}`)]} />
export function breadcrumbJsonLd(crumbs: Crumb[], currentUrl: string) {
  return breadcrumbSchema(
    crumbs.map(crumb => ({
      name: crumb.name,
      url: crumb.to ? SITE_URL + crumb.to : currentUrl,
    })),
  );
}

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const last = crumbs.length - 1;

  return (
    <nav className={styles.crumbs} aria-label="Навигация по сайту">
      {crumbs.map((crumb, i) => (
        <span key={`${crumb.name}-${i}`} className={styles.item}>
          {i < last && crumb.to ? (
            <Link to={crumb.to} className={styles.link}>
              {crumb.name}
            </Link>
          ) : (
            <span className={styles.current} aria-current="page">
              {crumb.name}
            </span>
          )}
          {i < last && <span className={styles.sep} aria-hidden="true">/</span>}
        </span>
      ))}
    </nav>
  );
}

export default Breadcrumbs;
