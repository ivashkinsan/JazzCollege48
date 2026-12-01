import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { NavigationDropdown, NavigationItem } from '../types/college';
import styles from './Header.module.css';

/** Ссылка, которую умеет строить Header: маршрут + класс + текст. */
export interface NavLinkProps {
  to: string;
  className: string;
  children: string;
}

interface MobileDropdownProps {
  item: NavigationDropdown;
  hasActive: boolean;
  onLinkClick: () => void;
  getLinkProps: (item: NavigationItem, mobile?: boolean) => NavLinkProps;
}

/**
 * Аккордеон в мобильном меню.
 * Ссылки всегда в DOM: закрытое меню скрыто через visibility (не видно, не в фокусе),
 * поэтому краулер и Яндекс видят все ссылки раздела даже без клика.
 */
function MobileDropdown({ item, hasActive, onLinkClick, getLinkProps }: MobileDropdownProps) {
  const [open, setOpen] = useState(false);
  const menuId = `mobile-menu-${item.id}`;

  return (
    <div className={styles.mobileDropdown}>
      <button
        type="button"
        className={`${styles.mobileDropdownTrigger}${hasActive ? ` ${styles.mobileDropdownTriggerActive}` : ''}`}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={menuId}
      >
        {item.label}
        <span className={`${styles.mobileArrow}${open ? ` ${styles.mobileArrowOpen}` : ''}`} aria-hidden="true">
          ▾
        </span>
      </button>

      <div id={menuId} className={`${styles.mobileDropdownMenu}${open ? ` ${styles.mobileDropdownMenuOpen}` : ''}`}>
        {item.items.map(child => {
          const props = getLinkProps(child, true);
          return (
            <Link key={child.id} to={props.to} className={props.className} onClick={onLinkClick}>
              {props.children}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default MobileDropdown;
