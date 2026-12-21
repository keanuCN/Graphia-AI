import type { Lang } from '../data/i18n';

export type Guide = Record<
  Lang,
  {
    question: string;
    /** A title and two cues aligned with the halves of the existing chapter. */
    steps: [title: string, observe: string, explain: string][];
    quiz: {
      prompt: string;
      choices: [string, string];
      answer: 0 | 1;
      why: string;
    };
  }
>;
