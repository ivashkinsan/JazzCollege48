import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { LibraryLink } from '../types/college';
import styles from './LibraryPage.module.css';
import { Seo } from '../components/Seo';
import { breadcrumbJsonLd } from '../components/Breadcrumbs';
import { SITE_URL } from '../constants/site';
import { scrollBehavior } from '../utils/motion';

// Старая категория, которую больше не показываем в фильтрах.
const HIDDEN_CATEGORY = 'Музыканты и оркестры';

interface LibraryData {
  links: LibraryLink[];
  categories: string[];
}

// Ссылку показываем кликабельной только если есть нормальный http(s)-url.
// Карточки конкурса без сайта (url="") рендерим как текст, чтобы href=""
// не вёл на текущую страницу.
function hasLink(url: string | null | undefined): boolean {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function LibraryPage() {
  // Данные тянем один раз при монтировании, дальше фильтруем на клиенте —
  // раньше каждый клик по категории заново грузил весь JSON.
  const [fullData, setFullData] = useState<LibraryData | null>(null);
  const [allCategories, setAllCategories] = useState<string[]>(['Все']);
  const [selectedCategory, setSelectedCategory] = useState<string>('Все');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const contentRef = useRef<HTMLElement>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    const fetchLibraryData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/data/library.json');
        if (!response.ok) {
          throw new Error('Failed to fetch library data');
        }
        const data: LibraryData = await response.json();
        const cats = (data.categories || []).filter((cat) => cat !== HIDDEN_CATEGORY);
        setFullData({ links: data.links || [], categories: cats });
        setAllCategories(['Все', ...cats]);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchLibraryData();
  }, []);

  useEffect(() => {
    // Не скроллим при первой загрузке, только при смене фильтра.
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }
    // Небольшая задержка, чтобы DOM успел обновиться.
    const t = setTimeout(() => {
      contentRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }, 100);
    return () => clearTimeout(t);
  }, [selectedCategory]);

  // Счётчик ссылок по каждой категории (по всем данным, до поиска).
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!fullData) return counts;
    for (const link of fullData.links) {
      counts[link.category] = (counts[link.category] || 0) + 1;
    }
    return counts;
  }, [fullData]);

  // Фильтрация по категории + поиску (по title/description/city/details).
  const filteredLinks = useMemo(() => {
    if (!fullData) return [];
    const q = search.trim().toLowerCase();
    return fullData.links.filter((link) => {
      if (selectedCategory !== 'Все' && link.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        (link.title || '').toLowerCase().includes(q) ||
        (link.description || '').toLowerCase().includes(q) ||
        (link.city || '').toLowerCase().includes(q) ||
        (link.details || '').toLowerCase().includes(q)
      );
    });
  }, [fullData, selectedCategory, search]);

  // Группировка по категориям для рендера.
  const groupedLinks = useMemo(() => {
    return filteredLinks.reduce((acc, link) => {
      (acc[link.category] = acc[link.category] || []).push(link);
      return acc;
    }, {} as Record<string, LibraryLink[]>);
  }, [filteredLinks]);

  const crumbs = [{ name: 'Главная', to: '/' }, { name: 'Библиотека' }];

  return (
    <div className={styles.page}>
      <Seo
        title="Библиотека"
        description="Полезные ссылки и ресурсы по джазовому образованию: видеоуроки, ноты, теория музыки, учебные материалы эстрадного отделения ЛОКИ им. К.Н. Игумнова."
        jsonLd={[breadcrumbJsonLd(crumbs, `${SITE_URL}/library`)]}
      />

      <section className={styles.hero}>
        <div className="container">
          <h1 className={styles.title}>Библиотека</h1>
          <p className={styles.subtitle}>
            Полезные ссылки на образовательные ресурсы, ноты и видео
          </p>
        </div>
      </section>

      <section className={styles.filtersSection}>
        <div className="container">
          <div className={styles.searchRow}>
            <input
              className={styles.searchInput}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по названию и описанию…"
              aria-label="Поиск по библиотеке"
              disabled={loading}
            />
            {search && (
              <button
                className={styles.searchClear}
                onClick={() => setSearch('')}
                aria-label="Сбросить поиск"
              >
                ×
              </button>
            )}
          </div>
          <div className={styles.categoryFilters}>
            {allCategories.map((cat) => {
              const count = cat === 'Все'
                ? fullData?.links.length ?? 0
                : categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  className={`${styles.categoryBtn} ${selectedCategory === cat ? styles.categoryBtnActive : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                  disabled={loading}
                >
                  {cat}
                  <span className={styles.categoryCount}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section ref={contentRef} className={styles.librarySection}>
        <div className="container">
          {loading ? (
            <p>Загрузка...</p>
          ) : Object.keys(groupedLinks).length > 0 ? (
            <>
              <p className={styles.resultsCount}>
                Найдено: {filteredLinks.length}
              </p>
              {Object.entries(groupedLinks).map(([category, categoryLinks]) => (
                <div key={category} className={styles.categoryWrapper}>
                  <h2 className={styles.categoryTitle}>{category}</h2>
                  <ul className={styles.linksList}>
                    {categoryLinks.map((link) => (
                      <li key={link.id} className={styles.linkItem}>
                        {hasLink(link.url) ? (
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.linkAnchor}
                          >
                            <span className={styles.linkTitle}>{link.title}</span>
                            {link.city && (
                              <span className={styles.linkCity}>{link.city}</span>
                            )}
                            {link.description && (
                              <span className={styles.linkDescription}>
                                {link.description}
                              </span>
                            )}
                            {link.details && (
                              <span className={styles.linkDetails}>{link.details}</span>
                            )}
                          </a>
                        ) : (
                          <div className={styles.linkCard}>
                            <span className={styles.linkTitle}>{link.title}</span>
                            {link.city && (
                              <span className={styles.linkCity}>{link.city}</span>
                            )}
                            {link.description && (
                              <span className={styles.linkDescription}>
                                {link.description}
                              </span>
                            )}
                            {link.details && (
                              <span className={styles.linkDetails}>{link.details}</span>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </>
          ) : (
            <p>Нет ссылок по заданным критериям. Попробуйте сбросить поиск или выбрать другую категорию.</p>
          )}
        </div>
      </section>

      <footer className={styles.pageFooter}>
        <div className="container">
          <Link to="/" className={styles.backLink}>
            ← На главную
          </Link>
        </div>
      </footer>
    </div>
  );
}

export default LibraryPage;
