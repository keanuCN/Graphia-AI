import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowRight, Search, X, Play, Lightbulb } from 'lucide-react';
import { getLessons } from '../data/courses';
import type { Lang } from '../data/i18n';
import { glossary, groups, type GlossaryEntry } from '../data/glossary';
import './glossary.css';

const bySlug = new Map(glossary.map((term) => [term.slug, term]));
const sizes = groups.map((_, i) => glossary.filter((t) => t.group === i).length);
const normalize = (text: string) =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s_./·()-]+/g, '');
const synonyms: Record<string, string> = {
  token: '分词',
  embedding: '嵌入 词嵌入 向量化',
  'ai-agent': '智能体',
  agent: 'AI-Agent',
  'scaling-law': '规模定律 扩展定律',
  'fine-tuning': '微调训练',
  'self-supervised': '自监督',
  'context-window': '上下文长度',
  'kv-cache': 'KV缓存',
  'post-training': '后训练',
  'foundation-model': '大规模模型',
  'deep-learning': '深度神经网络',
  'vector-database': '向量库',
};
const index = glossary.map((entry) => ({
  entry,
  fields: [
    entry.name.zh, entry.name.en, entry.short, entry.slug,
    entry.short + entry.name.zh, entry.name.zh + entry.short,
    ...(synonyms[entry.slug]?.split(' ') || []),
  ]
    .filter(Boolean)
    .map(normalize),
}));

