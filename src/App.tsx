import { useEffect, useState } from 'react';
import { CourseHub, readProgress, saveProgress } from './components/CourseHub';
import { IndexDrawer, type ProgressMap } from './components/IndexDrawer';
import { FilmGrain } from './components/LabPrimitives';
import { TopNav } from './components/TopNav';
import { ThemeDebug } from './components/ThemeDebug';
import { getLessons, type Lesson } from './data/courses';
import type { Lang } from './data/i18n';
import './components/courses.css';

function findLessonByHash(list: Lesson[]) {
  return list.find((lesson) => location.hash === '#course/' + lesson.id);
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem('pm.lang') === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const localizedLessons = getLessons(lang);
  const [lesson, setLesson] = useState<Lesson | undefined>(() => findLessonByHash(localizedLessons));
  const [progress, setProgress] = useState<ProgressMap>(readProgress);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paper, setPaper] = useState(() => {
    try {
      return localStorage.getItem('pm.polarity') === 'paper';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  }, [lang]);

  useEffect(() => {
    function navigate() {
      const list = getLessons(lang);
      const current = findLessonByHash(list);
      if (!current && location.hash && location.hash !== '#courses') {
        history.replaceState(history.state, '', '#courses');
      }
      const baseTitle = lang === 'en' ? 'Visualizing LLMs' : '图解大语言模型';
      document.title = (current?.title ?? baseTitle) + ' · Graphia AI';
      setLesson(current);
    }
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, [lang]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    document.body.classList.toggle('is-scroll-locked', drawerOpen);
    return () => document.body.classList.remove('is-scroll-locked');
  }, [drawerOpen]);

  const toggleTheme = () => {
    const next = !paper;
    setPaper(next);
    try {
      localStorage.setItem('pm.polarity', next ? 'paper' : 'carbon');
    } catch {
      // Keep selection in memory
    }
  };

  const toggleLang = () => {
    const next: Lang = lang === 'zh' ? 'en' : 'zh';
    setLang(next);
    try {
      localStorage.setItem('pm.lang', next);
    } catch {
      // Keep selection in memory
    }
  };

  const doneCount = localizedLessons.filter((l) => progress[l.id]?.done).length;

  return (
    <div className={`campus min-h-screen${paper ? ' paper' : ''}`}>
      <TopNav
        lang={lang}
        onToggleLang={toggleLang}
        paper={paper}
        onToggleTheme={toggleTheme}
        doneCount={doneCount}
        totalCount={localizedLessons.length}
        inLesson={Boolean(lesson)}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
      <main className="course-main">
        <CourseHub
          lang={lang}
          lesson={lesson}
          progress={progress}
          setProgress={setProgress}
          paper={paper}
        />
      </main>
      <IndexDrawer
        lang={lang}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        progress={progress}
        activeLessonId={lesson?.id}
        onResetProgress={() => setProgress({})}
      />
      <FilmGrain />
      <ThemeDebug paper={paper} />
    </div>
  );
}
