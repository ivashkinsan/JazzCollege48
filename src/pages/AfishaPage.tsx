import { useState, useEffect } from 'react';
import { loadAfisha } from '../data';
import type { AfishaItem } from '../types/college';
import Concerts from '../components/Concerts';
import styles from './AfishaPage.module.css'; // Assuming we'll create this CSS module
import { searchAfisha } from '../utils/search';
import { Seo } from '../components/Seo';
import { Breadcrumbs, breadcrumbJsonLd } from '../components/Breadcrumbs';
import { collectionPageSchema, eventSchema } from '../utils/schema';
import { SITE_URL } from '../constants/site';

function AfishaPage() {
  const [allAfisha, setAllAfisha] = useState<AfishaItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [upcomingAfisha, setUpcomingAfisha] = useState<AfishaItem[]>([]);
  const [pastAfisha, setPastAfisha] = useState<AfishaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAfisha().then((data) => {
      setAllAfisha(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const filteredAfisha = searchAfisha(searchQuery, allAfisha);
    const now = new Date();
    
    const upcoming = filteredAfisha
      .filter(item => new Date(item.date) >= now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const past = filteredAfisha
      .filter(item => new Date(item.date) < now)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    setUpcomingAfisha(upcoming);
    setPastAfisha(past);
  }, [searchQuery, allAfisha]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  const crumbs = [{ name: 'Главная', to: '/' }, { name: 'Афиша' }];
  const seo = (
    <Seo
      title="Афиша"
      description="Предстоящие и прошедшие концерты, мастер-классы и события эстрадного отделения Липецкого областного колледжа искусств им. К.Н. Игумнова."
      jsonLd={[
        collectionPageSchema(
          'Афиша эстрадного отделения',
          'Концерты, джем-сейшены и мастер-классы студенческого джазового оркестра ЛОКИ им. К.Н. Игумнова.',
          '/afisha',
          allAfisha.map(item => eventSchema(item)),
        ),
        breadcrumbJsonLd(crumbs, `${SITE_URL}/afisha`),
      ]}
    />
  );

  if (loading) {
    return (
      <div className={styles.page}>
        {seo}
        <div className="container">Загрузка афиш...</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {seo}
      <section className={styles.hero}>
        <div className="container">
          <Breadcrumbs crumbs={crumbs} />
          <p className={styles.subtitle}>Афиша</p>
          <h1 className={styles.title}>Анонсы концертов и мероприятий</h1>
        </div>
      </section>

      <section className={styles.searchSection}>
        <div className="container">
          <input
            type="text"
            placeholder="Поиск событий..."
            value={searchQuery}
            onChange={handleSearchChange}
            className={styles.searchInput}
          />
        </div>
      </section>
      
      <section className={styles.eventsSection}>
        <div className="container">
          {upcomingAfisha.length > 0 && (
            <div className={styles.categoryBlock}>
              <h3 className={styles.categoryTitle}>Предстоящие события</h3>
              <Concerts concerts={upcomingAfisha} />
            </div>
          )}

          {pastAfisha.length > 0 && (
            <div className={styles.categoryBlock}>
              <h3 className={styles.categoryTitle}>Прошедшие события</h3>
              <Concerts concerts={pastAfisha} />
            </div>
          )}

          {upcomingAfisha.length === 0 && pastAfisha.length === 0 && (
            <p>Нет доступных событий.</p>
          )}
        </div>
      </section>
    </div>
  );
}

export default AfishaPage;
