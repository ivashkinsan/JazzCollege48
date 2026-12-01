import type { NavigationEntry } from '../types/college';
import { asset } from '../utils/asset';
import { Link, useLocation } from 'react-router-dom';
import styles from './Footer.module.css';

import PwaInstallButton from './PwaInstallButton';

interface FooterProps {
  navigation: NavigationEntry[];
}

function isDropdown(item: NavigationEntry): item is NavigationEntry & { items: { href: string; id: string; label: string }[] } {
  return 'items' in item;
}

function Footer({ navigation }: FooterProps) {
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  // Flatten: dropdown items + regular links
  const flatLinks = navigation.flatMap(item =>
    isDropdown(item) ? item.items : [item]
  );

  const isActive = (href: string) => {
    const isAnchor = href.startsWith('#');
    return isAnchor
      ? isHomePage && location.hash === href
      : location.pathname === href;
  };

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.footerContent}>
          
          <Link to="/" className={styles.footerLogoLink}>
            <img
              src={asset('/Logo/Logo_var_1.png')}
              alt="ЛОКИ им. К.Н. Игумнова"
              className={styles.footerLogo}
              width="50"
              height="50"
            />
            <div className={styles.footerLogoText}>
              <span className={styles.footerLogoTitle}>эстрадно-джазовое отделение</span>
              <span className={styles.footerLogoSubtitle}>Липецк</span>
            </div>
          </Link>

          <nav className={styles.footerNav} aria-label="Навигация в подвале">
            {flatLinks.map((item) => {
              const isAnchor = item.href.startsWith('#');
              const href = isAnchor && !isHomePage ? `/${item.href}` : item.href;
              const active = isActive(item.href);

              return isAnchor ? (
                <a
                  key={item.id}
                  href={href}
                  className={`${styles.footerLink}${active ? ` ${styles.footerLinkActive}` : ''}`}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.id}
                  to={href}
                  className={`${styles.footerLink}${active ? ` ${styles.footerLinkActive}` : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className={styles.footerBottom}>
            <p className={styles.footerText}>© ЛОКИ им. К.Н. Игумнова, 2026. Все права защищены.</p>
            <p className={styles.footerCreator}>Разработчик: Ивашкин Александр jazzScriptDev 2026г.</p>
            <p className={styles.footerVersion}>
              Версия: {import.meta.env.VITE_APP_VERSION}
              {import.meta.env.VITE_BUILD_TIME
                ? ` · сборка ${new Date(import.meta.env.VITE_BUILD_TIME).toLocaleString('ru-RU', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`
                : ''}
            </p>
            <PwaInstallButton />
          </div>
          
        </div>
      </div>
    </footer>
  );
}

export default Footer;
