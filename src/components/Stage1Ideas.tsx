import React from 'react';
import { ArrowRight, Check, Clapperboard, Eye, Loader2, RefreshCw } from 'lucide-react';
import {
  CulturalStyle,
  PovAudioMode,
  PovCategory,
  ProjectMode,
  StoryIdea,
} from '../types/drama';

interface Stage1IdeasProps {
  projectMode: ProjectMode;
  culturalStyle: CulturalStyle;
  povCategory: PovCategory;
  povAudioMode: PovAudioMode;
  customPremise: string;
  ideas: StoryIdea[];
  selectedIdeaIndex: number | null;
  isLoading: boolean;
  error: string | null;
  onChangeCulturalStyle: (style: CulturalStyle) => void;
  onChangePovCategory: (category: PovCategory) => void;
  onChangePovAudioMode: (audioMode: PovAudioMode) => void;
  onChangeCustomPremise: (val: string) => void;
  onGenerateIdeas: () => void;
  onSelectIdea: (index: number) => void;
  onProceedToScript: () => void;
}

const CULTURAL_OPTIONS: Array<{ value: CulturalStyle; label: string; hint: string }> = [
  {
    value: 'indonesia',
    label: 'Drama Indonesia',
    hint: 'Konflik keluarga, percintaan & sosial realistis Indonesia',
  },
  {
    value: 'china',
    label: 'Drama China',
    hint: 'CEO rahasia, balas dendam, pernikahan kontrak & twist cepat',
  },
  {
    value: 'campuran',
    label: 'Campuran Indo-China',
    hint: 'Pacing tajam C-Drama dengan emosi & latar lokal Indonesia',
  },
];

const POV_CATEGORY_OPTIONS: Array<{ value: PovCategory; label: string; hint: string }> = [
  {
    value: 'daily-aesthetic',
    label: 'Keseharian & Estetika',
    hint: 'Rutinitas pagi, menyeduh kopi, perjalanan hujan & ASMR visual',
  },
  {
    value: 'history-fantasy-profession',
    label: 'Sejarah, Fantasi & Profesi',
    hint: 'Era kerajaan, dunia sihir, koki, pilot, dokter, & profesi unik',
  },
  {
    value: 'mixed-pov',
    label: 'Campuran POV Kreatif',
    hint: 'Perpaduan estetik harian dengan latar profesi, sejarah, atau fantasi',
  },
];

const POV_AUDIO_OPTIONS: Array<{ value: PovAudioMode; label: string }> = [
  { value: 'dialogue', label: 'Dialog Lawan Bicara' },
  { value: 'inner-monologue', label: 'Monolog Batin' },
  { value: 'silent-sfx', label: 'Tanpa Dialog (SFX)' },
];

