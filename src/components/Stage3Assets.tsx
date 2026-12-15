import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileText,
  ImagePlus,
  MapPin,
  User,
} from 'lucide-react';
import { AspectRatio, CharacterSpec, LocationSpec, ProjectMode } from '../types/drama';
import { MediaAssetRecord } from '../lib/storage';

interface Stage3AssetsProps {
  projectMode: ProjectMode;
  projectTitle: string;
  characters: CharacterSpec[];
  locations: LocationSpec[];
  aspectRatio: AspectRatio;
  mediaMap: Record<string, MediaAssetRecord>;
  error: string | null;
  onUpdateCharacterPrompt: (id: string, visualPrompt: string) => void;
  onUpdateLocationPrompt: (id: string, visualPrompt: string) => void;
  onUploadAsset: (kind: 'character' | 'location', id: string, file: File) => void;
  onProceedToPrompts: () => void;
}

export const Stage3Assets: React.FC<Stage3AssetsProps> = ({
  projectMode,
  projectTitle,
  characters,
  locations,
  aspectRatio,
  mediaMap,
  error,
  onUpdateCharacterPrompt,
  onUpdateLocationPrompt,
  onUploadAsset,
  onProceedToPrompts,
}) => {
  const isPov = projectMode === 'pov';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleExportVisualPrompts = () => {
    const charLabel = isPov ? 'LAWAN MAIN' : 'KARAKTER';
    const charLines = characters.map(
      (c, i) =>
        `${charLabel} ${i + 1}: ${c.name} (${c.role})\nWajah & Fisik: ${c.ageAndAppearance}\nPakaian Konsisten: ${c.outfitConsistency}\nPrompt:\n${c.visualPrompt}\n`
    );
    const locLines = locations.map(
      (l, i) =>
        `LOKASI ${i + 1}: ${l.name} (${l.atmosphere})\nDetail: ${l.environmentDetails}\nPrompt:\n${l.visualPrompt}\n`
    );
    const content = `DRAMATIK STUDIO — PROMPT ${isPov ? 'LAWAN MAIN POV' : 'KARAKTER'} & LOKASI\nJudul: ${projectTitle}\n\n=== ${isPov ? 'LAWAN MAIN DI DEPAN KAMERA' : 'KARAKTER'} (FULL BODY · KONSISTEN) ===\n${charLines.length > 0 ? charLines.join('\n') : '(POV Solo — Tidak ada lawan main)\n'}\n=== LOKASI (WIDE · TANPA MANUSIA) ===\n${locLines.join('\n')}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectTitle.toLowerCase().replace(/[^a-z0-9]+/gi, '_')}_${isPov ? 'lawan_main' : 'karakter'}_lokasi.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-labelledby="stage3-heading" className="space-y-8">
      {/* Header & Google Flow Prompt Guide */}
      <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#FB7185]">
              {isPov
                ? 'Tahap 03 · Prompt Lawan Main & Lokasi POV (Siap Pakai Google Flow)'
                : 'Tahap 03 · Prompt Karakter & Lokasi (Siap Pakai Google Flow)'}
            </p>
            <h1
              id="stage3-heading"
              className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl text-balance"
            >
              {isPov
                ? 'Prompt Referensi Lawan Main & Lokasi POV Ultra-Realistic'
                : 'Prompt Referensi Karakter & Lokasi Ultra-Realistic'}
            </h1>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              {isPov
                ? 'Setiap lawan main yang terlihat di depan lensa kamera dibuat full-body dengan pakaian konsisten, dan lokasi dibuat luas tanpa manusia. Salin prompt di bawah untuk dipakai gratis di '
                : 'Setiap karakter dipisahkan dengan deskripsi seluruh badan dan pakaian konsisten, dan setiap lokasi dibuat luas tanpa manusia. Salin prompt di bawah untuk langsung digunakan gratis di '}
              <a
                href="https://labs.google/fx/tools/flow"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#FAFAFA] underline decoration-[#E11D48] underline-offset-4 hover:text-[#FB7185]"
              >
                <span>Google Flow</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              . Kamu juga bisa melampirkan gambar hasil Google Flow ke kartu sebagai referensi
              storyboard lokal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {(characters.length > 0 || locations.length > 0) && (
              <button
                type="button"
                onClick={handleExportVisualPrompts}
                className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-2.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-[#3F3F46] whitespace-nowrap shrink-0"
              >
                <FileText className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                <span>Ekspor Prompt (.txt)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onProceedToPrompts}
              className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] whitespace-nowrap shrink-0"
            >
              <span>
                {isPov ? 'Lanjut ke Tahap 04: Prompt Video POV' : 'Lanjut ke Tahap 04: Prompt Video'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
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

      {/* Characters / Counterparts Grid */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
          {isPov
            ? `01. Lawan Main di Depan Kamera (${characters.length}) — Full Body & Realistis`
            : `01. Daftar Karakter (${characters.length}) — Full Body & Wajah Realistis`}
        </h2>

        {characters.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272A] bg-[#18181B]/50 px-6 py-10 text-center">
            <User className="mx-auto h-7 w-7 text-[#71717A]" aria-hidden="true" />
            <h3 className="mt-2.5 font-display text-sm font-semibold text-[#FAFAFA]">
              {isPov
                ? 'Konsep POV Solo — Tidak Ada Lawan Main di Depan Kamera'
                : 'Belum Ada Karakter Terdeteksi'}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#A1A1AA]">
              {isPov
                ? 'Video POV ini berfokus pada pandangan mata pertama, gerakan tangan, atau eksplorasi ruang. Kamu bisa langsung memakai prompt lokasi di bawah dan lanjut ke Tahap 04.'
                : 'Susun naskah di Tahap 02 untuk mengekstrak daftar karakter secara otomatis.'}
            </p>
          </div>
        ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {characters.map((char) => {
            const media = char.imageAssetKey ? mediaMap[char.imageAssetKey] : undefined;
            const isCopied = copiedId === `char_${char.id}`;

            return (
              <article
                key={char.id}
                className="flex flex-col gap-4 rounded-xl border border-[#27272A] bg-[#18181B] p-5 sm:flex-row"
              >
                {/* Optional Local Reference Frame */}
                <div className="w-full shrink-0 sm:w-40">
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-[#27272A] bg-[#09090B]">
                    {media ? (
                      <img
                        src={media.dataUrl}
                        alt={`Referensi karakter ${char.name}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center bg-gradient-to-b from-[#18181B] to-[#09090B]">
                        <User className="h-7 w-7 text-[#52525B]" aria-hidden="true" />
                        <span className="mt-2 text-xs font-medium text-[#A1A1AA]">
                          {char.name}
                        </span>
                        <span className="mt-1 text-[11px] text-[#71717A]">
                          Slot referensi lokal
                        </span>
                      </div>
                    )}
                  </div>

                  <label className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-[#3F3F46] hover:text-white">
                    <ImagePlus className="h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
                    <span>{media ? 'Ganti Referensi' : 'Lampirkan Gambar'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadAsset('character', char.id, file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* Details & Copyable Prompt */}
                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#A1A1AA]">{char.role}</div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#FAFAFA]">
                      {char.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#D4D4D8] leading-relaxed">
                      <span className="font-semibold text-[#FAFAFA]">Wajah &amp; Fisik: </span>
                      {char.ageAndAppearance}
                    </p>
                    <p className="mt-1 text-xs text-[#A1A1AA] leading-relaxed">
                      <span className="font-semibold text-[#D4D4D8]">Pakaian Konsisten: </span>
                      {char.outfitConsistency}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`char-prompt-${char.id}`}
                        className="text-xs font-medium text-[#D4D4D8]"
                      >
                        Prompt Karakter (Siap Google Flow)
                      </label>
                      <button
                        type="button"
                        onClick={() => handleCopy(`char_${char.id}`, char.visualPrompt)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#FAFAFA] px-3 py-1 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-[#059669]" aria-hidden="true" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Salin Prompt</span>
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      id={`char-prompt-${char.id}`}
                      rows={4}
                      value={char.visualPrompt}
                      onChange={(e) => onUpdateCharacterPrompt(char.id, e.target.value)}
                      className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs leading-relaxed text-[#E4E4E7] focus:border-[#E11D48] focus:outline-none"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        )}
      </div>

      {/* Locations Grid */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
          02. Daftar Lokasi ({locations.length}) — Wide Shot Tanpa Manusia
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {locations.map((loc) => {
            const media = loc.imageAssetKey ? mediaMap[loc.imageAssetKey] : undefined;
            const isCopied = copiedId === `loc_${loc.id}`;

            return (
              <article
                key={loc.id}
                className="flex flex-col gap-4 rounded-xl border border-[#27272A] bg-[#18181B] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#A1A1AA]">{loc.atmosphere}</div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#FAFAFA]">
                      {loc.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#A1A1AA] leading-relaxed">
                      {loc.environmentDetails}
                    </p>
                  </div>
                </div>

                {/* Optional Location Reference Preview */}
                {media ? (
                  <div
                    className={`relative w-full overflow-hidden rounded-lg border border-[#27272A] bg-[#09090B] ${
                      aspectRatio === '9:16' ? 'aspect-[16/10]' : 'aspect-video'
                    }`}
                  >
                    <img
                      src={media.dataUrl}
                      alt={`Referensi lokasi ${loc.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs text-[#71717A]">
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lingkungan luas tanpa manusia</span>
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#D4D4D8] hover:text-white">
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lampirkan Gambar</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onUploadAsset('location', loc.id, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                )}

                {media && (
                  <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-[#D4D4D8] hover:text-white">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ganti Gambar Referensi</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadAsset('location', loc.id, file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}

                {/* Copyable Location Prompt */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`loc-prompt-${loc.id}`}
                      className="text-xs font-medium text-[#D4D4D8]"
                    >
                      Prompt Lokasi (Siap Google Flow)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleCopy(`loc_${loc.id}`, loc.visualPrompt)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#FAFAFA] px-3 py-1 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-[#059669]" aria-hidden="true" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Salin Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    id={`loc-prompt-${loc.id}`}
                    rows={3}
                    value={loc.visualPrompt}
                    onChange={(e) => onUpdateLocationPrompt(loc.id, e.target.value)}
                    className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs leading-relaxed text-[#E4E4E7] focus:border-[#E11D48] focus:outline-none"
                  />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
