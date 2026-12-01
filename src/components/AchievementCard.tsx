import React from 'react';
import { getVersionedAssetUrl } from '../utils/assetVersion';
import type { Achievement } from '../types/college';
import styles from './AchievementCard.module.css';

interface AchievementCardProps {
  achievement: Achievement;
  index: number;
  onImageClick?: (index: number) => void;
}

const AchievementCard: React.FC<AchievementCardProps> = ({ achievement, index, onImageClick }) => {
  const date = new Date(achievement.date);
  const dateStr = date.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });

  const handleImageClick = () => {
    if (achievement.image && onImageClick) {
      onImageClick(index);
    }
  };

  return (
    <article className={styles.achievementCard}>
      {/* Ссылка на полномерное фото: краулер и Яндекс.Картинки видят оригинал,
          лайтбокс — усиление, а не замена ссылке. */}
      {achievement.image ? (
        <a
          href={achievement.image}
          className={styles.achievementCardImageWrapper}
          onClick={(event) => {
            event.preventDefault();
            handleImageClick();
          }}
        >
          <img 
            src={getVersionedAssetUrl(achievement.image)} 
            alt={achievement.title} 
            className={styles.achievementCardImage} 
            width="1000"
            height="1414"
            loading="lazy"
            decoding="async"
          />
          <div className={styles.overlay}><span>🔍</span></div>
          <span className={styles.achievementCardPlace}>{achievement.place}</span>
        </a>
      ) : (
        <div className={styles.achievementCardPlaceholder}>
          <span className={styles.achievementCardIcon}>🏆</span>
          <p className={styles.achievementCardHint}>Диплом</p>
        </div>
      )}
      <div className={styles.achievementCardContent}>
        <h3 className={styles.achievementCardTitle}>{achievement.title}</h3>
        {achievement.studentName && (
          <p className={styles.achievementCardStudent}>{achievement.studentName}</p>
        )}
        <p className={styles.achievementCardCompetition}>{achievement.competition}</p>
        <div className={styles.achievementCardMeta}>
          <span className={styles.achievementCardMetaPlace}>{achievement.place}</span>
          <time className={styles.achievementCardDate} dateTime={achievement.date}>{dateStr}</time>
        </div>
      </div>
    </article>
  );
};

export default AchievementCard;
