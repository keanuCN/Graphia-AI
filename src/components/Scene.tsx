import { Activity, memo } from 'react';
import type { LessonId } from '../data/courses';
import type { Frame } from './motion';
import { GenerationFlow } from './GenerationFlow';
import { AttentionFlow } from './AttentionFlow';
import { TrainingFlow } from './TrainingFlow';
import { ExpertsFlow } from './ExpertsFlow';
import { MemoryFlow } from './MemoryFlow';
import { RotationFlow } from './RotationFlow';
import { ReasoningScene } from './ReasoningScene';
import { GuideCanvas } from './GuideCanvas';
import { generationGuide } from './GuideGeneration';
import { GuideAttention, attentionGuide } from './GuideAttention';
import { GuideTraining, trainingGuide } from './GuideTraining';
import { GuideExperts, expertsGuide } from './GuideExperts';
import { GuideMemory, memoryGuide } from './GuideMemory';
import { GuideRotation, rotationGuide } from './GuideRotation';
import { GuideReasoning, reasoningGuide } from './GuideReasoning';
import type { Guide } from './guide';

import { FoundationToken, tokenGuide } from './FoundationToken';
import { FoundationEmbedding, embeddingGuide } from './FoundationEmbedding';
import { FoundationNeuron, neuronGuide } from './FoundationNeuron';
import { FoundationTransformer, transformerGuide } from './FoundationTransformer';

export const guides: Record<LessonId, Guide> = {
  token: tokenGuide,
  embedding: embeddingGuide,
  neuron: neuronGuide,
  transformer: transformerGuide,
  generation: generationGuide,
  attention: attentionGuide,
  training: trainingGuide,
  moe: expertsGuide,
  mla: memoryGuide,
  rope: rotationGuide,
  rl: reasoningGuide,
};

const examples = {
  attention: GuideAttention,
  training: GuideTraining,
  moe: GuideExperts,
  mla: GuideMemory,
  rope: GuideRotation,
  rl: GuideReasoning,
};
const experiments = {
  attention: memo(AttentionFlow),
  training: memo(TrainingFlow),
  moe: memo(ExpertsFlow),
  mla: memo(MemoryFlow),
  rope: memo(RotationFlow),
  rl: memo(ReasoningScene),
};

type Props = Frame & { id: LessonId; round: number; guided: boolean; restart: () => void };
export function Scene({ id, round, restart, guided, ...frame }: Props) {
  // Keep each lab mounted across views: its parameters belong to the learner.
  switch (id) {
    case 'token':
      return <FoundationToken {...frame} guided={guided} />;
    case 'embedding':
      return <FoundationEmbedding {...frame} guided={guided} />;
    case 'neuron':
      return <FoundationNeuron {...frame} guided={guided} />;
    case 'transformer':
      return <FoundationTransformer {...frame} guided={guided} />;
  }
  if (id === 'generation') {
    // Both views use the very same sampled sentence, including resampling and prompt edits.
    return <GenerationFlow {...frame} round={round} restart={restart} guided={guided} />;
  }
  const Example = examples[id];
  const Experiment = experiments[id];
  return (
    <>
      {guided && (
        <GuideCanvas label={guides[id][frame.lang].steps[frame.step][frame.progress < 0.5 ? 1 : 2]}>
          <Example {...frame} />
        </GuideCanvas>
      )}
      {/* Preserve custom controls, but don't update the hidden calculation at 60 fps. */}
      <Activity mode={guided ? 'hidden' : 'visible'}>
        <Experiment lang={frame.lang} step={guided ? 0 : frame.step} progress={guided ? 0 : frame.progress} />
      </Activity>
    </>
  );
}
