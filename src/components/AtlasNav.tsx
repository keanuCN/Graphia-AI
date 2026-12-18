import type { Lang } from '../data/i18n';
import { BookOpen, ChartNoAxesColumn, Film, Orbit } from 'lucide-react';

export const sections = {
  courses: { zh: '动画课程', en: 'Courses', icon: Film },
  models: { zh: '前沿模型', en: 'Models', icon: ChartNoAxesColumn },
  glossary: { zh: 'AI 词典', en: 'Glossary', icon: BookOpen },
  timeline: { zh: '发展时间轴', en: 'Timeline', icon: Orbit },
};
export type Section = keyof typeof sections;
export function AtlasNav({ lang, current }: { lang: Lang; current: Section }) {
  return (
    <nav className="atlas-nav" aria-label={lang === 'en' ? 'Explore' : '探索内容'}>
      {(Object.keys(sections) as Section[]).map((id) => {
        const { icon: Icon } = sections[id];
        return (
          <a
            key={id}
            href={'#' + id}
            aria-current={current === id ? 'page' : undefined}
            onClick={() => {
              if (location.hash === '#' + id) window.scrollTo({ top: 0 });
            }}
          >
            <Icon size={15} aria-hidden="true" />
            {sections[id][lang]}
          </a>
        );
      })}
    </nav>
  );
}
