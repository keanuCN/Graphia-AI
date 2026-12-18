import { useEffect, useState } from 'react';
import { AddKnowledgeModal } from './components/AddKnowledgeModal';
import { KnowledgeVault } from './components/KnowledgeVault';
import { ModelTeardown } from './components/ModelTeardown';
import { PrincipleLab } from './components/PrincipleLab';
import { TopNav } from './components/TopNav';
import { SEED_KNOWLEDGE_ITEMS } from './data/knowledgeSeed';
import type { AppView, KnowledgeItem, LearningStatus, SimulatorId } from './types';
import {
  createKnowledgeItem,
  loadVaultFromStorage,
  saveVaultToStorage,
  type NewKnowledgeInput,
} from './utils/vaultStore';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('lab');
  const [activeSim, setActiveSim] = useState<SimulatorId>('attention');
  const [selectedModelId, setSelectedModelId] = useState<string>('deepseek-r1');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [items, setItems] = useState<KnowledgeItem[]>(() =>
    loadVaultFromStorage(SEED_KNOWLEDGE_ITEMS)
  );

  useEffect(() => {
    saveVaultToStorage(items);
  }, [items]);

  const handleSetStatus = (id: string, status: LearningStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status, updatedAt: today } : item))
    );
  };

  const handleUpdateNote = (id: string, note: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, note: note.trim(), updatedAt: today } : item))
    );
  };

  const handleAddKnowledge = (input: NewKnowledgeInput) => {
    const created = createKnowledgeItem(input);
    setItems((prev) => [created, ...prev]);
    setActiveView('vault');
  };

  const handleDeleteCustom = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleImportItems = (imported: KnowledgeItem[]) => {
    setItems(imported);
  };

  const handleJumpToSimulator = (sim: SimulatorId) => {
    setActiveSim(sim);
    setActiveView('lab');
  };

  const handleOpenModel = (modelId: string) => {
    setSelectedModelId(modelId);
    setActiveView('models');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090B10] text-slate-100">
      <TopNav
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-3 sm:px-6 py-4 flex flex-col">
        {activeView === 'lab' && (
          <PrincipleLab
            activeSim={activeSim}
            onSelectSim={setActiveSim}
            items={items}
            onSetStatus={handleSetStatus}
            onUpdateNote={handleUpdateNote}
          />
        )}

        {(activeView === 'models' || activeView === 'compare') && (
          <ModelTeardown
            mode={activeView === 'compare' ? 'compare' : 'single'}
            selectedModelId={selectedModelId}
            onSelectModel={setSelectedModelId}
            items={items}
            onSetStatus={handleSetStatus}
            onJumpToSimulator={handleJumpToSimulator}
          />
        )}

        {activeView === 'vault' && (
          <KnowledgeVault
            items={items}
            onSetStatus={handleSetStatus}
            onUpdateNote={handleUpdateNote}
            onDeleteCustom={handleDeleteCustom}
            onImportItems={handleImportItems}
            onOpenSimulator={handleJumpToSimulator}
            onOpenModel={handleOpenModel}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}
      </main>

      <AddKnowledgeModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddKnowledge}
      />
    </div>
  );
}
