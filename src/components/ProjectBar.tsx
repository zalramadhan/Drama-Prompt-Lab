import React, { useState } from 'react';
import { ChevronDown, FolderOpen, Trash2 } from 'lucide-react';
import { DramaProject, ProjectMode, WorkflowStage } from '../types/drama';

interface ProjectBarProps {
  activeProject: DramaProject;
  projects: DramaProject[];
  maxUnlockedStage: WorkflowStage;
  onSelectStage: (stage: WorkflowStage) => void;
  onSwitchMode: (mode: ProjectMode) => void;
  onRenameProject: (title: string) => void;
  onSwitchProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

const DRAMA_STEPS: Array<{ stage: WorkflowStage; label: string }> = [
  { stage: 1, label: '01. Ide Cerita' },
  { stage: 2, label: '02. Alur & Naskah' },
  { stage: 3, label: '03. Karakter & Lokasi' },
  { stage: 4, label: '04. Prompt & Video' },
];

const POV_STEPS: Array<{ stage: WorkflowStage; label: string }> = [
  { stage: 1, label: '01. Konsep POV' },
  { stage: 2, label: '02. Naskah POV' },
  { stage: 3, label: '03. Lawan Main & Lokasi' },
  { stage: 4, label: '04. Prompt Video POV' },
];

export const ProjectBar: React.FC<ProjectBarProps> = ({
  activeProject,
  projects,
  maxUnlockedStage,
  onSelectStage,
  onSwitchMode,
  onRenameProject,
  onSwitchProject,
  onDeleteProject,
}) => {
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const steps = activeProject.projectMode === 'pov' ? POV_STEPS : DRAMA_STEPS;

  return (
    <div className="border-b border-[#27272A] bg-[#09090B]">
      <div className="mx-auto flex max-w-7xl flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Mode Switcher + Editable Project Title + Local Switcher */}
        <div className="relative flex flex-wrap items-center gap-3">
          {/* Segmented Mode Switcher: Drama vs Video POV */}
          <div
            role="group"
            aria-label="Mode Produksi"
            className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#18181B] p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => onSwitchMode('drama')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeProject.projectMode === 'drama'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              Drama
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('pov')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeProject.projectMode === 'pov'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              Video POV
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="project-title-input" className="sr-only">
              Nama Proyek
            </label>
            <input
              id="project-title-input"
              type="text"
              value={activeProject.title}
              onChange={(e) => onRenameProject(e.target.value)}
              className="w-48 sm:w-56 rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-sm font-semibold text-[#FAFAFA] hover:border-[#27272A] focus:border-[#E11D48] focus:bg-[#18181B] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsSwitcherOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-[#3F3F46] hover:text-white whitespace-nowrap shrink-0"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
            <span className="tabular-nums">Proyek Lokal ({projects.length})</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
          </button>

          {isSwitcherOpen && (
            <div className="absolute left-0 top-full z-30 mt-2 w-80 rounded-xl border border-[#27272A] bg-[#18181B] p-2 shadow-xl">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#A1A1AA]">
                Tersimpan Otomatis di Browser
              </div>
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {projects.map((p) => {
                  const isCurrent = p.id === activeProject.id;
                  const modeLabel = p.projectMode === 'pov' ? 'POV' : 'Drama';
                  const styleLabel =
                    p.projectMode === 'pov' ? p.povCategory : p.culturalStyle;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs ${
                        isCurrent ? 'bg-[#27272A] text-[#FAFAFA]' : 'text-[#D4D4D8] hover:bg-[#27272A]/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchProject(p.id);
                          setIsSwitcherOpen(false);
                        }}
                        className="flex-1 text-left truncate"
                      >
                        <div className="font-medium truncate">{p.title}</div>
                        <div className="text-[11px] text-[#71717A] tabular-nums">
                          {modeLabel} ·{' '}
                          {p.scenes.length > 0
                            ? `${p.scenes.length} scene · ${styleLabel}`
                            : p.ideas.length > 0
                            ? `${p.ideas.length} ide · ${styleLabel}`
                            : `Draft · ${styleLabel}`}
                        </div>
                      </button>

                      {projects.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Hapus ${p.title}`}
                          onClick={() => onDeleteProject(p.id)}
                          className="rounded p-1 text-[#71717A] hover:bg-[#DC2626]/20 hover:text-[#FCA5A5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 4-Stage Segmented Stepper */}
        <div
          role="tablist"
          aria-label="Navigasi Tahapan"
          className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[#27272A] bg-[#18181B] p-1"
        >
          {steps.map((step) => {
            const isActive = activeProject.activeStage === step.stage;
            const isUnlocked = step.stage <= maxUnlockedStage;
            return (
              <button
                key={step.stage}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={!isUnlocked}
                onClick={() => onSelectStage(step.stage)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#E11D48] text-white'
                    : isUnlocked
                    ? 'text-[#D4D4D8] hover:bg-[#27272A] hover:text-white'
                    : 'text-[#52525B] cursor-not-allowed'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
