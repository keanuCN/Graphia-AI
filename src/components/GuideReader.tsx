import { useState } from 'react';
import { BookOpen, Check, CircleHelp, Lightbulb, RotateCcw, FlaskConical } from 'lucide-react';
import type { LessonId } from '../data/courses';
import { Practice } from './Practice';
import type { Guide } from './guide';
import type { Frame } from './motion';
import { generationCue } from './GuideGeneration';

const takeaways: Record<LessonId, [string, string]> = {
  token: [
    '词元是模型一次读写的片段。切法取决于分词器，并不总是一个字或一个完整的词。',
    'A token is one unit of text. Its boundaries depend on the tokenizer, not just on words or letters.',
  ],
  embedding: [
    '编号用来查表，向量用来表示特征。地图只画两维，真实模型通常需要更多维度。',
    'IDs select rows. Vectors represent features. Our map has just two dimensions; real models usually use many more.',
  ],
  neuron: [
    '权重决定信号有多重要。把许多这样的计算单元连起来，就能组合更多线索。',
    'Weights give inputs different influence. Connecting these units lets a network combine many clues.',
  ],
  transformer: [
    '模型先把词元变成向量，再汇集和加工前文线索，最后为下一个词元打分。',
    'The model turns tokens into vectors, gathers and processes context, then scores the next token.',
  ],
  generation: [
    '模型一次接一小块，再把它当作新的线索。这一小块叫“词元”，可能是一个字，也可能是一个词的一部分。',
    'Each new piece becomes a clue for the next one. A piece is called a token. It can be a word or just part of one.',
  ],
  attention: [
    '注意力就像给线索分配音量。声音大的贡献更多，声音小的也可能有用。',
    'Attention acts like a volume mixer. Louder clues contribute more, but quieter ones can still help.',
  ],
  training: [
    '原文就是答案本。模型反复做填空、对答案、调整自己，这就是一种预训练。',
    'The original text is the answer key. Filling blanks, checking the answers and adjusting, over and over, is one way to pretrain.',
  ],
  moe: [
    '“专家”是模型里不同的计算模块。只让其中几位处理当前的内容，可以省下计算。',
    'An expert is a part of the model. Sending a task to just a few of them saves work.',
  ],
  mla: [
    '缓存就像留笔记，方便下一次接着读。压缩缓存，就是用更少的空间保留有用的线索。',
    'A cache is like notes for later. Compression keeps useful clues in less space.',
  ],
  rope: [
    '把位置变成角度，模型就能用两根指针的夹角来感知两个词相隔多远。',
    'Turning positions into angles lets the gap between two pointers carry information about word spacing.',
  ],
  rl: [
    '核对答案能帮模型这次选得更好。把核对结果用作奖励来训练，才有机会改变以后的选择。',
    'Checking helps pick an answer now. Training with those checks as rewards can change future choices.',
  ],
};

const quizChapter: Record<LessonId, number> = {
  token: 3,
  embedding: 3,
  neuron: 2,
  transformer: 1,
  generation: 3,
  attention: 3,
  training: 0,
  moe: 2,
  mla: 2,
  rope: 3,
  rl: 3,
};

interface ReaderProps extends Frame {
  id: LessonId;
  lessonGuide: Guide['zh'];
  round: number;
  ended: boolean;
  term: [string, string, string];
  replay: (from: number, to: number) => void;
  pause: () => void;
  review: (step: number) => void;
  finishReview: () => void;
}

export function GuideReader({
  id,
  lang,
  lessonGuide,
  round,
  step,
  progress,
  ended,
  term,
  replay,
  pause,
  review,
  finishReview,
}: ReaderProps) {
  const en = lang === 'en';
  const [practicing, setPracticing] = useState(false);
  const [open, setOpen] = useState(false);
  const [answer, pick] = useState<number>();
  const [title, look, explain] = round ? generationCue(lang, round, step) : lessonGuide.steps[step];
  const { quiz } = lessonGuide;
  const correct = answer === quiz.answer;
  if (practicing)
    return (
      <Practice
        id={id}
        lang={lang}
        close={() => {
          finishReview();
          setPracticing(false);
        }}
        review={review}
      />
    );
  return (
    <section className="guide-reader">
      <header>
        <h2>{title}</h2>
        <button
          className="practice-toggle"
          type="button"
          onClick={() => {
            pause();
            setPracticing(true);
          }}
        >
          <FlaskConical size={15} />
          {en ? 'Try it' : '动手试试'}
        </button>
        <button className="lab-once" type="button" onClick={() => replay(0, 1)}>
          <RotateCcw size={14} />
          {en ? 'Replay step' : '重看这步'}
        </button>
      </header>
      <div className="guide-narration" aria-live="polite" aria-atomic="false">
        {[look, explain].map((line, i) => {
          const active = i === Number(progress >= 0.5);
          return (
            <button
              type="button"
              key={i}
              className="guide-cue"
              aria-current={active ? 'step' : undefined}
              aria-label={(en ? 'Replay: ' : '单独回放：') + line}
              onClick={() => replay(i * 0.5, (i + 1) * 0.5)}
            >
              <span>
                {(en ? ['Watch', 'Why it matters'] : ['看这里', '想一想'])[i]} <RotateCcw size={12} />
              </span>
              {line}
            </button>
          );
        })}
      </div>
      {!ended && !open ? (
        <aside className="guide-takeaway">
          <h3>
            <Lightbulb size={17} />
            {en ? 'In a nutshell' : '记住这一点'}
          </h3>
          <p>{takeaways[id][+en]}</p>
          <footer>
            <a href={'#glossary/' + term[0]}>
              <BookOpen size={15} /> {term[en ? 2 : 1]} ↗
            </a>
            <button
              type="button"
              onClick={() => {
                pause();
                setOpen(true);
              }}
            >
              <CircleHelp size={15} /> {en ? 'Try a question' : '试答一题'}
            </button>
          </footer>
        </aside>
      ) : (
        <section className="guide-quiz" aria-label={en ? 'Quick check' : '试答一题'}>
          <h3>{quiz.prompt}</h3>
          <div>
            {quiz.choices.map((choice, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={answer === i}
                data-correct={answer === i && correct}
                onClick={() => {
                  pause();
                  pick(i);
                }}
              >
                {answer === i && correct ? <Check size={16} /> : i === 0 ? 'A' : 'B'} · {choice}
              </button>
            ))}
          </div>
          <p role="status">
            {answer !== undefined && (
              <>
                <b>{correct ? (en ? 'Exactly! ' : '答对了！') : en ? 'Try again. ' : '再选一次吧。'}</b>
                {quiz.why}
              </>
            )}
          </p>
          {answer !== undefined && !correct && (
            <button
              className="mistake-replay"
              type="button"
              onClick={() => {
                setOpen(true);
                review(quizChapter[id]);
              }}
            >
              <RotateCcw size={14} />
              {en ? 'Replay the clue' : '回看关键一步'} · {quizChapter[id] + 1}
            </button>
          )}
          {!ended && (
            <button
              type="button"
              onClick={() => {
                finishReview();
                setOpen(false);
                pick(undefined);
              }}
            >
              {en ? 'Back to the explanation' : '返回讲解'}
            </button>
          )}
        </section>
      )}
    </section>
  );
}
