import { asset } from '../utils/asset';
import styles from './Hero.module.css';

function Hero() {
  return (
    <section id="hero" className={styles.hero}>
      {/* Первый экран: картинка как &lt;img&gt; с высоким приоритетом (LCP), а не CSS-фон. */}
      <img
        className={styles.heroImage}
        src={asset('/foto/Full.png')}
        alt="Концертный зал Липецкого областного колледжа искусств им. К.Н. Игумнова"
        width="1664"
        height="928"
        fetchPriority="high"
        decoding="async"
      />
      <div className={styles.heroContent}>
        {/* <p className={styles.heroLogoText}>
          <span className={styles.heroLogoTitle}>эстрадно-джазовое отделение</span>
          <span className={styles.heroLocation}>Липецк</span>
        </p> */}
        {/* <p className={styles.heroSubtitle}>основано в 1981 году</p> */}
        <h1 className={styles.heroTitle}>
          Эстрадное отделение<br />
          <span className={styles.heroTitleAccent}>Липецкого областного колледжа искусств<br /></span>
          <span className={styles.heroTitleAccent}>им. К.Н. Игумнова</span>
        </h1>
        <p className={styles.heroDescription}>
          Готовим профессиональных музыкантов и вокалистов для работы
          в современной эстрадной индустрии
        </p>
        <p className={styles.heroInfo}>
          Специальность 53.02.02 • 3 года 10 месяцев • Очная форма<br />
          Квалификация: артист, преподаватель, руководитель эстрадного коллектива
        </p>
        <div className={styles.heroCta}>
          <a href="#admission" className={`${styles.btn} ${styles.btnPrimary}`}>Поступить</a>
          <a href="#about" className={`${styles.btn} ${styles.btnOutline}`}>Узнать больше</a>
        </div>
      </div>
    </section>
  );
}

export default Hero;

