import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { LibraryLink } from '../types/college';
import styles from './LibraryPage.module.css';
import { Seo } from '../components/Seo';
import { Breadcrumbs, breadcrumbJsonLd } from '../components/Breadcrumbs';
import { SITE_URL } from '../constants/site';
import { scrollBehavior } from '../utils/motion';

function LibraryPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Все');
  const [allCategories, setAllCategories] = useState<string[]>(['Все']);
  const [links, setLinks] = useState<LibraryLink[]>([]);
  const [loading, setLoading] = useState(true);
  const contentRef = useRef<HTMLElement>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    const fetchLibraryData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/data/library.json`); // Fetch static JSON
        if (!response.ok) {
          throw new Error('Failed to fetch library data');
        }
        const fullData = await response.json(); // Get all data

        let categoriesFromData = fullData.categories || [];
        // Filter out the old category
        categoriesFromData = categoriesFromData.filter(
          (cat: string) => cat !== 'Музыканты и оркестры'
        );
        
        // On first load, also set the categories for the filter buttons
        if (allCategories.length === 1) { // Check if 'Все' is the only category
          setAllCategories(['Все', ...categoriesFromData]);
        }

        // Filter links based on selectedCategory AFTER fetching all data
        const filteredLinks = selectedCategory === 'Все'
          ? fullData.links
          : fullData.links.filter((link: LibraryLink) => link.category === selectedCategory);

        setLinks(filteredLinks || []);

      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchLibraryData();
  }, [selectedCategory]); // Re-fetch when selectedCategory changes

  useEffect(() => {
    // Don't scroll on the initial page load, only on subsequent filter clicks
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }

    // A small timeout can help ensure the DOM is updated before scrolling
    setTimeout(() => {
      contentRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    }, 100);
    
  }, [selectedCategory]);

  // Group links by category for rendering
  const groupedLinks = useMemo(() => {
    return links.reduce((acc, link) => {
      (acc[link.category] = acc[link.category] || []).push(link);
      return acc;
    }, {} as Record<string, LibraryLink[]>);
  }, [links]);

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
          <Breadcrumbs crumbs={crumbs} />
          <h1 className={styles.title}>Библиотека</h1>
          <p className={styles.subtitle}>
            Полезные ссылки на образовательные ресурсы, ноты и видео
          </p>
        </div>
      </section>

      <section className={styles.filtersSection}>
        <div className="container">
          <div className={styles.categoryFilters}>
            {allCategories.map(cat => (
              <button
                key={cat}
                className={`${styles.categoryBtn} ${selectedCategory === cat ? styles.categoryBtnActive : ''}`}
                onClick={() => setSelectedCategory(cat)}
                disabled={loading}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section ref={contentRef} className={styles.librarySection}>
        <div className="container">
          {loading ? (
            <p>Загрузка...</p>
          ) : Object.keys(groupedLinks).length > 0 ? (
            Object.entries(groupedLinks).map(([category, categoryLinks]) => (
              <div key={category} className={styles.categoryWrapper}>
                <h2 className={styles.categoryTitle}>{category}</h2>
                <ul className={styles.linksList}>
                  {categoryLinks.map((link) => (
                    <li key={link.id} className={styles.linkItem}>
                      <a href={link.url} target="_blank" rel="noopener noreferrer" className={styles.linkAnchor}>
                        <span className={styles.linkTitle}>{link.title}</span>
                        <span className={styles.linkDescription}>
                          {link.description}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <p>Нет ссылок в данной категории.</p>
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