// Exact names outrank prefix matches and then partial names in either language.
function find(query: string, group: number) {
  const q = normalize(query);
  const values = index.filter(({ entry }) => group < 0 || entry.group === group);
  if (!q) return values.map(({ entry }) => entry);
  return values
    .map(({ entry, fields }) => ({
      entry,
      rank: Math.min(...fields.map((s) => (s === q ? 0 : s.startsWith(q) ? 1 : s.includes(q) ? 2 : 3))),
    }))
    .filter((item) => item.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((item) => item.entry);
}

function heading(term: GlossaryEntry, lang: Lang) {
  const short = term.short;
  const label = term.name[lang];
  return short && !label.startsWith(short) ? short + ' · ' + label : label;
}

// A compact, deterministic "fingerprint" for each entry in the index.
function Signature({ slug }: { slug: string }) {
  const seed = [...slug].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (
    <svg aria-hidden="true" className="lex-signature" viewBox="0 0 180 72" fill="none">
      {Array.from({ length: 35 }, (_, i) => {
        const height = 8 + 50 * Math.abs(Math.cos(seed + i * 0.12) * Math.sin(seed * 0.027 + i * 0.15));
        return (
          <path
            key={i}
            d={'M' + (5 + 5 * i) + ' ' + (36 - height / 2) + 'v' + height}
            stroke={i % 7 === 0 ? 'var(--accent-secondary)' : 'currentColor'}
            strokeWidth="2.4"
            opacity={0.5 + height / 120}
          />
        );
      })}
    </svg>
  );
}

export function Glossary({ lang, slug }: { lang: Lang; slug?: string }) {
  const en = lang === 'en';
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(-1);
  const results = find(query, group);
  const active = results.find((item) => item.slug === (slug || 'token')) ?? results[0];
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const lesson = getLessons(lang).find((item) => item.id === active?.lesson);

  // Reveal the selected line without scrolling the page away from the search box.
  useLayoutEffect(() => {
    const area = list.current;
    const row = area?.querySelector<HTMLElement>('[aria-current]');
    if (!row || !area) return;
    const reveal = () => {
      if (
        row.offsetTop < area.scrollTop ||
        row.offsetTop + row.offsetHeight > area.scrollTop + area.clientHeight
      )
        area.scrollTop = row.offsetTop - (area.clientHeight - row.offsetHeight) / 2;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(area);
    return () => observer.disconnect();
  }, [active?.slug, query, group, lang]);

  const reset = () => {
    setGroup(-1);
    setQuery('');
  };
  const searchLabel = en ? 'Search terms' : '搜索词条';
  return (
    <div className="glossary">
      <div className="lex-tools">
        <div className="lex-search">
          <Search size={18} aria-hidden />
          <input
            type="search"
            value={query}
            ref={input}
            aria-label={searchLabel}
            placeholder={en ? 'Search a term or abbreviation' : '搜索中文、英文或缩写'}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && active) {
                window.location.hash = '#glossary/' + active.slug;
                input.current?.blur();
              }
            }}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label={en ? 'Clear search' : '清空搜索'}
              onClick={() => {
                setQuery('');
                input.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <div className="lex-groups" role="group" aria-label={en ? 'Categories' : '分类'}>
          {[{ zh: '全部', en: 'All' }, ...groups].map((g, i) => (
            <button key={g.en} type="button" aria-pressed={group === i - 1} onClick={() => setGroup(i - 1)}>
              {g[lang]}
              <span>{i === 0 ? glossary.length : sizes[i - 1]}</span>
            </button>
          ))}
        </div>
      </div>
      {active ? (
        <div className="lex-body">
          <div className="lex-index">
            <div className="lex-counter" role="status">
              <span>{en ? 'Term index' : '词条索引'}</span>
              <span>
                {results.length}
                {en ? ' results' : ' 个词条'}
              </span>
            </div>
            <div
              ref={list}
              className="lex-list"
              aria-label={en ? 'Search results' : '搜索结果'}
              role="navigation"
            >
              {results.map((item) => (
                <a
                  key={item.slug}
                  href={'#glossary/' + item.slug}
                  aria-current={active === item ? 'true' : undefined}
                >
                  <span>{item.name[lang]}</span>
                  {item.short && item.short !== item.name[lang] && <b>{item.short}</b>}
                  {active === item && <ArrowRight size={16} aria-hidden />}
                </a>
              ))}
            </div>
          </div>
          <article key={active.slug} className="lex-definition" aria-labelledby="lex-term">
            <header>
              <div>
                <span className="lex-eyebrow">{groups[active.group][lang]}</span>
                <h2 id="lex-term">{active.short || active.name[lang]}</h2>
                {active.short && active.name[lang] !== active.short && <strong>{active.name[lang]}</strong>}
                {active.name.zh !== active.name.en && <p>{active.name[en ? 'zh' : 'en']}</p>}
              </div>
              <Signature slug={active.slug} />
            </header>
            <p className="lex-text">{active.definition[lang]}</p>
            <section className="lex-example">
              <h3>
                <Lightbulb size={16} aria-hidden />
                {en ? 'Example' : '举个例子'}
              </h3>
              <p>{active.example[lang]}</p>
            </section>
            <div className="lex-related">
              <h3>{en ? 'Related terms' : '关联词条'}</h3>
              {active.related.map((id) => {
                const term = bySlug.get(id);
                return (
                  term && (
                    <a key={id} href={'#glossary/' + id} onClick={reset}>
                      {heading(term, lang)} <ArrowUpRight size={14} aria-hidden />
                    </a>
                  )
                );
              })}
            </div>
            {lesson && (
              <a className="lex-course" href={'#course/' + lesson.id}>
                <Play size={15} fill="currentColor" aria-hidden />
                {en ? 'See in action: ' : '观看动画：'}
                {lesson.title}
                <ArrowRight size={17} aria-hidden />
              </a>
            )}
          </article>
        </div>
      ) : (
        <div className="lex-empty">
          <Search size={28} aria-hidden />
          <h2 role="status">{en ? 'No matching terms' : '没有找到匹配的词条'}</h2>
          <p>
            {en ? 'Check your spelling or choose a different category.' : '试试其他缩写，或切换到全部分类。'}
          </p>
          <button onClick={reset} type="button">
            {en ? 'Show all terms' : '查看全部词条'}
          </button>
        </div>
      )}
    </div>
  );
}
