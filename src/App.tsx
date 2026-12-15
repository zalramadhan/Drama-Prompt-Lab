import { useCallback, useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/TopBar';
import { ProjectBar } from './components/ProjectBar';
import { Stage1Ideas } from './components/Stage1Ideas';
import { Stage2Script } from './components/Stage2Script';
import { Stage3Assets } from './components/Stage3Assets';
import { Stage4Prompts } from './components/Stage4Prompts';
import {
  AspectRatio,
  CulturalStyle,
  DramaProject,
  PovAudioMode,
  PovCategory,
  ProjectMode,
  SceneDurationSec,
  TotalDurationSec,
  WorkflowStage,
} from './types/drama';
import {
  createEmptyProject,
  deleteProjectMedia,
  getMediaAssetsBatch,
  loadActiveProjectId,
  loadProjects,
  MediaAssetRecord,
  saveActiveProjectId,
  saveMediaAsset,
  saveProjects,
} from './lib/storage';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const rawText = await res.text();
    let parsed: Record<string, unknown> = {};
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch {
        if (rawText.trim().startsWith('<')) {
          if (attempt === 1) {
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          throw new Error(
            `Server belum merespons JSON (HTTP ${res.status}). Coba muat ulang halaman atau ulangi beberapa detik lagi.`
          );
        }
        throw new Error(`Respons server tidak valid (HTTP ${res.status}).`);
      }
    }
    if (!res.ok) {
      const errMsg =
        (typeof parsed.error === 'string' && parsed.error) ||
        `Permintaan gagal dengan status ${res.status}.`;
      if (
        attempt === 1 &&
        (res.status === 429 ||
          (res.status === 500 && errMsg.toLowerCase().includes('lonjakan trafik')))
      ) {
        await new Promise((r) => setTimeout(r, 2800));
        continue;
      }
      throw new Error(errMsg);
    }
    return parsed as T;
  }
  throw new Error('Permintaan gagal setelah mencoba ulang.');
}

