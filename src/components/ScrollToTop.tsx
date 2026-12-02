import { useState, useEffect } from 'react';
import { scrollBehavior } from '../utils/motion';
import styles from './ScrollToTop.module.css';

function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 400) {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: scrollBehavior(),
    });
  };

  return (
    <button
      className={`${styles.scrollToTop} ${visible ? styles.visible : ''}`}
      onClick={scrollToTop}
      aria-label="Наверх"
    >
      ↑
    </button>
  );
}

export default ScrollToTop;