export const Stage1Ideas: React.FC<Stage1IdeasProps> = ({
  projectMode,
  culturalStyle,
  povCategory,
  povAudioMode,
  customPremise,
  ideas,
  selectedIdeaIndex,
  isLoading,
  error,
  onChangeCulturalStyle,
  onChangePovCategory,
  onChangePovAudioMode,
  onChangeCustomPremise,
  onGenerateIdeas,
  onSelectIdea,
  onProceedToScript,
}) => {
  const isPov = projectMode === 'pov';
  const ActionIcon = isPov ? Eye : Clapperboard;

  return (
    <section aria-labelledby="stage1-heading" className="space-y-8">
      {/* Stage Header & Controls */}
      <div className="rounded-xl border border-[#27272A] bg-[#18181B] p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-[#FB7185] tracking-wide">
              {isPov
                ? 'Tahap 01 · Konsep Video POV Orang Pertama'
                : 'Tahap 01 · Pencarian Ide Cerita'}
            </p>
            <h1
              id="stage1-heading"
              className="font-display text-2xl font-bold text-[#FAFAFA] sm:text-3xl text-balance"
            >
              {isPov
                ? 'Buat 10 Ide Video POV Sudut Pandang Orang Pertama'
                : 'Buat 10 Ide Judul Drama Penuh Emosi & Plot Twist'}
            </h1>
            <p className="text-sm leading-relaxed text-[#A1A1AA]">
              {isPov
                ? 'Pilih kategori POV keseharian sinematik atau sejarah, fantasi, dan profesi unik beserta mode suaranya. Kamera bertindak sebagai mata tokoh utama untuk pengalaman imersif di Google Flow.'
                : 'Pilih gaya drama Indonesia, China, atau campuran. Sistem akan merancang 10 konsep cerita dengan konflik kuat, twist mengejutkan, dan ending yang memuaskan sebelum kamu memilih satu untuk dijadikan naskah.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onGenerateIdeas}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB7185]"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isPov ? 'Merancang 10 Ide POV...' : 'Merancang 10 Ide...'}</span>
              </>
            ) : ideas.length > 0 ? (
              <>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{isPov ? 'Buat Ulang 10 Ide POV' : 'Buat Ulang 10 Ide'}</span>
              </>
            ) : (
              <>
                <ActionIcon className="h-4 w-4" aria-hidden="true" />
                <span>{isPov ? 'Buat 10 Ide POV' : 'Buat 10 Ide Drama'}</span>
              </>
            )}
          </button>
        </div>

        {/* Mode-Specific Controls */}
        {isPov ? (
          <div className="mt-6 space-y-5 border-t border-[#27272A] pt-6">
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-2">
                <span className="block text-xs font-medium text-[#D4D4D8]">
                  Kategori Video POV
                </span>
                <div
                  role="group"
                  aria-label="Pilih kategori video POV"
                  className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  {POV_CATEGORY_OPTIONS.map((opt) => {
                    const active = povCategory === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangePovCategory(opt.value)}
                        className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
                          active
                            ? 'border-[#E11D48] bg-[#E11D48]/12 text-[#FAFAFA]'
                            : 'border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]'
                        }`}
                      >
                        <div className="text-xs font-semibold whitespace-nowrap truncate">
                          {opt.label}
                        </div>
                        <div className="mt-1 text-[11px] leading-snug text-[#71717A] line-clamp-2">
                          {opt.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <span className="block text-xs font-medium text-[#D4D4D8]">
                  Pengaturan Suara &amp; Dialog POV
                </span>
                <div
                  role="group"
                  aria-label="Pilih pengaturan suara POV"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1"
                >
                  {POV_AUDIO_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangePovAudioMode(opt.value)}
                      className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        povAudioMode === opt.value
                          ? 'bg-[#27272A] text-[#FAFAFA]'
                          : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#71717A]">
                  {povAudioMode === 'dialogue'
                    ? 'Lawan main menatap kamera dan berbicara langsung ke kamu.'
                    : povAudioMode === 'inner-monologue'
                    ? 'Narasi suara hati orang pertama berbahasa Indonesia.'
                    : 'Murni aksi tangan, foley/ASMR tajam, dan musik tanpa dialog.'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="custom-premise-input"
                className="block text-xs font-medium text-[#D4D4D8]"
              >
                Tema atau Kata Kunci POV Khusus (Opsional)
              </label>
              <input
                id="custom-premise-input"
                type="text"
                value={customPremise}
                onChange={(e) => onChangeCustomPremise(e.target.value)}
                placeholder="Contoh: Menjadi barista kedai kopi saat hujan sore, atau prajurit penjaga gerbang era Majapahit..."
                className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 border-t border-[#27272A] pt-6 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-2">
              <span className="block text-xs font-medium text-[#D4D4D8]">
                Gaya Cerita Drama
              </span>
              <div
                role="group"
                aria-label="Pilih gaya cerita drama"
                className="grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {CULTURAL_OPTIONS.map((opt) => {
                  const active = culturalStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeCulturalStyle(opt.value)}
                      className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48]/12 text-[#FAFAFA]'
                          : 'border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]'
                      }`}
                    >
                      <div className="text-xs font-semibold whitespace-nowrap truncate">
                        {opt.label}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-[#71717A] line-clamp-2">
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-2">
              <label
                htmlFor="custom-premise-input"
                className="block text-xs font-medium text-[#D4D4D8]"
              >
                Tema atau Kata Kunci Khusus (Opsional)
              </label>
              <input
                id="custom-premise-input"
                type="text"
                value={customPremise}
                onChange={(e) => onChangeCustomPremise(e.target.value)}
                placeholder="Contoh: Kurir paket yang ternyata pewaris grup properti, atau konflik mertua..."
                className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#52525B] focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626]/40 bg-[#DC2626]/10 px-5 py-4 text-sm text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B] p-6"
            >
              <div className="h-4 w-28 rounded bg-[#27272A]" />
              <div className="mt-3 h-6 w-3/4 rounded bg-[#27272A]" />
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full rounded bg-[#27272A]" />
                <div className="h-3 w-5/6 rounded bg-[#27272A]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && ideas.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#27272A] bg-[#18181B]/50 px-6 py-14 text-center">
          <ActionIcon className="mx-auto h-8 w-8 text-[#71717A]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-semibold text-[#FAFAFA]">
            {isPov
              ? 'Belum Ada Konsep Video POV di Proyek Ini'
              : 'Belum Ada Ide Cerita di Proyek Ini'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#A1A1AA]">
            {isPov
              ? 'Pilih kategori POV dan mode suara di atas, lalu klik tombol Buat 10 Ide POV untuk menghasilkan 10 skenario orang pertama siap produksi.'
              : 'Pilih gaya cerita drama di atas lalu klik tombol Buat 10 Ide Drama untuk menghasilkan 10 pilihan alur yang siap dikembangkan menjadi naskah.'}
          </p>
        </div>
      )}

      {/* 10 Story Idea Cards */}
      {!isLoading && ideas.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">
              {isPov
                ? `Pilih Satu Konsep POV Terbaik (${ideas.length} Ide Tersedia)`
                : `Pilih Satu Cerita Terbaik (${ideas.length} Ide Tersedia)`}
            </h2>
            {selectedIdeaIndex !== null && (
              <button
                type="button"
                onClick={onProceedToScript}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FAFAFA] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#E4E4E7] whitespace-nowrap shrink-0"
              >
                <span>{isPov ? 'Lanjut ke Tahap 02: Naskah POV' : 'Lanjut ke Tahap 02: Alur & Naskah'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {ideas.map((idea) => {
              const isSelected = selectedIdeaIndex === idea.index;
              return (
                <article
                  key={idea.index}
                  className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                    isSelected
                      ? 'border-[#E11D48] bg-[#18181B]'
                      : 'border-[#27272A] bg-[#18181B] hover:border-[#3F3F46]'
                  }`}
                >
                  <div>
                    {/* Unboxed typographic metadata */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA]">
                      <span className="font-mono font-semibold text-[#FB7185] tabular-nums">
                        #{String(idea.index).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{idea.culturalTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{idea.subgenre}</span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold text-[#FAFAFA] text-balance">
                      {idea.title}
                    </h3>

                    <p className="mt-3 text-xs font-medium text-[#E4E4E7]">
                      Hook: <span className="font-normal text-[#D4D4D8]">{idea.hook}</span>
                    </p>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#A1A1AA]">
                      {idea.summary}
                    </p>

                    <div className="mt-4 space-y-1.5 border-t border-[#27272A] pt-3 text-xs">
                      <p className="text-[#D4D4D8]">
                        <span className="font-semibold text-[#FAFAFA]">
                          {isPov ? 'Klimaks / Kejutan: ' : 'Plot Twist: '}
                        </span>
                        {idea.plotTwist}
                      </p>
                      <p className="text-[#A1A1AA]">
                        <span className="font-semibold text-[#D4D4D8]">
                          {isPov ? 'Nuansa Akhir: ' : 'Ending: '}
                        </span>
                        {idea.endingMood}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onSelectIdea(idea.index)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
                        isSelected
                          ? 'bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/40'
                          : 'bg-[#27272A] text-[#FAFAFA] hover:bg-[#E11D48] hover:text-white'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isPov ? 'Konsep Dipilih' : 'Cerita Dipilih'}</span>
                        </>
                      ) : (
                        <span>
                          {isPov ? `Pilih Konsep Nomor ${idea.index}` : `Pilih Cerita Nomor ${idea.index}`}
                        </span>
                      )}
                    </button>

                    {isSelected && (
                      <button
                        type="button"
                        onClick={onProceedToScript}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FB7185] hover:text-[#FDA4AF] whitespace-nowrap shrink-0"
                      >
                        <span>{isPov ? 'Susun Naskah POV' : 'Buat Naskah'}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
