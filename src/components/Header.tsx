import type { NavigationEntry, NavigationItem, NavigationDropdown } from '../types/college';
import { asset } from '../utils/asset';
import { useTheme } from '../hooks/useTheme';
import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import styles from './Header.module.css';
import MobileDropdown from './MobileDropdown';
import type { NavLinkProps } from './MobileDropdown';

interface HeaderProps {
  navigation: NavigationEntry[];
}

function isDropdown(item: NavigationEntry): item is NavigationDropdown {
  return 'items' in item && Array.isArray(item.items);
}

function Header({ navigation }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Закрываем мобильное меню при переходе на другую страницу
  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.hash]);

  // Блокируем скролл при открытом мобильном меню
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileMenuOpen]);

  const isHomePage = location.pathname === '/';

  const getLinkProps = (item: NavigationItem, mobile = false): NavLinkProps => {
    const isAnchor = item.href.startsWith('#');

    // Для якорных ссылок: на главной — #anchor, на других — /#anchor (для перехода на главную + скролл)
    // basename добавится автоматически React Router, НЕ добавляем baseName вручную!
    const to = isAnchor ? (isHomePage ? item.href : `/${item.href}`) : item.href;
    const isActive = isAnchor
      ? isHomePage && location.hash === item.href
      : location.pathname === item.href;

    const className = mobile
      ? `${styles.mobileLink}${isActive ? ` ${styles.mobileLinkActive}` : ''}`
      : `${styles.dropdownLink}${isActive ? ` ${styles.dropdownLinkActive}` : ''}`;

    return { to, className, children: item.label };
  };

  const isAnyDropdownActive = (items: NavigationEntry[]): boolean => {
    return items.some((item): boolean => {
      if (isDropdown(item)) return isAnyDropdownActive(item.items);
      const isAnchor = item.href.startsWith('#');
      return isAnchor
        ? isHomePage && location.hash === item.href
        : location.pathname === item.href;
    });
  };

  const handleMobileLinkClick = () => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
  };

  const renderNavItem = (item: NavigationEntry) => {
    if (isDropdown(item)) {
      const hasActive = isAnyDropdownActive(item.items);

      return (
        <div
          key={item.id}
          className={styles.dropdownWrapper}
          onMouseEnter={() => setOpenDropdown(item.id)}
          onMouseLeave={() => setOpenDropdown(null)}
          onFocus={() => setOpenDropdown(item.id)}
          onBlur={(e) => {
            // Фокус ушёл за пределы пункта — закрываем.
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenDropdown(null);
          }}
        >
          {item.href ? (
            <Link
              to={item.href}
              className={`${styles.dropdownTrigger}${hasActive ? ` ${styles.dropdownTriggerActive}` : ''}`}
              aria-expanded={openDropdown === item.id}
              aria-controls={`nav-menu-${item.id}`}
            >
              {item.label}
              <span className={styles.dropdownArrow} aria-hidden="true">▾</span>
            </Link>
          ) : (
            <button
              type="button"
              className={`${styles.dropdownTrigger}${hasActive ? ` ${styles.dropdownTriggerActive}` : ''}`}
              aria-expanded={openDropdown === item.id}
              aria-controls={`nav-menu-${item.id}`}
              onClick={() => setOpenDropdown(openDropdown === item.id ? null : item.id)}
            >
              {item.label}
              <span className={styles.dropdownArrow} aria-hidden="true">▾</span>
            </button>
          )}
          {/* Пункты всегда в DOM: закрытое меню скрыто через visibility, ссылки видны краулеру. */}
          <div
            id={`nav-menu-${item.id}`}
            className={`${styles.dropdownMenu}${openDropdown === item.id ? ` ${styles.dropdownMenuOpen}` : ''}`}
          >
            {item.items.map(child => {
              const props = getLinkProps(child);
              return (
                <Link key={child.id} to={props.to} className={props.className} onClick={() => setOpenDropdown(null)}>
                  {props.children}
                </Link>
              );
            })}
          </div>
        </div>
      );
    }

    // Обычная ссылка
    const linkProps = getLinkProps(item);
    return (
      <Link key={item.id} to={linkProps.to} className={linkProps.className}>
        {linkProps.children}
      </Link>
    );
  };

  // Мобильное меню: аккордеон вынесен в MobileDropdown (хук useState больше не вызывается в .map)
  const renderMobileItem = (item: NavigationEntry) => {
    if (isDropdown(item)) {
      return (
        <MobileDropdown
          key={item.id}
          item={item}
          hasActive={isAnyDropdownActive(item.items)}
          onLinkClick={handleMobileLinkClick}
          getLinkProps={getLinkProps}
        />
      );
    }

    const linkProps = getLinkProps(item, true);
    return (
      <Link key={item.id} to={linkProps.to} className={linkProps.className} onClick={handleMobileLinkClick}>
        {linkProps.children}
      </Link>
    );
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerContainer}>
        {/* Бургер-кнопка (мобильная) */}
        <button
          className={styles.burgerBtn}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          <span className={`${styles.burgerLine} ${mobileMenuOpen ? styles.burgerLineOpen1 : ''}`} />
          <span className={`${styles.burgerLine} ${mobileMenuOpen ? styles.burgerLineOpen2 : ''}`} />
          <span className={`${styles.burgerLine} ${mobileMenuOpen ? styles.burgerLineOpen3 : ''}`} />
        </button>

        <Link to="/" className={styles.headerLogo}>
          <img
            src={asset('/Logo/Logo_var_1.png')}
            alt="ЛОКИ им. К.Н. Игумнова — Эстрадное отделение"
            className={styles.headerLogoImage}
            width="52"
            height="52"
          />
          <div className={styles.headerLogoText}>
            <span className={styles.headerLogoTitle}>эстрадное отделение</span>
            <span className={styles.headerLogoSubtitle}>г.Липецк</span>
          </div>
        </Link>

        <div className={styles.headerRight}>
          {/* Десктопная навигация */}
          <nav className={styles.headerNav} aria-label="Основная навигация">
            {navigation.map(renderNavItem)}
          </nav>

          <button
            onClick={toggleTheme}
            className={styles.themeToggle}
            aria-label={`Переключить на ${theme === 'dark' ? 'светлую' : 'тёмную'} тему`}
          >
            <span className={styles.themeToggleIcon}>
              {theme === 'dark' ? '☀️' : '🌙'}
            </span>
          </button>


        </div>
      </div>

      {/* Мобильное меню */}
      <div id="mobile-menu" className={`${styles.mobileMenu}${mobileMenuOpen ? ` ${styles.mobileMenuOpen}` : ''}`}>
        <div className={styles.mobileMenuContent}>
          <nav className={styles.mobileNav} aria-label="Основная навигация">
            {navigation.map(renderMobileItem)}
          </nav>
        </div>
      </div>
    </header>
  );
}

export default Header;
