import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  Film,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  AspectRatio,
  CharacterSpec,
  DramaProject,
  LocationSpec,
  PovAudioMode,
  SceneDurationSec,
  SceneSpec,
  StoryIdea,
  TotalDurationSec,
} from '../types/drama';
import {
  buildFullScriptMarkdown,
  buildFullScriptTxt,
  copyTextToClipboard,
  downloadTextFile,
  formatPovAudioLabel,
  toSafeFilenameSlug,
} from '../lib/exportScript';

interface Stage2ScriptProps {
  project: DramaProject;
  selectedIdea: StoryIdea | null;
  totalDurationSec: TotalDurationSec;
  sceneDurationSec: SceneDurationSec;
  aspectRatio: AspectRatio;
  characters: CharacterSpec[];
  locations: LocationSpec[];
  scenes: SceneSpec[];
  isLoading: boolean;
  error: string | null;
  onChangeTotalDuration: (val: TotalDurationSec) => void;
  onChangeSceneDuration: (val: SceneDurationSec) => void;
  onChangeAspectRatio: (val: AspectRatio) => void;
  onChangePovAudioMode: (val: PovAudioMode) => void;
  onGenerateScript: () => void;
  onUpdateDialogue: (sceneNumber: number, dialogueIndo: string) => void;
  onProceedToVisuals: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const Stage2Script: React.FC<Stage2ScriptProps> = ({
  project,
  selectedIdea,
  totalDurationSec,
  sceneDurationSec,
  aspectRatio,
  characters,
  locations,
  scenes,
  isLoading,
  error,
  onChangeTotalDuration,
  onChangeSceneDuration,
  onChangeAspectRatio,
  onChangePovAudioMode,
  onGenerateScript,
  onUpdateDialogue,
  onProceedToVisuals,
}) => {
  const isPov = project.projectMode === 'pov';
  const [copiedFormat, setCopiedFormat] = useState<'md' | 'txt' | null>(null);
  const expectedScenes = Math.max(4, Math.round(totalDurationSec / sceneDurationSec));

  const getCharNames = (ids: string[]) =>
    ids
      .map((id) => characters.find((c) => c.id === id)?.name || id)
      .join(', ');

  const getLocationName = (id: string) =>
    locations.find((l) => l.id === id)?.name || id;

  const handleCopyFullScript = async (format: 'md' | 'txt') => {
    const content =
      format === 'md'
        ? buildFullScriptMarkdown(project, selectedIdea)
        : buildFullScriptTxt(project, selectedIdea);
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopiedFormat(format);
      setTimeout(() => setCopiedFormat((prev) => (prev === format ? null : prev)), 1800);
    }
  };

