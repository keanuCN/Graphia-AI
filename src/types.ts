export type LearningStatus = 'todo' | 'learning' | 'mastered';

export type KnowledgeCategory = 'principle' | 'model' | 'training' | 'custom';

export type SimulatorId = 'attention' | 'moe' | 'mla' | 'rl' | 'rope';

export type AppView = 'lab' | 'models' | 'compare' | 'vault';

export interface KnowledgeItem {
  id: string;
  title: string;
  subtitle: string;
  category: KnowledgeCategory;
  status: LearningStatus;
  tags: string[];
  note: string;
  simulatorId?: SimulatorId;
  modelId?: string;
  updatedAt: string;
  isCustom?: boolean;
}

export interface ArchitectureModule {
  id: string;
  layer: 'input' | 'attention' | 'ffn' | 'training' | 'inference';
  title: string;
  shortLabel: string;
  shortSpec: string;
  formulaOrSpec: string;
  oneLiner: string;
  keyBreakthrough: string;
  simulatorId?: SimulatorId;
}

export interface FrontierModelSpec {
  id: string;
  knowledgeId: string;
  name: string;
  lab: string;
  releaseTag: string;
  accentColor: string;
  architectureType: 'Sparse MoE' | 'Reasoning Unified' | 'Hybrid Agentic' | 'Ultra-Sparse MoE';
  totalParamsB: number;
  activeParamsB: number;
  contextWindowK: number;
  attentionType: string;
  ffnType: string;
  trainingTech: string;
  inferenceHighlight: string;
  /** 0-100 comparative scores for radar chart */
  radar: {
    reasoning: number;
    longContext: number;
    efficiency: number;
    agentCode: number;
    openness: number;
  };
  modules: ArchitectureModule[];
}
