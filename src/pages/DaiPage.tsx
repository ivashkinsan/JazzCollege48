import styles from './DaiPage.module.css';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

function DaiPage() {
  return (
    <div className={styles.page}>
      {/* Страница-заглушка: контент не готов, в индекс не просим (шаг 3). */}
      <Seo
        title="Детская академия искусств"
        titleRaw="Детская академия искусств — в разработке | ЛОКИ им. К.Н. Игумнова"
        description="Страница Детской академии искусств Липецкого областного колледжа искусств им. К.Н. Игумнова находится в разработке."
        noindex
      />
      <section className={styles.underDevelopmentSection}>
        <div className="container">
          <h1 className={styles.underDevelopmentTitle}>Детская академия искусств</h1>
          <p className={styles.underDevelopmentText}>
            Страница находится в разработке. Пожалуйста, зайдите позже.
          </p>
          <Link to="/" className={styles.backLink}>
            ← На главную
          </Link>
        </div>
      </section>
    </div>
  );
}

export default DaiPage;