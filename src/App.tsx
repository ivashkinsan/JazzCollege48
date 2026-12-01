import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { loadNews, loadGraduates } from './data';
import { loadAchievements } from './data/achievementsLoader';
import { navigation, collegeInfo, estradaDepartment, teachers } from './data/static';
import type { ExtendedNewsItem, Graduate } from './types/college';
import Header from './components/Header';
import Footer from './components/Footer';
import Hero from './components/Hero';
import About from './components/About';
import Specialties from './components/Specialties';
import Teachers from './components/Teachers';
import AchievementsPreview from './components/AchievementsPreview';
import Graduates from './components/Graduates';
import ConcertsPreview from './components/ConcertsPreview';
import NewsPreview from './components/NewsPreview';
import Admission from './components/Admission';
import Contacts from './components/Contacts';
import GraduatesPage from './pages/GraduatesPage';
import VideosPage from './pages/VideosPage';
import DaiPage from './pages/DaiPage';
import NewsDetailPage from './pages/NewsDetailPage';
import NewsPage from './pages/NewsPage';
import AfishaPage from './pages/AfishaPage';
import LibraryPage from './pages/LibraryPage';
import AchievementsPage from './pages/AchievementsPage';
import OrchestraPage from './pages/OrchestraPage';
import NotFoundPage from './pages/NotFoundPage';
import ScrollToHash from './components/ScrollToHash';
import ScrollToTop from './components/ScrollToTop';
import ScrollToNext from './components/ScrollToNext';
import { Seo } from './components/Seo';

const baseName = import.meta.env.BASE_URL;

// Главная страница с секциями
function HomePage() {
  const [newsData, setNewsData] = useState<ExtendedNewsItem[]>([]);
  const [achievementsData, setAchievementsData] = useState<any[]>([]);
  const [graduatesData, setGraduatesData] = useState<Graduate[]>([]);

  useEffect(() => {
    let cancelled = false;
    
    // Load News
    loadNews().then((data) => {
      if (!cancelled) setNewsData(data);
    });

    // Load Achievements
    loadAchievements().then((data) => {
      if (!cancelled) setAchievementsData(data);
    });

    // Load Graduates
    loadGraduates().then((data) => {
      if (!cancelled) setGraduatesData(data);
    });

    return () => { cancelled = true; };
  }, []);

  return (
    <>
      {/* Мета-теги рендерим первыми: робот, дошедший до HTML до загрузки данных,
          должен увидеть title/description, а не пустую страницу. */}
      <Seo
        titleRaw="Эстрадный джаз в Липецке — ЛОКИ им. К.Н. Игумнова"
        title="Эстрадное отделение"
        description="Эстрадное отделение Липецкого областного колледжа искусств им. К.Н. Игумнова: обучение джазу и эстрадной музыке, студенческий джазовый оркестр, концерты, преподаватели, поступление."
      />
      <Hero />
      <About department={estradaDepartment} />
      <Specialties department={estradaDepartment} />
      <Teachers teachers={teachers} />
      <AchievementsPreview achievements={achievementsData} />
      <Graduates graduates={graduatesData} />
      <ConcertsPreview />
      <NewsPreview news={newsData} />
      <Admission collegeInfo={collegeInfo} />
      <Contacts collegeInfo={collegeInfo} />
    </>
  );
}

function App() {
  return (
    <BrowserRouter basename={baseName}>
      <ScrollToHash />
      <div className="app">
        <Header navigation={navigation} />
        <main className="main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/news/:slug" element={<NewsDetailPage />} />
            <Route path="/afisha" element={<AfishaPage />} />
            <Route path="/graduates" element={<GraduatesPage />} />
            <Route path="/dai" element={<DaiPage />} />
            <Route path="/videos" element={<VideosPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            <Route path="/orchestra" element={<OrchestraPage />} />
            {/* 301 на /videos и /orchestra лежит в public/.htaccess; сюда попадают
                только опечатки и удалённые адреса → честная 404, а не soft-404. */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer navigation={navigation} />
      </div>
      <ScrollToTop />
      <ScrollToNext />
    </BrowserRouter>
  );
}

export default App;
