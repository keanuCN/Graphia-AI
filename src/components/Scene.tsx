import type { LessonId } from '../data/courses';
import type { Frame } from './motion';
import { GenerationFlow } from './GenerationFlow';
import { AttentionFlow } from './AttentionFlow';
import { TrainingFlow } from './TrainingFlow';
import { ExpertsFlow } from './ExpertsFlow';
import { MemoryFlow } from './MemoryFlow';
import { RotationFlow } from './RotationFlow';
import { ReasoningScene } from './ReasoningScene';

type Props = Frame & { id: LessonId; round: number; restart: () => void };
export function Scene({ id, round, restart, ...frame }: Props) {
  switch (id) {
    case 'generation':
      return <GenerationFlow {...frame} round={round} restart={restart} />;
    case 'attention':
      return <AttentionFlow {...frame} />;
    case 'training':
      return <TrainingFlow {...frame} />;
    case 'moe':
      return <ExpertsFlow {...frame} />;
    case 'mla':
      return <MemoryFlow {...frame} />;
    case 'rope':
      return <RotationFlow {...frame} />;
    case 'rl':
      return <ReasoningScene {...frame} />;
  }
}