  const handleDownloadFullScript = (format: 'md' | 'txt') => {
    const slug = toSafeFilenameSlug(project.title);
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

  const audioFieldLabel = !isPov
    ? 'Dialog Bahasa Indonesia (Dapat Diedit)'
    : project.povAudioMode === 'inner-monologue'
    ? 'Monolog Batin Bahasa Indonesia (Dapat Diedit)'
    : project.povAudioMode === 'silent-sfx'
    ? 'Catatan Audio / Tanpa Dialog (Dapat Diedit)'
    : 'Dialog Lawan Bicara Bahasa Indonesia (Dapat Diedit)';

  return (
    <section aria-labelledby="stage2-heading" className="space-y-8">
      {/* Selected Story & Duration Config */}
      <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#FB7185]">
              {isPov
                ? 'Tahap 02 · Naskah Video POV Orang Pertama'
                : 'Tahap 02 · Alur Drama & Naskah Bahasa Indonesia'}
            </p>
            <h1
              id="stage2-heading"
              className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl text-balance"
            >
              {selectedIdea
                ? `#${String(selectedIdea.index).padStart(2, '0')} — ${selectedIdea.title}`
                : isPov
                ? 'Pilih Konsep POV di Tahap 01 Terlebih Dahulu'
                : 'Pilih Cerita di Tahap 01 Terlebih Dahulu'}
            </h1>
            {selectedIdea && (
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                {selectedIdea.summary}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onGenerateScript}
            disabled={isLoading || !selectedIdea}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyusun {expectedScenes} Scene...</span>
              </>
            ) : scenes.length > 0 ? (
              <>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{isPov ? 'Buat Ulang Naskah POV' : 'Buat Ulang Naskah'}</span>
              </>
            ) : (
              <>
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>{isPov ? 'Buat Naskah POV' : 'Buat Alur & Naskah'}</span>
              </>
            )}
          </button>
        </div>

        {/* Controls Grid */}
        <div
          className={`mt-6 grid gap-5 border-t border-[#27272A] pt-6 ${
            isPov ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
          }`}
        >
          {/* Total Duration */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#D4D4D8]">
              {isPov ? 'Total Durasi Video POV' : 'Total Durasi Drama'}
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
              {([
                { val: 90, label: '90 detik' },
                { val: 120, label: '2 menit' },
                { val: 180, label: '3 menit' },
              ] as const).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeTotalDuration(opt.val)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    totalDurationSec === opt.val
                      ? 'bg-[#27272A] text-[#FAFAFA]'
                      : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scene Slice */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#D4D4D8]">
              Durasi per Scene ({expectedScenes} scene)
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
              {([
                { val: 10, label: '10 detik / scene' },
                { val: 16, label: '16 detik / scene' },
              ] as const).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeSceneDuration(opt.val)}
                  className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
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

          {/* Aspect Ratio */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#D4D4D8]">
              Rasio Format Video
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
              {([
                { val: '9:16', label: '9:16 Vertikal' },
                { val: '16:9', label: '16:9 Sinematik' },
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

          {/* POV Audio Mode Selector */}
          {isPov && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#D4D4D8]">
                Mode Suara POV
              </span>
              <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
                {([
                  { val: 'dialogue', label: 'Dialog' },
                  { val: 'inner-monologue', label: 'Monolog' },
                  { val: 'silent-sfx', label: 'Tanpa Dialog' },
                ] as const).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => onChangePovAudioMode(opt.val)}
                    className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      project.povAudioMode === opt.val
                        ? 'bg-[#27272A] text-[#FAFAFA]'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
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

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B] p-5"
            >
              <div className="h-4 w-44 rounded bg-[#27272A]" />
              <div className="mt-3 h-4 w-full rounded bg-[#27272A]" />
              <div className="mt-2 h-12 w-full rounded bg-[#27272A]" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && scenes.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#27272A] bg-[#18181B]/50 px-6 py-14 text-center">
          <Clock className="mx-auto h-8 w-8 text-[#71717A]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-semibold text-[#FAFAFA]">
            {isPov
              ? `Siap Menyusun Naskah POV ${totalDurationSec} Detik (${expectedScenes} Scene)`
              : `Siap Menyusun Naskah ${totalDurationSec} Detik (${expectedScenes} Scene)`}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#A1A1AA]">
            {isPov
              ? `Klik tombol Buat Naskah POV untuk memecah skenario menjadi scene sudut pandang orang pertama berdurasi ${sceneDurationSec} detik (${formatPovAudioLabel(project.povAudioMode)}).`
              : `Klik tombol Buat Alur & Naskah untuk memecah cerita menjadi scene berdurasi ${sceneDurationSec} detik lengkap dengan dialog Bahasa Indonesia, karakter, dan lokasi.`}
          </p>
        </div>
      )}

      {!isLoading && scenes.length > 0 && (
        <div className="space-y-5">
          {/* Summary Bar */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#27272A] bg-[#18181B] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#D4D4D8] tabular-nums">
              <span className="font-semibold text-[#FAFAFA]">
                {scenes.length} Scene Tersusun
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isPov
                  ? characters.length > 0
                    ? `${characters.length} Lawan Main`
                    : 'Solo POV (Tanpa Lawan Main)'
                  : `${characters.length} Karakter Terdeteksi`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{locations.length} Lokasi Unik</span>
              <span aria-hidden="true">·</span>
              <span>
                {isPov ? formatPovAudioLabel(project.povAudioMode) : 'Dialog 100% Bahasa Indonesia'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyFullScript('md')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
              >
                {copiedFormat === 'md' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>Markdown Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                    <span>Salin Markdown</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleCopyFullScript('txt')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
              >
                {copiedFormat === 'txt' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                    <span>TXT Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                    <span>Salin TXT</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleDownloadFullScript('md')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                <span>Unduh .md</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadFullScript('txt')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                <span>Unduh .txt</span>
              </button>

              <button
                type="button"
                onClick={onProceedToVisuals}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FAFAFA] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
              >
                <span>
                  {isPov
                    ? 'Lanjut ke Tahap 03: Lawan Main & Lokasi'
                    : 'Lanjut ke Tahap 03: Karakter & Lokasi'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scene Timeline Cards */}
          <div className="space-y-3">
            {scenes.map((scene) => (
              <article
                key={scene.sceneNumber}
                className="rounded-xl border border-[#27272A] bg-[#18181B] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="font-mono font-semibold text-[#FB7185] tabular-nums">
                      Scene {String(scene.sceneNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-[#52525B]">·</span>
                    <span className="font-mono text-[#D4D4D8] tabular-nums">
                      {formatTime(scene.startSec)} – {formatTime(scene.endSec)}
                    </span>
                    <span aria-hidden="true" className="text-[#52525B]">·</span>
                    <span className="font-semibold text-[#FAFAFA]">{scene.beatType}</span>
                  </div>

                  <div className="text-xs text-[#A1A1AA]">
                    <span>Lokasi: {getLocationName(scene.locationId)}</span>
                    {scene.characterIds.length > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {isPov ? 'Lawan Main: ' : 'Karakter: '}
                          {getCharNames(scene.characterIds)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-6 space-y-2.5 text-sm">
                    <div>
                      <span className="text-xs font-medium text-[#A1A1AA]">
                        {isPov ? 'Aksi POV & Visual:' : 'Aksi & Visual:'}
                      </span>
                      <p className="mt-1 leading-relaxed text-[#E4E4E7]">{scene.actionSummary}</p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 text-xs text-[#A1A1AA]">
                      <div>
                        <span className="font-medium text-[#D4D4D8]">Kamera: </span>
                        {scene.cameraDirection}
                      </div>
                      <div>
                        <span className="font-medium text-[#D4D4D8]">SFX &amp; Musik: </span>
                        {scene.sfxAndMusic}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-1.5">
                    <label
                      htmlFor={`dialogue-scene-${scene.sceneNumber}`}
                      className="block text-xs font-medium text-[#D4D4D8]"
                    >
                      {audioFieldLabel}
                    </label>
                    <textarea
                      id={`dialogue-scene-${scene.sceneNumber}`}
                      rows={3}
                      value={scene.dialogueIndo}
                      onChange={(e) => onUpdateDialogue(scene.sceneNumber, e.target.value)}
                      className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-sm leading-relaxed text-[#FAFAFA] focus:border-[#E11D48] focus:outline-none"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
