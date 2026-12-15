import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Loader2,
  RefreshCw,
  Scissors,
} from 'lucide-react';
import {
  AspectRatio,
  CharacterSpec,
  DramaProject,
  LocationSpec,
  SceneDurationSec,
  SceneSpec,
  StoryIdea,
} from '../types/drama';
import { MediaAssetRecord } from '../lib/storage';
import {
  buildFullScriptMarkdown,
  buildFullScriptTxt,
  copyTextToClipboard,
  downloadTextFile,
  toSafeFilenameSlug,
} from '../lib/exportScript';

interface Stage4PromptsProps {
  project: DramaProject;
  selectedIdea: StoryIdea | null;
  projectTitle: string;
  aspectRatio: AspectRatio;
  sceneDurationSec: SceneDurationSec;
  characters: CharacterSpec[];
  locations: LocationSpec[];
  scenes: SceneSpec[];
  mediaMap: Record<string, MediaAssetRecord>;
  isGeneratingPrompts: boolean;
  error: string | null;
  onChangeAspectRatio: (val: AspectRatio) => void;
  onChangeSceneDuration: (val: SceneDurationSec) => void;
  onGeneratePrompts: () => void;
  onUpdateScenePrompt: (sceneNumber: number, videoPrompt: string) => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const Stage4Prompts: React.FC<Stage4PromptsProps> = ({
  project,
  selectedIdea,
  projectTitle,
  aspectRatio,
  sceneDurationSec,
  characters,
  locations,
  scenes,
  mediaMap,
  isGeneratingPrompts,
  error,
  onChangeAspectRatio,
  onChangeSceneDuration,
  onGeneratePrompts,
  onUpdateScenePrompt,
}) => {
  const isPov = project.projectMode === 'pov';
  const [copiedScene, setCopiedScene] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedScriptFormat, setCopiedScriptFormat] = useState<'md' | 'txt' | null>(null);

