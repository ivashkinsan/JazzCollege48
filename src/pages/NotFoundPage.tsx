import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import styles from './NotFoundPage.module.css';

// Честная 404-страница SPA. В .htaccess отсутствующие файлы по расширению
// возвращают 404, а все «страничные» опечатки приходят сюда.
// Страница намеренно не индексируется: она не содержит контента,
// её задача — сохранить пользователя на сайте (низкий уход = меньше потерь в индексе).

const SECTIONS = [
  { to: '/news', title: 'Новости', hint: 'Концерты, конкурсы, события отделения' },
  { to: '/afisha', title: 'Афиша', hint: 'Ближайшие концерты и мастер-классы' },
  { to: '/graduates', title: 'Выпускники', hint: 'Кто окончил эстрадное отделение' },
  { to: '/achievements', title: 'Достижения', hint: 'Награды студентов и преподавателей' },
  { to: '/videos', title: 'Видео', hint: 'Выступления, записи, клипы' },
  { to: '/orchestra', title: 'Оркестр', hint: 'Эстрадный оркестр колледжа' },
  { to: '/library', title: 'Библиотека', hint: 'Материалы для занятий' },
  { to: '/dai', title: 'Поступление', hint: 'Приёмная комиссия и вступительные экзамены' },
];

function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Страница не найдена (404) — Эстрадное отделение ЛОКИ им. К.Н. Игумнова</title>
        <meta name="robots" content="noindex, follow" />
        <meta
          name="description"
          content="Запрошенная страница не найдена. Перейдите в разделы сайта: новости, афиша, выпускники, достижения, видео, оркестр, библиотека, поступление."
        />
      </Helmet>

      <section className={styles.page}>
        <div className="container">
          <p className={styles.code} aria-hidden="true">404</p>
          <h1 className={styles.title}>Страница не найдена</h1>
          <p className={styles.text}>
            Адреса, который вы открыли, на сайте нет — возможно, страницу переименовали или
            в адресе опечатка. Основные разделы вот здесь:
          </p>

          <nav className={styles.grid} aria-label="Разделы сайта">
            {SECTIONS.map((section) => (
              <Link key={section.to} to={section.to} className={styles.card}>
                <span className={styles.cardTitle}>{section.title}</span>
                <span className={styles.cardHint}>{section.hint}</span>
              </Link>
            ))}
          </nav>

          <Link to="/" className={styles.homeLink}>
            Вернуться на главную
          </Link>
        </div>
      </section>
    </>
  );
}

export default NotFoundPage;
