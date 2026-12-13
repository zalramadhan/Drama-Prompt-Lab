import React from 'react';
import { Plus } from 'lucide-react';
import { WorkflowStage } from '../types/drama';

interface TopBarProps {
  activeStage: WorkflowStage;
  maxUnlockedStage: WorkflowStage;
  onSelectStage: (stage: WorkflowStage) => void;
  onNewProject: () => void;
}

const STAGE_LINKS: Array<{ stage: WorkflowStage; label: string }> = [
  { stage: 1, label: '01 Ide' },
  { stage: 2, label: '02 Naskah' },
  { stage: 3, label: '03 Visual' },
  { stage: 4, label: '04 Video' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeStage,
  maxUnlockedStage,
  onSelectStage,
  onNewProject,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[#27272A] bg-[#09090B]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectStage(1)}
          className="font-display text-lg font-bold tracking-tight text-[#FAFAFA] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#E11D48] rounded"
        >
          Dramatik Studio
        </button>

        {/* Zone 2: 4 concise single-line stage links */}
        <nav
          aria-label="Tahapan Produksi"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {STAGE_LINKS.map((item) => {
            const isActive = activeStage === item.stage;
            const isUnlocked = item.stage <= maxUnlockedStage;
            return (
              <button
                key={item.stage}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectStage(item.stage)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#E11D48] rounded ${
                  isActive
                    ? 'text-[#FAFAFA] font-semibold'
                    : isUnlocked
                    ? 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    : 'text-[#52525B] cursor-not-allowed'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#E11D48] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Proyek Baru</span>
          </button>
        </div>
      </div>
    </header>
  );
};