  const handleCopyPrompt = async (sceneNumber: number, promptText: string) => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedScene(sceneNumber);
      setTimeout(() => setCopiedScene((prev) => (prev === sceneNumber ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyAll = async () => {
    const combined = scenes
      .map(
        (s) =>
          `[Scene ${String(s.sceneNumber).padStart(2, '0')} · ${formatTime(s.startSec)}-${formatTime(s.endSec)} · ${s.beatType}]\n${s.videoPrompt || ''}`
      )
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(combined);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleTrimPrompt = (sceneNumber: number, promptText: string) => {
    const cleaned = promptText.replace(/\s+/g, ' ').trim();
    if (cleaned.length <= 850) {
      onUpdateScenePrompt(sceneNumber, cleaned);
      return;
    }
    const sliced = cleaned.slice(0, 849);
    const lastSpace = sliced.lastIndexOf(' ');
    onUpdateScenePrompt(
      sceneNumber,
      (lastSpace > 720 ? sliced.slice(0, lastSpace) : sliced).trim()
    );
  };

  const handleExportAll = () => {
    const lines = scenes.map((s) => {
      const header = `=== SCENE ${String(s.sceneNumber).padStart(2, '0')} (${formatTime(s.startSec)}-${formatTime(s.endSec)} · ${s.beatType} · ${aspectRatio}) ===`;
      return `${header}\n${s.videoPrompt || '(Belum digenerate)'}\n`;
    });
    const content = `DRAMATIK STUDIO — PROMPT VIDEO ${isPov ? 'POV ' : ''}PACK\nJudul: ${projectTitle}\nRasio: ${aspectRatio} | Durasi per Scene: ${sceneDurationSec} detik\n\n${lines.join('\n')}`;
    downloadTextFile(
      content,
      `${toSafeFilenameSlug(projectTitle)}_prompts.txt`,
      'text/plain;charset=utf-8'
    );
  };

  const handleCopyFullScript = async (format: 'md' | 'txt') => {
    const content =
      format === 'md'
        ? buildFullScriptMarkdown(project, selectedIdea)
        : buildFullScriptTxt(project, selectedIdea);
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopiedScriptFormat(format);
      setTimeout(() => setCopiedScriptFormat((prev) => (prev === format ? null : prev)), 1800);
    }
  };

  const handleDownloadFullScript = (format: 'md' | 'txt') => {
    const slug = toSafeFilenameSlug(projectTitle);
    if (format === 'md') {
      downloadTextFile(
        buildFullScriptMarkdown(project, selectedIdea),
        `${slug}_naskah.md`,
        'text/markdown;charset=utf-8'
      );
    } else {
      downloadTextFile(
        buildFullScriptTxt(project, selectedIdea),
        `${slug}_naskah.txt`,
        'text/plain;charset=utf-8'
      );
    }
  };

  const hasAnyPrompt = scenes.some((s) => Boolean(s.videoPrompt?.trim()));
  const audioLabel = !isPov
    ? 'Dialog Bahasa Indonesia:'
    : project.povAudioMode === 'inner-monologue'
    ? 'Monolog Batin (Bahasa Indonesia):'
    : project.povAudioMode === 'silent-sfx'
    ? 'Catatan Suara (Tanpa Dialog):'
    : 'Dialog Lawan Bicara (Bahasa Indonesia):';

  return (
    <section aria-labelledby="stage4-heading" className="space-y-8">
      {/* Configuration Header */}
      <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#FB7185]">
              {isPov
                ? 'Tahap 04 · Kotak Prompt Video POV (Maks. 850 Karakter)'
                : 'Tahap 04 · Kotak Prompt Video (Maks. 850 Karakter)'}
            </p>
            <h1
              id="stage4-heading"
              className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl text-balance"
            >
              {isPov
                ? 'Prompt Video POV Tiap Scene Siap Salin ke Google Flow'
                : 'Prompt Video Tiap Scene Siap Salin ke Google Flow'}
            </h1>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              {isPov
                ? 'Setiap kotak menjaga perspektif kamera mata pertama (first-person POV), gerakan tangan, ekspresi lawan main, mode suara pilihanmu, SFX, dan atmosfer dalam batas ketat 850 karakter. Salin dan tempel langsung di '
                : 'Setiap kotak berisi gerakan karakter, ekspresi wajah, dialog Bahasa Indonesia, pergerakan kamera, sound effect, dan musik dramatis dalam batas ketat 850 karakter. Salin dan tempel langsung di '}
              <a
                href="https://labs.google/fx/tools/flow"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#FAFAFA] underline decoration-[#E11D48] underline-offset-4 hover:text-[#FB7185]"
              >
                <span>Google Flow</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>{' '}
              tanpa batas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
            {hasAnyPrompt && (
              <>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
                >
                  {copiedAll ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                      <span>Prompt Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                      <span>Salin Semua Prompt</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
                >
                  <FileText className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                  <span>Prompt (.txt)</span>
                </button>
              </>
            )}

            {scenes.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => handleCopyFullScript('md')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
                >
                  {copiedScriptFormat === 'md' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                      <span>Naskah MD Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                      <span>Salin Naskah (.md)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadFullScript('md')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                  <span>Naskah (.md)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadFullScript('txt')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                  <span>Naskah (.txt)</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onGeneratePrompts}
              disabled={isGeneratingPrompts || scenes.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isGeneratingPrompts ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Menyusun {scenes.length} Prompt...</span>
                </>
              ) : hasAnyPrompt ? (
                <>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Buat Ulang Semua Prompt</span>
                </>
              ) : (
                <>
                  <Film className="h-4 w-4" aria-hidden="true" />
                  <span>Buat Prompt Video (≤850 Kar.)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Aspect Ratio & Scene Duration Controls */}
        <div className="mt-6 grid gap-5 border-t border-[#27272A] pt-6 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#D4D4D8]">
              Rasio Video Output
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
              {([
                { val: '9:16', label: '9:16 Vertikal (TikTok / Reels / Shorts)' },
                { val: '16:9', label: '16:9 Landscape Sinematik' },
              ] as const).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeAspectRatio(opt.val)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    aspectRatio === opt.val
                      ? 'bg-[#27272A] text-[#FAFAFA]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#D4D4D8]">
              Durasi Target per Scene
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
              {([
                { val: 10, label: '10 detik per scene' },
                { val: 16, label: '16 detik per scene' },
              ] as const).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeSceneDuration(opt.val)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                    sceneDurationSec === opt.val
                      ? 'bg-[#27272A] text-[#FAFAFA]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 px-5 py-4 text-sm text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      {isGeneratingPrompts && (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B] p-6"
            >
              <div className="h-4 w-48 rounded bg-[#27272A]" />
              <div className="mt-4 h-28 w-full rounded bg-[#27272A]" />
            </div>
          ))}
        </div>
      )}

      {!isGeneratingPrompts && !hasAnyPrompt && (
        <div className="rounded-xl border border-dashed border-[#27272A] bg-[#18181B]/50 px-6 py-14 text-center">
          <Film className="mx-auto h-8 w-8 text-[#71717A]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-semibold text-[#FAFAFA]">
            Siap Mengemas {scenes.length} Kotak Prompt Video {isPov ? 'POV ' : ''}(≤ 850 Karakter)
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#A1A1AA]">
            {isPov
              ? 'Klik tombol Buat Prompt Video di atas agar setiap scene otomatis dikemas dalam perspektif kamera orang pertama lengkap dengan aksi tangan, lokasi, mode suara POV, dan SFX.'
              : 'Klik tombol Buat Prompt Video di atas agar setiap scene otomatis dilengkapi konsistensi karakter, lokasi, dialog Bahasa Indonesia, kamera, SFX, dan musik dramatis.'}
          </p>
        </div>
      )}

      {/* Scene Boxes */}
      {!isGeneratingPrompts && hasAnyPrompt && (
        <div className="space-y-5">
          {scenes.map((scene) => {
            const promptText = scene.videoPrompt ?? '';
            const charCount = promptText.length;
            const isOverLimit = charCount > 850;
            const isCopied = copiedScene === scene.sceneNumber;

            const sceneChars = scene.characterIds
              .map((id) => characters.find((c) => c.id === id))
              .filter((c): c is CharacterSpec => Boolean(c));
            const sceneLoc = locations.find((l) => l.id === scene.locationId);

            return (
              <article
                key={scene.sceneNumber}
                className="rounded-xl border border-[#27272A] bg-[#18181B] p-5 sm:p-6"
              >
                {/* Box Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] pb-3.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="font-mono text-sm font-bold text-[#FB7185] tabular-nums">
                      Scene {String(scene.sceneNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-[#52525B]">·</span>
                    <span className="font-mono text-[#D4D4D8] tabular-nums">
                      {formatTime(scene.startSec)} – {formatTime(scene.endSec)}
                    </span>
                    <span aria-hidden="true" className="text-[#52525B]">·</span>
                    <span className="font-semibold text-[#FAFAFA]">{scene.beatType}</span>
                    <span aria-hidden="true" className="text-[#52525B]">·</span>
                    <span className="font-mono text-[#A1A1AA]">{aspectRatio}</span>
                  </div>

                  {/* Character Counter */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        isOverLimit
                          ? 'text-[#F87171]'
                          : charCount > 780
                          ? 'text-[#FBBF24]'
                          : 'text-[#34D399]'
                      }`}
                    >
                      {charCount} / 850 karakter
                    </span>
                    {isOverLimit && (
                      <button
                        type="button"
                        onClick={() => handleTrimPrompt(scene.sceneNumber, promptText)}
                        className="inline-flex items-center gap-1 rounded bg-[#DC2626]/20 px-2 py-0.5 text-[11px] font-medium text-[#FCA5A5] hover:bg-[#DC2626]/30"
                      >
                        <Scissors className="h-3 w-3" aria-hidden="true" />
                        <span>Rapikan ≤850</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Main Split: Prompt Box (Left) + Storyboard Context (Right) */}
                <div className="mt-4 grid gap-6 lg:grid-cols-12 items-start">
                  <div className="lg:col-span-8 space-y-3">
                    {/* Reference Strip */}
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#A1A1AA]">
                      {sceneChars.map((ch) => {
                        const chMedia = ch.imageAssetKey ? mediaMap[ch.imageAssetKey] : undefined;
                        return (
                          <div
                            key={ch.id}
                            className="flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-2.5 py-1.5"
                          >
                            {chMedia && (
                              <img
                                src={chMedia.dataUrl}
                                alt={ch.name}
                                referrerPolicy="no-referrer"
                                className="h-6 w-6 rounded object-cover"
                              />
                            )}
                            <span className="text-[#E4E4E7] font-medium">
                              {isPov ? 'Lawan Main: ' : 'Karakter: '}
                              {ch.name}
                            </span>
                          </div>
                        );
                      })}

                      {sceneLoc && (
                        <div className="flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-2.5 py-1.5">
                          {sceneLoc.imageAssetKey && mediaMap[sceneLoc.imageAssetKey] && (
                            <img
                              src={mediaMap[sceneLoc.imageAssetKey].dataUrl}
                              alt={sceneLoc.name}
                              referrerPolicy="no-referrer"
                              className="h-6 w-9 rounded object-cover"
                            />
                          )}
                          <span className="text-[#E4E4E7] font-medium">
                            Lokasi: {sceneLoc.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Copyable Prompt Textarea */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`video-prompt-${scene.sceneNumber}`}
                        className="block text-xs font-medium text-[#D4D4D8]"
                      >
                        Prompt Video Scene {scene.sceneNumber} (Siap Salin ke Google Flow)
                      </label>
                      <textarea
                        id={`video-prompt-${scene.sceneNumber}`}
                        rows={6}
                        value={promptText}
                        onChange={(e) => onUpdateScenePrompt(scene.sceneNumber, e.target.value)}
                        className={`w-full rounded-lg border bg-[#09090B] px-3.5 py-3 text-sm leading-relaxed text-[#FAFAFA] focus:outline-none ${
                          isOverLimit
                            ? 'border-[#DC2626] focus:border-[#EF4444]'
                            : 'border-[#27272A] focus:border-[#E11D48]'
                        }`}
                      />
                    </div>

                    {/* Copy Action */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(scene.sceneNumber, promptText)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isCopied
                            ? 'bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/40'
                            : 'bg-[#FAFAFA] text-[#09090B] hover:bg-[#E4E4E7]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Prompt Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Salin Prompt Scene {scene.sceneNumber}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Scene Script & Cue Summary */}
                  <div className="lg:col-span-4 rounded-lg border border-[#27272A] bg-[#09090B] p-4 space-y-3 text-xs">
                    <div className="font-mono text-[11px] text-[#71717A] tabular-nums">
                      PANDUAN SCENE · {aspectRatio} · {sceneDurationSec}s
                    </div>
                    <div>
                      <div className="font-semibold text-[#D4D4D8]">{audioLabel}</div>
                      <p className="mt-1 italic leading-relaxed text-[#FAFAFA]">
                        “{scene.dialogueIndo}”
                      </p>
                    </div>
                    <div className="border-t border-[#27272A] pt-2.5">
                      <div className="font-semibold text-[#D4D4D8]">Kamera:</div>
                      <p className="mt-0.5 text-[#A1A1AA]">{scene.cameraDirection}</p>
                    </div>
                    <div className="border-t border-[#27272A] pt-2.5">
                      <div className="font-semibold text-[#D4D4D8]">SFX &amp; Musik:</div>
                      <p className="mt-0.5 text-[#A1A1AA]">{scene.sfxAndMusic}</p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
