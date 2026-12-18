import { useEffect, useState } from 'react';
import { CourseHub, readProgress, saveProgress } from './components/CourseHub';
import { IndexDrawer, type ProgressMap } from './components/IndexDrawer';
import { FilmGrain } from './components/LabPrimitives';
import { TopNav } from './components/TopNav';
import { lessons } from './data/courses';
import './components/courses.css';

function currentLesson() {
  return lessons.find((lesson) => location.hash === '#course/' + lesson.id);
}

export default function App() {
  const [lesson, setLesson] = useState(currentLesson);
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
    function navigate() {
      const current = currentLesson();
      if (!current && location.hash && location.hash !== '#courses') {
        history.replaceState(history.state, '', '#courses');
      }
      document.title = (current?.title ?? '图解大语言模型') + ' · Graphia AI';
      setLesson(current);
      window.scrollTo(0, 0);
    }
    navigate();
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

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

  const doneCount = lessons.filter((l) => progress[l.id]?.done).length;

  return (
    <div className={`campus min-h-screen${paper ? ' paper' : ''}`}>
      <TopNav
        paper={paper}
        onToggleTheme={toggleTheme}
        doneCount={doneCount}
        totalCount={lessons.length}
        inLesson={Boolean(lesson)}
        onOpenDrawer={() => setDrawerOpen(true)}
      />
      <main className="course-main">
        <CourseHub
          lesson={lesson}
          progress={progress}
          setProgress={setProgress}
          paper={paper}
        />
      </main>
      <IndexDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        progress={progress}
        activeLessonId={lesson?.id}
        onResetProgress={() => setProgress({})}
      />
      <FilmGrain />
    </div>
  );
}
