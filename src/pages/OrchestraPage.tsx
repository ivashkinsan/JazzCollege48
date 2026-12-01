import { useState, useEffect } from 'react';
import styles from './OrchestraPage.module.css';
import Lightbox from '../components/Lightbox';
import { Seo } from '../components/Seo';
import { Breadcrumbs, breadcrumbJsonLd } from '../components/Breadcrumbs';
import { SITE_URL } from '../constants/site';

interface OrchestraData {
  title: string;
  description: string;
  gallery: { src: string; alt: string }[];
}

function OrchestraPage() {
  const [data, setData] = useState<OrchestraData | null>(null);
  const [loading, setLoading] = useState(true);

  // Lightbox states
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/data/orchestra.json');
        if (!response.ok) {
          throw new Error('Failed to fetch orchestra data');
        }
        const jsonData = await response.json();
        setData(jsonData);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const openLightbox = (images: string[], index: number) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const crumbs = [{ name: 'Главная', to: '/' }, { name: 'Оркестр' }];

  if (loading) {
    return (
      <div className={styles.loading}>
        <Seo
          title="Эстрадный оркестр"
          description="Студенческий эстрадный оркестр Липецкого областного колледжа искусств им. К.Н. Игумнова."
        />
        Загрузка...
      </div>
    );
  }

  if (!data) {
    return (
      <div className={styles.error}>
        <Seo
          title="Эстрадный оркестр"
          description="Студенческий эстрадный оркестр Липецкого областного колледжа искусств им. К.Н. Игумнова."
          noindex
        />
        Не удалось загрузить информацию об оркестре.
      </div>
    );
  }

  const galleryImageUrls = data.gallery.map(p => p.src);

  return (
    <div className={styles.page}>
      <Seo
        title={data.title}
        description={data.description}
        jsonLd={[breadcrumbJsonLd(crumbs, `${SITE_URL}/orchestra`)]}
      />

      <section className={styles.hero}>
        <div className="container">
          <Breadcrumbs crumbs={crumbs} />
          <h1 className={styles.title}>{data.title}</h1>
        </div>
      </section>

      <div className={`container ${styles.contentWrapper}`}>
        <section className={styles.descriptionSection}>
          <p dangerouslySetInnerHTML={{ __html: data.description }} />
        </section>

        <section className={styles.gallerySection}>
          <h2 className={styles.galleryTitle}>Галерея</h2>
          <div className={styles.galleryGrid}>
            {data.gallery.map((photo, index) => (
              <div 
                key={index} 
                className={styles.galleryItem}
                onClick={() => openLightbox(galleryImageUrls, index)}
              >
                <img src={photo.src} alt={photo.alt} width="1200" height="900" loading="lazy" decoding="async" />
                <div className={styles.overlay}><span>🔍</span></div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Lightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}

export default OrchestraPage;
