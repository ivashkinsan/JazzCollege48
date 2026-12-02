import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { loadNews } from '../data';
import type { ExtendedNewsItem } from '../types/college';
import Lightbox from '../components/Lightbox';
import styles from './NewsDetailPage.module.css';
import { getVersionedAssetUrl } from '../utils/assetVersion';
import { Seo } from '../components/Seo';
import { Breadcrumbs, breadcrumbJsonLd } from '../components/Breadcrumbs';
import { newsArticleSchema } from '../utils/schema';
import { SITE_URL } from '../constants/site';
import { plainText } from '../utils/seo';

import ReactMarkdown from 'react-markdown';

import FloatingBackButton from '../components/FloatingBackButton';

function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [item, setItem] = useState<ExtendedNewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Lightbox states
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(false);
    loadNews().then(allNews => {
      const currentItem = allNews.find(n => n.slug === slug);
      if (currentItem) {
        setItem(currentItem);
      } else {
        setError(true);
      }
      setLoading(false);
    });
  }, [slug]);

  const openLightbox = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  if (loading) {
    return (
      <div className={styles.status}>
        <Seo
          title="Новость"
          description="Материал эстрадного отделения Липецкого областного колледжа искусств им. К.Н. Игумнова."
        />
        Загрузка...
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className={styles.status}>
        {/* Удалённая или опечатанная новость: страницу не индексируем,
            ссылку на раздел отдаём и человеку, и краулеру. */}
        <Seo
          title="Новость не найдена"
          titleRaw="Новость не найдена | ЛОКИ им. К.Н. Игумнова"
          description="Страница новости недоступна. Все события эстрадного отделения — в разделе «Новости»."
          noindex
        />
        Новость не найдена.{' '}
        <Link to="/news">Перейти ко всем новостям</Link>
      </div>
    );
  }

  const allImages = Array.from(new Set(item.gallery?.map(p => p.src) || [])).filter(Boolean).map(img => getVersionedAssetUrl(img as string));
  // Галерея на странице — первые 20 миниатюр: страница весит меньше, полный список остаётся в лайтбоксе.
  const visibleImages = allImages.slice(0, 20);
  const coverImage = item.cover?.src ? getVersionedAssetUrl(item.cover.src) : allImages[0];
  const dateStr = new Date(item.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const pageUrl = `${SITE_URL}/news/${item.slug}`;
  // У 2 новостей description пустой («»): meta не должна быть пустой, берём первые строки текста.
  const metaDescription =
    item.description?.trim() ||
    plainText(item.content) ||
    'Материал эстрадного отделения Липецкого областного колледжа искусств им. К.Н. Игумнова.';
  const crumbs = [
    { name: 'Главная', to: '/' },
    { name: 'Новости', to: '/news' },
    { name: item.title },
  ];

  return (
    <div className={styles.page}>
      <Seo
        title={item.title}
        description={metaDescription}
        image={coverImage}
        type="article"
        published={item.date}
        jsonLd={[
          newsArticleSchema(item, item.slug ?? slug!),
          breadcrumbJsonLd(crumbs, pageUrl),
        ]}
      />
      <div className="container">
        <Breadcrumbs crumbs={crumbs} />
      </div>      
      <article className={`container ${styles.articleContainer}`}>
        <header className={styles.header}>
          {item.subcategory && <p className={styles.subcategory}>{item.subcategory}</p>}
          <h1 className={styles.title}>{item.title}</h1>
          <time className={styles.date} dateTime={item.date}>{dateStr}</time>
        </header>

        {coverImage && (
          <div className={styles.coverImageWrapper} onClick={() => allImages.length > 0 && openLightbox(allImages, 0)}>
            <img
              src={coverImage}
              alt={item.title}
              className={styles.coverImage}
              width="1200"
              height="900"
              decoding="async"
            />
            <div className={styles.coverOverlay}><span>🔍</span></div>
          </div>
        )}

        {item.content && (
            <div className={styles.contentBody}>
              {/* Разметку из текста приводим к иерархии страницы: заголовки контента — не выше h3,
                  картинки с нормальным alt и ленивой загрузкой. */}
              <ReactMarkdown
                components={{
                  h1: (props) => <h3>{props.children}</h3>,
                  h2: (props) => <h3>{props.children}</h3>,
                  img: (props) => (
                    <img
                      src={props.src}
                      alt={props.alt || `${item.title} — иллюстрация`}
                      width="1200"
                      height="900"
                      loading="lazy"
                      decoding="async"
                    />
                  ),
                }}
              >
                {item.content}
              </ReactMarkdown>
            </div>
        )}

        {allImages.length > 1 && (
          <section className={styles.gallerySection}>
            <h2>Галерея</h2>
            <div className={styles.galleryGrid}>
              {visibleImages.map((src, index) => (
                // figure + ссылка на полномерное фото: картинку видит краулер, а не только JS-лайтбокс.
                <figure key={src} className={styles.galleryImageWrapper}>
                  <a
                    href={src}
                    className={styles.galleryLink}
                    onClick={(e) => {
                      e.preventDefault();
                      openLightbox(allImages, index);
                    }}
                  >
                    <img
                      src={src}
                      alt={`${item.title} — фото ${index + 1} из ${allImages.length}`}
                      className={styles.galleryImage}
                      width="800"
                      height="800"
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                  <figcaption className={styles.galleryCaption}>
                    Фото {index + 1} из {allImages.length}
                  </figcaption>
                </figure>
              ))}
            </div>
            {allImages.length > visibleImages.length && (
              <p className={styles.galleryMore}>
                Показаны первые {visibleImages.length} фото из {allImages.length} — остальные открываются в слайдшоу.
              </p>
            )}
          </section>
        )}
      </article>

      <footer className={styles.pageFooter}>
        <div className="container">
          <Link to="/news" className={styles.backLink}>← Ко всем новостям</Link>
        </div>
      </footer>

      <Lightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={item.title}
      />
      <FloatingBackButton />
    </div>
  );
}

export default NewsDetailPage;