export default function App() {
  const [projects, setProjects] = useState<DramaProject[]>(() => {
    const saved = loadProjects();
    return saved.length > 0 ? saved : [createEmptyProject('Drama Pendek 01')];
  });

  const [activeId, setActiveId] = useState<string>(() => {
    const savedId = loadActiveProjectId();
    const saved = loadProjects();
    if (savedId && saved.some((p) => p.id === savedId)) {
      return savedId;
    }
    return saved[0]?.id ?? '';
  });

  const activeProject = useMemo(() => {
    return projects.find((p) => p.id === activeId) ?? projects[0];
  }, [projects, activeId]);

  const [mediaMap, setMediaMap] = useState<Record<string, MediaAssetRecord>>({});
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [loadingScript, setLoadingScript] = useState(false);
  const [loadingPrompts, setLoadingPrompts] = useState(false);
  const [stageError, setStageError] = useState<string | null>(null);

  // Sync projects & activeId to localStorage
  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    if (activeProject?.id) {
      saveActiveProjectId(activeProject.id);
    }
  }, [activeProject?.id]);

  // Load IndexedDB media assets for active project
  useEffect(() => {
    if (!activeProject) return;
    const keys: string[] = [];
    for (const c of activeProject.characters) {
      if (c.imageAssetKey) keys.push(c.imageAssetKey);
    }
    for (const l of activeProject.locations) {
      if (l.imageAssetKey) keys.push(l.imageAssetKey);
    }
    for (const s of activeProject.scenes) {
      if (s.videoAssetKey) keys.push(s.videoAssetKey);
    }
    if (keys.length === 0) return;

    let cancelled = false;
    getMediaAssetsBatch(keys).then((loaded) => {
      if (!cancelled) {
        setMediaMap((prev) => ({ ...prev, ...loaded }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeProject]);

  const updateActiveProject = useCallback(
    (updater: (prev: DramaProject) => DramaProject) => {
      setProjects((prevList) =>
        prevList.map((proj) =>
          proj.id === activeProject.id
            ? { ...updater(proj), updatedAt: Date.now() }
            : proj
        )
      );
    },
    [activeProject?.id]
  );

  const selectedIdea = useMemo(() => {
    if (activeProject.selectedIdeaIndex === null) return null;
    return (
      activeProject.ideas.find((i) => i.index === activeProject.selectedIdeaIndex) ?? null
    );
  }, [activeProject.ideas, activeProject.selectedIdeaIndex]);

  const maxUnlockedStage: WorkflowStage = useMemo(() => {
    if (activeProject.scenes.length > 0) return 4;
    if (selectedIdea) return 2;
    return 1;
  }, [activeProject.scenes.length, selectedIdea]);

  const handleNewProject = () => {
    const mode = activeProject.projectMode;
    const countForMode = projects.filter((p) => p.projectMode === mode).length + 1;
    const prefix = mode === 'pov' ? 'Video POV' : 'Drama Pendek';
    const fresh = createEmptyProject(
      `${prefix} ${String(countForMode).padStart(2, '0')}`,
      mode
    );
    setProjects((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setStageError(null);
  };

  const handleSwitchMode = (targetMode: ProjectMode) => {
    if (activeProject.projectMode === targetMode) return;
    setStageError(null);

    const isEmptyDraft =
      activeProject.ideas.length === 0 && activeProject.scenes.length === 0;
    if (isEmptyDraft) {
      const countForMode = projects.filter((p) => p.projectMode === targetMode).length + 1;
      const defaultTitle =
        targetMode === 'pov'
          ? `Video POV ${String(countForMode).padStart(2, '0')}`
          : `Drama Pendek ${String(countForMode).padStart(2, '0')}`;
      const isStillDefaultTitle =
        /^(Proyek (Drama|Video POV) Baru|(Drama Pendek|Video POV) \d+)$/i.test(
          activeProject.title.trim()
        );
      updateActiveProject((p) => ({
        ...p,
        projectMode: targetMode,
        title: isStillDefaultTitle ? defaultTitle : p.title,
      }));
      return;
    }

    const existingInMode = projects.find((p) => p.projectMode === targetMode);
    if (existingInMode) {
      setActiveId(existingInMode.id);
      return;
    }

    const prefix = targetMode === 'pov' ? 'Video POV' : 'Drama Pendek';
    const fresh = createEmptyProject(`${prefix} 01`, targetMode);
    setProjects((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
  };

  const handleDeleteProject = async (id: string) => {
    const target = projects.find((p) => p.id === id);
    if (target) {
      await deleteProjectMedia(target);
    }
    setProjects((prev) => {
      const filtered = prev.filter((p) => p.id !== id);
      if (filtered.length === 0) {
        const fallback = createEmptyProject('Drama Pendek 01', 'drama');
        setActiveId(fallback.id);
        return [fallback];
      }
      if (activeProject.id === id) {
        setActiveId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleSelectStage = (stage: WorkflowStage) => {
    if (stage <= maxUnlockedStage) {
      setStageError(null);
      updateActiveProject((p) => ({ ...p, activeStage: stage }));
    }
  };

  // Stage 1: Generate 10 Ideas (Drama or POV)
  const handleGenerateIdeas = async () => {
    setStageError(null);
    setLoadingIdeas(true);
    try {
      const data = await postJson<{ ideas?: DramaProject['ideas'] }>('/api/drama/ideas', {
        projectMode: activeProject.projectMode,
        culturalStyle: activeProject.culturalStyle,
        povCategory: activeProject.povCategory,
        povAudioMode: activeProject.povAudioMode,
        customPremise: activeProject.customPremise,
      });
      updateActiveProject((p) => ({
        ...p,
        ideas: data.ideas ?? [],
        selectedIdeaIndex: null,
        characters: [],
        locations: [],
        scenes: [],
      }));
    } catch (err) {
      setStageError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setLoadingIdeas(false);
    }
  };

  // Stage 2: Generate Timed Script & Extract Cast/Locations
  const handleGenerateScript = async () => {
    if (!selectedIdea) return;
    setStageError(null);
    setLoadingScript(true);
    try {
      const data = await postJson<{
        characters?: DramaProject['characters'];
        locations?: DramaProject['locations'];
        scenes?: DramaProject['scenes'];
      }>('/api/drama/script', {
        projectMode: activeProject.projectMode,
        idea: selectedIdea,
        culturalStyle: activeProject.culturalStyle,
        povCategory: activeProject.povCategory,
        povAudioMode: activeProject.povAudioMode,
        totalDurationSec: activeProject.totalDurationSec,
        sceneDurationSec: activeProject.sceneDurationSec,
        aspectRatio: activeProject.aspectRatio,
      });

      const scenesWithPromptSlot = (data.scenes ?? []).map((s) => ({
        ...s,
        videoPrompt: s.videoPrompt ?? '',
      }));

      updateActiveProject((p) => ({
        ...p,
        title: selectedIdea.title,
        characters: data.characters ?? [],
        locations: data.locations ?? [],
        scenes: scenesWithPromptSlot,
      }));
    } catch (err) {
      setStageError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyusun naskah.');
    } finally {
      setLoadingScript(false);
    }
  };

  // Stage 3: Upload Image from Google Flow
  const handleUploadAsset = async (
    kind: 'character' | 'location',
    id: string,
    file: File
  ) => {
    setStageError(null);
    try {
      const dataUrl = await fileToDataUrl(file);
      const assetKey = `${activeProject.id}_${kind}_${id}_${Date.now()}`;
      await saveMediaAsset(assetKey, dataUrl, file.type || 'image/png');
      setMediaMap((prev) => ({
        ...prev,
        [assetKey]: {
          key: assetKey,
          dataUrl,
          mimeType: file.type || 'image/png',
          updatedAt: Date.now(),
        },
      }));

      updateActiveProject((p) => ({
        ...p,
        characters:
          kind === 'character'
            ? p.characters.map((c) =>
                c.id === id ? { ...c, imageAssetKey: assetKey, imageSource: 'flow-upload' } : c
              )
            : p.characters,
        locations:
          kind === 'location'
            ? p.locations.map((l) =>
                l.id === id ? { ...l, imageAssetKey: assetKey, imageSource: 'flow-upload' } : l
              )
            : p.locations,
      }));
    } catch (err) {
      setStageError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    }
  };

  // Stage 4: Generate <=850 char video prompts
  const handleGeneratePrompts = async () => {
    setStageError(null);
    setLoadingPrompts(true);
    try {
      const data = await postJson<{ prompts?: Array<{ sceneNumber: number; videoPrompt: string }> }>(
        '/api/drama/prompts',
        {
          projectMode: activeProject.projectMode,
          povAudioMode: activeProject.povAudioMode,
          title: activeProject.title,
          culturalStyle: activeProject.culturalStyle,
          sceneDurationSec: activeProject.sceneDurationSec,
          aspectRatio: activeProject.aspectRatio,
          characters: activeProject.characters,
          locations: activeProject.locations,
          scenes: activeProject.scenes,
        }
      );

      const promptByScene = new Map<number, string>();
      for (const item of data.prompts ?? []) {
        promptByScene.set(item.sceneNumber, item.videoPrompt);
      }

      updateActiveProject((p) => ({
        ...p,
        scenes: p.scenes.map((s) => ({
          ...s,
          videoPrompt: promptByScene.get(s.sceneNumber) ?? s.videoPrompt,
        })),
      }));
    } catch (err) {
      setStageError(err instanceof Error ? err.message : 'Gagal membuat prompt video.');
    } finally {
      setLoadingPrompts(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <TopBar
        activeStage={activeProject.activeStage}
        maxUnlockedStage={maxUnlockedStage}
        onSelectStage={handleSelectStage}
        onNewProject={handleNewProject}
      />

      <ProjectBar
        activeProject={activeProject}
        projects={projects}
        maxUnlockedStage={maxUnlockedStage}
        onSelectStage={handleSelectStage}
        onSwitchMode={handleSwitchMode}
        onRenameProject={(title) => updateActiveProject((p) => ({ ...p, title }))}
        onSwitchProject={(id) => {
          setActiveId(id);
          setStageError(null);
        }}
        onDeleteProject={handleDeleteProject}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {activeProject.activeStage === 1 && (
          <Stage1Ideas
            projectMode={activeProject.projectMode}
            culturalStyle={activeProject.culturalStyle}
            povCategory={activeProject.povCategory}
            povAudioMode={activeProject.povAudioMode}
            customPremise={activeProject.customPremise}
            ideas={activeProject.ideas}
            selectedIdeaIndex={activeProject.selectedIdeaIndex}
            isLoading={loadingIdeas}
            error={stageError}
            onChangeCulturalStyle={(style: CulturalStyle) =>
              updateActiveProject((p) => ({ ...p, culturalStyle: style }))
            }
            onChangePovCategory={(category: PovCategory) =>
              updateActiveProject((p) => ({ ...p, povCategory: category }))
            }
            onChangePovAudioMode={(audioMode: PovAudioMode) =>
              updateActiveProject((p) => ({ ...p, povAudioMode: audioMode }))
            }
            onChangeCustomPremise={(val: string) =>
              updateActiveProject((p) => ({ ...p, customPremise: val }))
            }
            onGenerateIdeas={handleGenerateIdeas}
            onSelectIdea={(idx: number) =>
              updateActiveProject((p) => ({
                ...p,
                selectedIdeaIndex: idx,
                title: p.ideas.find((i) => i.index === idx)?.title || p.title,
              }))
            }
            onProceedToScript={() => handleSelectStage(2)}
          />
        )}

        {activeProject.activeStage === 2 && (
          <Stage2Script
            project={activeProject}
            selectedIdea={selectedIdea}
            totalDurationSec={activeProject.totalDurationSec}
            sceneDurationSec={activeProject.sceneDurationSec}
            aspectRatio={activeProject.aspectRatio}
            characters={activeProject.characters}
            locations={activeProject.locations}
            scenes={activeProject.scenes}
            isLoading={loadingScript}
            error={stageError}
            onChangeTotalDuration={(val: TotalDurationSec) =>
              updateActiveProject((p) => ({ ...p, totalDurationSec: val }))
            }
            onChangeSceneDuration={(val: SceneDurationSec) =>
              updateActiveProject((p) => ({ ...p, sceneDurationSec: val }))
            }
            onChangeAspectRatio={(val: AspectRatio) =>
              updateActiveProject((p) => ({ ...p, aspectRatio: val }))
            }
            onChangePovAudioMode={(audioMode: PovAudioMode) =>
              updateActiveProject((p) => ({ ...p, povAudioMode: audioMode }))
            }
            onGenerateScript={handleGenerateScript}
            onUpdateDialogue={(sceneNumber: number, dialogueIndo: string) =>
              updateActiveProject((p) => ({
                ...p,
                scenes: p.scenes.map((s) =>
                  s.sceneNumber === sceneNumber ? { ...s, dialogueIndo } : s
                ),
              }))
            }
            onProceedToVisuals={() => handleSelectStage(3)}
          />
        )}

        {activeProject.activeStage === 3 && (
          <Stage3Assets
            projectMode={activeProject.projectMode}
            projectTitle={activeProject.title}
            characters={activeProject.characters}
            locations={activeProject.locations}
            aspectRatio={activeProject.aspectRatio}
            mediaMap={mediaMap}
            error={stageError}
            onUpdateCharacterPrompt={(id: string, visualPrompt: string) =>
              updateActiveProject((p) => ({
                ...p,
                characters: p.characters.map((c) =>
                  c.id === id ? { ...c, visualPrompt } : c
                ),
              }))
            }
            onUpdateLocationPrompt={(id: string, visualPrompt: string) =>
              updateActiveProject((p) => ({
                ...p,
                locations: p.locations.map((l) =>
                  l.id === id ? { ...l, visualPrompt } : l
                ),
              }))
            }
            onUploadAsset={handleUploadAsset}
            onProceedToPrompts={() => handleSelectStage(4)}
          />
        )}

        {activeProject.activeStage === 4 && (
          <Stage4Prompts
            project={activeProject}
            selectedIdea={selectedIdea}
            projectTitle={activeProject.title}
            aspectRatio={activeProject.aspectRatio}
            sceneDurationSec={activeProject.sceneDurationSec}
            characters={activeProject.characters}
            locations={activeProject.locations}
            scenes={activeProject.scenes}
            mediaMap={mediaMap}
            isGeneratingPrompts={loadingPrompts}
            error={stageError}
            onChangeAspectRatio={(val: AspectRatio) =>
              updateActiveProject((p) => ({ ...p, aspectRatio: val }))
            }
            onChangeSceneDuration={(val: SceneDurationSec) =>
              updateActiveProject((p) => ({ ...p, sceneDurationSec: val }))
            }
            onGeneratePrompts={handleGeneratePrompts}
            onUpdateScenePrompt={(sceneNumber: number, videoPrompt: string) =>
              updateActiveProject((p) => ({
                ...p,
                scenes: p.scenes.map((s) =>
                  s.sceneNumber === sceneNumber ? { ...s, videoPrompt } : s
                ),
              }))
            }
          />
        )}
      </main>
    </div>
  );
}
