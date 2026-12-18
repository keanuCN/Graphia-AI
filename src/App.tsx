import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { CourseHub, readProgress, saveProgress } from './components/CourseHub';
import { IndexDrawer, type ProgressMap } from './components/IndexDrawer';
import { FilmGrain } from './components/LabPrimitives';
import { TopNav } from './components/TopNav';
import { ThemeDebug } from './components/ThemeDebug';
import { getLessons } from './data/courses';
import { UI_COPY, type Lang } from './data/i18n';
import './components/courses.css';
import './components/atlas.css';
import { sections, type Section } from './components/AtlasNav';

const Models = lazy(() => import('./components/Models').then((m) => ({ default: m.Models })));
const Glossary = lazy(() => import('./components/Glossary').then((m) => ({ default: m.Glossary })));
const Timeline = lazy(() => import('./components/Timeline').then((m) => ({ default: m.Timeline })));

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem('pm.lang') === 'en' ? 'en' : 'zh';
    } catch {
      return 'zh';
    }
  });

  const localizedLessons = getLessons(lang);
  const [hash, setHash] = useState(() => location.hash);
  const [page, slug] = hash.slice(1).split('/');
  const section: Section = page === 'models' || page === 'glossary' || page === 'timeline' ? page : 'courses';
  const lesson = page === 'course' ? localizedLessons.find((l) => l.id === slug) : undefined;
  const title =
    section === 'courses'
      ? UI_COPY[lang].heroTitle
      : section === 'timeline'
        ? lang === 'en'
          ? 'A history of AI'
          : 'AI 发展时间轴'
        : sections[section][lang];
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
    const navigate = () => {
      setHash(location.hash);
      setDrawerOpen(false);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useEffect(() => {
    document.title = (lesson?.title ?? title) + ' · Graphia AI';
  }, [lesson, title]);

  useLayoutEffect(() => {
    if (page === 'act-catalog') document.getElementById('act-catalog')?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [page, lesson?.id]);

  useEffect(() => {
    if (section === 'courses' && !lesson && page && page !== 'courses' && page !== 'act-catalog') {
      history.replaceState(history.state, '', '#courses');
      setHash('#courses');
    }
  }, [page, section, lesson]);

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
        section={section}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
      <main className="course-main">
        {section === 'courses' ? (
          <CourseHub
            lang={lang}
            lesson={lesson}
            progress={progress}
            setProgress={setProgress}
            paper={paper}
          />
        ) : (
          <section className={'atlas atlas--' + section}>
            <div className="atlas__mast">
              <h1>{title}</h1>
              <a href="#courses">{lang === 'en' ? '← Back to courses' : '← 返回课程'}</a>
            </div>
            <Suspense fallback={<p role="status">{lang === 'en' ? 'Loading…' : '正在加载…'}</p>}>
              {section === 'models' ? (
                <Models lang={lang} />
              ) : section === 'glossary' ? (
                <Glossary lang={lang} slug={slug} />
              ) : (
                <Timeline lang={lang} paper={paper} />
              )}
            </Suspense>
          </section>
        )}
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
